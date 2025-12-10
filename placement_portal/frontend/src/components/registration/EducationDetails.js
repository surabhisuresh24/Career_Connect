// EducationDetails.js
import React, { useEffect } from 'react';
import {
  Box,
  TextField,
  Typography,
  MenuItem,
  FormControlLabel,
  Radio,
  RadioGroup,
  Paper,
  Divider,
  Chip,
  Fade,
} from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import SchoolIcon from '@mui/icons-material/School';
import ClassIcon from '@mui/icons-material/Class';
import DomainIcon from '@mui/icons-material/Domain';
import PlaceIcon from '@mui/icons-material/Place';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

const EducationDetails = () => {
  const {
    control,
    register,
    formState: { errors, touchedFields, isSubmitted },
    watch,
    setValue,
    clearErrors,
    trigger,
  } = useFormContext();

  const status = watch('lakshya_status'); // 'currently_studying' | 'alumni' | 'other'
  const mode = (watch('mode_of_study') || '').toLowerCase();
  const highestQualification = watch('highest_qualification');
  const institutionName = watch('institution_name');
  const specialization = watch('specialization');

  const currentYear = new Date().getFullYear();
  const minGradYear = 2000;
  const maxYear = currentYear; // no future years

  const isFourDigitYear = (v) => /^\d{4}$/.test(String(v ?? ''));
  const showErr = (name, err) => !!err && (isSubmitted || touchedFields?.[name]);

  const selectLabelProps = {
    InputLabelProps: { shrink: true },
    SelectProps: { displayEmpty: true },
    sx: { '& .MuiInputLabel-outlined': { bgcolor: 'background.paper', px: 0.5 } },
  };

  // Reset fields per status
  useEffect(() => {
    if (status === 'currently_studying') {
      ['lakshya_passout_year', 'other_campus_name'].forEach(f =>
        setValue(f, '', { shouldValidate: true, shouldDirty: true })
      );
      clearErrors(['lakshya_passout_year', 'other_campus_name']);
      if (isSubmitted) trigger(['lakshya_passout_year', 'other_campus_name']);
    } else if (status === 'alumni') {
      setValue('other_campus_name', '', { shouldValidate: true, shouldDirty: true });
      clearErrors(['other_campus_name']);
      if (isSubmitted) trigger(['other_campus_name']);
    } else if (status === 'other') {
      ['course_name', 'course_commenced_at', 'course_year', 'mode_of_study', 'lakshya_campus', 'lakshya_passout_year']
        .forEach(f => setValue(f, '', { shouldValidate: true, shouldDirty: true }));
      clearErrors(['course_name', 'course_commenced_at', 'course_year', 'mode_of_study', 'lakshya_campus', 'lakshya_passout_year']);
      if (isSubmitted) trigger(['course_name', 'course_commenced_at', 'course_year', 'mode_of_study', 'lakshya_campus', 'lakshya_passout_year']);
    } else {
      ['course_name', 'course_commenced_at', 'course_year', 'mode_of_study', 'lakshya_campus', 'other_campus_name', 'lakshya_passout_year']
        .forEach(f => setValue(f, '', { shouldValidate: true, shouldDirty: true }));
      clearErrors(['course_name', 'course_commenced_at', 'course_year', 'mode_of_study', 'lakshya_campus', 'other_campus_name', 'lakshya_passout_year']);
    }
  }, [status, setValue, clearErrors, trigger, isSubmitted]);

  // When not offline, clear campus
  useEffect(() => {
    if (mode !== 'offline') {
      setValue('lakshya_campus', '', { shouldValidate: true, shouldDirty: true });
      clearErrors('lakshya_campus');
      if (isSubmitted) trigger('lakshya_campus');
    }
  }, [mode, setValue, clearErrors, trigger, isSubmitted]);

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
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 2,
            background: 'linear-gradient(90deg, rgba(25,118,210,0.12), rgba(156,39,176,0.12))',
            p: 1.5,
            borderRadius: 2,
          }}
        >
          <SchoolIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Educational Background
          </Typography>
          <Chip size="small" icon={<AccessTimeIcon />} label="Takes 1–2 mins" sx={{ ml: 'auto' }} />
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            columnGap: 2,
            rowGap: 3,
          }}
        >
          {/* Highest Qualification */}
          <Controller
            name="highest_qualification"
            control={control}
            rules={{ required: 'Highest qualification is required' }}
            defaultValue=""
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                margin="normal"
                label="Highest Qualification *"
                error={showErr('highest_qualification', fieldState.error)}
                helperText={
                  showErr('highest_qualification', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
                fullWidth
                {...selectLabelProps}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('highest_qualification');
                }}
                InputProps={{
                  startAdornment: <ClassIcon sx={{ mr: 1, opacity: 0.6 }} />,
                }}
              >
                <MenuItem value="">
                  <span style={{ color: '#9e9e9e' }}>Select Qualification</span>
                </MenuItem>
                <MenuItem value="B.Com">B.Com</MenuItem>
                <MenuItem value="M.Com">M.Com</MenuItem>
                <MenuItem value="CA">CA</MenuItem>
                <MenuItem value="ACCA">ACCA</MenuItem>
                <MenuItem value="CMA">CMA</MenuItem>
                <MenuItem value="CS">CS</MenuItem>
                <MenuItem value="MBA">MBA</MenuItem>
                <MenuItem value="Plus Two">Plus Two</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            )}
          />

          {/* Year of Graduation */}
          <Controller
            name="year_of_graduation"
            control={control}
            defaultValue=""
            rules={{
              required: 'Year of graduation is required',
              validate: (value) => {
                const val = String(value || '').trim();
                if (!/^\d{4}$/.test(val)) return 'Enter a 4-digit year';
                const yearNum = Number(val);
                if (yearNum < minGradYear) return `Year must be ${minGradYear} or later`;
                if (yearNum > maxYear) return 'Enter a valid year';
                return true;
              },
            }}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="Year of Graduation *"
                type="number"
                margin="normal"
                error={showErr('year_of_graduation', fieldState.error)}
                helperText={
                  showErr('year_of_graduation', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
                fullWidth
                inputProps={{ step: 1, min: minGradYear, max: maxYear }}
                onChange={(e) => {
                  const val = e.target.value.slice(0, 4);
                  field.onChange(val);
                  if (isSubmitted) trigger('year_of_graduation');
                }}
                onWheel={(e) => e.target.blur()}
              />
            )}
          />

          {/* Highest Qualification — Other */}
          {highestQualification === 'Other' && (
            <TextField
              {...register('highest_qualification_other', {
                required: 'Please specify your qualification',
              })}
              label="Enter Highest Qualification *"
              margin="normal"
              error={!!errors.highest_qualification_other}
              helperText={errors.highest_qualification_other?.message || ' '}
              fullWidth
            />
          )}

          {/* Institution Name */}
          <Controller
            name="institution_name"
            control={control}
            rules={{ required: 'Institution name is required' }}
            defaultValue=""
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                margin="normal"
                label="Institution Name *"
                error={showErr('institution_name', fieldState.error)}
                helperText={
                  showErr('institution_name', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
                fullWidth
                {...selectLabelProps}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('institution_name');
                }}
                InputProps={{
                  startAdornment: <DomainIcon sx={{ mr: 1, opacity: 0.6 }} />,
                }}
              >
                <MenuItem value="">
                  <span style={{ color: '#9e9e9e' }}>Institution name</span>
                </MenuItem>
                <MenuItem value="IIC Lakshya">IIC Lakshya</MenuItem>
                <MenuItem value="Others">Others</MenuItem>
              </TextField>
            )}
          />

          {/* Institution Name — Other */}
          {institutionName === 'Others' && (
            <TextField
              {...register('institution_name_other', {
                required: 'Please specify institution name',
              })}
              label="Enter Institution Name *"
              margin="normal"
              error={!!errors.institution_name_other}
              helperText={errors.institution_name_other?.message || ' '}
              fullWidth
            />
          )}

          {/* Specialization */}
          <Controller
            name="specialization"
            control={control}
            rules={{ required: 'Specialization is required' }}
            defaultValue=""
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                margin="normal"
                label="Specialization *"
                error={showErr('specialization', fieldState.error)}
                helperText={
                  showErr('specialization', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
                fullWidth
                {...selectLabelProps}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('specialization');
                }}
              >
                <MenuItem value="">
                  <span style={{ color: '#9e9e9e' }}>Select Specialization</span>
                </MenuItem>
                <MenuItem value="Accounting">Accounting</MenuItem>
                <MenuItem value="Finance">Finance</MenuItem>
                <MenuItem value="Taxation">Taxation</MenuItem>
                <MenuItem value="Auditing">Auditing</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            )}
          />

          {/* Specialization — Other */}
          {specialization === 'Other' && (
            <TextField
              {...register('specialization_other', {
                required: 'Please specify specialization',
              })}
              label="Enter Specialization *"
              margin="normal"
              error={!!errors.specialization_other}
              helperText={errors.specialization_other?.message || ' '}
              fullWidth
            />
          )}
        </Box>

        {/* Lakshya status */}
        <Box sx={{ mt: 3 }}>
          <Controller
            name="lakshya_status"
            control={control}
            rules={{ required: 'Lakshya status is required' }}
            defaultValue=""
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                margin="normal"
                label="How are you connected to Lakshya? *"
                error={showErr('lakshya_status', fieldState.error)}
                helperText={
                  showErr('lakshya_status', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
                fullWidth
                {...selectLabelProps}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('lakshya_status');
                }}
              >
                <MenuItem value="">
                  <span style={{ color: '#9e9e9e' }}>Select</span>
                </MenuItem>
                <MenuItem value="currently_studying">I am a current student at Lakshya</MenuItem>
                <MenuItem value="alumni">I am an alumni</MenuItem>
                <MenuItem value="other">Other</MenuItem>
              </TextField>
            )}
          />
        </Box>

        {/* Branch A: Currently studying */}
        {status === 'currently_studying' && (
          <>
            <Controller
              name="course_name"
              control={control}
              defaultValue=""
              rules={{ required: 'Course name is required' }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Course Name *"
                  margin="normal"
                  error={showErr('course_name', fieldState.error)}
                  helperText={
                    showErr('course_name', fieldState.error)
                      ? fieldState.error?.message
                      : ' '
                  }
                  fullWidth
                  onChange={(e) => {
                    field.onChange(e);
                    if (isSubmitted) trigger('course_name');
                  }}
                />
              )}
            />

            <Controller
              name="course_year"
              control={control}
              defaultValue=""
              rules={{
                required: 'Course year is required',
                validate: (value) => {
                  const val = String(value || '').trim();
                  if (!/^\d{4}$/.test(val)) return 'Enter a 4-digit year';
                  const y = Number(val);
                  if (y < minGradYear) return `Year must be ${minGradYear} or later`;
                  if (y > maxYear) return 'Enter a valid year (not in the future)';
                  return true;
                },
              }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Course Year *"
                  type="number"
                  margin="normal"
                  error={showErr('course_year', fieldState.error)}
                  helperText={
                    showErr('course_year', fieldState.error)
                      ? fieldState.error?.message
                      : ' '
                  }
                  fullWidth
                  inputProps={{ step: 1, min: minGradYear, max: maxYear }}
                  onChange={(e) => {
                    field.onChange(e.target.value.slice(0, 4));
                    if (isSubmitted) trigger('course_year');
                  }}
                  onWheel={(e) => e.target.blur()}
                />
              )}
            />

            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                Mode of Study *
              </Typography>
              <Controller
                name="mode_of_study"
                control={control}
                rules={{ required: 'Mode of study is required' }}
                render={({ field, fieldState }) => (
                  <>
                    <RadioGroup
                      row
                      value={field.value ?? ''}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        if (e.target.value !== 'offline') {
                          setValue('lakshya_campus', '', { shouldValidate: true, shouldDirty: true });
                          clearErrors('lakshya_campus');
                          if (isSubmitted) trigger('lakshya_campus');
                        }
                        if (isSubmitted) trigger('mode_of_study');
                      }}
                      onBlur={field.onBlur}
                    >
                      <FormControlLabel value="online" control={<Radio />} label="Online" />
                      <FormControlLabel value="offline" control={<Radio />} label="Offline" />
                      <FormControlLabel value="hybrid" control={<Radio />} label="Hybrid" />
                    </RadioGroup>
                    {showErr('mode_of_study', fieldState.error) && (
                      <Typography variant="caption" color="error">
                        {fieldState.error?.message}
                      </Typography>
                    )}
                  </>
                )}
              />
            </Box>

            {mode === 'offline' && (
              <Controller
                name="lakshya_campus"
                control={control}
                rules={{ required: 'Campus is required for Offline mode' }}
                defaultValue=""
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    margin="normal"
                    label="Campus *"
                    error={showErr('lakshya_campus', fieldState.error)}
                    helperText={
                      showErr('lakshya_campus', fieldState.error)
                        ? fieldState.error?.message
                        : ' '
                    }
                    fullWidth
                    {...selectLabelProps}
                    onChange={(e) => {
                      field.onChange(e);
                      if (isSubmitted) trigger('lakshya_campus');
                    }}
                    InputProps={{
                      startAdornment: <PlaceIcon sx={{ mr: 1, opacity: 0.6 }} />,
                    }}
                  >
                    <MenuItem value="">
                      <span style={{ color: '#9e9e9e' }}>Select campus</span>
                    </MenuItem>
                    {[
                      'Kochi',
                      'Kannur',
                      'Calicut',
                      'Kottayam',
                      'Thrissur',
                      'Trivandrum',
                      'Bangalore',
                      'Coimbatore',
                    ].map((campus) => (
                      <MenuItem key={campus} value={campus}>{campus}</MenuItem>
                    ))}
                  </TextField>
                )}
              />
            )}
          </>
        )}

        {/* Branch B: Alumni */}
        {status === 'alumni' && (
          <>
            <Controller
              name="course_name"
              control={control}
              defaultValue=""
              rules={{ required: 'Course name is required' }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Course Name *"
                  margin="normal"
                  error={showErr('course_name', fieldState.error)}
                  helperText={
                    showErr('course_name', fieldState.error)
                      ? fieldState.error?.message
                      : ' '
                  }
                  fullWidth
                  onChange={(e) => {
                    field.onChange(e);
                    if (isSubmitted) trigger('course_name');
                  }}
                />
              )}
            />

            <Controller
              name="course_commenced_at"
              control={control}
              defaultValue=""
              rules={{ required: 'Month and year of commencing the course is required' }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  type="month"
                  label="Month and Year of Commencing the Course *"
                  margin="normal"
                  error={showErr('course_commenced_at', fieldState.error)}
                  helperText={
                    showErr('course_commenced_at', fieldState.error)
                      ? fieldState.error?.message
                      : ' '
                  }
                  fullWidth
                  onChange={(e) => {
                    field.onChange(e);
                    if (isSubmitted) trigger('course_commenced_at');
                  }}
                />
              )}
            />

            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                Mode of Study *
              </Typography>
              <Controller
                name="mode_of_study"
                control={control}
                rules={{ required: 'Mode of study is required' }}
                render={({ field, fieldState }) => (
                  <>
                    <RadioGroup
                      row
                      value={field.value ?? ''}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        if (e.target.value !== 'offline') {
                          setValue('lakshya_campus', '', { shouldValidate: true, shouldDirty: true });
                          clearErrors('lakshya_campus');
                          if (isSubmitted) trigger('lakshya_campus');
                        }
                        if (isSubmitted) trigger('mode_of_study');
                      }}
                      onBlur={field.onBlur}
                    >
                      <FormControlLabel value="online" control={<Radio />} label="Online" />
                      <FormControlLabel value="offline" control={<Radio />} label="Offline" />
                      <FormControlLabel value="hybrid" control={<Radio />} label="Hybrid" />
                    </RadioGroup>
                    {showErr('mode_of_study', fieldState.error) && (
                      <Typography variant="caption" color="error">
                        {fieldState.error?.message}
                      </Typography>
                    )}
                  </>
                )}
              />
            </Box>

            {mode === 'offline' && (
              <Controller
                name="lakshya_campus"
                control={control}
                rules={{ required: 'Campus is required for Offline mode' }}
                defaultValue=""
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    margin="normal"
                    label="Campus *"
                    error={showErr('lakshya_campus', fieldState.error)}
                    helperText={
                      showErr('lakshya_campus', fieldState.error)
                        ? fieldState.error?.message
                        : ' '
                    }
                    fullWidth
                    {...selectLabelProps}
                    onChange={(e) => {
                      field.onChange(e);
                      if (isSubmitted) trigger('lakshya_campus');
                    }}
                    InputProps={{
                      startAdornment: <PlaceIcon sx={{ mr: 1, opacity: 0.6 }} />,
                    }}
                  >
                    <MenuItem value="">
                      <span style={{ color: '#9e9e9e' }}>Select campus</span>
                    </MenuItem>
                    {[
                      'Kochi',
                      'Kannur',
                      'Calicut',
                      'Kottayam',
                      'Thrissur',
                      'Trivandrum',
                      'Bangalore',
                      'Coimbatore',
                    ].map((campus) => (
                      <MenuItem key={campus} value={campus}>{campus}</MenuItem>
                    ))}
                  </TextField>
                )}
              />
            )}

            <Controller
              name="lakshya_passout_year"
              control={control}
              defaultValue=""
              rules={{
                required: 'Year of Passout from Lakshya is required',
                validate: (value) => {
                  const val = String(value || '').trim();
                  if (!/^\d{4}$/.test(val)) return 'Enter a 4-digit year';
                  const y = Number(val);
                  if (y < minGradYear) return `Year must be ${minGradYear} or later`;
                  if (y > maxYear) return 'Enter a valid year (not in the future)';
                  return true;
                },
              }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Year of Passout from Lakshya *"
                  type="number"
                  margin="normal"
                  error={showErr('lakshya_passout_year', fieldState.error)}
                  helperText={
                    showErr('lakshya_passout_year', fieldState.error)
                      ? fieldState.error?.message
                      : ' '
                  }
                  fullWidth
                  inputProps={{ step: 1, min: minGradYear, max: maxYear }}
                  onChange={(e) => {
                    field.onChange(e.target.value.slice(0, 4));
                    if (isSubmitted) trigger('lakshya_passout_year');
                  }}
                  onWheel={(e) => e.target.blur()}
                />
              )}
            />
          </>
        )}

        {/* Branch C: Other */}
        {status === 'other' && (
          <Controller
            name="other_campus_name"
            control={control}
            defaultValue=""
            rules={{ required: 'Please enter your campus/college name' }}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="Campus / College name *"
                margin="normal"
                error={showErr('other_campus_name', fieldState.error)}
                helperText={
                  showErr('other_campus_name', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
                fullWidth
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('other_campus_name');
                }}
              />
            )}
          />
        )}

        {/* Additional Certifications (optional) */}
        <TextField
          {...register('additional_certifications')}
          label="Any Additional Certifications (e.g., Excel, Power BI, Tally, IFRS, etc.)"
          placeholder="Additional Certifications"
          margin="normal"
          fullWidth
          sx={{ mt: 1 }}
        />
      </Paper>
    </Fade>
  );
};

export default EducationDetails;
