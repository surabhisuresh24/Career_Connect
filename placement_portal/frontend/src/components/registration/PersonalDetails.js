// PersonalDetails.js
import React, { useRef, useState } from 'react';
import {
  Box,
  TextField,
  Typography,
  FormControlLabel,
  RadioGroup,
  Radio,
  CircularProgress,
  Alert,
  FormControl,
  FormLabel,
  Button,
  InputAdornment,
  Paper,
  Tooltip,
  Divider,
  Chip,
  Fade,
} from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import {
  Person as PersonIcon,
  Email as EmailIcon,
  PhoneIphone as PhoneIphoneIcon,
  CalendarMonth as CalendarMonthIcon,
  UploadFile as UploadFileIcon,
  Wc as WcIcon,
  Shield as ShieldIcon,
} from '@mui/icons-material';
import { publicAPI } from '../../services/api';

const EMAIL_RE = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

const PersonalDetails = () => {
  const {
    register,
    control,
    formState: { errors },
    setValue,
    watch,
  } = useFormContext();

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState(null);
  const [resumeName, setResumeName] = useState('');

  // tiny spinners while uniqueness check in-flight
  const [checking, setChecking] = useState({ email: false, mobile: false });
  const latestCheckIdRef = useRef(0);

  const shrinkIfFilled = (name) => ({ shrink: Boolean(watch(name)) });

  // age rule
  const today = new Date();
  const cutoff = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
  const cutoffISO = cutoff.toISOString().slice(0, 10);

  // ---- race-proof async runner for field validators
  const runLatest = async (fn, key /* 'email' | 'mobile' */) => {
    const id = ++latestCheckIdRef.current;
    setChecking((s) => ({ ...s, [key]: true }));
    try {
      const result = await fn();
      if (id === latestCheckIdRef.current) return result;
      return undefined;
    } finally {
      if (id === latestCheckIdRef.current) {
        setChecking((s) => ({ ...s, [key]: false }));
      }
    }
  };

  // ---- resume upload / parse
  const handleResumeUpload = async (event, onChangeFromRHF) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowedTypes.includes(file.type)) {
      setParseError('Please upload a PDF or Word document');
      setResumeName('');
      return;
    }

    onChangeFromRHF(file);
    setResumeName(file.name);
    setParseError(null);
    setIsParsing(true);

    try {
      const formData = new FormData();
      formData.append('resume', file);

      const response = await fetch('/api/parse-resume/', {
        method: 'POST',
        body: formData,
        headers: {
          'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]')?.value || '',
        },
      });
      const data = await response.json();

      if (data.error) {
        setParseError(data.error);
        return;
      }

      if (data.name) setValue('full_name', data.name, { shouldValidate: true });
      if (data.email) setValue('email', data.email, { shouldValidate: true });
      if (data.phone) setValue('mobile_number', data.phone, { shouldValidate: true });

      if (data.dob) {
        let dob = data.dob;
        if (/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(dob)) {
          const p = dob.split(/[/-]/);
          dob = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
        } else if (/^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(dob)) {
          const p = dob.split(/[/-]/);
          dob = `${p[0]}-${p[1].padStart(2, '0')}-${p[2].padStart(2, '0')}`;
        }
        setValue('date_of_birth', dob, { shouldValidate: true });
      }
    } catch (e) {
      console.error(e);
      setParseError('Error parsing resume. Please try again.');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <Fade in timeout={400}>
      <Paper
        elevation={3}
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 3,
          bgcolor: 'background.paper',
          boxShadow: (theme) => `0 8px 30px ${theme.palette.mode === 'light' ? 'rgba(31,38,135,0.08)' : 'rgba(0,0,0,0.5)'}`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(1200px 300px at 20% -10%, rgba(25,118,210,0.06), transparent 60%), radial-gradient(800px 200px at 120% 0%, rgba(76,175,80,0.06), transparent 60%)',
          }}
        />
        <Box sx={{ position: 'relative' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
              background: 'linear-gradient(90deg, rgba(25,118,210,0.12), rgba(76,175,80,0.12))',
              p: 1.5,
              borderRadius: 2,
            }}
          >
            <ShieldIcon color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Personal Details
            </Typography>
            <Chip size="small" label="Secure & Private" sx={{ ml: 'auto' }} />
          </Box>

          <FormControl fullWidth sx={{ mb: 3 }}>
            <FormLabel required sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <UploadFileIcon fontSize="small" /> Upload Your Resume (PDF or Word)
            </FormLabel>
            <Controller
              name="resume"
              control={control}
              rules={{ required: 'Resume is required' }}
              render={({ field }) => (
                <>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => handleResumeUpload(e, field.onChange)}
                    style={{ display: 'none' }}
                    id="resume-input"
                  />
                  <label htmlFor="resume-input">
                    <Tooltip title="Upload to auto-fill key fields" arrow>
                      <Button
                        variant="contained"
                        startIcon={<UploadFileIcon />}
                        component="span"
                        sx={{ textTransform: 'none', borderRadius: 2, boxShadow: 'none' }}
                      >
                        Choose File
                      </Button>
                    </Tooltip>
                    <Typography variant="body2" sx={{ ml: 1, display: 'inline-block' }}>
                      {resumeName || 'No file selected'}
                    </Typography>
                  </label>
                </>
              )}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
              PDF / DOC / DOCX — resume parser will auto-fill key fields
            </Typography>
            {errors.resume && <Typography variant="caption" color="error">{errors.resume.message}</Typography>}
            {isParsing && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">Parsing resume... Please wait.</Typography>
              </Box>
            )}
            {parseError && <Alert severity="error" sx={{ mt: 1 }}>{parseError}</Alert>}
          </FormControl>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <TextField
              {...register('full_name', { required: 'Full name is required' })}
              label="Full Name (as per official documents)"
              /** IMPORTANT: shrink label to avoid overlap with startAdornment */
              InputLabelProps={{ shrink: true }}
              error={!!errors.full_name}
              helperText={errors.full_name?.message || ' '}
              fullWidth
              autoComplete="name"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              {...register('email', {
                required: 'Email is required',
                pattern: { value: EMAIL_RE, message: 'Invalid email address' },
                validate: async (val) => {
                  const v = (val || '').trim().toLowerCase();
                  if (!v || !EMAIL_RE.test(v)) return true;

                  const data = await runLatest(async () => {
                    try {
                      const { data } = await publicAPI.checkUnique({ email: v });
                      return data;
                    } catch {
                      return null; // don't block on transient errors
                    }
                  }, 'email');

                  if (data === undefined || data === null) return true;
                  return data.email_exists ? 'This email is already registered' : true;
                },
              })}
              label="Lakshya Registered Email ID"
              type="email"
              /** shrink to avoid overlap */
              InputLabelProps={{ shrink: true }}
              error={!!errors.email}
              helperText={errors.email?.message || ' '}
              fullWidth
              autoComplete="email"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    {checking.email ? <CircularProgress size={16} /> : null}
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              {...register('mobile_number', {
                required: 'Mobile number is required',
                validate: async (val) => {
                  const v = (val || '').trim();
                  if (!v) return true;

                  const data = await runLatest(async () => {
                    try {
                      const { data } = await publicAPI.checkUnique({ mobile: v });
                      return data;
                    } catch {
                      return null;
                    }
                  }, 'mobile');

                  if (data === undefined || data === null) return true;
                  return data.mobile_exists ? 'This mobile number is already registered' : true;
                },
              })}
              label="Mobile Number"
              placeholder="+91 12345 67890"
              /** shrink to avoid overlap */
              InputLabelProps={{ shrink: true }}
              error={!!errors.mobile_number}
              helperText={errors.mobile_number?.message || ' '}
              fullWidth
              autoComplete="tel"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIphoneIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    {checking.mobile ? <CircularProgress size={16} /> : null}
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              {...register('alt_contact')}
              label="Alternate Mobile Number (Optional)"
              placeholder="Alternate Mobile Number"
              /** shrink to avoid overlap */
              InputLabelProps={{ shrink: true }}
              fullWidth
              autoComplete="tel"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIphoneIcon />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              {...register('date_of_birth', {
                required: 'Date of birth is required',
                validate: (value) => {
                  if (!value) return 'Date of birth is required';
                  const dob = new Date(value);
                  if (Number.isNaN(dob.getTime())) return 'Invalid date';
                  if (dob > cutoff) return `You must be at least 14 years old (DOB on or before ${cutoffISO}).`;
                  return true;
                },
              })}
              label="Date of Birth"
              type="date"
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: cutoffISO }}
              error={!!errors.date_of_birth}
              helperText={errors.date_of_birth?.message || ' '}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <CalendarMonthIcon />
                  </InputAdornment>
                ),
              }}
            />

            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                p: 1,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
              }}
            >
              <FormLabel required sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <WcIcon fontSize="small" /> Gender
              </FormLabel>
              <Controller
                name="gender"
                control={control}
                rules={{ required: 'Gender is required' }}
                render={({ field }) => (
                  <RadioGroup row {...field} onChange={(e) => field.onChange(e.target.value)}>
                    <FormControlLabel value="Male" control={<Radio />} label="Male" />
                    <FormControlLabel value="Female" control={<Radio />} label="Female" />
                    <FormControlLabel value="Other" control={<Radio />} label="Other" />
                  </RadioGroup>
                )}
              />
              {errors.gender && (
                <Typography variant="caption" color="error">
                  {errors.gender.message}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>
      </Paper>
    </Fade>
  );
};

export default PersonalDetails;
