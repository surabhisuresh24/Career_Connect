// src/pages/admin/ContactManagement.jsx
import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Alert, Switch, FormControlLabel, CircularProgress
} from '@mui/material';
  import { Edit as EditIcon, Delete as DeleteIcon, MarkEmailRead as ReadIcon } from '@mui/icons-material';
import { contactAPI } from '../../services/api';
import Button from '@mui/material/Button';

const ContactManagement = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const response = await contactAPI.getAll();
      setContacts(response.data);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      setMessage({ type: 'error', text: 'Failed to load contact messages' });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (contact) => {
    setEditingContact(contact);
    setFormData(contact);
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this contact message?')) {
      try {
        await contactAPI.delete(id);
        setMessage({ type: 'success', text: 'Deleted successfully' });
        fetchContacts();
      } catch {
        setMessage({ type: 'error', text: 'Delete failed' });
      }
    }
  };

  const handleSave = async () => {
    try {
      await contactAPI.update(editingContact.id, formData);
      setMessage({ type: 'success', text: 'Updated successfully' });
      setDialogOpen(false);
      fetchContacts();
    } catch {
      setMessage({ type: 'error', text: 'Update failed' });
    }
  };

  const handleChange = (e) => {
    setFormData((s) => ({ ...s, [e.target.name]: e.target.value }));
  };

  const markReadQuick = async (id) => {
    try {
      await contactAPI.markRead(id);
      setMessage({ type: 'success', text: 'Marked as read' });
      fetchContacts();
    } catch {
      setMessage({ type: 'error', text: 'Failed to mark as read' });
    }
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Contact Messages Management
      </Typography>

      {message.text && <Alert severity={message.type} sx={{ mb: 2 }}>{message.text}</Alert>}

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Subject</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell>Read</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {contacts.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.email}</TableCell>
                  <TableCell>{c.subject}</TableCell>
                  <TableCell>{formatDate(c.submitted_at)}</TableCell>
                  <TableCell>{c.is_read ? 'Yes' : 'No'}</TableCell>
                  <TableCell align="right">
                    <IconButton title="Mark as read" onClick={() => markReadQuick(c.id)}>
                      <ReadIcon />
                    </IconButton>
                    <IconButton title="View / Edit" onClick={() => handleEdit(c)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton title="Delete" color="error" onClick={() => handleDelete(c.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {contacts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">No messages yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* View/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>View Contact Message</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <TextField name="name" label="Name" value={formData.name || ''} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
            <TextField name="email" label="Email" value={formData.email || ''} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
            <TextField name="subject" label="Subject" value={formData.subject || ''} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
            <TextField name="message" label="Message" multiline rows={6} value={formData.message || ''} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
            <FormControlLabel
              control={<Switch checked={Boolean(formData.is_read)} onChange={(e) => setFormData((s) => ({ ...s, is_read: e.target.checked }))} />}
              label="Mark as Read"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
          <Button variant="contained" onClick={handleSave}>Save Changes</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ContactManagement;
