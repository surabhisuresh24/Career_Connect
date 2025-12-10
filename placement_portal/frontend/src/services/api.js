// src/services/api.js
import axios from 'axios';

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

/* Backend origin (scheme + host + port) derived from API_BASE_URL */
export const BACKEND_ORIGIN = (() => {
  try {
    const u = new URL(API_BASE_URL);
    return `${u.protocol}//${u.host}`;
  } catch {
    return 'http://127.0.0.1:8000';
  }
})();

/* ---------------- axios instances ---------------- */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

const apiPublic = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

/* ---------------------- helpers ---------------------- */
const isFile = (v) =>
  (typeof File !== 'undefined' && v instanceof File) ||
  (typeof Blob !== 'undefined' && v instanceof Blob);

/**
 * Convert a plain object into FormData, with sensible handling of:
 * - Files / Blobs
 * - Arrays (JSON unless containing files -> repeated key)
 * - Plain objects (JSON)
 * - Booleans ('true'/'false')
 * - Primitives (strings)
 *
 * NOTE: Empty strings are intentionally **omitted** so PATCH won't send "" for optional fields.
 */
const toFormData = (obj) => {
  if (obj instanceof FormData) return obj;
  const fd = new FormData();

  const append = (key, value) => {
    if (value === undefined || value === null) return;

    if (isFile(value)) {
      fd.append(key, value);
      return;
    }

    if (Array.isArray(value)) {
      const hasFiles = value.some((v) => isFile(v));
      if (hasFiles) {
        value.forEach((v) => isFile(v) && fd.append(key, v));
      } else {
        if (value.length > 0) fd.append(key, JSON.stringify(value));
      }
      return;
    }

    if (typeof value === 'object') {
      if (Object.keys(value).length > 0) fd.append(key, JSON.stringify(value));
      return;
    }

    if (typeof value === 'boolean') {
      fd.append(key, value ? 'true' : 'false');
      return;
    }

    if (typeof value === 'string') {
      if (value.trim() === '') return; // omit empty strings
      fd.append(key, value);
      return;
    }

    fd.append(key, String(value));
  };

  Object.entries(obj || {}).forEach(([k, v]) => append(k, v));
  return fd;
};

const normalizeBoolean = (v, def = false) => {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === '' || v === null || v === undefined) return def;
  return Boolean(v);
};

const toArrayData = (raw) =>
  Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];

/** Convert date-like to ISO string or null */
const toISOOrNull = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

/** Return absolute URL; for relative paths, prefix with BACKEND_ORIGIN */
export const resolveURL = (maybeUrl) => {
  if (!maybeUrl || typeof maybeUrl !== 'string') return '';
  try {
    new URL(maybeUrl);
    return maybeUrl;
  } catch {
    const path = maybeUrl.startsWith('/') ? maybeUrl : `/${maybeUrl}`;
    return `${BACKEND_ORIGIN}${path}`;
  }
};

/** YouTube watch -> embed */
const toYouTubeEmbed = (url = '') =>
  url.includes('youtube.com/watch')
    ? url.replace('watch?v=', 'embed/')
    : url;

/* -------------------- token helpers ------------------- */
export const setAuthTokens = ({ access, refresh }) => {
  if (access) localStorage.setItem('access_token', access);
  if (refresh) localStorage.setItem('refresh_token', refresh);
};

export const clearAuthTokens = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

/* -------------------- interceptors -------------------- */
const attachJSONorMultipart = (config) => {
  if (!(config.data instanceof FormData)) {
    config.headers['Content-Type'] = 'application/json';
  } else {
    // Let the browser set proper multipart boundaries
    delete config.headers['Content-Type'];
  }
  return config;
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return attachJSONorMultipart(config);
  },
  (error) => Promise.reject(error)
);

apiPublic.interceptors.request.use(attachJSONorMultipart, (error) =>
  Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const res = await axios.post(`${API_BASE_URL}/token/refresh/`, {
            refresh: refreshToken,
          });

          const { access } = res.data || {};
          if (access) {
            localStorage.setItem('access_token', access);
            originalRequest.headers.Authorization = `Bearer ${access}`;
            return api(originalRequest);
          }
        }
      } catch {
        // fall through to logout
      }

      clearAuthTokens();
      if (window.location.pathname.startsWith('/admin')) {
        window.location.href = '/admin/login';
      }
    }

    if (error.response?.data) {
      return Promise.reject(error.response);
    }

    return Promise.reject(error);
  }
);

