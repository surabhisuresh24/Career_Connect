import React from 'react';
import {
  Drawer, Box, Typography, IconButton, Divider, Grid, Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

// small row + section helpers
const Row = ({ label, value }) => (
  <Grid container spacing={1} sx={{ mb: 1 }}>
    <Grid item xs={12} sm={5} md={4}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
    </Grid>
    <Grid item xs={12} sm={7} md={8}>
      <Typography variant="body2">{value ?? '—'}</Typography>
    </Grid>
  </Grid>
);

const Section = ({ title, children }) => (
  <Box sx={{ mb: 3 }}>
    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>{title}</Typography>
    <Box>{children}</Box>
    <Divider sx={{ mt: 2 }} />
  </Box>
);

const formatMoney = (v) => (v ? `₹${Number(v).toLocaleString()}` : '—');
const fmtDT = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

export default function StudentDetailsDrawer({ open, onClose, student }) {
  if (!student) return null;

  const skillsets = Array.isArray(student.skillsets) ? student.skillsets : [];
  const preferredJobLocation = student.preferred_job_location || '—';

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 560, md: 720 } } }}
    >
      {/* header */}
      <Box
        sx={{
          p: 2, position: 'sticky', top: 0, bgcolor: 'background.paper', zIndex: 1, borderBottom: 1, borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">Student Details</Typography>
          <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
        </Box>
      </Box>

      {/* body */}
      <Box sx={{ p: 2 }}>
        <Section title="System">
          <Row label="Unique Code" value={<Chip size="small" label={student.unique_code || '—'} />} />
          <Row label="Created At" value={fmtDT(student.created_at)} />
          <Row label="Updated At" value={fmtDT(student.updated_at)} />
        </Section>

        <Section title="Basic Details">
          <Row label="Full Name" value={student.full_name} />
          <Row label="Email" value={student.email} />
          <Row label="Mobile Number" value={student.mobile_number} />
          <Row label="Alternate Mobile" value={student.alt_contact || '—'} />
          <Row label="Date of Birth" value={student.date_of_birth || '—'} />
          <Row label="Gender" value={student.gender || '—'} />
          <Row label="Resume" value={student.resume ? 'Uploaded' : 'Not uploaded'} />
        </Section>

        <Section title="Educational Background">
          <Row label="Highest Qualification" value={student.highest_qualification} />
          <Row label="Other Qualification" value={student.highest_qualification_other || '—'} />
          <Row label="Year of Graduation" value={student.year_of_graduation || '—'} />
          <Row label="Institution" value={student.institution_name || '—'} />
          <Row label="Other Institution" value={student.institution_name_other || '—'} />
          <Row label="Specialization" value={student.specialization || '—'} />
          <Row label="Other Specialization" value={student.specialization_other || '—'} />
          <Row label="Lakshya Status" value={student.lakshya_status || '—'} />
          <Row label="Additional Certifications" value={student.additional_certifications || '—'} />
        </Section>

        <Section title="Lakshya Details">
          <Row label="Course Name" value={student.course_name || '—'} />
          <Row label="Course Year" value={student.course_year ?? '—'} />
          <Row label="Mode of Study" value={student.mode_of_study || '—'} />
          <Row label="Campus" value={student.lakshya_campus || '—'} />
          <Row label="Other Campus" value={student.other_campus_name || '—'} />
          <Row label="Passout Year" value={student.lakshya_passout_year ?? '—'} />
        </Section>

        <Section title="Skills & Proficiency">
          <Row label="Excel" value={student.excel_proficiency ?? 'Not rated'} />
          <Row label="Power BI" value={student.powerbi_proficiency ?? 'Not rated'} />
          <Row label="Accounting Software" value={student.accounting_software_proficiency ?? 'Not rated'} />
          <Row label="Financial Reporting" value={student.financial_reporting_proficiency ?? 'Not rated'} />
          <Row label="Tax" value={student.tax_proficiency ?? 'Not rated'} />
          <Row label="Auditing" value={student.auditing_proficiency ?? 'Not rated'} />
          <Row label="IFRS" value={student.ifrs_proficiency ?? 'Not rated'} />
          <Row label="Skillsets" value={skillsets.length ? skillsets.join(', ') : '—'} />
          <Row label="Other Skillset" value={student.other_skillset || '—'} />
          <Row label="Certificates" value={student.certificates ? 'Uploaded' : 'Not uploaded'} />
        </Section>

        <Section title="Work Experience">
          <Row label="Experience" value={student.work_experience || '—'} />
          <Row label="Job Title" value={student.job_title || '—'} />
          <Row label="Company" value={student.company_name || '—'} />
          <Row label="Duration (years)" value={student.work_duration ?? '—'} />
          <Row label="Key Responsibilities" value={student.key_responsibilities || '—'} />
          <Row label="Current CTC" value={formatMoney(student.current_ctc)} />
          <Row label="Expected CTC" value={formatMoney(student.expected_ctc)} />
        </Section>

        <Section title="Placement Preferences">
          <Row label="Preferred Job Role" value={student.preferred_job_role || '—'} />
          <Row label="Preferred Job Location" value={preferredJobLocation} />
          <Row label="Open to Relocation" value={student.open_to_relocation ? 'Yes' : 'No'} />
          <Row label="Reference" value={student.reference || '—'} />
          <Row label="Other Reference" value={student.reference_other || '—'} />
          <Row label="Consent to Share Details" value={student.consent_to_data_usage ? 'Agreed' : 'Not agreed'} />
        </Section>
      </Box>
    </Drawer>
  );
}
