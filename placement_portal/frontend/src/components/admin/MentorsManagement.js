import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Alert, Switch, FormControlLabel, Avatar, Stack
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { mentorAPI } from '../../services/api';

const h = React.createElement;

const MentorsManagement = () => {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMentor, setEditingMentor] = useState(null);
  const [formData, setFormData] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  async function loadMentors() {
    try {
      const res = await mentorAPI.getAll(); // admin view: expects full fields
      setMentors(res.data || []);
    } catch (e) {
      console.error('Error fetching mentors:', e);
      setMessage({ type: 'error', text: 'Failed to load mentors' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(function () {
    loadMentors();
  }, []);

  function openAdd() {
    setEditingMentor(null);
    setFormData({
      name: '',
      company: '',
      designation: '',
      order: 0,
      is_active: true
    });
    setPhotoFile(null);
    setPreviewUrl('');
    setDialogOpen(true);
  }

  function openEdit(m) {
    const { id, name, company, designation, order, is_active, photo } = m;
    setEditingMentor({ id });
    setFormData({
      name: name || '',
      company: company || '',
      designation: designation || '',
      order: Number.isFinite(order) ? order : 0,
      is_active: !!is_active
    });
    setPhotoFile(null);
    setPreviewUrl(photo || '');
    setDialogOpen(true);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData(function (prev) {
      return { ...prev, [name]: name === 'order' ? Number(value) : value };
    });
  }

  function handlePhotoChange(e) {
    const file = e.target.files && e.target.files[0];
    setPhotoFile(file || null);
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl('');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this mentor permanently?')) return;
    try {
      await mentorAPI.delete(id);
      setMessage({ type: 'success', text: 'Mentor deleted successfully!' });
      await loadMentors();
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to delete mentor' });
    }
  }

  async function handleToggleActive(m, newValue) {
    try {
      // Use FormData so it works with your existing multipart update endpoint.
      const fd = new FormData();
      fd.append('is_active', newValue ? 'true' : 'false');
      await mentorAPI.update(m.id, fd);

      // Update UI optimistically
      setMentors(prev => prev.map(x => x.id === m.id ? { ...x, is_active: newValue } : x));
      setMessage({ type: 'success', text: `Mentor ${newValue ? 'activated' : 'deactivated'} successfully!` });
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to update active status' });
    }
  }

  async function handleSave() {
    try {
      // Build multipart form
      const fd = new FormData();
      fd.append('name', formData.name || '');
      fd.append('company', formData.company || '');
      fd.append('designation', formData.designation || '');
      fd.append('order', String(formData.order ?? 0));
      fd.append('is_active', formData.is_active ? 'true' : 'false');
      if (photoFile) {
        fd.append('photo', photoFile);
      }

      if (editingMentor) {
        await mentorAPI.update(editingMentor.id, fd); // multipart
        setMessage({ type: 'success', text: 'Mentor updated successfully!' });
      } else {
        await mentorAPI.create(fd); // multipart
        setMessage({ type: 'success', text: 'Mentor created successfully!' });
      }

      setDialogOpen(false);
      await loadMentors();
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to save mentor' });
    }
  }

  const tableRows = (!loading ? mentors : []).map(function (m) {
    return h(
      TableRow,
      { key: m.id },
      h(TableCell, null, m.name),
      h(TableCell, null, m.company || '-'),
      h(TableCell, null, m.designation),
      h(TableCell, null, m.order),
      h(
        TableCell,
        null,
        h(FormControlLabel, {
          control: h(Switch, {
            checked: !!m.is_active,
            onChange: function (e) { handleToggleActive(m, e.target.checked); }
          }),
          label: m.is_active ? 'Active' : 'Inactive'
        })
      ),
      h(
        TableCell,
        { align: 'right' },
        h(
          IconButton,
          { onClick: function () { openEdit(m); }, size: 'small' },
          h(EditIcon)
        ),
        h(
          IconButton,
          {
            onClick: function () { handleDelete(m.id); },
            color: 'error',
            size: 'small'
          },
          h(DeleteIcon)
        )
      )
    );
  });

  const dialog = h(
    Dialog,
    { open: dialogOpen, onClose: function () { setDialogOpen(false); }, maxWidth: 'sm', fullWidth: true },
    h(DialogTitle, null, editingMentor ? 'Edit Mentor' : 'Add Mentor'),
    h(
      DialogContent,
      null,
      h(
        Grid,
        { container: true, spacing: 2, sx: { mt: 1 } },
        h(
          Grid,
          { item: true, xs: 12, sm: 8 },
          h(TextField, {
            name: 'name',
            label: 'Name',
            value: formData.name || '',
            onChange: handleChange,
            fullWidth: true
          })
        ),
        h(
          Grid,
          { item: true, xs: 12, sm: 4 },
          h(TextField, {
            name: 'order',
            label: 'Display Order',
            type: 'number',
            value: formData.order ?? 0,
            onChange: handleChange,
            fullWidth: true
          })
        ),
        h(
          Grid,
          { item: true, xs: 12, sm: 6 },
          h(TextField, {
            name: 'company',
            label: 'Company',
            value: formData.company || '',
            onChange: handleChange,
            fullWidth: true
          })
        ),
        h(
          Grid,
          { item: true, xs: 12, sm: 6 },
          h(TextField, {
            name: 'designation',
            label: 'Designation',
            value: formData.designation || '',
            onChange: handleChange,
            fullWidth: true
          })
        ),
        h(
          Grid,
          { item: true, xs: 12 },
          h(
            Stack,
            { direction: 'row', spacing: 2, alignItems: 'center' },
            previewUrl
              ? h(Avatar, { src: previewUrl, alt: formData.name || 'Photo', sx: { width: 64, height: 64 } })
              : h(Avatar, { sx: { width: 64, height: 64 } }, (formData.name || '?').charAt(0)),
            h('label', { htmlFor: 'mentor-photo-input' },
              h(Button, { variant: 'outlined', component: 'span' }, 'Upload Photo')
            ),
            h('input', {
              id: 'mentor-photo-input',
              type: 'file',
              accept: 'image/*',
              style: { display: 'none' },
              onChange: handlePhotoChange
            }),
            h(FormControlLabel, {
              control: h(Switch, {
                checked: !!formData.is_active,
                onChange: function (e) {
                  setFormData(function (p) { return { ...p, is_active: e.target.checked }; });
                }
              }),
              label: 'Active'
            })
          )
        )
      )
    ),
    h(
      DialogActions,
      null,
      h(Button, { onClick: function () { setDialogOpen(false); } }, 'Cancel'),
      h(Button, { onClick: handleSave, variant: 'contained' }, 'Save')
    )
  );

  return h(
    Box,
    null,
    h(
      Box,
      { sx: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 } },
      h(Typography, { variant: 'h4' }, 'Mentors Management'),
      h(
        Button,
        { variant: 'contained', startIcon: h(AddIcon), onClick: openAdd },
        'Add Mentor'
      )
    ),
    message.text ? h(Alert, { severity: message.type, sx: { mb: 2 } }, message.text) : null,
    h(
      TableContainer,
      { component: Paper },
      h(
        Table,
        null,
        h(
          TableHead,
          null,
          h(
            TableRow,
            null,
            h(TableCell, null, 'Name'),
            h(TableCell, null, 'Company'),
            h(TableCell, null, 'Designation'),
            h(TableCell, null, 'Order'),
            h(TableCell, null, 'Active'),
            h(TableCell, { align: 'right' }, 'Actions')
          )
        ),
        h(TableBody, null, tableRows)
      )
    ),
    dialog
  );
};

export default MentorsManagement;
