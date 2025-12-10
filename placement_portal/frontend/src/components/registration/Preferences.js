// Preferences.js
import React, { useEffect } from 'react';
import {
  Box,
  TextField,
  Typography,
  MenuItem,
  FormControlLabel,
  Radio,
  RadioGroup,
  Checkbox,
  Paper,
  Divider,
  Chip,
  Fade,
} from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import PublicIcon from '@mui/icons-material/Public';
import ShareIcon from '@mui/icons-material/Share';

const Preferences = () => {
  const {
    control,
    watch,
    setValue,
    clearErrors,
    trigger,
    formState: { errors, touchedFields, isSubmitted },
  } = useFormContext();

  const reference = watch('reference');

  // helper — only show error after touch or submit
  const showErr = (name, err) => !!err && (isSubmitted || touchedFields?.[name]);

  // clear the “Other” text when user moves away from Other, and revalidate if needed
  useEffect(() => {
    if (reference !== 'Other') {
      setValue('reference_other', '', { shouldValidate: true, shouldDirty: true });
      clearErrors('reference_other');
      if (isSubmitted) trigger('reference_other');
    }
  }, [reference, setValue, clearErrors, trigger, isSubmitted]);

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
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 2,
            background: 'linear-gradient(90deg, rgba(25,118,210,0.12), rgba(255,152,0,0.12))',
            p: 1.5,
            borderRadius: 2,
          }}
        >
          <WorkOutlineIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Placement Preferences
          </Typography>
          <Chip size="small" icon={<ShareIcon />} label="Helps us match you" sx={{ ml: 'auto' }} />
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 2,
          }}
        >
          {/* Preferred Job Role */}
          <Controller
            name="preferred_job_role"
            control={control}
            defaultValue=""
            rules={{ required: 'Preferred job role is required' }}
            render={({ field, fieldState }) => (
              <TextField
                select
                label="Preferred Job Role *"
                fullWidth
                value={field.value ?? ''}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('preferred_job_role');
                }}
                onBlur={field.onBlur}
                error={showErr('preferred_job_role', fieldState.error)}
                helperText={
                  showErr('preferred_job_role', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
              >
                <MenuItem value="" disabled>
                  Select Job Role
                </MenuItem>
                <MenuItem value="Tax Consultant">Tax Consultant</MenuItem>
                <MenuItem value="Tax Analyst">Tax Analyst</MenuItem>
                <MenuItem value="Finance Analyst">Finance Analyst</MenuItem>
                <MenuItem value="Financial Planner">Financial Planner</MenuItem>
                <MenuItem value="Accountant">Accountant</MenuItem>
                <MenuItem value="Accounts Manager">Accounts Manager</MenuItem>
                <MenuItem value="Auditor">Auditor</MenuItem>
                <MenuItem value="Internal Auditor">Internal Auditor</MenuItem>
                <MenuItem value="Data Analyst">Data Analyst</MenuItem>
                <MenuItem value="Business Intelligence Analyst">
                  Business Intelligence Analyst
                </MenuItem>
                <MenuItem value="Financial Modeler">Financial Modeler</MenuItem>
                <MenuItem value="Investment Analyst">Investment Analyst</MenuItem>
                <MenuItem value="Business Analyst">Business Analyst</MenuItem>
                <MenuItem value="Data Scientist">Data Scientist</MenuItem>
                <MenuItem value="GST Consultant">GST Consultant</MenuItem>
                <MenuItem value="Compliance Officer">Compliance Officer</MenuItem>
                <MenuItem value="Payroll Specialist">Payroll Specialist</MenuItem>
                <MenuItem value="TDS Consultant">TDS Consultant</MenuItem>
              </TextField>
            )}
          />

          {/* Preferred Job Location */}
          <Controller
            name="preferred_job_location"
            control={control}
            defaultValue=""
            rules={{ required: 'Preferred job location is required' }}
            render={({ field, fieldState }) => (
              <TextField
                select
                label="Preferred Job Location *"
                fullWidth
                value={field.value ?? ''}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('preferred_job_location');
                }}
                onBlur={field.onBlur}
                error={showErr('preferred_job_location', fieldState.error)}
                helperText={
                  showErr('preferred_job_location', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
              >
                <MenuItem value="" disabled>
                  Select location
                </MenuItem>
                <MenuItem value="Kerala">Kerala</MenuItem>
                <MenuItem value="Outside Kerala">Outside Kerala</MenuItem>
                <MenuItem value="Outside India">Outside India</MenuItem>
              </TextField>
            )}
          />
        </Box>

        {/* Open to relocation */}
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
            Are you open to relocation? *
          </Typography>
          <Controller
            name="open_to_relocation"
            control={control}
            rules={{ required: 'Relocation preference is required' }}
            render={({ field, fieldState }) => (
              <>
                <RadioGroup
                  row
                  value={field.value ?? ''}
                  onChange={(e) => {
                    field.onChange(e);
                    if (isSubmitted) trigger('open_to_relocation');
                  }}
                  onBlur={field.onBlur}
                >
                  <FormControlLabel value="true" control={<Radio />} label="Yes" />
                  <FormControlLabel value="false" control={<Radio />} label="No" />
                </RadioGroup>
                {showErr('open_to_relocation', fieldState.error) && (
                  <Typography variant="caption" color="error">
                    {fieldState.error?.message}
                  </Typography>
                )}
              </>
            )}
          />
        </Box>

        {/* How did you hear */}
        <Controller
          name="reference"
          control={control}
          defaultValue=""
          rules={{ required: 'How did you hear about us is required' }}
          render={({ field, fieldState }) => (
            <TextField
              select
              label="How did you hear about us? *"
              fullWidth
              sx={{ mt: 2 }}
              value={field.value ?? ''}
              onChange={(e) => {
                field.onChange(e);
                if (isSubmitted) trigger('reference');
              }}
              onBlur={field.onBlur}
              error={showErr('reference', fieldState.error)}
              helperText={
                showErr('reference', fieldState.error)
                  ? fieldState.error?.message
                  : ' '
              }
            >
              <MenuItem value="" disabled>
                Select an option
              </MenuItem>
              <MenuItem value="Social Media">Social Media</MenuItem>
              <MenuItem value="Friend/Referral">Friend/Referral</MenuItem>
              <MenuItem value="Website">Website</MenuItem>
              <MenuItem value="Advertisement">Advertisement</MenuItem>
              <MenuItem value="Other">Other</MenuItem>
            </TextField>
          )}
        />

        {reference === 'Other' && (
          <Controller
            name="reference_other"
            control={control}
            defaultValue=""
            rules={{
              required: 'Please specify how you heard about us',
            }}
            render={({ field, fieldState }) => (
              <TextField
                label="Please specify *"
                placeholder="Where did you hear about us?"
                fullWidth
                sx={{ mt: 2 }}
                value={field.value ?? ''}
                onChange={(e) => {
                  field.onChange(e);
                  if (isSubmitted) trigger('reference_other');
                }}
                onBlur={field.onBlur}
                error={showErr('reference_other', fieldState.error)}
                helperText={
                  showErr('reference_other', fieldState.error)
                    ? fieldState.error?.message
                    : ' '
                }
              />
            )}
          />
        )}

        {/* Final confirmation */}
        <Box sx={{ mt: 3, p: 2.5, bgcolor: (t) => (t.palette.mode === 'light' ? '#f7fafc' : 'rgba(255,255,255,0.05)'), borderRadius: 2, border: '1px dashed', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PublicIcon color="primary" />
            <Typography variant="h6" gutterBottom sx={{ m: 0 }}>
              Final Confirmation
            </Typography>
          </Box>

          <Controller
            name="consent_to_data_usage"
            control={control}
            defaultValue={false}
            rules={{
              validate: (v) =>
                v === true || 'You must agree to share your details to proceed',
            }}
            render={({ field, fieldState }) => (
              <>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!field.value}
                      onChange={(e) => {
                        field.onChange(e.target.checked);
                        if (isSubmitted) trigger('consent_to_data_usage');
                      }}
                      onBlur={field.onBlur}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      I agree to share my details with recruiters for job opportunities. *
                    </Typography>
                  }
                  sx={{ mt: 1 }}
                />
                {showErr('consent_to_data_usage', fieldState.error) && (
                  <Typography
                    variant="caption"
                    color="error"
                    display="block"
                    sx={{ ml: 4 }}
                  >
                    {fieldState.error?.message}
                  </Typography>
                )}
              </>
            )}
          />

          <Typography
            variant="caption"
            color="text.secondary"
            display="block"
            sx={{ mt: 1, ml: 4 }}
          >
            Your information will be used solely for connecting you with relevant job opportunities. We respect your privacy and will not share your data with unauthorized third parties.
          </Typography>
        </Box>
      </Paper>
    </Fade>
  );
};

export default Preferences;
