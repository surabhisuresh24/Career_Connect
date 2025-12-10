// Preview.js
import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Divider,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Fade,
  Stack,
} from '@mui/material';
import { useFormContext } from 'react-hook-form';
import api from '../../services/api';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VerifiedIcon from '@mui/icons-material/Verified';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';

/**
 * Turn any Axios/DRF error payload into an array of human-friendly lines.
 * Handles:
 *  - { message } / { error } / { detail }
 *  - DRF field errors: { field: ["msg1", "msg2"], non_field_errors: [...] }
 *  - Nested objects / arrays
 *  - Raw string bodies
 */
const extractErrorMessages = (err) => {
  const d = err?.response?.data;

  // Network or CORS or server unreachable
  if (!err?.response) {
    return [err?.message || 'Network error. Please check your connection.'];
  }

  if (!d) return ['Registration failed. Please try again.'];
  if (typeof d === 'string') return [d];
  if (Array.isArray(d)) return d.map(String);

  const msgs = [];

  // common top-level keys
  if (d.message) msgs.push(String(d.message));
  if (d.error) msgs.push(String(d.error));
  if (d.detail) msgs.push(String(d.detail));

  const pushValue = (key, val) => {
    if (val == null) return;
    if (Array.isArray(val)) {
      val.forEach((v) => pushValue(key, v));
    } else if (typeof val === 'object') {
      // nested object: flatten
      Object.entries(val).forEach(([k, v]) => pushValue(k, v));
    } else {
      // string/number/bool
      const label = key && key !== 'non_field_errors' ? `${key}: ` : '';
      msgs.push(`${label}${String(val)}`);
    }
  };

  // include everything else (handles DRF serializer error bags)
  Object.entries(d).forEach(([k, v]) => {
    if (['message', 'error', 'detail'].includes(k)) return;
    pushValue(k, v);
  });

  // last resort
  return msgs.length ? msgs : ['Registration failed. Please try again.'];
};