/* ----------------------- APIs ------------------------ */
export const authAPI = {
  login: (credentials) => api.post('/token/', credentials),
  refreshToken: (refresh) => api.post('/token/refresh/', { refresh }),
};

/* ✅ Resume parsing (public) */
export const resumeAPI = {
  parse: (fileOrBlob) => {
    const fd = new FormData();
    // Backend accepts 'resume' (preferred) or 'file'
    fd.append('resume', fileOrBlob);
    return apiPublic.post('/parse-resume/', fd);
  },
};

/* Students */
export const studentAPI = {
  register: (values) => {
    const payload = { ...values };

    if (payload.lakshya_status === 'currently_studying') {
      if (payload.mode_of_study !== 'offline') delete payload.lakshya_campus;
      delete payload.other_campus_name;
    } else if (payload.lakshya_status === 'alumni') {
      if (payload.mode_of_study !== 'offline') delete payload.lakshya_campus;
      delete payload.other_campus_name;
    } else if (payload.lakshya_status === 'other') {
      delete payload.course_name;
      delete payload.course_commenced_at;
      delete payload.course_year;
      delete payload.mode_of_study;
      delete payload.lakshya_campus;
    }

    return api.post('/students/register/', toFormData(payload));
  },

  verify: (uniqueCode) => apiPublic.post('/students/verify/', { unique_code: uniqueCode }),

  verifyByEmailAndCode: ({ email, unique_code, name }) =>
    apiPublic.post('/students/verify-by-email-code/', { email, unique_code, name }),

  publicGet: ({ id, email, unique_code, name }) =>
    apiPublic.post(`/students/${id}/public-get/`, { email, unique_code, name }),

  publicUpdate: (id, values) => {
    const fd = toFormData(values);
    return apiPublic.patch(`/students/${id}/public-update/`, fd);
  },

  getAll: async (params = {}) => {
    const response = await api.get('/students/', { params });
    if (response.data && Array.isArray(response.data.results)) {
      return {
        ...response,
        data: response.data.results,
        count: response.data.count,
        next: response.data.next,
        previous: response.data.previous,
      };
    }
    return {
      ...response,
      data: response.data,
      count: Array.isArray(response.data) ? response.data.length : 0,
      next: null,
      previous: null,
    };
  },

  getById: (id) => api.get(`/students/${id}/`),

  update: (id, values) => {
    let payload = { ...values };

    if (Array.isArray(payload.certificates)) {
      const firstFile = payload.certificates.find((v) => isFile(v));
      payload.certificates = firstFile || undefined;
    }

    const hasFile =
      payload &&
      Object.values(payload).some(
        (v) => isFile(v) || (Array.isArray(v) && v.some(isFile))
      );

    const data = hasFile ? toFormData(payload) : payload;
    return api.patch(`/students/${id}/`, data);
  },

  delete: (id) => api.delete(`/students/${id}/`),
};

/* Jobs */
export const jobAPI = {
  getAll: async () => {
    const response = await api.get('/jobs/');
    return { ...response, data: response.data.results || response.data };
  },
  getById: (id) => api.get(`/jobs/${id}/`),
  apply: (jobId, uniqueCode) =>
    api.post(`/jobs/${jobId}/apply/`, { unique_code: uniqueCode }),
  create: (data) => api.post('/jobs/', toFormData(data)),
  update: (id, data) => api.put(`/jobs/${id}/`, toFormData(data)),
  delete: (id) => api.delete(`/jobs/${id}/`),
};

/* Applications (canonical: /job-applications/ with a compatibility fallback) */
const _appsGetAll = async (path) => {
  const response = await api.get(path);
  return { ...response, data: response.data.results || response.data };
};
const _appsUpdate = (path, id, data) => api.put(`${path}${id}/`, data);
const _appsDelete = (path, id) => api.delete(`${path}${id}/`);

