// src/components/admin/TestimonialsManagement.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Alert, Chip, FormControlLabel, Switch, Avatar,
  MenuItem, Select, InputLabel, FormControl
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { testimonialsAPI } from '../../services/api';

/** Remove leading/trailing straight/smart quotes, stray semicolons, and collapse spaces */
const sanitize = (s = '') =>
  s
    .replace(/^[\s"'“”]+|[\s"'“”;]+$/g, '') // trim quotes/semicolons at both ends
    .replace(/\s+/g, ' ')                    // collapse whitespace
    .trim();

const truncate = (str, n = 120) => {
  const clean = sanitize(str || '');
  return clean.length > n ? clean.slice(0, n) + '…' : clean || '—';
};

export default function TestimonialsManagement() {
  // items: [{ id, media_type, name, designation, company, testimonial, is_active, photo_url, video_url_resolved, photo, video_file }]
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Form state
  const [form, setForm] = useState({
    media_type: 'image',
    name: '',
    designation: '',
    company: '',
    testimonial: '',
    is_active: true,
    photo_url: '', // computed server URL for saved image (display only)
    video_url: '', // external video link (YouTube/Vimeo/direct)
  });

  // Local files + preview
  const [photoFile, setPhotoFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);

  const photoPreview = useMemo(() => {
    if (photoFile) return URL.createObjectURL(photoFile);
    return form.photo_url || '';
  }, [photoFile, form.photo_url]);

  const videoPreview = useMemo(() => {
    if (videoFile) return URL.createObjectURL(videoFile);
    return form.video_url || form.video_url_resolved || '';
  }, [videoFile, form.video_url, form.video_url_resolved]);

  // ---- Fetch ----
  async function fetchTestimonials() {
    try {
      setLoading(true);
      const res = await testimonialsAPI.getAll();
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setItems([]);
      setMessage({ type: 'error', text: 'Failed to load testimonials.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchTestimonials(); }, []);

  // Cleanup object URLs
  useEffect(() => {
    return () => {
      if (photoFile && photoPreview) URL.revokeObjectURL(photoPreview);
      if (videoFile && videoPreview) URL.revokeObjectURL(videoPreview);
    };
  }, [photoFile, photoPreview, videoFile, videoPreview]);

  // ---- Dialog helpers ----
  const openAdd = () => {
    setEditing(null);
    setForm({
      media_type: 'image',
      name: '',
      designation: '',
      company: '',
      testimonial: '',
      is_active: true,
      photo_url: '',
      video_url: '',
    });
    setPhotoFile(null);
    setVideoFile(null);
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      id: row.id,
      media_type: row.media_type || 'image',
      name: row.name || '',
      designation: row.designation || '',
      company: row.company || '',
      testimonial: sanitize(row.testimonial || ''), // sanitize on load for preview/edit
      is_active: Boolean(row.is_active),
      photo_url: row.photo_url || row.photo || '',
      video_url: row.video_url || '',
      video_url_resolved: row.video_url_resolved || '',
    });
    setPhotoFile(null);
    setVideoFile(null);
    setDialogOpen(true);
  };

  // ---- CRUD ----
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this testimonial?')) return;
    try {
      await testimonialsAPI.delete(id);
      setMessage({ type: 'success', text: 'Testimonial deleted successfully!' });
      await fetchTestimonials();
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to delete testimonial.' });
    }
  };

  const handleSave = async () => {
    // Common required fields
    if (!form.name.trim()) return setMessage({ type: 'error', text: 'Please enter a name.' });

    // Validate by media type
    if (form.media_type === 'image') {
      if (!sanitize(form.testimonial)) {
        return setMessage({ type: 'error', text: 'Testimonial text is required for image testimonials.' });
      }
    } else {
      if (!videoFile && !form.video_url.trim()) {
        return setMessage({ type: 'error', text: 'Provide a video file or a video URL.' });
      }
    }

    try {
      const hasFiles = !!(photoFile || videoFile);
      let payload = {
        media_type: form.media_type,
        name: form.name,
        designation: form.designation,
        company: form.company,
        is_active: !!form.is_active,
      };

      if (form.media_type === 'image') {
        payload.testimonial = sanitize(form.testimonial); // sanitize before saving
        if (photoFile) payload.photo = photoFile;
      } else {
        if (videoFile) payload.video_file = videoFile;
        if (form.video_url) payload.video_url = form.video_url.trim();
      }

      if (editing) {
        await testimonialsAPI.update(editing.id, payload);
        setMessage({ type: 'success', text: 'Testimonial updated successfully!' });
      } else {
        await testimonialsAPI.create(payload);
        setMessage({ type: 'success', text: 'Testimonial created successfully!' });
      }

      setDialogOpen(false);
      setEditing(null);
      openAdd(); // reset form
      await fetchTestimonials();
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to save testimonial.' });
    }
  };

  // ---- Handlers ----
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((p) => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
  };

  const handlePhotoFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
  };

  const handleVideoFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setVideoFile(file);
  };

  // ---- Render ----
  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Testimonials Management</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add Testimonial
        </Button>
      </Box>

      {/* Messages */}
      {message.text ? <Alert severity={message.type} sx={{ mb: 2 }}>{message.text}</Alert> : null}

      {/* Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Media</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Designation</TableCell>
              <TableCell>Company</TableCell>
              <TableCell>Text</TableCell>
              <TableCell>Active</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(loading ? [] : items).map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Chip label={row.media_type === 'video' ? 'Video' : 'Image'} size="small" />
                </TableCell>
                <TableCell>
                  {row.media_type === 'image' ? (
                    <Avatar alt={row.name || 'Photo'} src={row.photo_url || row.photo || ''} sx={{ width: 44, height: 44 }} />
                  ) : (
                    <Chip label="🎬" size="small" />
                  )}
                </TableCell>
                <TableCell>{row.name || '—'}</TableCell>
                <TableCell>{row.designation || '—'}</TableCell>
                <TableCell>{row.company || '—'}</TableCell>
                <TableCell>{row.media_type === 'image' ? truncate(row.testimonial) : '—'}</TableCell>
                <TableCell>
                  {row.is_active ? <Chip label="Active" color="success" size="small" /> : <Chip label="Inactive" size="small" />}
                </TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => openEdit(row)} size="small" aria-label="Edit"><EditIcon /></IconButton>
                  <IconButton onClick={() => handleDelete(row.id)} size="small" color="error" aria-label="Delete"><DeleteIcon /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {!loading && items.length === 0 && (
              <TableRow><TableCell colSpan={8} align="center">No testimonials yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editing ? 'Edit Testimonial' : 'Add Testimonial'}</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1, display: 'grid', gap: 2 }}>
            {/* media type */}
            <FormControl fullWidth>
              <InputLabel id="media-type-label">Type</InputLabel>
              <Select
                labelId="media-type-label"
                name="media_type"
                label="Type"
                value={form.media_type}
                onChange={handleChange}
              >
                <MenuItem value="image">Image + Text</MenuItem>
                <MenuItem value="video">Video</MenuItem>
              </Select>
            </FormControl>

            {/* Common identity */}
            <TextField name="name" label="Name" value={form.name} onChange={handleChange} fullWidth />
            <TextField name="designation" label="Designation" value={form.designation} onChange={handleChange} fullWidth />
            <TextField name="company" label="Company" value={form.company} onChange={handleChange} fullWidth />

            {/* Image fields */}
            {form.media_type === 'image' && (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar alt={form.name || 'Preview'} src={photoPreview || ''} sx={{ width: 64, height: 64 }} />
                  <Box>
                    <Button component="label" variant="outlined" sx={{ mr: 2 }}>
                      {photoFile ? 'Change Photo' : 'Upload Photo'}
                      <input type="file" accept="image/*" hidden onChange={handlePhotoFile} />
                    </Button>
                    <Typography variant="caption" color="text.secondary" display="block">
                      JPG/PNG, square image recommended for best circular crop.
                    </Typography>
                  </Box>
                </Box>

                <TextField
                  name="testimonial"
                  label="Testimonial"
                  value={form.testimonial}
                  onChange={handleChange}
                  fullWidth
                  multiline
                  rows={4}
                />
              </>
            )}

            {/* Video fields */}
            {form.media_type === 'video' && (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Button component="label" variant="outlined">
                    {videoFile ? 'Change Video' : 'Upload Video'}
                    <input type="file" accept="video/*" hidden onChange={handleVideoFile} />
                  </Button>
                  <Typography variant="caption" color="text.secondary">
                    Upload a video file OR provide a hosted/YouTube URL below.
                  </Typography>
                </Box>
                <TextField
                  name="video_url"
                  label="Video URL (optional)"
                  value={form.video_url}
                  onChange={handleChange}
                  fullWidth
                  placeholder="https://youtu.be/... or https://your-cdn/video.mp4"
                />

                {/* live video preview */}
                {!!videoPreview && (
                  <Box sx={{ mt: 1 }}>
                    {/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)/i.test(videoPreview) ? (
                      <Box sx={{ position: 'relative', paddingTop: '56.25%' }}>
                        <iframe
                          title="Video preview"
                          src={
                            videoPreview.includes('youtube.com/watch')
                              ? videoPreview.replace('watch?v=', 'embed/')
                              : videoPreview
                          }
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </Box>
                    ) : (
                      <video src={videoPreview} controls style={{ width: '100%', borderRadius: 8 }} />
                    )}
                  </Box>
                )}
              </>
            )}

            <FormControlLabel
              control={<Switch checked={Boolean(form.is_active)} onChange={handleChange} name="is_active" />}
              label="Active"
            />
          </Box>

          {/* Live Preview */}
          <Box sx={{ mt: 4, p: 3, borderRadius: 2, bgcolor: 'grey.50' }}>
            {form.media_type === 'image' ? (
              <>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {sanitize(form.testimonial) || 'Your testimonial preview will appear here.'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar alt={form.name || 'Preview'} src={photoPreview || ''} sx={{ width: 48, height: 48 }} />
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {form.name || 'Name'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {(form.designation || 'Designation')} {form.company ? `@ ${form.company}` : ''}
                    </Typography>
                  </Box>
                </Box>
              </>
            ) : (
              <>
                <Box sx={{ mb: 2 }}>
                  {!!videoPreview ? (
                    /^https?:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)/i.test(videoPreview) ? (
                      <Box sx={{ position: 'relative', paddingTop: '56.25%' }}>
                        <iframe
                          title="Video preview"
                          src={
                            videoPreview.includes('youtube.com/watch')
                              ? videoPreview.replace('watch?v=', 'embed/')
                              : videoPreview
                          }
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </Box>
                    ) : (
                      <video src={videoPreview} controls style={{ width: '100%', borderRadius: 8 }} />
                    )
                  ) : (
                    <Typography variant="body2" color="text.secondary">Video preview will appear here.</Typography>
                  )}
                </Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {form.name || 'Name'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {(form.designation || 'Designation')} {form.company ? `@ ${form.company}` : ''}
                </Typography>
              </>
            )}
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