const Preview = ({ onBackHideChange }) => {
  const { getValues } = useFormContext();
  const values = getValues();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationResult, setRegistrationResult] = useState(null);
  const [errorsList, setErrorsList] = useState(null);

  const formatSkillsets = (skillsets) =>
    !skillsets || skillsets.length === 0 ? 'None selected' : skillsets.join(', ');
  const formatProficiency = (v) => (!v ? 'Not rated' : `${v}/5`);
  const formatFileUpload = (fileish) => {
    if (!fileish) return 'Not uploaded';
    const f = (fileish instanceof FileList || Array.isArray(fileish)) ? fileish[0] : fileish;
    if (f && typeof f === 'object' && 'name' in f) return f.name || 'Uploaded';
    return 'Uploaded';
  };

  // Ensure Back is visible when entering Preview
  useEffect(() => {
    if (typeof onBackHideChange === 'function') onBackHideChange(false);
  }, [onBackHideChange]);

  const handleSubmitRegistration = async () => {
    setIsSubmitting(true);
    setErrorsList(null);

    try {
      const formData = new FormData();

      Object.keys(values).forEach((key) => {
        const val = values[key];
        if (val === null || val === undefined || val === '') return;

        if (key === 'resume' || key === 'certificates') {
          const file = (val instanceof FileList || Array.isArray(val)) ? val[0] : val;
          if (file instanceof File) formData.append(key, file);
          return;
        }

        if (key === 'skillsets' && Array.isArray(val)) {
          formData.append(key, JSON.stringify(val));
          return;
        }

        if (key === 'consent_to_data_usage') {
          formData.append(key, val ? 'true' : 'false');
          return;
        }

        formData.append(key, val);
      });

      const response = await api.post('/students/register/', formData);
      setRegistrationResult(response.data);

      // HIDE parent's Back button AFTER success
      if (typeof onBackHideChange === 'function') onBackHideChange(true);
    } catch (err) {
      setErrorsList(extractErrorMessages(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------- SUCCESS SCREEN ----------
  if (registrationResult) {
    return (
      <Fade in timeout={400}>
        <Box
          sx={{
            p: { xs: 1.5, sm: 2.5 },      // mobile padding tightened
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Paper
            elevation={3}
            sx={{
              p: { xs: 3, sm: 5 },        // responsive padding
              textAlign: 'center',
              borderRadius: 3,
              background: 'linear-gradient(180deg, rgba(76,175,80,0.12), rgba(255,255,255,0.6))',
              backdropFilter: 'blur(2px)',
              width: '100%',
              maxWidth: 520,              // center card and constrain width on mobile
            }}
          >
            <Typography
              variant="h4"
              color="success.main"
              gutterBottom
              sx={{ fontWeight: 800, fontSize: { xs: 22, sm: 30 }, lineHeight: 1.2 }}
            >
              🎉 Registration Successful!
            </Typography>

            <Box
              sx={{
                mt: { xs: 2, sm: 3 },
                p: { xs: 2, sm: 3 },
                bgcolor: 'background.paper',
                borderRadius: 3,
                border: '1px dashed',
                borderColor: 'success.main',
              }}
            >
              <Typography variant="h6" gutterBottom sx={{ fontSize: { xs: 15, sm: 18 } }}>
                Your Unique Registration Code
              </Typography>
              <Typography
                variant="h3"
                sx={{
                  fontFamily: 'monospace',
                  fontWeight: 'bold',
                  color: 'primary.main',
                  letterSpacing: 2,
                  bgcolor: 'grey.100',
                  p: { xs: 1.25, sm: 2 },
                  borderRadius: 2,
                  fontSize: { xs: 28, sm: 40 },  // shrink on mobile to avoid overflow
                  wordBreak: 'break-word',
                }}
              >
                {registrationResult.unique_code}
              </Typography>
              <Chip
                icon={<VerifiedIcon />}
                label="Save this for job applications"
                color="success"
                variant="outlined"
                sx={{ mt: { xs: 1.5, sm: 2 }, fontSize: { xs: 12, sm: 14 }, px: { xs: 0.75, sm: 1.25 } }}
              />
            </Box>

            <Typography
              variant="body1"
              sx={{
                mt: { xs: 2, sm: 3 },
                fontSize: { xs: 13, sm: 16 },
              }}
            >
              <strong>Important:</strong> Please save this code safely. You'll need it to apply for jobs.
            </Typography>
          </Paper>

          {/* Action buttons below the card */}
        </Box>
      </Fade>
    );
  }

  // ---------- PREVIEW ----------
  return (
    <Fade in timeout={400}>
      <Box sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: { xs: 1.5, sm: 2 } }}>
          <VisibilityIcon color="primary" />
          <Typography variant="h6" gutterBottom sx={{ m: 0, fontWeight: 700, fontSize: { xs: 18, sm: 22 } }}>
            Review Your Information
          </Typography>
        </Box>

        {errorsList && (
          <Alert severity="error" sx={{ mb: { xs: 1.5, sm: 2 } }}>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {errorsList.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </Alert>
        )}

        <Paper elevation={2} sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          {/* Personal Details */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <CheckCircleIcon color="primary" />
            <Typography variant="h6" color="primary" gutterBottom sx={{ m: 0, fontSize: { xs: 16, sm: 18 } }}>
              Basic Details
            </Typography>
          </Stack>
          <Box sx={{ mb: 2, '& p': { fontSize: { xs: 13, sm: 14 } } }}>
            <Typography><strong>Resume:</strong> {formatFileUpload(values.resume)}</Typography>
            <Typography><strong>Full Name:</strong> {values.full_name || 'Not provided'}</Typography>
            <Typography><strong>Email:</strong> {values.email || 'Not provided'}</Typography>
            <Typography><strong>Mobile Number:</strong> {values.mobile_number || 'Not provided'}</Typography>
            <Typography><strong>Alternate Mobile Number:</strong> {values.alt_contact || 'Not provided'}</Typography>
            <Typography><strong>Date of Birth:</strong> {values.date_of_birth || 'Not provided'}</Typography>
            <Typography><strong>Gender:</strong> {values.gender || 'Not provided'}</Typography>
          </Box>

          <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

          {/* Education */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <CheckCircleIcon color="primary" />
            <Typography variant="h6" color="primary" gutterBottom sx={{ m: 0, fontSize: { xs: 16, sm: 18 } }}>
              Educational Background
            </Typography>
          </Stack>
          <Box sx={{ mb: 2, '& p': { fontSize: { xs: 13, sm: 14 } } }}>
            <Typography><strong>Highest Qualification:</strong> {values.highest_qualification || 'Not provided'}</Typography>
            {values.highest_qualification === 'Other' && values.highest_qualification_other && (
              <Typography><strong>Other Qualification:</strong> {values.highest_qualification_other}</Typography>
            )}
            <Typography><strong>Year of Graduation:</strong> {values.year_of_graduation || 'Not provided'}</Typography>
            <Typography><strong>Institution Name:</strong> {values.institution_name || 'Not provided'}</Typography>
            {values.institution_name === 'Others' && values.institution_name_other && (
              <Typography><strong>Other Institution:</strong> {values.institution_name_other}</Typography>
            )}
            <Typography><strong>Specialization:</strong> {values.specialization || 'Not provided'}</Typography>
            {(values.specialization === 'Other' || values.specialization === 'Others') && values.specialization_other && (
              <Typography><strong>Other Specialization:</strong> {values.specialization_other}</Typography>
            )}
            <Typography><strong>Lakshya Status:</strong> {values.lakshya_status || 'Not provided'}</Typography>

            {values.lakshya_status && values.lakshya_status !== 'Other' && (
              <>
                <Typography><strong>Course Name:</strong> {values.course_name || 'Not provided'}</Typography>
                <Typography><strong>Course Commencement:</strong> {values.course_commencement || 'Not provided'}</Typography>
                <Typography><strong>Mode of Study:</strong> {values.mode_of_study || 'Not provided'}</Typography>
                {values.mode_of_study === 'Offline' && values.lakshya_campus && (
                  <Typography><strong>Campus:</strong> {values.lakshya_campus}</Typography>
                )}
                {values.lakshya_status === 'Studied at Lakshya' && values.lakshya_passout_year && (
                  <Typography><strong>Passout Year:</strong> {values.lakshya_passout_year}</Typography>
                )}
              </>
            )}

            <Typography><strong>Additional Certifications:</strong> {values.additional_certifications || 'None'}</Typography>
          </Box>

          <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

          {/* Skills */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <CheckCircleIcon color="primary" />
            <Typography variant="h6" color="primary" gutterBottom sx={{ m: 0, fontSize: { xs: 16, sm: 18 } }}>
              Skillset & Interest Areas
            </Typography>
          </Stack>
          <Box sx={{ mb: 2, '& p': { fontSize: { xs: 13, sm: 14 } } }}>
            <Typography><strong>Excel Proficiency:</strong> {formatProficiency(values.excel_proficiency)}</Typography>
            <Typography><strong>Power BI Proficiency:</strong> {formatProficiency(values.powerbi_proficiency)}</Typography>
            <Typography><strong>Accounting Software Proficiency:</strong> {formatProficiency(values.accounting_software_proficiency)}</Typography>
            <Typography><strong>Financial Reporting Proficiency:</strong> {formatProficiency(values.financial_reporting_proficiency)}</Typography>
            <Typography><strong>Tax Proficiency:</strong> {formatProficiency(values.tax_proficiency)}</Typography>
            <Typography><strong>Auditing Proficiency:</strong> {formatProficiency(values.auditing_proficiency)}</Typography>
            <Typography><strong>IFRS Proficiency:</strong> {formatProficiency(values.ifrs_proficiency)}</Typography>
            <Divider sx={{ my: 1 }} />
            <Typography><strong>Primary Skillsets:</strong> {formatSkillsets(values.skillsets)}</Typography>
            {values.other_skillset && (
              <Typography><strong>Other Skillset:</strong> {values.other_skillset}</Typography>
            )}
          </Box>

          <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

          {/* Work Experience */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <CheckCircleIcon color="primary" />
            <Typography variant="h6" color="primary" gutterBottom sx={{ m: 0, fontSize: { xs: 16, sm: 18 } }}>
              Work Experience
            </Typography>
          </Stack>
          <Box sx={{ mb: 2, '& p': { fontSize: { xs: 13, sm: 14 } } }}>
            <Typography><strong>Work Experience:</strong> {values.work_experience || 'Not provided'}</Typography>
            {values.work_experience && values.work_experience !== 'Fresher' && (
              <>
                <Typography><strong>Job Title:</strong> {values.job_title || 'Not provided'}</Typography>
                <Typography><strong>Company Name:</strong> {values.company_name || 'Not provided'}</Typography>
                <Typography><strong>Work Duration:</strong> {values.work_duration || 'Not provided'} years</Typography>
                <Typography><strong>Key Responsibilities:</strong> {values.key_responsibilities || 'Not provided'}</Typography>
                <Typography><strong>Current CTC:</strong> {values.current_ctc ? `₹${values.current_ctc} LPA` : 'Not provided'}</Typography>
                <Typography><strong>Expected CTC:</strong> {values.expected_ctc ? `₹${values.expected_ctc} LPA` : 'Not provided'}</Typography>
              </>
            )}
          </Box>

          <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

          {/* Certificates */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <CheckCircleIcon color="primary" />
            <Typography variant="h6" color="primary" gutterBottom sx={{ m: 0, fontSize: { xs: 16, sm: 18 } }}>
              Certificate Upload
            </Typography>
          </Stack>
          <Box sx={{ mb: 2, '& p': { fontSize: { xs: 13, sm: 14 } } }}>
            <Typography><strong>Certificates:</strong> {values.certificates ? 'Uploaded' : 'Not uploaded'}</Typography>
          </Box>

          <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

          {/* Preferences */}
          <Stack direction="row" alignItems="center" spacing={1}>
            <CheckCircleIcon color="primary" />
            <Typography variant="h6" color="primary" gutterBottom sx={{ m: 0, fontSize: { xs: 16, sm: 18 } }}>
              Placement Preferences
            </Typography>
          </Stack>
          <Box sx={{ mb: 2, '& p': { fontSize: { xs: 13, sm: 14 } } }}>
            <Typography><strong>Preferred Job Role:</strong> {values.preferred_job_role || 'Not specified'}</Typography>
            <Typography><strong>Preferred Job Location:</strong> {values.preferred_job_location || 'Not provided'}</Typography>
            <Typography><strong>Open to Relocation:</strong> {values.open_to_relocation || 'Not specified'}</Typography>
            <Typography><strong>How did you hear about us:</strong> {values.reference || 'Not provided'}</Typography>
            {values.reference === 'Other' && values.reference_other && (
              <Typography><strong>Other Reference:</strong> {values.reference_other}</Typography>
            )}
            <Divider sx={{ my: 1 }} />
            <Typography><strong>Consent:</strong> {values.consent_to_data_usage ? 'Agreed to share details with recruiters' : 'Not agreed'}</Typography>
          </Box>
        </Paper>

        {/* Single action on Preview */}
        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Button
            variant="contained"
            size="large"
            onClick={handleSubmitRegistration}
            disabled={isSubmitting}
            sx={{
              px: { xs: 3, sm: 4 },
              py: { xs: 1, sm: 1.5 },
              fontSize: { xs: '1rem', sm: '1.1rem' },
              fontWeight: 'bold',
              borderRadius: 3,
              width: { xs: '100%', sm: 'auto' },  // full-width button on mobile
            }}
            endIcon={!isSubmitting ? <VerifiedIcon /> : null}
          >
            {isSubmitting ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Submitting Registration...
              </>
            ) : (
              'Complete Registration'
            )}
          </Button>
        </Box>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 2, textAlign: 'center', fontSize: { xs: 12, sm: 14 } }}
        >
          Please review all information carefully. Once submitted, you will receive a unique registration code.
        </Typography>
      </Box>
    </Fade>
  );
};

export default Preview;