export const applicationAPI = {
  getAll: async () => {
    try {
      return await _appsGetAll('/job-applications/');
    } catch (e) {
      // legacy alias fallback
      return await _appsGetAll('/applications/');
    }
  },
  getById: async (id) => {
    try {
      return await api.get(`/job-applications/${id}/`);
    } catch (e) {
      return await api.get(`/applications/${id}/`);
    }
  },
  update: async (id, data) => {
    try {
      return await _appsUpdate('/job-applications/', id, data);
    } catch (e) {
      return await _appsUpdate('/applications/', id, data);
    }
  },
  delete: async (id) => {
    try {
      return await _appsDelete('/job-applications/', id);
    } catch (e) {
      return await _appsDelete('/applications/', id);
    }
  },
};

/* Mentors */
export const mentorAPI = {
  getAll: async () => {
    const response = await api.get('/mentors/');
    return { ...response, data: response.data.results || response.data };
  },
  getPublic: async () => {
    const response = await apiPublic.get('/mentors/public/');
    return { ...response, data: response.data.results || response.data };
  },
  getById: (id) => api.get(`/mentors/${id}/`),
  create: (data) => api.post('/mentors/', toFormData(data)),
  update: (id, data) => api.patch(`/mentors/${id}/`, toFormData(data)),
  delete: (id) => api.delete(`/mentors/${id}/`),
};

/* --------- Gallery helpers ---------- */
const normalizeGalleryPayload = (raw) => {
  const data = { ...raw };

  if ('is_featured' in data) {
    data.is_featured = normalizeBoolean(data.is_featured, false);
  }

  const type = (data.media_type || '').toLowerCase();
  const hasFile = isFile(data.media_file);
  const hasUrl = typeof data.media_url === 'string' && data.media_url.trim().length > 0;

  if (type === 'photo') {
    if (hasFile) data.media_url = '';
  } else if (type === 'video') {
    if (hasUrl) delete data.media_file;
  }

  return data;
};

/* Gallery */
export const galleryAPI = {
  getAll: async (type = null) => {
    const params = type ? { type } : {};
    const response = await api.get('/gallery/', { params });
    return { ...response, data: response.data.results || response.data };
  },
  getById: (id) => api.get(`/gallery/${id}/`),
  create: (data) => {
    const payload = normalizeGalleryPayload(data);
    return api.post('/gallery/', toFormData(payload));
  },
  update: (id, data) => {
    const payload = normalizeGalleryPayload(data);
    return api.patch(`/gallery/${id}/`, toFormData(payload));
  },
  delete: (id) => api.delete(`/gallery/${id}/`),
};

/* Statistics */
export const statisticsAPI = {
  getAll: async () => {
    const response = await api.get('/statistics/');
    return { ...response, data: response.data.results || response.data };
  },
  getById: (id) => api.get(`/statistics/${id}/`),
  create: (data) => api.post('/statistics/', data),
  update: (id, data) => api.put(`/statistics/${id}/`, data),
  delete: (id) => api.delete(`/statistics/${id}/`),
};

/* --------- Testimonials ---------- *
 * Primary:
 *   - Public: GET /api/testimonials/public/
 *   - Admin:  CRUD /api/testimonials/
 * Fallbacks (legacy singular): /api/testimonial/ and /api/testimonial/public/
 */
const _probeGet = async (primaryPath, fallbackPath, client = api) => {
  try {
    return await client.get(primaryPath);
  } catch (e) {
    if (e?.status === 404 || e?.status === 301 || e?.status === 308) {
      return await client.get(fallbackPath);
    }
    throw e;
  }
};
const _probePost = async (primaryPath, fallbackPath, data, client = api) => {
  try {
    return await client.post(primaryPath, data);
  } catch (e) {
    if (e?.status === 404 || e?.status === 301 || e?.status === 308) {
      return await client.post(fallbackPath, data);
    }
    throw e;
  }
};
const _probePatch = async (primaryPath, fallbackPath, data) => {
  try {
    return await api.patch(primaryPath, data);
  } catch (e) {
    if (e?.status === 404 || e?.status === 301 || e?.status === 308) {
      return await api.patch(fallbackPath, data);
    }
    throw e;
  }
};
const _probeDelete = async (primaryPath, fallbackPath) => {
  try {
    return await api.delete(primaryPath);
  } catch (e) {
    if (e?.status === 404 || e?.status === 301 || e?.status === 308) {
      return await api.delete(fallbackPath);
    }
    throw e;
  }
};

