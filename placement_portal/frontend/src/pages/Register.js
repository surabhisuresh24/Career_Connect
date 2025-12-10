import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Stepper,
  Step,
  StepLabel,
  Paper,
  Button,
} from '@mui/material';
import { useForm, FormProvider } from 'react-hook-form';
import { studentAPI } from '../services/api';

import PersonalDetails from '../components/registration/PersonalDetails';
import EducationDetails from '../components/registration/EducationDetails';
import SkillsDetails from '../components/registration/SkillsDetails';
import WorkExperience from '../components/registration/WorkExperience';
import Preferences from '../components/registration/Preferences';
import Preview from '../components/registration/Preview';

const steps = [
  'Personal Details',
  'Education',
  'Skills',
  'Work Experience',
  'Preferences',
  'Preview',
];

const Registration = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [uniqueCode, setUniqueCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewBackHidden, setPreviewBackHidden] = useState(false);

  const methods = useForm({
    // ⬇️ Validate on BLUR (and re-validate on BLUR) to avoid calling the server every keystroke
    mode: 'onBlur',
    reValidateMode: 'onBlur',

    defaultValues: {
      // Personal
      full_name: '',
      email: '',
      mobile_number: '',
      date_of_birth: '',
      gender: '',
      resume: null,

      // Education
      highest_qualification: '',
      year_of_graduation: '',
      institution_name: '',
      lakshya_status: '',
      lakshya_course: '',
      lakshya_location: '',
      lakshya_batch_timing: '',
      tenth_percentage: '',
      twelfth_percentage: '',

      // Skills
      excel_proficiency: '',
      powerbi_proficiency: '',
      accounting_software_proficiency: '',
      financial_reporting_proficiency: '',
      tax_proficiency: '',
      auditing_proficiency: '',
      ifrs_proficiency: '',
      skillsets: [],

      // Work
      work_experience: '',
      years_of_experience: '',
      current_company: '',
      current_job_title: '',

      // Preferences
      preferred_job_role: [],
      preferred_job_location: [],
      open_to_relocation: '',
      reference: '',
      consent_to_data_usage: false,
    },
  });

  const {
    handleSubmit,
    trigger,
    formState: { errors },
  } = methods;

  const lastStepIndex = steps.length - 1;

  const getFieldsForStep = (step) => {
    switch (step) {
      case 0:
        return ['full_name', 'email', 'mobile_number', 'date_of_birth', 'gender', 'resume'];
      case 1:
        return [
          'highest_qualification',
          'year_of_graduation',
          'institution_name',
          'lakshya_status',
          'tenth_percentage',
          'twelfth_percentage',
        ];
      case 2:
        return [
          'excel_proficiency',
          'powerbi_proficiency',
          'accounting_software_proficiency',
          'financial_reporting_proficiency',
          'tax_proficiency',
          'auditing_proficiency',
          'ifrs_proficiency',
          'skillsets',
        ];
      case 3:
        return ['work_experience'];
      case 4:
        return [
          'preferred_job_role',
          'preferred_job_location',
          'open_to_relocation',
          'reference',
          'consent_to_data_usage',
        ];
      default:
        return [];
    }
  };

  const handleNext = async () => {
    const fieldsToValidate = getFieldsForStep(activeStep);
    const isValid = await trigger(fieldsToValidate);

    if (isValid) {
      setActiveStep((prev) => prev + 1);
    } else {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const el = document.getElementsByName(firstErrorField)[0];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
        }
      }
    }
  };

  const handleBack = () => setActiveStep((prev) => prev - 1);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const response = await studentAPI.register(data);
      setUniqueCode(response.data.unique_code);
      setRegistrationSuccess(true);
    } catch (error) {
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return <PersonalDetails />;
      case 1:
        return <EducationDetails />;
      case 2:
        return <SkillsDetails />;
      case 3:
        return <WorkExperience />;
      case 4:
        return <Preferences />;
      case 5:
        return <Preview onBackHideChange={setPreviewBackHidden} />;
      default:
        return null;
    }
  };

  if (registrationSuccess) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Paper elevation={3} sx={{ p: 6, textAlign: 'center' }}>
          <Typography variant="h4" color="success.main" gutterBottom>
            Registration Successful!
          </Typography>
          <Typography variant="h6" gutterBottom>
            Your unique registration code is:
          </Typography>
          <Box
            sx={{
              backgroundColor: '#e3f2fd',
              border: '2px solid #1976d2',
              borderRadius: 2,
              p: 3,
              my: 3,
            }}
          >
            <Typography
              variant="h3"
              color="primary"
              sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}
            >
              {uniqueCode}
            </Typography>
          </Box>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Please save this code safely. You will need it to apply for jobs.
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => (window.location.href = '/jobs')}
          >
            Browse Available Jobs
          </Button>
        </Paper>
      </Container>
    );
  }

  const isPreviewStep = activeStep === lastStepIndex;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" textAlign="center" gutterBottom>
        Student Registration
      </Typography>
      <Typography variant="h6" textAlign="center" color="text.secondary" sx={{ mb: 4 }}>
        Complete your profile to get your unique registration code
      </Typography>

      <Paper elevation={3} sx={{ p: 4 }}>
        {/* Stepper — now always horizontal; on mobile it scrolls and stays single-line */}
        <Box sx={{ mb: 4, overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <Stepper
            activeStep={activeStep}
            alternativeLabel
            sx={{
              minWidth: { xs: 780, sm: 'auto' },      // ensure one-line layout on phones; tune as needed
              px: { xs: 1, sm: 0 },
              '& .MuiStepLabel-label': {
                typography: { xs: 'caption', sm: 'body2' },
                whiteSpace: 'nowrap',
              },
              '& .MuiStepLabel-iconContainer': {
                // slightly smaller icons on mobile so everything fits
                transform: { xs: 'scale(0.9)', sm: 'none' },
              },
            }}
          >
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>

        <FormProvider {...methods}>
          {/* On Preview, prevent submit at parent; Preview handles it */}
          <form onSubmit={isPreviewStep ? (e) => e.preventDefault() : handleSubmit(onSubmit)}>
            {renderStepContent(activeStep)}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
              {!(isPreviewStep && previewBackHidden) && (
                <Button onClick={handleBack} disabled={activeStep === 0} sx={{ mr: 1 }}>
                  Back
                </Button>
              )}
              <Box>
                {!isPreviewStep ? (
                  <Button variant="contained" onClick={handleNext} disabled={loading}>
                    Next
                  </Button>
                ) : null}
              </Box>
            </Box>
          </form>
        </FormProvider>
      </Paper>
    </Container>
  );
};

export default Registration;
