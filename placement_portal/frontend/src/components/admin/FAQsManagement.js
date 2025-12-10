// src/components/admin/FAQsManagement.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  IconButton,
  Button,
  List,
  ListItemButton,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Switch,
  FormControlLabel,
  Tooltip,
  Chip,
  CircularProgress,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
} from '@mui/material';

import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';

// ✅ centralized API (adds Authorization header & auto-refresh)
import { faqAPI } from '../../services/api';

const emptySection = {
  name: '',
  description: '',
  order: 0,
  is_active: true,
};

const emptyQuestion = {
  section: null, // required (id)
  question: '',
  answer: '',
  order: 0,
  is_active: true,
};

const FAQsManagement = () => {
  // Sections state
  const [sections, setSections] = useState([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [selectedSectionId, setSelectedSectionId] = useState(null);

  // Questions state
  const [questions, setQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);

  // Dialogs & forms
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [sectionForm, setSectionForm] = useState(emptySection);
  const [editingSectionId, setEditingSectionId] = useState(null);

  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [editingQuestionId, setEditingQuestionId] = useState(null);

  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) || null,
    [sections, selectedSectionId]
  );

  // Load sections on mount
  useEffect(() => {
    loadSections();
  }, []);

  useEffect(() => {
    if (selectedSectionId) {
      loadQuestions(selectedSectionId);
    } else {
      setQuestions([]);
    }
  }, [selectedSectionId]);

  // -------- Loaders --------
  async function loadSections() {
    setSectionsLoading(true);
    try {
      const res = await faqAPI.listSections();
      const data = res.data || [];
      setSections(data);
      // Auto-select first section if none selected
      if (!selectedSectionId && data.length > 0) {
        setSelectedSectionId(data[0].id);
      }
    } catch (e) {
      console.error('Failed to load sections', e);
      alert(e?.data?.detail || 'Failed to load sections');
    } finally {
      setSectionsLoading(false);
    }
  }

  async function loadQuestions(sectionId) {
    if (!sectionId) return;
    setQuestionsLoading(true);
    try {
      const res = await faqAPI.listQuestions({ sectionId });
      setQuestions(res.data || []);
    } catch (e) {
      console.error('Failed to load questions', e);
      alert(e?.data?.detail || 'Failed to load questions');
    } finally {
      setQuestionsLoading(false);
    }
  }

  // -------- Sections CRUD --------
  function openCreateSection() {
    setEditingSectionId(null);
    setSectionForm({ ...emptySection, order: sections.length });
    setSectionDialogOpen(true);
  }

  function openEditSection(section) {
    setEditingSectionId(section.id);
    setSectionForm({
      name: section.name || '',
      description: section.description || '',
      order: section.order ?? 0,
      is_active: !!section.is_active,
    });
    setSectionDialogOpen(true);
  }

  async function saveSection() {
    try {
      if (editingSectionId) {
        await faqAPI.updateSection(editingSectionId, sectionForm);
      } else {
        await faqAPI.createSection(sectionForm);
      }
      setSectionDialogOpen(false);
      await loadSections();
    } catch (e) {
      console.error('Failed to save section', e);
      if (e?.status === 401) {
        alert('Your session expired. Please log in again.');
        window.location.href = '/admin/login';
      } else {
        alert(
          e?.data?.detail ||
            Object.values(e?.data || {})?.[0] ||
            'Failed to save section'
        );
      }
    }
  }

  async function removeSection(section) {
    if (!window.confirm(`Delete section "${section.name}"? This will also hide its questions.`)) return;
    try {
      await faqAPI.deleteSection(section.id);
      if (selectedSectionId === section.id) {
        setSelectedSectionId(null);
      }
      await loadSections();
    } catch (e) {
      console.error('Failed to delete section', e);
      alert(e?.data?.detail || 'Failed to delete section');
    }
  }

  // -------- Questions CRUD --------
  function openCreateQuestion() {
    if (!sections.length) return;

    // Default to the currently selected section if present, otherwise the first section.
    const defaultSectionId = selectedSectionId || sections[0]?.id || null;

    setEditingQuestionId(null);
    setQuestionForm({
      ...emptyQuestion,
      section: defaultSectionId,
      order: questions.length,
    });
    setQuestionDialogOpen(true);
  }

  function openEditQuestion(q) {
    setEditingQuestionId(q.id);
    setQuestionForm({
      section: q.section, // NOTE: should be section id
      question: q.question || '',
      answer: q.answer || '',
      order: q.order ?? 0,
      is_active: !!q.is_active,
    });
    setQuestionDialogOpen(true);
  }

  async function saveQuestion() {
    try {
      if (editingQuestionId) {
        await faqAPI.updateQuestion(editingQuestionId, questionForm);
      } else {
        await faqAPI.createQuestion(questionForm);
      }
      setQuestionDialogOpen(false);

      // If the section changed (e.g., when editing), reload the list for the current selector
      if (selectedSectionId) await loadQuestions(selectedSectionId);
    } catch (e) {
      console.error('Failed to save question', e);
      if (e?.status === 401) {
        alert('Your session expired. Please log in again.');
        window.location.href = '/admin/login';
      } else {
        alert(
          e?.data?.detail ||
            Object.values(e?.data || {})?.[0] ||
            'Failed to save question'
        );
      }
    }
  }

  async function removeQuestion(q) {
    if (!window.confirm(`Delete question "${q.question}"?`)) return;
    try {
      await faqAPI.deleteQuestion(q.id);
      await loadQuestions(selectedSectionId);
    } catch (e) {
      console.error('Failed to delete question', e);
      alert(e?.data?.detail || 'Failed to delete question');
    }
  }

  // -------- Renders --------
  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h5">FAQs</Typography>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Refresh">
            <IconButton onClick={() => loadSections()}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button startIcon={<AddIcon />} variant="contained" onClick={openCreateSection}>
            New Section
          </Button>
          <Button
            startIcon={<AddIcon />}
            variant="outlined"
            onClick={openCreateQuestion}
            disabled={!sections.length}
          >
            New Question
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={2}>
        {/* Sections list */}
        <Grid item xs={12} md={4} lg={3}>
          <Paper variant="outlined" sx={{ p: 1 }}>
            <Typography variant="subtitle1" sx={{ px: 1, pt: 1, pb: 0.5 }}>
              Sections
            </Typography>
            <Divider sx={{ mb: 1 }} />
            {sectionsLoading ? (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <List dense>
                {sections.length === 0 && (
                  <Box sx={{ p: 2, color: 'text.secondary' }}>No sections yet.</Box>
                )}
                {sections.map((s) => (
                  <React.Fragment key={s.id}>
                    <ListItemButton
                      selected={selectedSectionId === s.id}
                      onClick={() => setSelectedSectionId(s.id)}
                    >
                      <ListItemText
                        primary={
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <span>{s.name || '(Untitled Section)'}</span>
                            {!s.is_active && <Chip label="Hidden" size="small" />}
                          </Stack>
                        }
                        secondary={
                          <>
                            {!!s.description && (
                              <span style={{ display: 'inline-block', marginRight: 8 }}>
                                {s.description.length > 60
                                  ? `${s.description.slice(0, 60)}…`
                                  : s.description}
                              </span>
                            )}
                            <span>Order: {s.order ?? 0}</span>
                          </>
                        }
                      />
                      <ListItemSecondaryAction>
                        <Tooltip title="Edit section">
                          <IconButton onClick={() => openEditSection(s)} size="small">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete section">
                          <IconButton onClick={() => removeSection(s)} size="small" sx={{ ml: 0.5 }}>
                            <DeleteIcon fontSize="small" color="error" />
                          </IconButton>
                        </Tooltip>
                      </ListItemSecondaryAction>
                    </ListItemButton>
                    <Divider component="li" />
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>
        </Grid>

        {/* Questions in selected section */}
        <Grid item xs={12} md={8} lg={9}>
          <Paper variant="outlined" sx={{ p: 2, minHeight: 420 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
              <Typography variant="subtitle1">
                {selectedSection ? `Questions — ${selectedSection.name}` : 'Select a section'}
              </Typography>
              <Button
                startIcon={<AddIcon />}
                onClick={openCreateQuestion}
                disabled={!sections.length}
                variant="outlined"
                size="small"
              >
                Add Question
              </Button>
            </Stack>

            {!selectedSectionId ? (
              <Box sx={{ p: 3, color: 'text.secondary' }}>
                Choose a section to view its questions.
              </Box>
            ) : questionsLoading ? (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <CircularProgress size={24} />
              </Box>
            ) : questions.length === 0 ? (
              <Box sx={{ p: 3, color: 'text.secondary' }}>No questions in this section yet.</Box>
            ) : (
              <Box>
                {questions.map((q) => (
                  <Paper
                    key={q.id}
                    variant="outlined"
                    sx={{ p: 2, mb: 1.5, borderColor: q.is_active ? 'divider' : 'warning.light' }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Box sx={{ pr: 2 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {q.question || '(Untitled Question)'}
                          </Typography>
                          {!q.is_active && <Chip label="Hidden" size="small" />}
                          <Chip label={`Order: ${q.order ?? 0}`} size="small" variant="outlined" />
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                          {q.answer || '—'}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1}>
                        <Tooltip title="Edit question">
                          <IconButton onClick={() => openEditQuestion(q)} size="small">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete question">
                          <IconButton onClick={() => removeQuestion(q)} size="small">
                            <DeleteIcon fontSize="small" color="error" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>
                  </Paper>
                ))}
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* ----- Section Dialog ----- */}
      <Dialog
        open={sectionDialogOpen}
        onClose={() => setSectionDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingSectionId ? 'Edit Section' : 'New Section'}</DialogTitle>
        <DialogContent dividers>
          <TextField
            label="Name *"
            value={sectionForm.name}
            onChange={(e) => setSectionForm((f) => ({ ...f, name: e.target.value }))}
            fullWidth
            margin="normal"
          />
          <TextField
            label="Description"
            value={sectionForm.description}
            onChange={(e) => setSectionForm((f) => ({ ...f, description: e.target.value }))}
            fullWidth
            margin="normal"
            multiline
            minRows={2}
          />
          <TextField
            label="Order"
            type="number"
            value={sectionForm.order}
            onChange={(e) => setSectionForm((f) => ({ ...f, order: Number(e.target.value) }))}
            fullWidth
            margin="normal"
            inputProps={{ step: 1 }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={!!sectionForm.is_active}
                onChange={(e) => setSectionForm((f) => ({ ...f, is_active: e.target.checked }))}
              />
            }
            label="Active (visible publicly)"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSectionDialogOpen(false)}>Cancel</Button>
          <Button onClick={saveSection} variant="contained">
            {editingSectionId ? 'Save Changes' : 'Create Section'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ----- Question Dialog ----- */}
      <Dialog
        open={questionDialogOpen}
        onClose={() => setQuestionDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingQuestionId ? 'Edit Question' : 'New Question'}</DialogTitle>
        <DialogContent dividers>
          {/* NEW: Choose section for the question */}
          <FormControl fullWidth margin="normal" required>
            <InputLabel id="faq-section-select-label">Section *</InputLabel>
            <Select
              labelId="faq-section-select-label"
              label="Section *"
              value={questionForm.section ?? ''}
              onChange={(e) =>
                setQuestionForm((f) => ({ ...f, section: e.target.value }))
              }
            >
              {sections.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.name || `Section #${s.id}`}
                </MenuItem>
              ))}
            </Select>
            <FormHelperText>
              Pick the section this question belongs to.
            </FormHelperText>
          </FormControl>

          <TextField
            label="Question *"
            value={questionForm.question}
            onChange={(e) => setQuestionForm((f) => ({ ...f, question: e.target.value }))}
            fullWidth
            margin="normal"
          />
          <TextField
            label="Answer *"
            value={questionForm.answer}
            onChange={(e) => setQuestionForm((f) => ({ ...f, answer: e.target.value }))}
            fullWidth
            margin="normal"
            multiline
            minRows={3}
          />
          <TextField
            label="Order"
            type="number"
            value={questionForm.order}
            onChange={(e) => setQuestionForm((f) => ({ ...f, order: Number(e.target.value) }))}
            fullWidth
            margin="normal"
            inputProps={{ step: 1 }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={!!questionForm.is_active}
                onChange={(e) => setQuestionForm((f) => ({ ...f, is_active: e.target.checked }))}
              />
            }
            label="Active (visible publicly)"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQuestionDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={saveQuestion}
            variant="contained"
            disabled={
              !sections.length ||
              !questionForm.section ||
              !String(questionForm.question || '').trim() ||
              !String(questionForm.answer || '').trim()
            }
          >
            {editingQuestionId ? 'Save Changes' : 'Create Question'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FAQsManagement;