/** Normalize one testimonial from API into a stable shape the UI expects */
const normalizeTestimonialItem = (t) => {
  const media_type = (t?.media_type || '').toLowerCase();
  const photo_url = resolveURL(t?.photo_url || t?.image_url || '');
  const video_url = t?.video_url || t?.video || '';
  const isVideo = media_type === 'video' || (!!video_url && !photo_url);

  return {
    id: t?.id ?? t?._id ?? t?.uuid ?? String(Math.random()),
    name: t?.name ?? '',
    designation: t?.designation ?? t?.role ?? '',
    company: t?.company ?? '',
    testimonial: t?.testimonial ?? t?.text ?? t?.content ?? '',
    media_type: isVideo ? 'video' : 'photo',
    photo_url,
    video_url,
    video_url_resolved: isVideo ? toYouTubeEmbed(video_url) : '',
    is_active: normalizeBoolean(t?.is_active ?? true, true),
  };
};

/** Normalize payload going to backend for create/update */
const normalizeTestimonialPayload = (raw) => {
  const d = { ...raw };

  if ('is_active' in d) {
    d.is_active = normalizeBoolean(d.is_active, true);
  }

  // Accept `photo` (file) and/or `video_url` from forms
  const type = (d.media_type || '').toLowerCase();
  const hasPhotoFile = isFile(d.photo);
  const hasVideoUrl = typeof d.video_url === 'string' && d.video_url.trim().length > 0;

  if (type === 'video') {
    // video mode -> ensure we don't upload photo
    delete d.photo;
    if (!hasVideoUrl && typeof d.video_url !== 'string') d.video_url = '';
  } else {
    // photo mode (default)
    if (hasPhotoFile) {
      delete d.video_url;
    }
  }

  return d;
};

export const testimonialsAPI = {
  // Public list (active only)
  getPublic: async (params = {}) => {
    const response = await _probeGet('/testimonials/public/', '/testimonial/public/', apiPublic);
    const listRaw = toArrayData(response.data);
    const list = listRaw.map(normalizeTestimonialItem).filter((t) => t.is_active);
    return { ...response, data: list, count: response.data?.count ?? list.length };
  },

  // Admin list
  getAll: async (params = {}) => {
    try {
      const response = await api.get('/testimonials/', { params });
      const listRaw = toArrayData(response.data);
      const list = listRaw.map(normalizeTestimonialItem);
      return { ...response, data: list, count: response.data?.count ?? list.length };
    } catch (e) {
      if (e?.status === 404 || e?.status === 301 || e?.status === 308) {
        const response = await api.get('/testimonial/', { params });
        const listRaw = toArrayData(response.data);
        const list = listRaw.map(normalizeTestimonialItem);
        return { ...response, data: list, count: response.data?.count ?? list.length };
      }
      throw e;
    }
  },

  getById: async (id) => {
    try {
      const res = await api.get(`/testimonials/${id}/`);
      return { ...res, data: normalizeTestimonialItem(res.data) };
    } catch (e) {
      if (e?.status === 404 || e?.status === 301 || e?.status === 308) {
        const res = await api.get(`/testimonial/${id}/`);
        return { ...res, data: normalizeTestimonialItem(res.data) };
      }
      throw e;
    }
  },

  create: async (data) => {
    const payload = normalizeTestimonialPayload(data);
    return _probePost('/testimonials/', '/testimonial/', toFormData(payload));
  },

  update: async (id, data) => {
    const payload = normalizeTestimonialPayload(data);
    return _probePatch(`/testimonials/${id}/`, `/testimonial/${id}/`, toFormData(payload));
  },

  delete: async (id) =>
    _probeDelete(`/testimonials/${id}/`, `/testimonial/${id}/`),
};

