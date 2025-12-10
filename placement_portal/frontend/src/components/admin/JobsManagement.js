import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Alert, Link
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { jobAPI } from '../../services/api';

const JobsManagement = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [formData, setFormData] = useState({});
  const [jdFile, setJdFile] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    try {
      const response = await jobAPI.getAll();
      setJobs(response.data || []);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setMessage({ type: 'error', text: 'Failed to load jobs' });
    } finally {
      setLoading(false);
    }
  }

  function openAdd() {
    setEditingJob(null);
    setFormData({
      title: '',
      company: '',
      location: '',
      required_skills: '',
      experience: '',
      apply_link: '',
      last_date: '', // yyyy-mm-dd
    });
    setJdFile(null);
    setDialogOpen(true);
  }

  function openEdit(job) {
    setEditingJob(job);
    setFormData({
      id: job.id,
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      required_skills: job.required_skills || '',
      experience: job.experience || '',
      apply_link: job.apply_link || '',
      last_date: job.last_date || '',
    });
    setJdFile(null);
    setDialogOpen(true);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this job?')) return;
    try {
      await jobAPI.delete(id);
      setMessage({ type: 'success', text: 'Job deleted successfully!' });
      fetchJobs();
    } catch (e) {
      console.error(e);
      setMessage({ type: 'error', text: 'Failed to delete job' });
    }
  }

  async function handleSave() {
    try {
      const payload = { ...formData };
      if (jdFile) payload.jd_file = jdFile;

      if (editingJob) {
        await jobAPI.update(editingJob.id, payload);
        setMessage({ type: 'success', text: 'Job updated successfully!' });
      } else {
        await jobAPI.create(payload);
        setMessage({ type: 'success', text: 'Job created successfully!' });
      }

      setDialogOpen(false);
      fetchJobs();
    } catch (e) {
      console.error(e);
      const detail =
        e?.data && typeof e.data === 'object'
          ? JSON.stringify(e.data)
          : 'Failed to save job';
      setMessage({ type: 'error', text: detail });
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  function handleJdFile(e) {
    const file = e.target.files && e.target.files[0];
    setJdFile(file || null);
  }

  function formatDate(dateString) {
    if (!dateString) return '-';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString();
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Jobs Management</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add Job
        </Button>
      </Box>

      {message.text ? (
        <Alert severity={message.type} sx={{ mb: 2 }}>
          {message.text}
        </Alert>
      ) : null}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Job Title</TableCell>
              <TableCell>Company</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Experience</TableCell>
              <TableCell>Last Date</TableCell>
              <TableCell>Apply Link</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(loading ? [] : jobs).map(job => (
              <TableRow key={job.id}>
                <TableCell>{job.title}</TableCell>
                <TableCell>{job.company}</TableCell>
                <TableCell>{job.location}</TableCell>
                <TableCell>{job.experience || '-'}</TableCell>
                <TableCell>{formatDate(job.last_date)}</TableCell>
                <TableCell>
                  {job.apply_link ? (
                    <Link href={job.apply_link} target="_blank" rel="noopener noreferrer">
                      Open
                    </Link>
                  ) : (
                    <Typography variant="body2" color="text.secondary">—</Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => openEdit(job)} size="small">
                    <EditIcon />
                  </IconButton>
                  <IconButton onClick={() => handleDelete(job.id)} size="small" color="error">
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {!loading && jobs.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  No jobs yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingJob ? 'Edit Job' : 'Add Job'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                name="title"
                label="Job Title"
                value={formData.title || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="company"
                label="Company Name"
                value={formData.company || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="location"
                label="Location"
                value={formData.location || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="experience"
                label="Experience (e.g., 0–2 years)"
                value={formData.experience || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                name="required_skills"
                label="Required Skills / Qualifications"
                value={formData.required_skills || ''}
                onChange={handleChange}
                multiline
                rows={3}
                fullWidth
              />
            </Grid>

            <Grid item xs={12} sm={8}>
              <TextField
                name="apply_link"
                label="Apply Link (URL)"
                value={formData.apply_link || ''}
                onChange={handleChange}
                fullWidth
                placeholder="https://example.com/apply"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                name="last_date"
                label="Last Date to Apply"
                type="date"
                value={formData.last_date || ''}
                onChange={handleChange}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12}>
              <Button component="label" variant="outlined" sx={{ mr: 2 }}>
                {jdFile ? 'Change JD File' : 'Upload JD File'}
                <input type="file" accept=".pdf,.doc,.docx" hidden onChange={handleJdFile} />
              </Button>

              {jdFile ? (
                <Typography variant="body2" component="span">
                  {jdFile.name}
                </Typography>
              ) : (
                editingJob && editingJob.jd_file ? (
                  <Typography variant="body2" component="span">
                    Existing:&nbsp;
                    <Link href={editingJob.jd_file} target="_blank" rel="noopener noreferrer">
                      View JD
                    </Link>
                  </Typography>
                ) : null
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default JobsManagement;
