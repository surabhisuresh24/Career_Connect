import React, { useEffect, useState, useMemo } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, Stack
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { announcementsAPI } from '../../services/api';

const DEFAULT_FORM = {
  title: '',
  image: null,   // File
  starts_at: '',
  ends_at: '',
};

export default function AnnouncementsManagement() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await announcementsAPI.getAll();
      setItems(res.data || []);
    } catch {
      setMsg({ type: 'error', text: 'Failed to load announcements.' });
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  const openAdd = () => {
    setEditing(null);
    setForm({ ...DEFAULT_FORM });
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      title: row.title || '',
      image: null, // user can upload a new one
      starts_at: row.starts_at ? row.starts_at.replace('Z', '') : '',
      ends_at: row.ends_at ? row.ends_at.replace('Z', '') : '',
    });
    setDialogOpen(true);
  };

  const buildPayload = () => ({
    title: form.title,
    ...(form.image ? { image: form.image } : {}),
    starts_at: form.starts_at || '',
    ends_at: form.ends_at || '',
  });

  const handleSave = async () => {
    try {
      const payload = buildPayload();
      if (editing) {
        await announcementsAPI.update(editing.id, payload);
        setMsg({ type: 'success', text: 'Announcement updated.' });
      } else {
        await announcementsAPI.create(payload);
        setMsg({ type: 'success', text: 'Announcement created.' });
      }
      setDialogOpen(false);
      await load();
    } catch (e) {
      const data = e?.data;
      if (data && typeof data === 'object') {
        const k = Object.keys(data)[0];
        const v = Array.isArray(data[k]) ? data[k][0] : data[k];
        setMsg({ type: 'error', text: `${k}: ${v}` });
      } else {
        setMsg({ type: 'error', text: 'Failed to save announcement.' });
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await announcementsAPI.delete(id);
      setMsg({ type: 'success', text: 'Announcement deleted.' });
      await load();
    } catch {
      setMsg({ type: 'error', text: 'Failed to delete announcement.' });
    }
  };

  const rows = useMemo(() => Array.isArray(items) ? items : [], [items]);

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2, gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="h4">Announcements</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add Announcement
        </Button>
      </Stack>

      {msg.text && (
        <Alert severity={msg.type || 'info'} sx={{ mb: 2 }} onClose={() => setMsg({ type: '', text: '' })}>
          {msg.text}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>Starts</TableCell>
              <TableCell>Ends</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4}>Loading…</TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={4} align="center">No announcements yet.</TableCell></TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.title}</TableCell>
                  <TableCell>{r.starts_at ? new Date(r.starts_at).toLocaleString() : '—'}</TableCell>
                  <TableCell>{r.ends_at ? new Date(r.ends_at).toLocaleString() : '—'}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => openEdit(r)}><EditIcon /></IconButton>
                    <IconButton color="error" onClick={() => handleDelete(r.id)}><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Announcement' : 'Add Announcement'}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 2, mt: 1 }}>
            <TextField
              label="Title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              fullWidth
            />

            <Button variant="outlined" component="label">
              {form.image ? 'Change Image' : 'Upload Image'}
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setForm((p) => ({ ...p, image: file }));
                }}
              />
            </Button>

            <TextField
              type="datetime-local"
              label="Starts At"
              InputLabelProps={{ shrink: true }}
              value={form.starts_at}
              onChange={(e) => setForm((p) => ({ ...p, starts_at: e.target.value }))}
              fullWidth
            />
            <TextField
              type="datetime-local"
              label="Ends At"
              InputLabelProps={{ shrink: true }}
              value={form.ends_at}
              onChange={(e) => setForm((p) => ({ ...p, ends_at: e.target.value }))}
              fullWidth
            />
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
