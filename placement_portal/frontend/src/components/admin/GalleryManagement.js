import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Alert, Switch, FormControlLabel, MenuItem, Grid,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { galleryAPI } from '../../services/api';

const DEFAULT_FORM = {
  program_name: '',
  media_type: 'photo',      // photo | video
  upload_method: 'file',    // file | url
  media_files: [],          // FileList (multiple photos; single video still ok)
  media_url: '',            // for URL mode
  title: '',                // optional label if you want
  description: '',
  is_featured: false,
};

export default function GalleryManagement() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [msg, setMsg] = useState(null);

  useEffect(() => { load(); }, []);
  const load = async () => {
    try {
      const res = await galleryAPI.getAll();
      setItems(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ ...DEFAULT_FORM });
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      program_name: row.program_name || '',
      media_type: row.media_type || 'photo',
      upload_method: row.media_url ? 'url' : 'file',
      media_files: [],                // we don't hydrate files
      media_url: row.media_url || '',
      title: row.title || '',
      description: row.description || '',
      is_featured: !!row.is_featured,
    });
    setDialogOpen(true);
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this gallery item?')) return;
    await galleryAPI.delete(id);
    setMsg({ type: 'success', text: 'Deleted.' });
    load();
  };

  const accept = form.media_type === 'photo' ? 'image/*' : 'video/*';

  const save = async () => {
    setMsg(null);

    // Minimal requirements: program_name + one media source (file(s) or URL)
    const hasFiles = form.upload_method === 'file' && form.media_files && form.media_files.length > 0;
    const hasUrl = form.upload_method === 'url' && form.media_url.trim();
    if (!form.program_name.trim()) {
      setMsg({ type: 'error', text: 'Program Name is required.' });
      return;
    }
    if (!hasFiles && !hasUrl && !editing) {
      setMsg({ type: 'error', text: 'Please upload file(s) or provide a URL.' });
      return;
    }

    try {
      if (editing) {
        // Single update (no multi-file on edit)
        const payload = {
          program_name: form.program_name,
          media_type: form.media_type,
          is_featured: form.is_featured,
          title: form.title,
          description: form.description,
        };
        if (form.upload_method === 'url') {
          payload.media_url = form.media_url || '';
        } else if (hasFiles) {
          // replace with first file if given
          payload.media_file = form.media_files[0];
          payload.media_url = '';
        }
        await galleryAPI.update(editing.id, payload);
        setMsg({ type: 'success', text: 'Updated.' });
      } else {
        // CREATE — allow multiple files for photos (one record each)
        if (hasFiles) {
          const files = Array.from(form.media_files);
          // If media_type is video, still loop (usually one)
          for (const f of files) {
            // eslint-disable-next-line no-await-in-loop
            await galleryAPI.create({
              program_name: form.program_name,
              media_type: form.media_type,
              media_file: f,
              is_featured: form.is_featured,
              title: form.title,
              description: form.description,
            });
          }
        } else if (hasUrl) {
          await galleryAPI.create({
            program_name: form.program_name,
            media_type: form.media_type,
            media_url: form.media_url,
            is_featured: form.is_featured,
            title: form.title,
            description: form.description,
          });
        }
        setMsg({ type: 'success', text: 'Saved.' });
      }
      setDialogOpen(false);
      load();
    } catch (e) {
      const data = e?.response?.data;
      const key = data && typeof data === 'object' ? Object.keys(data)[0] : null;
      const val = key ? (Array.isArray(data[key]) ? data[key][0] : data[key]) : 'Failed to save.';
      setMsg({ type: 'error', text: `${key ? key + ': ' : ''}${val}` });
    }
  };

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3, gap:2 }}>
        <Typography variant="h4">Gallery Management</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>Add Media</Button>
      </Box>

      {msg && <Alert sx={{ mb:2 }} severity={msg.type} onClose={() => setMsg(null)}>{msg.text}</Alert>}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Program</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Title</TableCell>
              <TableCell>Featured</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(items || []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.program_name || '—'}</TableCell>
                <TableCell>{row.media_type}</TableCell>
                <TableCell>{row.title || '—'}</TableCell>
                <TableCell>{row.is_featured ? 'Yes' : 'No'}</TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => openEdit(row)}><EditIcon /></IconButton>
                  <IconButton color="error" onClick={() => remove(row.id)}><DeleteIcon /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {!loading && (!items || items.length === 0) && (
              <TableRow><TableCell colSpan={5} align="center">No media yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editing ? 'Edit Media' : 'Add Media'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Program Name *"
                value={form.program_name}
                onChange={(e) => setForm((p) => ({ ...p, program_name: e.target.value }))}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Media Type"
                select
                value={form.media_type}
                onChange={(e) => setForm((p) => ({ ...p, media_type: e.target.value }))}
                fullWidth
              >
                <MenuItem value="photo">Photo</MenuItem>
                <MenuItem value="video">Video</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Provide Media As"
                select
                value={form.upload_method}
                onChange={(e) => {
                  const next = e.target.value;
                  setForm((p) => ({
                    ...p,
                    upload_method: next,
                    media_url: next === 'file' ? '' : p.media_url,
                    media_files: next === 'url' ? [] : p.media_files,
                  }));
                }}
                fullWidth
              >
                <MenuItem value="file">Upload File{form.media_type === 'photo' ? 's' : ''}</MenuItem>
                <MenuItem value="url">Paste URL</MenuItem>
              </TextField>
            </Grid>

            {form.upload_method === 'file' ? (
              <Grid item xs={12} sm={6}>
                <Button variant="outlined" component="label" fullWidth>
                  {form.media_type === 'photo' ? 'Choose Photo(s)' : 'Choose Video'}
                  <input
                    hidden
                    type="file"
                    accept={accept}
                    multiple={form.media_type === 'photo'}
                    onChange={(e) => setForm((p) => ({ ...p, media_files: e.target.files }))}
                  />
                </Button>
                {form.media_files && form.media_files.length > 0 && (
                  <Typography variant="caption" sx={{ display:'block', mt:0.5 }}>
                    {form.media_files.length} file(s) selected
                  </Typography>
                )}
              </Grid>
            ) : (
              <Grid item xs={12} sm={6}>
                <TextField
                  label={form.media_type === 'photo' ? 'Image URL' : 'Video URL'}
                  value={form.media_url}
                  onChange={(e) => setForm((p) => ({ ...p, media_url: e.target.value }))}
                  fullWidth
                />
              </Grid>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                label="Optional Title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                fullWidth
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Description (optional)"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                multiline rows={3} fullWidth
              />
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={!!form.is_featured}
                    onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                  />
                }
                label="Featured"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={save} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