/* Contact */
export const contactAPI = {
  submit: (data) => apiPublic.post('/contact/', data),

  getAll: async () => {
    const response = await api.get('/contact/');
    return { ...response, data: response.data.results || response.data };
  },
  getById: (id) => api.get(`/contact/${id}/`),
  update: (id, data) => api.put(`/contact/${id}/`, data),
  delete: (id) => api.delete(`/contact/${id}/`),

  markRead: (id) => api.post(`/contact/${id}/mark_read/`),
};

/* --------- Announcements (title, image, starts_at, ends_at) ---------- */
const normalizeAnnouncementCreate = (raw) => {
  const d = { ...raw };

  if ('starts_at' in d) d.starts_at = toISOOrNull(d.starts_at);
  if ('ends_at' in d) d.ends_at = toISOOrNull(d.ends_at);

  if (!isFile(d.image)) delete d.image;

  return {
    title: d.title,
    image: d.image,
    starts_at: d.starts_at,
    ends_at: d.ends_at,
  };
};

const normalizeAnnouncementUpdate = (raw) => {
  const d = { ...raw };

  if ('starts_at' in d) d.starts_at = toISOOrNull(d.starts_at);
  if ('ends_at' in d) d.ends_at = toISOOrNull(d.ends_at);

  if (!isFile(d.image)) delete d.image;

  const payload = {};
  if ('title' in d) payload.title = d.title;
  if ('image' in d) payload.image = d.image;
  if ('starts_at' in d) payload.starts_at = d.starts_at;
  if ('ends_at' in d) payload.ends_at = d.ends_at;

  return payload;
};

export const announcementsAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('/announcements/', { params });
    const list = toArrayData(response.data);
    return { ...response, data: list, count: response.data?.count ?? list.length };
  },

  getPublic: async () => {
    const response = await apiPublic.get('/announcements/public/');
    const list = toArrayData(response.data);
    return { ...response, data: list, count: response.data?.count ?? list.length };
  },

  getById: (id) => api.get(`/announcements/${id}/`),

  create: (data) => {
    const payload = normalizeAnnouncementCreate(data);
    return api.post('/announcements/', toFormData(payload));
  },

  update: (id, data) => {
    const payload = normalizeAnnouncementUpdate(data);
    return api.patch(`/announcements/${id}/`, toFormData(payload));
  },

  delete: (id) => api.delete(`/announcements/${id}/`),
};

/* --------- FAQ (Sections & Questions) ---------- */
export const faqAPI = {
  // Sections (admin/auth)
  listSections: async (params = {}) => {
    const res = await api.get('/faq/sections/', { params });
    const list = toArrayData(res.data);
    return { ...res, data: list, count: res.data?.count ?? list.length };
    },
  createSection: (payload) => api.post('/faq/sections/', payload),
  updateSection: (id, payload) => api.patch(`/faq/sections/${id}/`, payload),
  deleteSection: (id) => api.delete(`/faq/sections/${id}/`),

  // Public sections (active + nested `faqs`)
  listPublicSections: async () => {
    const res = await apiPublic.get('/faq/sections/public/');
    const list = toArrayData(res.data);
    return { ...res, data: list, count: res.data?.count ?? list.length };
  },

  // Questions (admin/auth)
  listQuestions: async ({ sectionId, active } = {}) => {
    const params = {};
    if (sectionId) params.section = sectionId;
    if (active !== undefined) params.active = active ? 'true' : 'false';
    const res = await api.get('/faq/questions/', { params });
    const list = toArrayData(res.data);
    return { ...res, data: list, count: res.data?.count ?? list.length };
  },
  createQuestion: (payload) => api.post('/faq/questions/', payload),
  updateQuestion: (id, payload) => api.patch(`/faq/questions/${id}/`, payload),
  deleteQuestion: (id) => api.delete(`/faq/questions/${id}/`),
};

/* Public/anonymous helpers */
export const publicAPI = {
  checkUnique: ({ email, mobile }) =>
    apiPublic.get('/students/check-unique/', { params: { email, mobile } }),
};

export default api;
