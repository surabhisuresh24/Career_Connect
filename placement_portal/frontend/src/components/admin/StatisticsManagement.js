import React, { useState, useEffect } from 'react';
import { Box, Typography, Grid, Card, CardContent, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Alert, Switch, FormControlLabel } from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { statisticsAPI } from '../../services/api';

const StatisticsManagement = () => {
  const [statistics, setStatistics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStat, setEditingStat] = useState(null);
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      const response = await statisticsAPI.getAll();
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingStat(null);
    setFormData({
      label: '',
      value: '',
      icon: '',
      description: '',
      order: 0,
      is_active: true
    });
    setDialogOpen(true);
  };

  const handleEdit = (stat) => {
    setEditingStat(stat);
    setFormData(stat);
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this statistic?')) {
      try {
        await statisticsAPI.delete(id);
        setMessage({ type: 'success', text: 'Statistic deleted successfully!' });
        fetchStatistics();
      } catch (error) {
        setMessage({ type: 'error', text: 'Failed to delete statistic' });
      }
    }
  };

  const handleSave = async () => {
    try {
      if (editingStat) {
        await statisticsAPI.update(editingStat.id, formData);
        setMessage({ type: 'success', text: 'Statistic updated successfully!' });
      } else {
        await statisticsAPI.create(formData);
        setMessage({ type: 'success', text: 'Statistic created successfully!' });
      }
      setDialogOpen(false);
      fetchStatistics();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save statistic' });
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Statistics Management</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
        >
          Add Statistic
        </Button>
      </Box>

      {message.text && (
        <Alert severity={message.type} sx={{ mb: 2 }}>
          {message.text}
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Label</TableCell>
              <TableCell>Value</TableCell>
              <TableCell>Icon</TableCell>
              <TableCell>Order</TableCell>
              <TableCell>Active</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {statistics.map((stat) => (
              <TableRow key={stat.id}>
                <TableCell>{stat.label}</TableCell>
                <TableCell>{stat.value}</TableCell>
                <TableCell>{stat.icon}</TableCell>
                <TableCell>{stat.order}</TableCell>
                <TableCell>{stat.is_active ? 'Yes' : 'No'}</TableCell>
                <TableCell>
                  <IconButton onClick={() => handleEdit(stat)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton onClick={() => handleDelete(stat.id)} color="error">
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingStat ? 'Edit Statistic' : 'Add Statistic'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                name="label"
                label="Label"
                value={formData.label || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="value"
                label="Value"
                value={formData.value || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="icon"
                label="Icon"
                value={formData.icon || ''}
                onChange={handleChange}
                fullWidth
                helperText="e.g., trending, people, business, school"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="order"
                label="Display Order"
                type="number"
                value={formData.order || 0}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                name="description"
                label="Description"
                multiline
                rows={2}
                value={formData.description || ''}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.is_active || false}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                }
                label="Active"
              />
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

export default StatisticsManagement;
