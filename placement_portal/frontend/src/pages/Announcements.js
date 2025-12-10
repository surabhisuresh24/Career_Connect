// src/pages/Announcements.jsx
import React, { useEffect, useState, useMemo } from 'react';
import {
  Container,
  Box,
  Grid,
  Card,
  CardMedia,
  Alert,
  Skeleton,
} from '@mui/material';
import ImageNotSupportedRoundedIcon from '@mui/icons-material/ImageNotSupportedRounded';
import { announcementsAPI } from '../services/api';

export default function Announcements() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        // Public endpoint should return only "live" announcements
        const res = await announcementsAPI.getPublic();
        if (mounted) setItems(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        if (mounted) {
          setMsg({ type: 'error', text: 'Failed to load announcements.' });
          setItems([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const visible = useMemo(() => (Array.isArray(items) ? items : []), [items]);

  return (
    <Container
      maxWidth="lg"
      sx={{
        py: 4,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {msg.text && (
        <Alert
          severity={msg.type || 'info'}
          sx={{ mb: 2 }}
          onClose={() => setMsg({ type: '', text: '' })}
        >
          {msg.text}
        </Alert>
      )}

      {loading ? (
        <Grid container spacing={3}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Grid key={i} item xs={12}>
              <Card sx={{ borderRadius: 3, overflow: 'hidden' }}>
                <Skeleton variant="rectangular" height={500} />
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : visible.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <ImageNotSupportedRoundedIcon
            sx={{ fontSize: 64, color: 'text.disabled', mb: 1 }}
          />
          <Box>No announcements right now.</Box>
        </Box>
      ) : (
        <Grid
          container
          spacing={3}
          justifyContent="center"
          alignItems="center"
          sx={{ width: '100%' }}
        >
          {visible.map((item) => (
            <Grid
              key={item.id}
              item
              xs={12}
              sm={6}
              md={4}
              lg={3}
              sx={{ display: 'flex', justifyContent: 'center' }}
            >
              <Card
                elevation={4}
                sx={{
                  borderRadius: 3,
                  overflow: 'hidden',
                  width: '100%',
                  maxWidth: 360,
                }}
              >
                {item.image ? (
                  <CardMedia
                    component="img"
                    image={item.image}
                    alt="Announcement Poster"
                    sx={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                      objectFit: 'contain', // show full poster without cropping
                    }}
                    loading="lazy"
                  />
                ) : (
                  <Box
                    sx={{
                      height: 500,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: 'background.default',
                    }}
                  >
                    <ImageNotSupportedRoundedIcon
                      color="disabled"
                      fontSize="large"
                    />
                  </Box>
                )}
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}
