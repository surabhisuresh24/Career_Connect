// src/pages/Contact.jsx
import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Paper,
  Alert,
  Stack,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { Phone, Email } from '@mui/icons-material';
import { contactAPI } from '../services/api';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    university: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const handleChange = (e) =>
    setFormData((s) => ({ ...s, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotice({ type: '', text: '' });

    try {
      // backend expects "subject"; we map from "university"
      await contactAPI.submit({
        name: formData.name,
        email: formData.email,
        subject: formData.university,
        message: formData.message,
      });

      setNotice({
        type: 'success',
        text: 'Thank you for your message! We will get back to you soon.',
      });
      setFormData({ name: '', email: '', university: '', message: '' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err?.data?.detail || 'Failed to send message. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const bg = 'linear-gradient(160deg, #085b82 0%, #066d9a 40%, #0787bb 100%)';

  return (
    <Box sx={{ background: bg, color: '#fff' }}>
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <Grid container spacing={5} alignItems="stretch">
          {/* LEFT */}
          <Grid item xs={12} md={6}>
            <Box sx={{ pr: { md: 4 } }}>
              <Typography variant="h3" component="h1" sx={{ fontWeight: 900, mb: 1 }}>
                Have Questions?
              </Typography>

              <Typography sx={{ opacity: 0.95, mb: 4 }}>
                We&apos;re here to help you succeed. Reach out for instant
                support and guidance.
              </Typography>

              <Stack spacing={3}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    sx={{
                      width: 56, height: 56, borderRadius: '50%',
                      display: 'grid', placeItems: 'center',
                      backgroundColor: 'rgba(255,255,255,0.15)',
                    }}
                  >
                    <Phone />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800, color: '#ffd861' }}>
                      8129861118
                    </Typography>
                    <Typography sx={{ opacity: 0.9 }}>
                      Monday – Saturday, 9 AM – 6 PM
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    sx={{
                      width: 56, height: 56, borderRadius: '50%',
                      display: 'grid', placeItems: 'center',
                      backgroundColor: 'rgba(255,255,255,0.15)',
                    }}
                  >
                    <Email />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800, color: '#ffd861' }}>
                      placement@iiclakshya.com
                    </Typography>
                    <Typography sx={{ opacity: 0.9 }}>
                      We&apos;ll respond within 24 hours
                    </Typography>
                  </Box>
                </Stack>
              </Stack>
            </Box>
          </Grid>

          {/* RIGHT: form */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, md: 4 }, borderRadius: 3, width: '100%',
                background: 'linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0.10))',
                border: '1px solid rgba(255,255,255,0.25)',
                backdropFilter: 'blur(6px)',
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                Send Us a Message
              </Typography>

              <Box component="form" onSubmit={handleSubmit}>
                <TextField
                  name="name" label="Full Name *" value={formData.name}
                  onChange={handleChange} fullWidth required variant="filled"
                  InputProps={{ disableUnderline: true }}
                  sx={{ mb: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.9)' }}
                />

                <TextField
                  name="email" label="Email Address *" type="email" value={formData.email}
                  onChange={handleChange} fullWidth required variant="filled"
                  InputProps={{ disableUnderline: true }}
                  sx={{ mb: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.9)' }}
                />

                <TextField
                  name="university" label="University/Institute *" value={formData.university}
                  onChange={handleChange} fullWidth required variant="filled"
                  InputProps={{ disableUnderline: true }}
                  sx={{ mb: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.9)' }}
                />

                <TextField
                  name="message" label="Your Message *" multiline rows={5}
                  value={formData.message} onChange={handleChange}
                  fullWidth required variant="filled"
                  InputProps={{ disableUnderline: true }}
                  sx={{ mb: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.9)' }}
                />

                {notice.text && (
                  <Alert severity={notice.type} sx={{ mb: 2 }}>
                    {notice.text}
                  </Alert>
                )}

                <Button
                  type="submit" variant="contained" fullWidth disabled={loading}
                  sx={{
                    py: 1.4, fontWeight: 800, borderRadius: 2,
                    background: 'linear-gradient(90deg, #0b6fb3 0%, #0f8dcd 60%, #10a6df 100%)',
                    boxShadow: '0 10px 24px rgba(16,166,223,0.35)',
                  }}
                >
                  {loading ? 'Sending…' : 'Send Message'}
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default Contact;
