// src/pages/Gallery.jsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Container, Typography, Box, Grid, Tabs, Tab, Dialog, IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import api, { galleryAPI } from '../services/api';

const thumbStyle = {
  position: 'relative',
  width: '100%',
  paddingTop: '100%',          // perfect square tile
  borderRadius: 14,
  overflow: 'hidden',
  boxShadow: '0 1px 8px rgba(0,0,0,0.08)',
  background: '#f6f6f6',
};

const mediaFill = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
};

const toAbsoluteUrl = (u) => {
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  const base = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '/');
  return `${base.replace(/\/+$/, '/')}${String(u).replace(/^\/+/, '')}`;
};

export default function Gallery() {
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0); // 0=All, 1=Photos, 2=Videos
  const [videoSrc, setVideoSrc] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await galleryAPI.getAll();
        const data = (res.data || []).map((it) => ({
          ...it,
          _media: toAbsoluteUrl(it.media_file || it.media_url),
          _poster: toAbsoluteUrl(it.poster || ''), // ready if you add poster later
        }));
        setAllItems(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (tab === 1) return allItems.filter((i) => i.media_type === 'photo');
    if (tab === 2) return allItems.filter((i) => i.media_type === 'video');
    return allItems;
  }, [allItems, tab]);

  // Group by program_name; in "All", put photos before videos per group
  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach((it) => {
      const key = it.program_name || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(it);
    });
    if (tab === 0) {
      for (const [k, arr] of map.entries()) {
        arr.sort((a, b) =>
          a.media_type === b.media_type ? 0 : a.media_type === 'photo' ? -1 : 1
        );
        map.set(k, arr);
      }
    }
    return map;
  }, [filtered, tab]);

  const openVideo = (src) => setVideoSrc(src);

  return (
    <Container maxWidth="lg" sx={{ py: 4, minHeight: '60vh' }}>
      {/* Title */}
      <Typography variant="h4" align="center" sx={{ mb: 1, fontWeight: 800 }}>
        Gallery
      </Typography>

      {/* Tabs – centered, compact, indicator aligned */}
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          justifyContent: 'center',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            minHeight: 44,
            '& .MuiTabs-flexContainer': { justifyContent: 'center' },
            '& .MuiTab-root': {
              minWidth: 0,
              px: 3,
              py: 1,
              textTransform: 'none',
              fontWeight: 700,
            },
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: 2,
            },
          }}
        >
          <Tab label="All" />
          <Tab label="Photos" />
          <Tab label="Videos" />
        </Tabs>
      </Box>

      {/* Empty states */}
      {loading && <Typography align="center">Loading…</Typography>}
      {!loading && groups.size === 0 && (
        <Typography align="center" color="text.secondary">No media available.</Typography>
      )}

      {/* Groups */}
      {[...groups.entries()].map(([program, items]) => (
        <Box key={program} sx={{ mb: 5 }}>
          <Typography
            variant="h5"
            align="center"
            sx={{ mb: 2, fontWeight: 700, letterSpacing: 0.2 }}
          >
            {program}
          </Typography>

          <Grid
            container
            spacing={2}
            // keeps the row visually centered when items < 4 on wide screens
            justifyContent={items.length < 4 ? 'center' : 'flex-start'}
          >
            {items.map((it) => {
              const isPhoto = it.media_type === 'photo';
              const src = it._media;

              return (
                <Grid key={it.id} item xs={6} sm={4} md={3}>
                  <div style={thumbStyle}>
                    {isPhoto ? (
                      <img src={src} alt="" style={mediaFill} />
                    ) : (
                      <>
                        <video
                          src={src}
                          style={mediaFill}
                          preload="metadata"
                          muted
                          playsInline
                          controls={false}
                          // poster={it._poster || undefined}
                        />
                        <Box
                          onClick={() => openVideo(src)}
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            bgcolor: 'rgba(0,0,0,0.25)',
                          }}
                          aria-label="Play video"
                          role="button"
                        >
                          <PlayArrowRoundedIcon sx={{ fontSize: 64, color: 'white' }} />
                        </Box>
                      </>
                    )}
                  </div>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      ))}

      {/* Full-screen player */}
      <Dialog open={!!videoSrc} onClose={() => setVideoSrc('')} fullScreen>
        <Box sx={{ position: 'fixed', top: 8, right: 8, zIndex: 10 }}>
          <IconButton onClick={() => setVideoSrc('')} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </Box>
        {videoSrc && (
          <video
            src={videoSrc}
            style={{ width: '100%', height: '100%', background: 'black' }}
            controls
            autoPlay
          />
        )}
      </Dialog>
    </Container>
  );
}
