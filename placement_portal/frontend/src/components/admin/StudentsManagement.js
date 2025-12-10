import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  IconButton,
  Chip,
  Button,
  TextField,
  Tooltip,
  Pagination,
  Stack,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Delete as DeleteIcon,
  Download as DownloadIcon,
  InsertDriveFile as FileIcon,
} from '@mui/icons-material';
import { studentAPI } from '../../services/api';

const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : '');
// NEW: pretty Month Year (e.g., "Aug 2022")
const fmtMonthYear = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short' }) : '';

const yesNo = (v) => (v ? 'Yes' : v === false ? 'No' : '');

const PAGE_SIZE = 100;

/* ---------- CSV (FULL registration fields) ---------- */
const fmtVal = (v) =>
  v === null || v === undefined
    ? ''
    : Array.isArray(v)
    ? v.join(', ')
    : typeof v === 'object'
    ? JSON.stringify(v)
    : String(v);

const CSV_COLUMNS = [
  ['Unique Code', (s) => s.unique_code],
  ['Full Name', (s) => s.full_name],
  ['Email', (s) => s.email],
  ['Mobile Number', (s) => s.mobile_number],
  ['Alternate Contact', (s) => s.alt_contact],
  ['Date of Birth', (s) => s.date_of_birth],
  ['Gender', (s) => s.gender],
  ['Highest Qualification', (s) => s.highest_qualification],
  ['Highest Qualification (Other)', (s) => s.highest_qualification_other],
  ['Year of Graduation', (s) => s.year_of_graduation],
  ['Institution', (s) => s.institution_name],
  ['Institution (Other)', (s) => s.institution_name_other],
  ['Specialization', (s) => s.specialization],
  ['Specialization (Other)', (s) => s.specialization_other],
  ['Lakshya Status', (s) => s.lakshya_status],
  ['Additional Certifications', (s) => s.additional_certifications],
  ['Course Name', (s) => s.course_name],
  // ✅ NEW in CSV
  ['Course Commenced At', (s) => s.course_commenced_at],
  ['Course Year', (s) => s.course_year],
  ['Mode of Study', (s) => s.mode_of_study],
  ['Lakshya Campus', (s) => s.lakshya_campus],
  ['Other Campus Name', (s) => s.other_campus_name],
  ['Lakshya Passout Year', (s) => s.lakshya_passout_year],
  ['Excel Proficiency', (s) => s.excel_proficiency],
  ['PowerBI Proficiency', (s) => s.powerbi_proficiency],
  ['Accounting Software Proficiency', (s) => s.accounting_software_proficiency],
  ['Financial Reporting Proficiency', (s) => s.financial_reporting_proficiency],
  ['Tax Proficiency', (s) => s.tax_proficiency],
  ['Auditing Proficiency', (s) => s.auditing_proficiency],
  ['IFRS Proficiency', (s) => s.ifrs_proficiency],
  ['Skillsets', (s) => (Array.isArray(s.skillsets) ? s.skillsets.join(', ') : s.skillsets)],
  ['Other Skillset', (s) => s.other_skillset],
  ['Work Experience', (s) => s.work_experience],
  ['Job Title', (s) => s.job_title],
  ['Company Name', (s) => s.company_name],
  ['Work Duration (months)', (s) => s.work_duration],
  ['Key Responsibilities', (s) => s.key_responsibilities],
  ['Current CTC', (s) => s.current_ctc],
  ['Expected CTC', (s) => s.expected_ctc],
  ['Preferred Job Role', (s) => s.preferred_job_role],
  ['Preferred Job Location', (s) => s.preferred_job_location],
  ['Open to Relocation', (s) => (s.open_to_relocation ? 'Yes' : 'No')],
  ['Reference', (s) => s.reference],
  ['Reference (Other)', (s) => s.reference_other],
  ['Consent to Data Usage', (s) => (s.consent_to_data_usage ? 'Yes' : 'No')],
  ['Resume URL', (s) => s.resume || ''],
  ['Certificates URL', (s) => s.certificates || ''],
  ['Created At', (s) => fmt(s.created_at)],
  ['Updated At', (s) => fmt(s.updated_at)],
];

