// SkillsDetails.js
import React, { useEffect } from 'react';
import {
  Box,
  TextField,
  Typography,
  MenuItem,
  FormControlLabel,
  Checkbox,
  FormGroup,
  Paper,
  Chip,
  Fade,
} from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import StarRateIcon from '@mui/icons-material/StarRate';
import BoltIcon from '@mui/icons-material/Bolt';

const ratingOptions = ['1', '2', '3', '4', '5'];

const RATING_FIELDS = [
  {
    name: 'excel_proficiency',
    label: 'Excel (VLOOKUP, Pivot Tables) *',
    requiredMsg: 'Excel proficiency is required',
  },
  {
    name: 'powerbi_proficiency',
    label: 'Power BI / Data Visualization *',
    requiredMsg: 'Power BI proficiency is required',
  },
  {
    name: 'accounting_software_proficiency',
    label: 'Accounting Software (Tally, QuickBooks, Xero) *',
    requiredMsg: 'Accounting software proficiency is required',
  },
  {
    name: 'financial_reporting_proficiency',
    label: 'Financial Reporting *',
    requiredMsg: 'Financial reporting proficiency is required',
  },
  {
    name: 'tax_proficiency',
    label: 'Direct Tax & Indirect Tax *',
    requiredMsg: 'Tax proficiency is required',
  },
  {
    name: 'auditing_proficiency',
    label: 'Auditing Standards *',
    requiredMsg: 'Auditing proficiency is required',
  },
  {
    name: 'ifrs_proficiency',
    label: 'IFRS *',
    requiredMsg: 'IFRS proficiency is required',
  },
];

const ALL_SKILLS = [
  'Taxation',
  'Finance',
  'Accounting',
  'Auditing',
  'Data Analysis',
  'Financial Modeling',
  'Business Analytics',
  'GST & Compliance',
  'TDS & Payroll Processing',
  'Other',
];

const SkillsDetails = () => {
  const {
    register,
    control,
    setValue,
    watch,
    formState: { errors, touchedFields, isSubmitted },
  } = useFormContext();

  const skillsets = watch('skillsets') || [];

  // Register array validation for skillsets (1–2 selections)
  useEffect(() => {
    // Register once
    // eslint-disable-next-line react-hooks/exhaustive-deps
    register('skillsets', {
      validate: (v) =>
        (Array.isArray(v) && v.length >= 1 && v.length <= 2) ||
        'Select at least 1 and at most 2 skillsets',
    });
  }, [register]);

  const handleSkillsetChange = (value, checked) => {
    let next = [...skillsets];
    if (checked) {
      if (next.length < 2) next.push(value);
    } else {
      next = next.filter((s) => s !== value);
    }
    setValue('skillsets', next, { shouldValidate: true, shouldDirty: true });
  };

  // Helper: show error only when touched or after submit
  const showErr = (name, hasError) =>
    !!hasError && (isSubmitted || touchedFields?.[name]);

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
            background: 'linear-gradient(90deg, rgba(25,118,210,0.12), rgba(255,64,129,0.12))',
            p: 1.5,
            borderRadius: 2,
          }}
        >
          <BoltIcon color="primary" />
          <Typography variant="h6" gutterBottom sx={{ m: 0, fontWeight: 700 }}>
            Skillset & Interest Areas
          </Typography>
          <Chip size="small" icon={<StarRateIcon />} label="Rate 1–5" sx={{ ml: 'auto' }} />
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" sx={{ mb: 2, fontWeight: 500 }}>
            Rate your proficiency in the following (1–5 scale): *
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
            }}
          >
            {RATING_FIELDS.map((f) => (
              <Controller
                key={f.name}
                name={f.name}
                control={control}
                defaultValue=""
                rules={{ required: f.requiredMsg }}
                render={({ field, fieldState }) => (
                  <TextField
                    select
                    label={f.label}
                    fullWidth
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={showErr(f.name, fieldState.error)}
                    helperText={
                      showErr(f.name, fieldState.error)
                        ? fieldState.error?.message
                        : ' '
                    }
                  >
                    <MenuItem value="" disabled>
                      Select Rating
                    </MenuItem>
                    {ratingOptions.map((opt) => (
                      <MenuItem key={opt} value={opt}>
                        {opt}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            ))}
          </Box>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="body1" sx={{ mb: 2, fontWeight: 500 }}>
            Which area are you most skilled in? (Choose up to 2) *
          </Typography>

          <FormGroup>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 1,
              }}
            >
              {ALL_SKILLS.map((skill) => (
                <FormControlLabel
                  key={skill}
                  control={
                    <Checkbox
                      checked={skillsets.includes(skill)}
                      onChange={(e) =>
                        handleSkillsetChange(skill, e.target.checked)
                      }
                      disabled={
                        !skillsets.includes(skill) && skillsets.length >= 2
                      }
                    />
                  }
                  label={skill}
                />
              ))}
            </Box>
          </FormGroup>

          {skillsets.includes('Other') && (
            <TextField
              {...register('other_skillset', {
                validate: (v) =>
                  !skillsets.includes('Other') ||
                  (v && v.trim().length > 0) ||
                  'Please specify other skillset',
              })}
              label="Specify other skillset *"
              placeholder="Specify other skillset"
              error={showErr('other_skillset', errors.other_skillset)}
              helperText={
                showErr('other_skillset', errors.other_skillset)
                  ? errors.other_skillset?.message
                  : ' '
              }
              fullWidth
              sx={{ mt: 2 }}
            />
          )}

          {errors.skillsets && (
            <Typography
              variant="caption"
              color="error"
              display="block"
              sx={{ mt: 1 }}
            >
              {errors.skillsets.message}
            </Typography>
          )}
        </Box>

        {/* Live chips preview of chosen skills */}
        {Array.isArray(skillsets) && skillsets.length > 0 && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {skillsets.map((s) => (
              <Chip key={s} label={s} variant="outlined" />
            ))}
          </Box>
        )}
      </Paper>
    </Fade>
  );
};

export default SkillsDetails;
