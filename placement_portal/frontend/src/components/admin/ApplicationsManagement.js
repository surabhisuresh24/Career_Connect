import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  Button,
  IconButton,
  Tooltip,
  Stack,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import { applicationAPI } from '../../services/api';

const ApplicationsManagement = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const response = await applicationAPI.getAll();
      setApplications(response.data || []);
      setErrorText('');
    } catch (error) {
      console.error('Error fetching applications:', error);
      setErrorText('Failed to load applications.');
    } finally {
      setLoading(false);
    }
  };

  const confirmAndDelete = async (id) => {
    const yes = window.confirm('Delete this application? This action cannot be undone.');
    if (!yes) return;

    try {
      await applicationAPI.delete(id);
      setMessage({ type: 'success', text: 'Application deleted.' });
      // refresh list in-place (no full reload needed)
      setApplications((prev) => prev.filter((a) => a.id !== id));
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Failed to delete application.' });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Applied': return 'default';
      case 'Under Review': return 'primary';
      case 'Shortlisted': return 'info';
      case 'Selected': return 'success';
      case 'Rejected': return 'error';
      default: return 'default';
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleDateString();
  };

  // ------- CSV helpers -------
  const csvEscape = (value) => {
    if (value === null || value === undefined) return '';
    const s = String(value);
    // If contains comma, quote or newline, wrap in quotes and escape quotes
    if (/[",\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const downloadCSV = () => {
    const headers = [
      'Student Name',
      'Email',
      'Phone',
      'Unique ID',
      'Job Title',
      'Company',
      'Applied Date',
      'Status',
    ];

    const rows = (applications || []).map((a) => ([
      a.student_name || '',
      a.student_email || '',
      a.student_phone || '',
      a.student_unique_code || '',
      a.job_title || '',
      a.job_company || '',
      formatDate(a.applied_at),
      a.status || 'Applied',
    ]));

    const csv = [
      headers.map(csvEscape).join(','),
      ...rows.map((r) => r.map(csvEscape).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    a.href = url;
    a.download = `applications-${timestamp}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h4">Applications Management</Typography>

        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={downloadCSV}
          disabled={loading || (applications || []).length === 0}
        >
          Download CSV
        </Button>
      </Stack>

      {message.text && (
        <Alert severity={message.type} sx={{ mb: 2 }}>
          {message.text}
        </Alert>
      )}
      {errorText && <Alert severity="error" sx={{ mb: 2 }}>{errorText}</Alert>}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              {/* Student */}
              <TableCell>Student Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Unique ID</TableCell>

              {/* Job */}
              <TableCell>Job Title</TableCell>
              <TableCell>Company</TableCell>

              {/* Meta */}
              <TableCell>Applied Date</TableCell>
              <TableCell>Status</TableCell>

              {/* Actions */}
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {!loading && applications.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  No applications found.
                </TableCell>
              </TableRow>
            )}

            {applications.map((application) => (
              <TableRow key={application.id}>
                {/* Student */}
                <TableCell>{application.student_name || '-'}</TableCell>
                <TableCell>{application.student_email || '-'}</TableCell>
                <TableCell>{application.student_phone || '-'}</TableCell>
                <TableCell>{application.student_unique_code || '-'}</TableCell>

                {/* Job */}
                <TableCell>{application.job_title || '-'}</TableCell>
                <TableCell>{application.job_company || '-'}</TableCell>

                {/* Meta */}
                <TableCell>{formatDate(application.applied_at)}</TableCell>
                <TableCell>
                  <Chip
                    label={application.status || 'Applied'}
                    color={getStatusColor(application.status)}
                    size="small"
                  />
                </TableCell>

                {/* Actions */}
                <TableCell align="right">
                  <Tooltip title="Delete application">
                    <IconButton
                      color="error"
                      onClick={() => confirmAndDelete(application.id)}
                      size="small"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}

            {loading && (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  Loading...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default ApplicationsManagement;
