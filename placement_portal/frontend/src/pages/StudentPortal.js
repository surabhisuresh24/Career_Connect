// src/pages/StudentPortal.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Container, Paper, Typography, Box, Grid, TextField, Button,
  Alert, Chip, Stack, Link as MLink, CircularProgress, MenuItem, Switch, FormControlLabel,
  FormHelperText, Dialog, DialogTitle, DialogContent, DialogActions,
  List, ListItem, ListItemText, Divider,
  Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Card, CardContent, Tooltip, InputAdornment, Fade, Zoom, LinearProgress
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { studentAPI, applicationAPI, resolveURL } from '../services/api';

/* ---- Dropdown option sets (keep in sync with registration form & backend choices) ---- */

// Gender must match model choices exactly: 'Male' | 'Female' | 'Other'
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

// Lakshya status (driver): currently_studying | alumni | other
const LAKSHYA_STATUS_OPTIONS = [
  { value: 'currently_studying', label: 'Currently Studying' },
  { value: 'alumni', label: 'Alumni' },
  { value: 'other', label: 'Other' },
];

// Study modes must be lowercase to match model choices
const MODE_OPTIONS = [
  { value: 'offline', label: 'Offline' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
];

// Campus list must match model CAMPUS_CHOICES
const CAMPUS_OPTIONS = [
  'Kochi', 'Kannur', 'Calicut', 'Kottayam',
  'Thrissur', 'Trivandrum', 'Bangalore', 'Coimbatore',
];

// Proficiency 1..5 (integers)
const PROFICIENCY_OPTIONS = [1, 2, 3, 4, 5];

/* If your registration form uses dropdowns for these too, mirror them here. */
const HIGHEST_QUAL_OPTIONS = [
  'B.Com', 'M.Com', 'BBA', 'MBA', 'CA (Inter/Final)', 'CMA (Inter/Final)', 'ACCA', 'Other'
];
const INSTITUTION_OPTIONS = [
  'Lakshya', 'CUSAT', 'MG University', 'Calicut University', 'Kerala University', 'Other'
];
const SPECIALIZATION_OPTIONS = [
  'Finance', 'Accounting', 'Taxation', 'Audit', 'Business Analytics', 'Other'
];
const PREFERRED_ROLE_OPTIONS = [
  'Accountant', 'Audit Associate', 'Tax Associate', 'Financial Analyst', 'Business Analyst', 'Other'
];
const PREFERRED_LOCATION_OPTIONS = [
  'Kerala','Outside Kerala','Outside India '
];
const REFERENCE_OPTIONS = [
  'Faculty', 'Friend/Alumni', 'Social Media', 'Seminar/Workshop', 'Lakshya Staff', 'Other'
];

/* Labels for the change summary */
const FIELD_LABELS = {
  full_name: 'Full Name',
  email: 'Email',
  mobile_number: 'Mobile Number',
  alt_contact: 'Alternate Contact',
  date_of_birth: 'Date of Birth',
  gender: 'Gender',

  highest_qualification: 'Highest Qualification',
  highest_qualification_other: 'Highest Qualification (Other)',
  year_of_graduation: 'Year of Graduation',
  institution_name: 'Institution',
  institution_name_other: 'Institution (Other)',
  specialization: 'Specialization',
  specialization_other: 'Specialization (Other)',
  additional_certifications: 'Additional Certifications',

  lakshya_status: 'Lakshya Status',
  course_name: 'Course Name',
  course_year: 'Course Year',
  mode_of_study: 'Mode of Study',
  lakshya_campus: 'Lakshya Campus',
  other_campus_name: 'Other Campus Name',
  lakshya_passout_year: 'Lakshya Passout Year',

  excel_proficiency: 'Excel Proficiency',
  powerbi_proficiency: 'PowerBI Proficiency',
  accounting_software_proficiency: 'Accounting Software Proficiency',
  financial_reporting_proficiency: 'Financial Reporting Proficiency',
  tax_proficiency: 'Tax Proficiency',
  auditing_proficiency: 'Auditing Proficiency',
  ifrs_proficiency: 'IFRS Proficiency',
  skillsets: 'Skillsets',
  other_skillset: 'Other Skillset',

  work_experience: 'Work Experience',
  job_title: 'Job Title',
  company_name: 'Company Name',
  work_duration: 'Work Duration',
  key_responsibilities: 'Key Responsibilities',
//   current_ctc: 'Current CTC',
//   expected_ctc: 'Expected CTC',

  preferred_job_role: 'Preferred Job Role',
  preferred_job_location: 'Preferred Job Location',
  open_to_relocation: 'Open to Relocation',
  reference: 'Reference',
  reference_other: 'Reference (Other)',
  consent_to_data_usage: 'Consent to Share Details',

  resume: 'Resume',
  certificates: 'Certificates',
};

/* Session + mapping helpers */
function getSession() {
  try { return JSON.parse(localStorage.getItem('student_session') || 'null'); }
  catch (_) { return null; }
}

function mapIn(d) {
  const certs =
    Array.isArray(d?.certificates) ? d.certificates :
    (typeof d?.certificates === 'string' && d.certificates) ? [d.certificates] : [];

  return {
    // system
    id: d.id,
    unique_code: d.unique_code || '',
    created_at: d.created_at || '',
    updated_at: d.updated_at || '',

    // identity
    full_name: d.full_name || d.name || '',
    email: d.email || '',
    mobile_number: d.mobile_number || d.mobile || '',
    alt_contact: d.alt_contact || '',
    date_of_birth: d.date_of_birth || '',
    gender: d.gender || '',

    // education
    highest_qualification: d.highest_qualification || '',
    highest_qualification_other: d.highest_qualification_other || '',
    year_of_graduation: d.year_of_graduation || '',
    institution_name: d.institution_name || '',
    institution_name_other: d.institution_name_other || '',
    specialization: d.specialization || '',
    specialization_other: d.specialization_other || '',
    additional_certifications: d.additional_certifications || '',

    // lakshya
    lakshya_status: d.lakshya_status || '',
    course_name: d.course_name || '',
    course_year: d.course_year ?? '',
    mode_of_study: d.mode_of_study || '',
    lakshya_campus: d.lakshya_campus || '',
    other_campus_name: d.other_campus_name || '',
    lakshya_passout_year: d.lakshya_passout_year ?? '',

    // skills
    excel_proficiency: d.excel_proficiency ?? '',
    powerbi_proficiency: d.powerbi_proficiency ?? '',
    accounting_software_proficiency: d.accounting_software_proficiency ?? '',
    financial_reporting_proficiency: d.financial_reporting_proficiency ?? '',
    tax_proficiency: d.tax_proficiency ?? '',
    auditing_proficiency: d.auditing_proficiency ?? '',
    ifrs_proficiency: d.ifrs_proficiency ?? '',
    skillsets: Array.isArray(d.skillsets) ? d.skillsets : (d.skillsets ? String(d.skillsets).split(',').map(s => s.trim()).filter(Boolean) : []),
    other_skillset: d.other_skillset || '',

    // work
    work_experience: d.work_experience || '',
    job_title: d.job_title || '',
    company_name: d.company_name || '',
    work_duration: d.work_duration ?? '',
    key_responsibilities: d.key_responsibilities || '',
    // current_ctc: d.current_ctc ?? '',
    // expected_ctc: d.expected_ctc ?? '',

    // preferences
    preferred_job_role: d.preferred_job_role || '',
    preferred_job_location: d.preferred_job_location || '',
    open_to_relocation: Boolean(d.open_to_relocation),
    reference: d.reference || '',
    reference_other: d.reference_other || '',
    consent_to_data_usage: Boolean(d.consent_to_data_usage),

    // files
    resume_url: resolveURL(d.resume || d.resume_url || ''),
    certificates: certs
  };
}

/* Helpers for jobs list */
const getStatusColor = (status) => {
  switch (status) {
    case 'Under Review': return 'primary';
    case 'Shortlisted':  return 'info';
    case 'Selected':     return 'success';
    case 'Rejected':     return 'error';
    case 'Applied':
    default:             return 'default';
  }
};
const formatDate = (isoString) => {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString();
};

export default function StudentPortal() {
  const navigate = useNavigate();
  const location = useLocation();

  // Tabs: 0 = My Profile, 1 = My Jobs
  const [tab, setTab] = useState(0);

  const [studentId, setStudentId] = useState(null);
  const [email, setEmail] = useState('');
  const [uniqueCode, setUniqueCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const [form, setForm] = useState(mapIn({}));
  const [originalForm, setOriginalForm] = useState(mapIn({})); // for change summary

  const [resumeFile, setResumeFile] = useState(null);
  const [certificateFile, setCertificateFile] = useState(null);

  // Thank You Dialog state
  const [showThanks, setShowThanks] = useState(false);
  const [changesList, setChangesList] = useState([]); // [{field, label, from, to}]
  const [countdown, setCountdown] = useState(10);
  const timerRef = useRef(null);

  // My Jobs state
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobsError, setJobsError] = useState('');
  const [myApplications, setMyApplications] = useState([]); // filtered by unique code

  const logoutAndExit = () => {
    localStorage.removeItem('student_session');
    sessionStorage.removeItem('student_profile_cache');
    setShowThanks(false);
    navigate('/student/login', { replace: true });
  };

  // Thank-you dialog countdown
  useEffect(() => {
    if (!showThanks) return;
    setCountdown(10);
    timerRef.current = setInterval(() => {
      setCountdown((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          logoutAndExit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [showThanks]); // eslint-disable-line

  /* Guard + ID from session (needs id, email, unique_code) */
  useEffect(() => {
    const sess = getSession();
    if (!sess || !sess.id || !sess.email || !sess.unique_code) {
      navigate('/student/login', { replace: true });
      return;
    }
    setStudentId(sess.id);
    setEmail(sess.email);
    setUniqueCode(sess.unique_code);
  }, [navigate]);

  /* Load current profile (state/cache/fresh from public-get) */
  useEffect(() => {
    if (!studentId || !email || !uniqueCode) return;
    (async () => {
      setLoading(true); setMsg(null);
      try {
        const fromState = location?.state?.profile;
        if (fromState) {
          const mapped = mapIn(fromState);
          setForm(mapped);
          setOriginalForm(mapped);
        } else {
          const cacheRaw = sessionStorage.getItem('student_profile_cache');
          if (cacheRaw) {
            try {
              const cached = mapIn(JSON.parse(cacheRaw));
              setForm(cached);
              setOriginalForm(cached);
            } catch {}
          }
        }

        // expects studentAPI.publicGet({ id, email, unique_code })
        const res = await studentAPI.publicGet({ id: studentId, email, unique_code: uniqueCode });
        const latest = mapIn(res?.data || {});
        setForm(latest);
        setOriginalForm(latest);
        sessionStorage.setItem('student_profile_cache', JSON.stringify(latest));
      } catch (e) {
        setMsg({ type: 'error', text: e?.data?.detail || 'Failed to load your profile.' });
      } finally {
        setLoading(false);
      }
    })();
  }, [studentId, email, uniqueCode, location]);

  // Load my applications when switching to My Jobs tab (or if already on it after session available)
  useEffect(() => {
    if (tab !== 1) return;
    if (!uniqueCode) return;
    (async () => {
      setJobsLoading(true);
      setJobsError('');
      try {
        // Pull all then filter by the logged-in student's unique code
        const res = await applicationAPI.getAll();
        const allApps = res?.data || [];
        const mine = allApps.filter(a => (a?.student_unique_code || '').trim() === String(uniqueCode).trim());
        // Sort: latest first
        mine.sort((a, b) => new Date(b.applied_at || 0) - new Date(a.applied_at || 0));
        setMyApplications(mine);
      } catch (err) {
        setJobsError('Failed to load your job applications.');
      } finally {
        setJobsLoading(false);
      }
    })();
  }, [tab, uniqueCode]);

  // Helper: fields that must be integers (we cast on change)
  const INT_FIELDS = new Set([
    'excel_proficiency',
    'powerbi_proficiency',
    'accounting_software_proficiency',
    'financial_reporting_proficiency',
    'tax_proficiency',
    'auditing_proficiency',
    'ifrs_proficiency',
    'year_of_graduation',
    'course_year',
    'lakshya_passout_year',
    'work_duration',
  ]);

  function handleChange(e) {
    const { name, value } = e.target;

    if (name === 'gender') {
      setForm((p) => ({ ...p, gender: value || '' }));
      return;
    }

    if (INT_FIELDS.has(name)) {
      const v = value === '' ? '' : Number(value);
      setForm((p) => ({ ...p, [name]: isNaN(v) ? '' : v }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));
  }

  function handleSkillsets(e) {
    const v = e.target.value;
    setForm((p) => ({ ...p, skillsets: v.split(',').map(s => s.trim()).filter(Boolean) }));
  }

  function handleResume(e) {
    const f = e.target.files?.[0] || null;
    setResumeFile(f);
  }
  function handleCertificate(e) {
    const f = e.target.files?.[0] || null;
    setCertificateFile(f);
  }

  // UI conditionals
  const isAlumni = form.lakshya_status === 'alumni';
  const isOther = form.lakshya_status === 'other';
  const isOffline = form.mode_of_study === 'offline';

  // Build human readable value
  const pretty = (key, val) => {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (Array.isArray(val)) return val.join(', ');
    return String(val);
  };

  // Compute diff between originalForm and current form + file picks
  const computeChanges = () => {
    const keysToCompare = [
      // identity
      'full_name','email','mobile_number','alt_contact','date_of_birth','gender',
      // education
      'highest_qualification','highest_qualification_other','year_of_graduation','institution_name',
      'institution_name_other','specialization','specialization_other','additional_certifications',
      // lakshya
      'lakshya_status','course_name','course_year','mode_of_study','lakshya_campus',
      'other_campus_name','lakshya_passout_year',
      // skills
      'excel_proficiency','powerbi_proficiency','accounting_software_proficiency','financial_reporting_proficiency',
      'tax_proficiency','auditing_proficiency','ifrs_proficiency','skillsets','other_skillset',
      // work
      'work_experience','job_title','company_name','work_duration','key_responsibilities',
    //   'current_ctc','expected_ctc',
      // preferences
      'preferred_job_role','preferred_job_location','open_to_relocation','reference','reference_other','consent_to_data_usage',
    ];

    const diffs = [];

    keysToCompare.forEach((k) => {
      const before = originalForm[k];
      const after = form[k];

      const norm = (v) => Array.isArray(v) ? v.join(', ') : (v === null || v === undefined ? '' : String(v));
      if (norm(before) !== norm(after)) {
        diffs.push({
          field: k,
          label: FIELD_LABELS[k] || k,
          from: pretty(k, before),
          to: pretty(k, after),
        });
      }
    });

    // Files (show selected filenames if any)
    if (resumeFile) {
      diffs.push({
        field: 'resume',
        label: FIELD_LABELS['resume'],
        from: originalForm.resume_url ? 'Existing file' : '—',
        to: resumeFile.name
      });
    }
    if (certificateFile) {
      diffs.push({
        field: 'certificates',
        label: FIELD_LABELS['certificates'],
        from: (originalForm.certificates && originalForm.certificates.length) ? 'Existing file' : '—',
        to: certificateFile.name
      });
    }

    return diffs;
  };

  async function handleSave() {
    if (!studentId) return;
    setMsg(null);
    setSaving(true);
    try {
      const payload = {
        email,
        unique_code: uniqueCode,

        // identity
        full_name: form.full_name,
        mobile_number: form.mobile_number,
        alt_contact: form.alt_contact,
        date_of_birth: form.date_of_birth,
        gender: form.gender,

        // education
        highest_qualification: form.highest_qualification,
        highest_qualification_other: form.highest_qualification_other,
        year_of_graduation: form.year_of_graduation,
        institution_name: form.institution_name,
        institution_name_other: form.institution_name_other,
        specialization: form.specialization,
        specialization_other: form.specialization_other,
        additional_certifications: form.additional_certifications,

        // lakshya
        lakshya_status: form.lakshya_status,
        course_name: isOther ? '' : form.course_name,
        course_year: isOther ? '' : form.course_year,
        mode_of_study: isOther ? '' : form.mode_of_study,
        lakshya_campus: (isOther || !isOffline) ? '' : form.lakshya_campus,
        other_campus_name: isOther ? form.other_campus_name : '',
        lakshya_passout_year: isAlumni ? form.lakshya_passout_year : (isOther ? '' : form.lakshya_passout_year),

        // skills
        excel_proficiency: form.excel_proficiency || '',
        powerbi_proficiency: form.powerbi_proficiency || '',
        accounting_software_proficiency: form.accounting_software_proficiency || '',
        financial_reporting_proficiency: form.financial_reporting_proficiency || '',
        tax_proficiency: form.tax_proficiency || '',
        auditing_proficiency: form.auditing_proficiency || '',
        ifrs_proficiency: form.ifrs_proficiency || '',
        skillsets: form.skillsets,
        other_skillset: form.other_skillset,

        // work
        work_experience: form.work_experience,
        job_title: form.job_title,
        company_name: form.company_name,
        work_duration: form.work_duration,
        key_responsibilities: form.key_responsibilities,
        // current_ctc: form.current_ctc,
        // expected_ctc: form.expected_ctc,

        // preferences
        preferred_job_role: form.preferred_job_role,
        preferred_job_location: form.preferred_job_location,
        open_to_relocation: form.open_to_relocation,
        reference: form.reference,
        reference_other: form.reference_other,
        consent_to_data_usage: form.consent_to_data_usage,
      };

      if (resumeFile) payload.resume = resumeFile;
      if (certificateFile) payload.certificates = certificateFile;

      // Save
      await studentAPI.publicUpdate(studentId, payload);

      // Compute and show changes in a popup; then auto logout in ~6s
      const diffs = computeChanges();
      setChangesList(diffs);
      setShowThanks(true);
    } catch (e) {
      const text = e?.data?.detail
        ? 'Failed to update: ' + e.data.detail
        : (e?.data ? 'Failed to update: ' + JSON.stringify(e.data) : 'Failed to update.');
      setMsg({ type: 'error', text });
    } finally {
      setSaving(false);
    }
  }

  const certificateLinks = useMemo(() => {
    return (form.certificates || []).map((c, i) => {
      if (typeof c === 'string') return { url: resolveURL(c), name: 'Certificate ' + (i + 1) };
      return { url: resolveURL(c.url || ''), name: c.name || 'Certificate ' + (i + 1) };
    });
  }, [form.certificates]);

  if (!studentId) return null;

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Paper
          elevation={4}
          sx={{
            overflow: 'hidden',
            borderRadius: 4,
            position: 'relative',
            backdropFilter: 'blur(2px)',
            background: (theme) =>
              theme.palette.mode === 'light'
                ? 'linear-gradient(180deg, rgba(0,0,0,0.025), rgba(0,0,0,0.0) 160px)'
                : 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.0) 160px)'
          }}
        >
          {/* Top progress for saving/loading (visual only) */}
          {(saving || loading) && <LinearProgress />}

          {/* Decorative gradient header */}
          <Box
            sx={(t) => ({
              px: 3, pt: 3, pb: 2,
              display: 'flex', alignItems: 'center', gap: 1.2,
              background: t.palette.mode === 'light'
                ? 'linear-gradient(90deg, rgba(33,150,243,0.10), rgba(76,175,80,0.10))'
                : 'linear-gradient(90deg, rgba(33,150,243,0.20), rgba(76,175,80,0.20))',
              borderBottom: `1px solid ${t.palette.divider}`,
            })}
          >
            <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: 0.2 }}>
              Student Portal
            </Typography>
            <Zoom in>
              <Chip
                sx={{ ml: 'auto', fontWeight: 600 }}
                label={`Unique Code: ${form.unique_code || '—'}`}
                size="small"
                color="default"
                variant="outlined"
              />
            </Zoom>
          </Box>

          {/* Tabs */}
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              px: 1,
              borderBottom: (t) => `1px solid ${t.palette.divider}`,
              '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 48 },
              '& .MuiTabs-indicator': { height: 4, borderRadius: 2 },
            }}
          >
            <Tab label="My Profile" />
            <Tab label="My Jobs" />
          </Tabs>

          {/* Tab Panels */}
          <Box role="tabpanel" hidden={tab !== 0} sx={{ p: { xs: 2, md: 3 } }}>
            {msg ? <Alert severity={msg.type} sx={{ mb: 2 }}>{msg.text}</Alert> : null}

            {/* Identity */}
            <Fade in timeout={400}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Identity</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField name="full_name" label="Full Name" value={form.full_name} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="email" label="Email" value={form.email} fullWidth disabled InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="mobile_number" label="Mobile Number" value={form.mobile_number} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="alt_contact" label="Alternate Contact" value={form.alt_contact} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="date_of_birth" label="Date of Birth" value={form.date_of_birth} onChange={handleChange} fullWidth placeholder="YYYY-MM-DD" InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="gender" label="Gender" value={form.gender} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {GENDER_OPTIONS.map((g) => (
                          <MenuItem key={g} value={g}>{g}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Education */}
            <Fade in timeout={550}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Education</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField name="highest_qualification" label="Highest Qualification" value={form.highest_qualification} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {HIGHEST_QUAL_OPTIONS.map((q) => (
                          <MenuItem key={q} value={q}>{q}</MenuItem>
                        ))}
                      </TextField>
                      <FormHelperText>Choose “Other” and fill the field below if not listed.</FormHelperText>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="highest_qualification_other" label="Highest Qualification (Other)" value={form.highest_qualification_other} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="year_of_graduation" label="Year of Graduation" value={form.year_of_graduation} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="institution_name" label="Institution" value={form.institution_name} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {INSTITUTION_OPTIONS.map((v) => (
                          <MenuItem key={v} value={v}>{v}</MenuItem>
                        ))}
                      </TextField>
                      <FormHelperText>Choose “Other” and fill the field below if not listed.</FormHelperText>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="institution_name_other" label="Institution (Other)" value={form.institution_name_other} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="specialization" label="Specialization" value={form.specialization} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {SPECIALIZATION_OPTIONS.map((v) => (
                          <MenuItem key={v} value={v}>{v}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="specialization_other" label="Specialization (Other)" value={form.specialization_other} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField name="additional_certifications" label="Additional Certifications" value={form.additional_certifications} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Lakshya & Course */}
            <Fade in timeout={700}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Lakshya & Course</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField name="lakshya_status" label="Lakshya Status" value={form.lakshya_status} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {LAKSHYA_STATUS_OPTIONS.map((o) => (
                          <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>

                    {form.lakshya_status !== 'other' && (
                      <>
                        <Grid item xs={12} sm={6}>
                          <TextField name="course_name" label="Course Name" value={form.course_name} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField name="course_year" label="Course Year" value={form.course_year} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField name="mode_of_study" label="Mode of Study" value={form.mode_of_study} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                            <MenuItem value="">—</MenuItem>
                            {MODE_OPTIONS.map((m) => (
                              <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField name="lakshya_campus" label="Lakshya Campus" value={form.lakshya_campus} onChange={handleChange} fullWidth select disabled={form.mode_of_study !== 'offline'} InputLabelProps={{ shrink: true }}>
                            <MenuItem value="">—</MenuItem>
                            {CAMPUS_OPTIONS.map((c) => (
                              <MenuItem key={c} value={c}>{c}</MenuItem>
                            ))}
                          </TextField>
                          {form.mode_of_study !== 'offline' && <FormHelperText>Campus is only applicable for Offline mode.</FormHelperText>}
                        </Grid>
                      </>
                    )}

                    {form.lakshya_status === 'other' && (
                      <Grid item xs={12} sm={6}>
                        <TextField name="other_campus_name" label="Other Campus Name" value={form.other_campus_name} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                      </Grid>
                    )}

                    <Grid item xs={12} sm={6}>
                      <TextField name="lakshya_passout_year" label="Lakshya Passout Year" value={form.lakshya_passout_year} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                      <FormHelperText>{form.lakshya_status === 'alumni' ? 'Required for Alumni' : 'If applicable'}</FormHelperText>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Skills */}
            <Fade in timeout={850}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Skills</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField name="excel_proficiency" label="Excel Proficiency" value={form.excel_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="powerbi_proficiency" label="PowerBI Proficiency" value={form.powerbi_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="accounting_software_proficiency" label="Accounting Software Proficiency" value={form.accounting_software_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="financial_reporting_proficiency" label="Financial Reporting Proficiency" value={form.financial_reporting_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="tax_proficiency" label="Tax Proficiency" value={form.tax_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="auditing_proficiency" label="Auditing Proficiency" value={form.auditing_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="ifrs_proficiency" label="IFRS Proficiency" value={form.ifrs_proficiency} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PROFICIENCY_OPTIONS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField name="skillsets" label="Skillsets (comma separated)" value={form.skillsets.join(', ')} onChange={handleSkillsets} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField name="other_skillset" label="Other Skillset" value={form.other_skillset} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Work Experience */}
            <Fade in timeout={1000}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Work Experience</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField name="work_experience" label="Work Experience" value={form.work_experience} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        <MenuItem value="Fresher">Fresher</MenuItem>
                        <MenuItem value="Experienced">Experienced</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="job_title" label="Job Title" value={form.job_title} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="company_name" label="Company Name" value={form.company_name} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="work_duration" label="Work Duration (months/years)" value={form.work_duration} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField name="key_responsibilities" label="Key Responsibilities" value={form.key_responsibilities} onChange={handleChange} fullWidth multiline minRows={3} InputLabelProps={{ shrink: true }} />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Preferences */}
            <Fade in timeout={1150}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Preferences</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField name="preferred_job_role" label="Preferred Job Role" value={form.preferred_job_role} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PREFERRED_ROLE_OPTIONS.map((v) => (
                          <MenuItem key={v} value={v}>{v}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="preferred_job_location" label="Preferred Job Location" value={form.preferred_job_location} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {PREFERRED_LOCATION_OPTIONS.map((v) => (
                          <MenuItem key={v} value={v}>{v}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControlLabel control={<Switch checked={form.open_to_relocation} onChange={(_, v) => setForm(p => ({ ...p, open_to_relocation: v }))} />} label="Open to Relocation" />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControlLabel control={<Switch checked={form.consent_to_data_usage} onChange={(_, v) => setForm(p => ({ ...p, consent_to_data_usage: v }))} />} label="Consent to Share Details" />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="reference" label="Reference" value={form.reference} onChange={handleChange} fullWidth select InputLabelProps={{ shrink: true }}>
                        <MenuItem value="">—</MenuItem>
                        {REFERENCE_OPTIONS.map((v) => (
                          <MenuItem key={v} value={v}>{v}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField name="reference_other" label="Reference (Other)" value={form.reference_other} onChange={handleChange} fullWidth InputLabelProps={{ shrink: true }} />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Files */}
            <Fade in timeout={1300}>
              <Card
                elevation={2}
                sx={{
                  mb: 3, borderRadius: 3,
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }
                }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: (t) => `1px solid ${t.palette.divider}` }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Files</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <Tooltip title="Upload/replace your resume" arrow>
                          <Button component="label" variant="contained" disableElevation>
                            {resumeFile ? 'Change Resume' : 'Upload/Replace Resume'}
                            <input type="file" accept=".pdf,.doc,.docx" hidden onChange={handleResume} />
                          </Button>
                        </Tooltip>
                        {form.resume_url ? <MLink href={form.resume_url} target="_blank" rel="noopener noreferrer">View current resume</MLink> : null}
                        {resumeFile ? <Chip label={resumeFile.name} /> : null}
                      </Box>
                    </Grid>

                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <Tooltip title="Upload a certificate (PDF/JPG/PNG/DOC)" arrow>
                          <Button component="label" variant="outlined">
                            {certificateFile ? 'Change Certificate' : 'Upload/Replace Certificate'}
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" hidden onChange={handleCertificate} />
                          </Button>
                        </Tooltip>
                        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                          {certificateLinks.map((c, i) => (
                            <MLink key={i} href={c.url} target="_blank" rel="noopener noreferrer">
                              <Chip label={c.name} clickable />
                            </MLink>
                          ))}
                          {certificateFile ? <Chip key="new-cert" label={certificateFile.name} /> : null}
                        </Stack>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Fade>

            {/* Actions */}
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 1 }}>
              <Button variant="contained" onClick={handleSave} disabled={saving} disableElevation sx={{ fontWeight: 700 }}>
                {saving ? <CircularProgress size={18} sx={{ mr: 1 }} /> : null}
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
              <Button variant="text" onClick={logoutAndExit}>Logout</Button>
              <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                Changes trigger a secure logout.
              </Typography>
            </Box>
          </Box>

          {/* -------- My Jobs -------- */}
          <Box role="tabpanel" hidden={tab !== 1} sx={{ p: { xs: 2, md: 3 } }}>
            <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>My Job Applications</Typography>
              <Chip label={`Unique Code: ${uniqueCode || '—'}`} size="small" />
              <Button variant="outlined" onClick={() => { setTab(1); }} disabled={jobsLoading}>
                {jobsLoading ? 'Refreshing…' : 'Refresh'}
              </Button>
            </Box>

            {jobsError ? <Alert severity="error" sx={{ mb: 2 }}>{jobsError}</Alert> : null}

            <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 2 }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ '& th': { fontWeight: 800 } }}>
                    <TableCell>Job Title</TableCell>
                    <TableCell>Company</TableCell>
                    <TableCell>Applied Date</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {jobsLoading && (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        <CircularProgress size={22} sx={{ mr: 1 }} /> Loading…
                      </TableCell>
                    </TableRow>
                  )}

                  {!jobsLoading && myApplications.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        No applications found for your unique code.
                      </TableCell>
                    </TableRow>
                  )}

                  {myApplications.map((a, idx) => (
                    <TableRow
                      key={a.id}
                      sx={{
                        backgroundColor: (theme) => idx % 2 ? 'action.hover' : 'background.paper',
                        transition: 'background-color 150ms ease',
                        '&:hover': { backgroundColor: 'action.selected' }
                      }}
                    >
                      <TableCell>{a.job_title || '-'}</TableCell>
                      <TableCell>{a.job_company || '-'}</TableCell>
                      <TableCell>{formatDate(a.applied_at)}</TableCell>
                      <TableCell>
                        <Chip label={a.status || 'Applied'} color={getStatusColor(a.status)} size="small" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Paper>
      </Container>

      {/* Thank You Popup */}
      <Dialog open={showThanks} onClose={() => { /* block manual close until auto/logout */ }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Thank you! Your profile has been updated.</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ mb: 2 }}>
            We’ll log you out automatically in <strong>{countdown}</strong> second{countdown === 1 ? '' : 's'}.
          </Typography>

          {changesList.length ? (
            <>
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>Summary of changes</Typography>
              <List dense sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
                {changesList.map((c, idx) => (
                  <React.Fragment key={c.field + idx}>
                    <ListItem alignItems="flex-start">
                      <ListItemText
                        primaryTypographyProps={{ sx: { fontWeight: 600 } }}
                        primary={c.label}
                        secondary={
                          <>
                            <span><strong>From:</strong> {c.from}</span><br />
                            <span><strong>To:</strong> {c.to}</span>
                          </>
                        }
                      />
                    </ListItem>
                    {idx < changesList.length - 1 && <Divider component="li" />}
                  </React.Fragment>
                ))}
              </List>
            </>
          ) : (
            <Alert severity="info">No visible field changes detected.</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={logoutAndExit} variant="contained">Logout now</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