const escapeCSV = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const buildCSV = (fullStudents) => {
  const head = CSV_COLUMNS.map(([h]) => h);
  const body = fullStudents.map((s) =>
    CSV_COLUMNS.map(([, get]) => escapeCSV(fmtVal(get(s))))
  );
  return [head, ...body].map((r) => r.join(',')).join('\n');
};
const downloadBlob = (content, filename, type = 'text/csv;charset=utf-8') => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

/* ---------------- Centered Dialog to show FULL student profile ---------------- */
function StudentDetailsDialog({ open, studentId, onClose }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !studentId) return;
    setBusy(true);
    setData(null);
    studentAPI
      .getById(studentId)
      .then((res) => setData(res.data))
      .finally(() => setBusy(false));
  }, [open, studentId]);

  const resumeURL = data?.resume || '';
  const certURL = data?.certificates || '';

  const Item = ({ label, value }) => (
    <Grid item xs={12} sm={6}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1" sx={{ wordBreak: 'break-word' }}>
        {value || '—'}
      </Typography>
    </Grid>
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Student Details</DialogTitle>
      <DialogContent dividers>
        {busy && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        )}

        {!busy && data && (
          <>
            <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }}>
              {resumeURL ? (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<FileIcon />}
                  href={resumeURL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Resume
                </Button>
              ) : null}
              {certURL ? (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<FileIcon />}
                  href={certURL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Certificates
                </Button>
              ) : null}
            </Stack>

            <Grid container spacing={2}>
              {/* Identity */}
              <Item label="Full Name" value={data.full_name} />
              <Item label="Unique Code" value={data.unique_code} />
              <Item label="Email" value={data.email} />
              <Item label="Mobile" value={data.mobile_number} />
              <Item label="Alternate Contact" value={data.alt_contact} />
              <Item label="Date of Birth" value={data.date_of_birth} />
              <Item label="Gender" value={data.gender} />

              <Divider flexItem sx={{ my: 1.5, width: '100%' }} />

              {/* Education */}
              <Item label="Highest Qualification" value={data.highest_qualification} />
              <Item label="Highest Qualification (Other)" value={data.highest_qualification_other} />
              <Item label="Year of Graduation" value={data.year_of_graduation} />
              <Item label="Institution" value={data.institution_name} />
              <Item label="Institution (Other)" value={data.institution_name_other} />
              <Item label="Specialization" value={data.specialization} />
              <Item label="Specialization (Other)" value={data.specialization_other} />
              <Item label="Lakshya Status" value={data.lakshya_status} />
              <Item label="Course Name" value={data.course_name} />
              {/* ✅ NEW display */}
              <Item label="Course Commenced At" value={fmtMonthYear(data.course_commenced_at)} />
              <Item label="Course Year" value={data.course_year} />
              <Item label="Mode of Study" value={data.mode_of_study} />
              <Item label="Lakshya Campus" value={data.lakshya_campus} />
              <Item label="Other Campus Name" value={data.other_campus_name} />
              <Item label="Lakshya Passout Year" value={data.lakshya_passout_year} />
              <Item label="Additional Certifications" value={data.additional_certifications} />

              <Divider flexItem sx={{ my: 1.5, width: '100%' }} />

              {/* Skills */}
              <Item label="Excel Proficiency" value={data.excel_proficiency} />
              <Item label="PowerBI Proficiency" value={data.powerbi_proficiency} />
              <Item
                label="Accounting Software Proficiency"
                value={data.accounting_software_proficiency}
              />
              <Item
                label="Financial Reporting Proficiency"
                value={data.financial_reporting_proficiency}
              />
              <Item label="Tax Proficiency" value={data.tax_proficiency} />
              <Item label="Auditing Proficiency" value={data.auditing_proficiency} />
              <Item label="IFRS Proficiency" value={data.ifrs_proficiency} />
              <Item
                label="Skillsets"
                value={Array.isArray(data.skillsets) ? data.skillsets.join(', ') : data.skillsets}
              />
              <Item label="Other Skillset" value={data.other_skillset} />

              <Divider flexItem sx={{ my: 1.5, width: '100%' }} />

              {/* Work */}
              <Item label="Work Experience" value={data.work_experience} />
              <Item label="Job Title" value={data.job_title} />
              <Item label="Company Name" value={data.company_name} />
              <Item label="Work Duration (months)" value={data.work_duration} />
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">
                  Key Responsibilities
                </Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                  {data.key_responsibilities || '—'}
                </Typography>
              </Grid>
              <Item label="Current CTC" value={data.current_ctc} />
              <Item label="Expected CTC" value={data.expected_ctc} />

              <Divider flexItem sx={{ my: 1.5, width: '100%' }} />

              {/* Preferences */}
              <Item label="Preferred Job Role" value={data.preferred_job_role} />
              <Item label="Preferred Job Location" value={data.preferred_job_location} />
              <Item label="Open to Relocation" value={yesNo(data.open_to_relocation)} />
              <Item label="Reference" value={data.reference} />
              <Item label="Reference (Other)" value={data.reference_other} />
              <Item label="Consent to Data Usage" value={yesNo(data.consent_to_data_usage)} />

              <Divider flexItem sx={{ my: 1.5, width: '100%' }} />

              {/* System */}
              <Item label="Created At" value={fmt(data.created_at)} />
              <Item label="Updated At" value={fmt(data.updated_at)} />
            </Grid>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

