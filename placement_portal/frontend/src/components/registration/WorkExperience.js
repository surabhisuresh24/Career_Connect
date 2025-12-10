// WorkExperience.js
import React, { useEffect } from 'react';
import { Box, TextField, Typography, MenuItem, Paper, Divider, Fade } from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import UploadFileIcon from '@mui/icons-material/UploadFile';

const WorkExperience = () => {
  const {
    control,
    register, // still fine for file input
    watch,
    setValue,
    clearErrors,
    formState: { errors, touchedFields, isSubmitted },
  } = useFormContext();

  const workExperience = watch('work_experience');
  const isExperienced = workExperience && workExperience !== 'Fresher';

  // Show error only after touch or submit
  const showErr = (name, hasError) =>
    !!hasError && (isSubmitted || touchedFields?.[name]);

  // When switching to Fresher, clear dependent fields + errors
  useEffect(() => {
    if (!isExperienced) {
      const fields = [
        'job_title',
        'company_name',
        'work_duration',
        'current_ctc',
        'key_responsibilities',
        'expected_ctc',
      ];
      fields.forEach((f) => setValue(f, '', { shouldValidate: false, shouldDirty: true }));
      clearErrors(fields);
    }
  }, [isExperienced, setValue, clearErrors]);

  return (
    <Fade in timeout={400}>
      <Paper
        elevation={3}
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 3,
          bgcolor: 'background.paper',
          boxShadow: (theme) => `0 8px 30px ${theme.palette.mode === 'light' ? 'rgba(31,38,135,0.08)' : 'rgba(0,0,0,0.5)'}`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, background: 'linear-gradient(90deg, rgba(25,118,210,0.12), rgba(0,150,136,0.12))', p: 1.5, borderRadius: 2 }}>
          <BusinessCenterIcon color="primary" />
          <Typography variant="h6" gutterBottom sx={{ m: 0, fontWeight: 700 }}>
            Work Experience
          </Typography>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Controller
            name="work_experience"
            control={control}
            defaultValue=""
            rules={{ required: 'Work experience is required' }}
            render={({ field, fieldState }) => (
              <TextField
                select
                label="Do you have work experience? *"
                fullWidth
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={showErr('work_experience', fieldState.error)}
                helperText={
                  showErr('work_experience', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
              >
                <MenuItem value="" disabled>Select</MenuItem>
                <MenuItem value="Fresher">No (Fresher)</MenuItem>
                <MenuItem value="1">1 Year</MenuItem>
                <MenuItem value="2">2 Years</MenuItem>
                <MenuItem value="3">3 Years</MenuItem>
                <MenuItem value="3+">More than 3 Years</MenuItem>
              </TextField>
            )}
          />
        </Box>

        {isExperienced && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 2 }}>
              Work Experience Details *
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2,
              }}
            >
              <Controller
                name="job_title"
                control={control}
                defaultValue=""
                rules={{ required: 'Job title is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="Job Title *"
                    placeholder="Job Title"
                    fullWidth
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={showErr('job_title', fieldState.error)}
                    helperText={
                      showErr('job_title', fieldState.error)
                        ? fieldState.error?.message
                        : ' '
                    }
                  />
                )}
              />

              <Controller
                name="company_name"
                control={control}
                defaultValue=""
                rules={{ required: 'Company name is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="Company Name *"
                    placeholder="Company Name"
                    fullWidth
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={showErr('company_name', fieldState.error)}
                    helperText={
                      showErr('company_name', fieldState.error)
                        ? fieldState.error?.message
                        : ' '
                    }
                  />
                )}
              />

              <Controller
                name="work_duration"
                control={control}
                defaultValue=""
                rules={{
                  required: 'Duration of work is required',
                  min: { value: 0, message: 'Must be 0 or more' },
                }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="Years of Experience *"
                    type="number"
                    placeholder="Years of Experience"
                    fullWidth
                    inputProps={{ min: 0, step: '0.5' }}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={showErr('work_duration', fieldState.error)}
                    helperText={
                      showErr('work_duration', fieldState.error)
                        ? fieldState.error?.message
                        : ' '
                    }
                  />
                )}
              />

              <Controller
                name="current_ctc"
                control={control}
                defaultValue=""
                render={({ field }) => (
                  <TextField
                    label="Current CTC (in LPA, optional)"
                    type="number"
                    placeholder="Current CTC"
                    fullWidth
                    inputProps={{ step: '0.01', min: 0 }}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    helperText=" "
                  />
                )}
              />
            </Box>

            <Controller
              name="key_responsibilities"
              control={control}
              defaultValue=""
              rules={{ required: 'Key responsibilities are required' }}
              render={({ field, fieldState }) => (
                <TextField
                  label="Key Responsibilities *"
                  multiline
                  rows={3}
                  placeholder="Key Responsibilities"
                  fullWidth
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={showErr('key_responsibilities', fieldState.error)}
                  helperText={
                    showErr('key_responsibilities', fieldState.error)
                      ? fieldState.error?.message
                      : ' '
                  }
                  sx={{ mt: 2 }}
                />
              )}
            />

            <Controller
              name="expected_ctc"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  label="Expected CTC (in LPA, optional)"
                  type="number"
                  placeholder="Expected CTC"
                  fullWidth
                  inputProps={{ step: '0.01', min: 0 }}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  helperText=" "
                  sx={{ mt: 2 }}
                />
              )}
            />
          </Box>
        )}

        <Divider sx={{ my: 3 }} />

        <Box sx={{ mt: 1 }}>
          <Typography variant="subtitle1" sx={{ mb: 1.5 }}>
            Certificate Upload
          </Typography>

          {/* File inputs are fine with register */}
          <TextField
            {...register('certificates')}
            label="Upload Your Certificates (Optional)"
            type="file"
            InputLabelProps={{ shrink: true }}
            inputProps={{ multiple: true, accept: '.pdf,.jpg,.jpeg,.png' }}
            fullWidth
          />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1, color: 'text.secondary' }}>
            <UploadFileIcon fontSize="small" />
            <Typography variant="caption">
              You can add multiple files (PDF/JPG/PNG).
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Fade>
  );
};

export default WorkExperience;
