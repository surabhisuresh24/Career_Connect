// src/components/Footer.jsx
import React from 'react';
import {
  Box,
  Container,
  Grid,
  Typography,
  Stack,
  IconButton,
  Link as MLink,
  Divider,
} from '@mui/material';
import {
  WorkOutline,
  Facebook,
  Twitter,
  LinkedIn,
  KeyboardArrowRight,
} from '@mui/icons-material';

const LinkItem = ({ href, children }) => (
  <Stack direction="row" spacing={1.1} alignItems="center">
    <KeyboardArrowRight sx={{ opacity: 0.9, fontSize: 22 }} />
    <MLink
      href={href}
      underline="none"
      sx={{ color: '#e7f3f8', '&:hover': { color: '#ffffff' }, fontWeight: 500 }}
    >
      {children}
    </MLink>
  </Stack>
);

const Heading = ({ children }) => (
  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
    <Box sx={{ width: 4, height: 24, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.65)' }} />
    <Typography variant="h6" sx={{ fontWeight: 800 }}>{children}</Typography>
  </Stack>
);

const Footer = () => {
  const bg = 'linear-gradient(180deg, #094e64 0%, #0a5b74 60%, #0a5b74 100%)';
  const iconBg = 'rgba(255,255,255,0.12)';
  const subtle = 'rgba(231,243,248,0.9)';

  return (
    <Box component="footer" sx={{ color: '#fff', background: bg }}>
      <Container maxWidth="lg" sx={{ pt: 4.5, pb: 2.5 }}>
        <Grid container spacing={6} alignItems="flex-start" sx={{ mb: 1 }}>
          {/* Brand + about + socials */}
          <Grid item xs={12} md={6}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
              <Box
                sx={{
                  width: 44, height: 44, borderRadius: 1.75,
                  display: 'grid', placeItems: 'center', backgroundColor: iconBg
                }}
              >
                <WorkOutline />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>
                Placement Portal
              </Typography>
            </Stack>

            <Typography sx={{ color: subtle, lineHeight: 1.7, maxWidth: 460, mb: 2 }}>
              Connecting students with opportunities and helping them achieve their career goals
              through industry partnerships.
            </Typography>

            <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
              {[Facebook, LinkedIn].map((Icon, idx) => (
                <IconButton
                  key={idx}
                  aria-label="social"
                  sx={{
                    color: '#fff', backgroundColor: iconBg, borderRadius: 1.5,
                    width: 44, height: 44, '&:hover': { backgroundColor: 'rgba(255,255,255,0.18)' },
                  }}
                >
                  <Icon />
                </IconButton>
              ))}
            </Stack>
          </Grid>

          {/* Quick Links — all vertical, one item per line */}
          <Grid item xs={12} md={6}>
            <Heading>Quick Links</Heading>
            <Stack spacing={1.15}>
              <LinkItem href="/register">Student Registration</LinkItem>
              <LinkItem href="/jobs">Job Opportunities</LinkItem>
              <LinkItem href="/mentors">Our Mentors</LinkItem>
              <LinkItem href="/gallery">Gallery</LinkItem>
              <LinkItem href="/contact">Contact Us</LinkItem>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ mt: 2.5, mb: 1.5, borderColor: 'rgba(255,255,255,0.18)' }} />

        {/* Bottom bar */}
        <Grid container alignItems="center" justifyContent="space-between" sx={{ pb: 0.5 }}>
          <Grid item xs={12} sm="auto" sx={{ mb: { xs: 1.5, sm: 0 }, textAlign: { xs: 'center', sm: 'left' } }}>
            <Typography sx={{ color: subtle }}>
              © {new Date().getFullYear()} Placement Portal. All rights reserved.
            </Typography>
          </Grid>
          <Grid item sx={{ width: { xs: '100%', sm: 'auto' }, textAlign: { xs: 'center', sm: 'right' } }}>
            <Stack direction="row" spacing={3} sx={{ justifyContent: { xs: 'center', sm: 'flex-end' } }}>
              <MLink href="#" underline="none" sx={{ color: subtle, '&:hover': { color: '#fff' } }}>Privacy Policy</MLink>
              <MLink href="#" underline="none" sx={{ color: subtle, '&:hover': { color: '#fff' } }}>Terms of Service</MLink>
              <MLink href="#" underline="none" sx={{ color: subtle, '&:hover': { color: '#fff' } }}>Cookie Policy</MLink>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default Footer;