/* -------------------- Main: StudentsManagement -------------------- */
export default function StudentsManagement() {
  // Keep the FULL list in memory; filter & paginate client-side
  const [allRows, setAllRows] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // selection + dialog
  const [selected, setSelected] = useState(new Set());
  const [viewId, setViewId] = useState(null);

  // fetch ALL students once (paged at backend) then keep in-memory
  useEffect(() => {
    const fetchAll = async () => {
      let p = 1;
      let all = [];
      // Keep fetching until fewer than PAGE_SIZE are returned
      while (true) {
        const res = await studentAPI
          .getAll({ page: p, page_size: PAGE_SIZE })
          .catch(() => ({ data: [] }));
        const items = res?.data || [];
        if (items.length === 0) break;
        all = all.concat(items);
        if (items.length < PAGE_SIZE) break;
        p += 1;
      }
      setAllRows(all);
    };
    fetchAll();
  }, []);

  // filter across FULL list (name/email/mobile/unique code)
  const filtered = useMemo(() => {
    const q = (search || '').trim().toLowerCase();
    if (!q) return allRows;
    return allRows.filter((s) => {
      const hay = [s.full_name, s.email, s.mobile_number, s.unique_code]
        .map((v) => String(v ?? '').toLowerCase())
        .join(' ');
      return hay.includes(q);
    });
  }, [allRows, search]);

  const count = filtered.length;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const rows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  // reset selection when page/search change
  useEffect(() => {
    setSelected(new Set());
  }, [page, search]);

  // selection helpers
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someChecked = selected.size > 0 && !allChecked;
  const toggleAll = () => {
    if (allChecked) return setSelected(new Set());
    setSelected(new Set(rows.map((r) => r.id)));
  };
  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  /* -------- helpers to fetch FULL details for CSV -------- */
  const fetchFullByIds = async (ids) => {
    const results = await Promise.all(
      ids.map((id) => studentAPI.getById(id).then((r) => r.data).catch(() => null))
    );
    return results.filter(Boolean);
  };

  /* -------- CSV actions (FULL details) -------- */
  // Selected → FULL registration CSV
  const handleDownloadSelectedFull = async () => {
    const ids = rows.filter((r) => selected.has(r.id)).map((r) => r.id);
    if (ids.length === 0) return;
    const full = await fetchFullByIds(ids);
    if (full.length === 0) return;
    downloadBlob(buildCSV(full), `students_selected_full_p${page}.csv`);
  };

  // “Page CSV” (renamed behavior): download FULL details for the *entire filtered set*,
  // i.e., ALL registered students matching the search (not only the first page).
  const handleDownloadAllFilteredFull = async () => {
    const ids = filtered.map((s) => s.id);
    if (ids.length === 0) return;
    const full = await fetchFullByIds(ids);
    if (full.length === 0) return;
    downloadBlob(buildCSV(full), `students_all_filtered_full.csv`);
  };

  const handleDeleteSelected = async () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} student(s)? This cannot be undone.`)) return;
    for (const id of selected) {
      // eslint-disable-next-line no-await-in-loop
      await studentAPI.delete(id).catch(() => {});
    }
    // remove deleted rows from in-memory list
    setAllRows((prev) => prev.filter((r) => !selected.has(r.id)));
    setSelected(new Set());
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Students Management
      </Typography>

      {/* Search + actions */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}
      >
        <TextField
          size="small"
          placeholder="Search name / email / phone / code"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          sx={{ width: 320 }}
        />

        <Box sx={{ flexGrow: 1 }} />

        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          disabled={selected.size === 0}
          onClick={handleDownloadSelectedFull}
        >
          Download Selected (CSV)
        </Button>
        <Button
          variant="outlined"
          color="error"
          disabled={selected.size === 0}
          onClick={handleDeleteSelected}
        >
          Delete Selected
        </Button>
        <Button
          variant="text"
          startIcon={<DownloadIcon />}
          onClick={handleDownloadAllFilteredFull}
        >
          Download Page CSV
        </Button>
      </Stack>

      {/* Table */}
      <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <TableContainer
          sx={{
            width: '100%',
            overflowX: 'auto',
            pb: 1, // room so sticky columns don't sit under scrollbar
          }}
        >
          <Table
            stickyHeader
            size="small"
            sx={{
              minWidth: 1200,
              tableLayout: 'fixed', // keep columns stable for perfect alignment
              '& .MuiTableCell-root': {
                verticalAlign: 'middle',
                whiteSpace: 'nowrap',
              },
            }}
          >
            <TableHead>
              <TableRow>
                {/* Sticky LEFT checkbox header */}
                <TableCell
                  padding="checkbox"
                  sx={{
                    position: 'sticky',
                    left: 0,
                    zIndex: 3,
                    backgroundColor: 'background.paper',
                    width: 64,
                    minWidth: 64,
                    textAlign: 'center',
                  }}
                >
                  <Checkbox
                    indeterminate={someChecked}
                    checked={allChecked}
                    onChange={toggleAll}
                    inputProps={{ 'aria-label': 'select all' }}
                  />
                </TableCell>

                <TableCell sx={{ width: 240, minWidth: 200 }}>Full Name</TableCell>
                <TableCell sx={{ width: 320, minWidth: 260 }}>Email</TableCell>
                <TableCell sx={{ width: 160, minWidth: 140 }}>Unique Code</TableCell>
                <TableCell sx={{ width: 160, minWidth: 140 }}>Mobile</TableCell>
                <TableCell sx={{ width: 200, minWidth: 180 }}>Created At</TableCell>

                {/* Sticky RIGHT Actions header */}
                <TableCell
                  align="right"
                  sx={{
                    position: 'sticky',
                    right: 0,
                    zIndex: 3,
                    backgroundColor: 'background.paper',
                    width: 140,
                    minWidth: 140,
                  }}
                >
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.map((s) => {
                const checked = selected.has(s.id);
                return (
                  <TableRow hover key={s.id}>
                    {/* Sticky LEFT checkbox cell */}
                    <TableCell
                      padding="checkbox"
                      sx={{
                        position: 'sticky',
                        left: 0,
                        zIndex: 2,
                        backgroundColor: 'background.paper',
                        width: 64,
                        minWidth: 64,
                        textAlign: 'center',
                      }}
                    >
                      <Checkbox
                        checked={checked}
                        onChange={() => toggleOne(s.id)}
                      />
                    </TableCell>

                    <TableCell>{s.full_name}</TableCell>
                    <TableCell>{s.email}</TableCell>
                    <TableCell>
                      <Chip size="small" label={s.unique_code} />
                    </TableCell>
                    <TableCell>{s.mobile_number}</TableCell>
                    <TableCell>{fmt(s.created_at)}</TableCell>

                    {/* Sticky RIGHT actions cell */}
                    <TableCell
                      align="right"
                      sx={{
                        position: 'sticky',
                        right: 0,
                        zIndex: 2,
                        backgroundColor: 'background.paper',
                        width: 140,
                        minWidth: 140,
                      }}
                    >
                      <Tooltip title="View">
                        <IconButton
                          size="small"
                          onClick={() => setViewId(s.id)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={async () => {
                            if (window.confirm(`Delete ${s.full_name}?`)) {
                              await studentAPI.delete(s.id).catch(() => {});
                              setAllRows((prev) => prev.filter((r) => r.id !== s.id));
                            }
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No students found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination bar */}
        <Box
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <Pagination
            page={page}
            count={totalPages}
            onChange={(_, p) => setPage(p)}
            color="primary"
            size="small"
            showFirstButton
            showLastButton
          />
        </Box>
      </Paper>

      {/* Center Dialog for full profile */}
      <StudentDetailsDialog
        open={Boolean(viewId)}
        studentId={viewId}
        onClose={() => setViewId(null)}
      />
    </Box>
  );
}
