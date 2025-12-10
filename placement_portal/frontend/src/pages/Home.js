// src/pages/Home.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Stack,
  Button,
  Chip,
  Avatar,
  Paper,
  GlobalStyles,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useMediaQuery,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  Tabs,
  Tab,
  CircularProgress,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { keyframes } from '@mui/system';
import {
  TrendingUp,
  People,
  Business,
  School,
  WorkOutline,
  PlayCircleOutline,
  TaskAlt,
  ShieldOutlined,
  FlashOn,
  AccessTime,
  Public,
  MonetizationOn,
  Star,
  CheckCircle,
  ArrowBackIosNew,
  ArrowForwardIos,
  ExpandMore,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';
import api, { statisticsAPI, jobAPI, testimonialsAPI, galleryAPI } from '../services/api';

/* ===================== Keyframes ===================== */
const gradientShift = keyframes({
  '0%': { backgroundPosition: '0% 50%' },
  '50%': { backgroundPosition: '100% 50%' },
  '100%': { backgroundPosition: '0% 50%' },
});
const fadeSoft = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`;
const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(30px); }
  to   { opacity: 1; transform: translateY(0); }
`;
const auroraDrift = keyframes`
  0%   { transform: translate(-12%, -8%) rotate(0deg); }
  50%  { transform: translate(8%, 10%) rotate(35deg); }
  100% { transform: translate(-12%, -8%) rotate(0deg); }
`;
const shine = keyframes`
  0%   { transform: translateX(-120%); opacity: 0; }
  40%  { opacity: .7; }
  100% { transform: translateX(120%); opacity: 0; }
`;

/* ===================== Utilities ===================== */
const ICONS = ['trending', 'people', 'business', 'school'];
const getIcon = (name) => {
  switch (name) {
    case 'people': return <People fontSize="inherit" />;
    case 'business': return <Business fontSize="inherit" />;
    case 'school': return <School fontSize="inherit" />;
    default: return <TrendingUp fontSize="inherit" />;
  }
};
const normalizeStatistics = (input) => {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.filter(Boolean).map((s, i) => ({
      icon: s.icon || ICONS[i % ICONS.length],
      label: s.label ?? String(s.key ?? `Stat ${i + 1}`),
      value: s.value ?? s.count ?? 0,
    }));
  }
  if (typeof input === 'object') {
    return Object.entries(input).map(([key, value], i) => ({
      icon: ICONS[i % ICONS.length],
      label: key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      value,
    }));
  }
  return [];
};
const fmtINR = (n) =>
  typeof n === 'number' && isFinite(n) ? n.toLocaleString('en-IN') : n ?? '';
const usePRM = () => useMediaQuery('(prefers-reduced-motion: reduce)');

function AnimatedNumber({ value }) {
  const isNum = typeof value === 'number' && isFinite(value);
  const [disp, setDisp] = useState(isNum ? 0 : value);
  const ref = useRef();
  const prefersReduced = usePRM();
  useEffect(() => {
    if (!isNum || prefersReduced) return setDisp(value);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 1200);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisp(Math.round(value * eased));
      if (t < 1) ref.current = requestAnimationFrame(step);
    };
    ref.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(ref.current);
  }, [value, isNum, prefersReduced]);
  return <>{isNum ? fmtINR(disp) : disp}</>;
}

const SectionHeader = ({ title, subtitle }) => (
  <Box sx={{ textAlign: 'center', mb: 6 }}>
    <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -0.5, color: '#085b82' }}>
      {title}
    </Typography>
    {subtitle ? (
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        {subtitle}
      </Typography>
    ) : null}
  </Box>
);

/* ===================== Video helpers ===================== */
const toEmbedUrl = (raw = '') => {
  const url = raw.trim();
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');

    if (host.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      const shorts = u.pathname.match(/^\/shorts\/([^/?#]+)/);
      if (shorts) return `https://www.youtube.com/embed/${shorts[1]}`;
      if (/^\/embed\//.test(u.pathname)) return url;
    }
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host.endsWith('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
    if (host === 'drive.google.com') {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      const id = m ? m[1] : u.searchParams.get('id');
      if (id) return `https://drive.google.com/file/d/${id}/preview`;
    }
    return url;
  } catch {
    return url;
  }
};
const isIframeProvider = (url = '') =>
  /youtube\.com|youtu\.be|vimeo\.com|drive\.google\.com/i.test(url);

const VideoPlayer = ({ src }) => {
  if (!src) return null;
  const embed = toEmbedUrl(src);

  if (isIframeProvider(embed)) {
    return (
      <Box sx={{ position: 'relative', paddingTop: '56.25%', borderRadius: 2, overflow: 'hidden' }}>
        <iframe
          title="Testimonial Video"
          src={embed}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </Box>
    );
  }
  return (
    <video
      src={embed}
      controls
      style={{ width: '100%', borderRadius: 12, display: 'block' }}
      playsInline
    />
  );
};

/* ===================== Partners Marquee ===================== */
const marqueeLeft = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
`;
const marqueeRight = keyframes`
  0% { transform: translateX(-50%); }
  100% { transform: translateX(0); }
`;

// Serve images from public/media/assets/partners
const MEDIA_BASE = '/media/assets';
const PARTNER_BASE = `${MEDIA_BASE}/partners`;
const logoSrc = (file) => `${PARTNER_BASE}/${encodeURIComponent(file)}`;

const PartnersMarquee = () => {
  const ALL_LOGOS = [
    'Accenture.png','Aditya Birla.png','Airtel.png','Amazon.png','American Express.png','Apple.png',
    'Audi.png','Axis Bank.png','Bajaj Finance.png','Barclays.png','BCG.png','BMW.png','Citi Bank.png',
    'Deloitte.png','EXL.png','EY.png','Federal Bank.png','Google.png','Goldman Sachs.png','Grant Thorton.png',
    'HDFC Bank.png','Hero.png','Hewlett-Packard.png','HSBC Bank.png','IBM.png','ICICI Bank.png','Infosys.png',
    'Jindal.png','JP Morgan.png','KPMG.png','LandT.png','Mahindra.png','Mastercard.png','McKinsey.png',
    'Mercedes.png','Microsoft.png','Nivea.png','Pepsi.png','PWC.png','Reliance.png','Sony.png',
    'Standard Chartered Bank.png','Tata.png','Visa.png','Wipro.png',
  ];

  const LOGOS_ROW1 = ALL_LOGOS.slice(0, 23);
  const LOGOS_ROW2 = ALL_LOGOS.slice(23);

  const cardSx = {
    position: 'relative',
    borderRadius: 3,
    border: '1px solid rgba(0,0,0,0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    p: { xs: 1.25, md: 2 },
    height: 110,
    transition: 'box-shadow .2s ease, transform .2s ease',
    backgroundColor: '#fff',
    boxShadow: '0 1px 0 rgba(0,0,0,0.04)',
    '&:hover': {
      zIndex: 2,
      transform: 'translateY(-2px)',
      boxShadow: 'inset 0 0 0 3px #ffd861, 0 8px 22px rgba(255,216,97,0.25)',
    },
    '& img': { maxWidth: '100%', height: 56, objectFit: 'contain', display: 'block' },
  };

  const ITEM_GAP = 20;
  const itemWidthCalc = `calc((100% - ${(7 - 1) * ITEM_GAP}px) / 7)`;

  const Track = ({ files, reverse = false }) => (
    <Box
      sx={{
        display: 'flex',
        gap: `${ITEM_GAP}px`,
        width: 'max-content',
        animation: `${reverse ? marqueeRight : marqueeLeft} 28s linear infinite`,
      }}
    >
      {[...files, ...files].map((file, i) => (
        <Paper key={`${file}-${i}`} elevation={0} sx={{ ...cardSx, width: itemWidthCalc }}>
          <img src={logoSrc(file)} alt={file.replace('.png', '')} />
        </Paper>
      ))}
    </Box>
  );

  const Row = ({ files, reverse }) => (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        mb: 2.5,
        WebkitMaskImage:
          'linear-gradient(to right, transparent 0, black 6%, black 94%, transparent 100%)',
        maskImage:
          'linear-gradient(to right, transparent 0, black 6%, black 94%, transparent 100%)',
      }}
    >
      <Track files={files} reverse={reverse} />
    </Box>
  );

  return (
    <Box>
      <Row files={LOGOS_ROW1} reverse />
      <Row files={LOGOS_ROW2} reverse={false} />
    </Box>
  );
};

/* ===================== Statistics Table ===================== */
const PlacementStatistics2024 = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const courses = ['CA', 'ACCA', 'CMA USA', 'CMA IND', 'CS'];
  const data = [
    { label: 'Highest CTC', values: [48, 36, 30, 30, 24], icon: <MonetizationOn /> },
    { label: 'Avg. CTC', values: [18, 14.4, 12, 12, 12], icon: <Star /> },
    { label: 'Lowest CTC', values: [7.2, 5.4, 4.2, 4.2, 4.8], icon: <CheckCircle /> },
  ];
  if (isMobile) {
    return (
      <Grid container spacing={3}>
        {courses.map((course, idx) => (
          <Grid item xs={12} sm={6} key={course}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 4,
                p: 0.5,
                background:
                  'linear-gradient(135deg, rgba(10,120,170,0.15), rgba(13,166,223,0.15))',
                height: '100%',
                transition: 'transform 0.3s ease',
                '&:hover': { transform: 'translateY(-4px)' },
              }}
            >
              <CardContent
                sx={{
                  borderRadius: 3.5,
                  backgroundColor: '#fff',
                  p: 3,
                  textAlign: 'center',
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#085b82', mb: 2 }}>
                  {course}
                </Typography>
                {data.map((item) => (
                  <Box key={item.label} sx={{ mb: 2 }}>
                    <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
                      {item.icon}
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                        {item.label}
                      </Typography>
                    </Stack>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#0a6f9f', mt: 0.5 }}>
                      ₹ {item.values[idx]} LPA
                    </Typography>
                  </Box>
                ))}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }
  return (
    <Card
      elevation={2}
      sx={{
        borderRadius: 4,
        overflow: 'hidden',
        border: '1px solid rgba(10,120,170,0.15)',
        backgroundColor: '#fff',
      }}
    >
      <Box sx={{ backgroundColor: '#095d84', color: '#fff', p: 2, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          Placement Statistics 2024
        </Typography>
      </Box>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  backgroundColor: '#095d84',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '1rem',
                }}
              >
                Course
              </TableCell>
              {courses.map((c) => (
                <TableCell
                  key={c}
                  align="center"
                  sx={{
                    backgroundColor: '#095d84',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '1rem',
                  }}
                >
                  {c}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((row) => (
              <TableRow
                key={row.label}
                sx={{
                  '&:nth-of-type(odd)': { backgroundColor: '#f8fbff' },
                  '&:hover': { backgroundColor: '#e6f7ff' },
                }}
              >
                <TableCell
                  sx={{
                    fontWeight: 700,
                    color: '#085b82',
                    borderRight: '1px solid #e0e0e0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  {row.icon}
                  {row.label}
                </TableCell>
                {row.values.map((val, j) => (
                  <TableCell
                    key={j}
                    align="center"
                    sx={{ fontWeight: 800, color: '#0a6f9f', fontSize: '1.1rem' }}
                  >
                    ₹ {val} LPA
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
};

/* ===================== Hero Wave ===================== */
const HeroWave = () => (
  <Box
    aria-hidden
    sx={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: -1,
      lineHeight: 0,
      transform: 'translateZ(0)',
      pointerEvents: 'none',
      zIndex: 2,
    }}
  >
    <svg width="100%" height="64" viewBox="0 0 1440 64" preserveAspectRatio="none">
      <path
        d="M0,32 C160,48 320,48 480,32 C640,16 800,0 960,8 C1120,16 1280,48 1440,56 L1440,64 L0,64 Z"
        fill="#fff"
      />
    </svg>
  </Box>
);

const Home = () => {
  const theme = useTheme();
  const prefersReducedMotion = usePRM();
  const [statistics, setStatistics] = useState([]);
  const [featuredJobs, setFeaturedJobs] = useState([]);

  // ---------- FAQ state ----------
  const [faqGroups, setFaqGroups] = useState([]);
  const [faqTab, setFaqTab] = useState(null);
  const [faqLoading, setFaqLoading] = useState(true);
  const [faqError, setFaqError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, j] = await Promise.all([statisticsAPI.getAll(), jobAPI.getAll()]);
        setStatistics(normalizeStatistics(s?.data));

        const list = Array.isArray(j?.data) ? j.data : [];
        const nonIntern = list.filter((job) => {
          const t = `${job?.title ?? ''} ${job?.type ?? ''}`.toLowerCase();
          return !t.includes('intern');
        });
        const top3 = nonIntern.slice(0, 3);
        setFeaturedJobs(top3.length ? top3 : getFallbackJobs());
      } catch {
        setStatistics([
          { icon: 'people', label: 'Students', value: 5000 },
          { icon: 'business', label: 'Partner Companies', value: 250 },
          { icon: 'trending', label: 'Successful Placements', value: 4500 },
          { icon: 'school', label: 'Avg Package (LPA)', value: 12 },
        ]);
        setFeaturedJobs(getFallbackJobs());
      }
    })();
  }, []);

  // ---------- fetch FAQs from backend ----------
  useEffect(() => {
    (async () => {
      setFaqLoading(true);
      setFaqError('');
      try {
        const res = await axios.get('/api/faq/sections/public/');
        const sections = Array.isArray(res.data) ? res.data : [];
        const mapped = sections
          .map((s) => ({
            key: String(s.id),
            short: s.name,
            items: (s.faqs || [])
              .filter((f) => f.is_active !== false)
              .map((f) => ({ q: f.question, a: f.answer })),
          }))
          .filter((g) => g.items.length > 0);

        setFaqGroups(mapped);
        if (mapped.length && !faqTab) setFaqTab(mapped[0].key);
      } catch (e) {
        setFaqError('Unable to load FAQs right now.');
        const fallback = [{
          key: 'General',
          short: 'General',
          items: [
            { q: 'How do I register for the placement drive?', a: 'Sign up on the portal and complete your profile.' },
            { q: 'Is there a registration fee?', a: 'No, participation is free.' },
          ],
        }];
        setFaqGroups(fallback);
        if (!faqTab) setFaqTab(fallback[0].key);
      } finally {
        setFaqLoading(false);
      }
    })();
  }, []); // load once on mount

  const getFallbackJobs = () => [
    { id: 1, title: 'Accountant', company: 'EY', location: 'Anywhere in India', last_date: '2025-11-19' },
    { id: 2, title: 'Data Analyst', company: 'Infosys', location: 'Pune', last_date: '2025-12-05' },
    { id: 3, title: 'Business Analyst', company: 'Accenture', location: 'Mumbai', last_date: '2025-11-28' },
  ];

  const stats = useMemo(() => {
    const by = (label) => statistics.find((s) => s.label.toLowerCase().includes(label));
    return [
      by('students') || { icon: 'people', label: 'Students', value: 5000 },
      by('companies') || { icon: 'business', label: 'Partner Companies', value: 250 },
      by('placement') || { icon: 'trending', label: 'Successful Placements', value: 4500 },
      statistics.find((s) => s.label.toLowerCase().includes('avg')) || {
        icon: 'school',
        label: 'Avg Package (LPA)',
        value: 12,
      },
    ];
  }, [statistics]);

  /* ===================== Testimonials ===================== */
  const [testimonials, setTestimonials] = useState([]);
  const [tIndex, setTIndex] = useState(0);
  const total = testimonials.length;

  useEffect(() => {
    (async () => {
      try {
        const res = await testimonialsAPI.getPublic();
        setTestimonials(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        console.error('Failed to load testimonials', e);
        setTestimonials([]);
      }
    })();
  }, []);

  // smoother autoplay (no visible progress bar)
  const step = 1;
  const AUTOPLAY_MS = 5500;
  const [paused, setPaused] = useState(false);
  const rafRef = useRef(null);
  const tickStartRef = useRef(null);

  const nextTestimonials = () => total && setTIndex((i) => (i + step) % total);
  const prevTestimonials = () => total && setTIndex((i) => (i - step + total) % total);

  useEffect(() => {
    if (prefersReducedMotion || total <= 1) return;

    const loop = (now) => {
      if (paused) {
        tickStartRef.current = now;
      } else {
        if (!tickStartRef.current) tickStartRef.current = now;
        const elapsed = now - tickStartRef.current;
        if (elapsed >= AUTOPLAY_MS) {
          tickStartRef.current = now;
          nextTestimonials();
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [total, prefersReducedMotion, paused]);

  const pageSize = Math.min(3, total);
  const visibleTestimonials = useMemo(() => {
    if (total === 0) return [];
    if (total <= 3) return testimonials.slice(0, total);

    const wrapped = [
      ...testimonials.slice(tIndex, tIndex + pageSize),
      ...testimonials.slice(0, Math.max(0, tIndex + pageSize - total)),
    ];
    const seen = new Set();
    const unique = [];
    for (const t of wrapped) {
      const key = t.id ?? `${t.name}|${(t.testimonial || '').slice(0, 64)}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(t);
      }
    }
    return unique.slice(0, pageSize);
  }, [testimonials, total, tIndex, pageSize]);

  const dotsCount = Math.max(1, Math.min(6, total || 1));
  const activeDot = total ? (tIndex % dotsCount) : 0;

  const initialsOf = (name = '') =>
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  /* ===================== Gallery Preview (3 items) ===================== */
  const [galleryItems, setGalleryItems] = useState([]);

  const toAbsoluteUrl = (u) => {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    const base = (api?.defaults?.baseURL || '').replace(/\/api\/?$/, '/');
    return `${base.replace(/\/+$/, '/')}${String(u).replace(/^\/+/, '')}`;
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await galleryAPI.getAll();
        const all = (res.data || []).map((it) => ({
          ...it,
          _media: toAbsoluteUrl(it.media_file || it.media_url),
        }));
        // pick 3 latest (fallback to first three)
        const sorted = all.sort((a, b) => {
          const ad = new Date(a.created_at || a.updated_at || 0).getTime();
          const bd = new Date(b.created_at || b.updated_at || 0).getTime();
          return bd - ad;
        });
        setGalleryItems(sorted.slice(0, 3));
      } catch (e) {
        setGalleryItems([]);
      }
    })();
  }, []);

  const renderFaqItems = (items) => (
    <Box>
      {items.map((item, i) => (
        <Accordion
          key={`${item.q}-${i}`}
          elevation={0}
          disableGutters
          sx={{
            mb: 1.2,
            borderRadius: 3,
            backgroundColor: '#fff',
            border: '1px solid rgba(0,0,0,0.08)',
            '&:before': { display: 'none' },
            overflow: 'hidden',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMore sx={{ color: '#0a6f9f' }} />}>
            <Typography sx={{ fontWeight: 700, color: '#0a6f9f' }}>{item.q}</Typography>
          </AccordionSummary>
          <Divider />
          <AccordionDetails>
            <Typography color="text.secondary">{item.a}</Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );

  return (
    <Box>
      <GlobalStyles styles={{ 'html, body, #root': { overflowX: 'hidden', width: '100%', maxWidth: '100%' } }} />

      {/* ============================== HERO ============================== */}
      <Box
        sx={{
          position: 'relative',
          color: '#fff',
          pt: { xs: 8, sm: 10, md: 12 },
          pb: 0,
          overflow: 'hidden',
          minHeight: { xs: 520, sm: 560, md: 640 },
          background: 'linear-gradient(160deg, #085b82 0%, #066d9a 40%, #0787bb 100%)',
          backgroundSize: '220% 220%',
          animation: prefersReducedMotion ? 'none' : `${gradientShift} 18s ease infinite`,
          boxShadow: 'inset 0 -80px 120px rgba(0,0,0,0.08)',
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, md: 3 }, position: 'relative', zIndex: 1 }}>
          <Grid container spacing={0} alignItems="center" sx={{ minHeight: { xs: 420, sm: 460, md: 520 } }}>
            {/* LEFT */}
            <Grid item xs={12} md={6} sx={{ pr: { md: 4 } }}>
              <Box sx={{ animation: `${fadeSoft} .6s ease both` }}>
                <Chip
                  icon={<TaskAlt sx={{ color: '#fff !important' }} />}
                  label="Your Career Journey Starts Here"
                  sx={{
                    mb: 2.5,
                    color: '#fff',
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    borderRadius: 999,
                    px: 1.5,
                    '& .MuiChip-icon': { color: '#fff' },
                  }}
                />
                <Typography
                  variant="h2"
                  sx={{ fontWeight: 900, letterSpacing: -1, lineHeight: 1.1, whiteSpace: { xs: 'normal', md: 'nowrap' }, color: '#fff' }}
                >
                  Land Your Dream Job
                </Typography>
                <Typography variant="h2" sx={{ fontWeight: 900, letterSpacing: -1, lineHeight: 1.1 }}>
                  <Box component="span" sx={{ color: '#fff' }}>with </Box>
                  <Box component="span" sx={{ color: '#ffd861' }}>IIC Lakshya!</Box>
                </Typography>
                <Typography sx={{ mt: 2, opacity: 0.95, maxWidth: 600 }}>
                  Your gateway to successful career opportunities. Connect with top companies and
                  land your dream job.
                </Typography>
                <Stack direction="row" spacing={2.5} sx={{ mt: 4, flexWrap: 'wrap' }}>
                  <Button
                    component={Link}
                    to="/register"
                    variant="contained"
                    endIcon={<WorkOutline />}
                    sx={{
                      px: 3,
                      py: 1.4,
                      borderRadius: 2,
                      fontWeight: 800,
                      textTransform: 'none',
                      background: 'linear-gradient(135deg, #0b6fb3 0%, #0f8dcd 60%, #10a6df 100%)',
                      boxShadow: '0 12px 26px rgba(16,166,223,0.35)',
                    }}
                  >
                    Register Now
                  </Button>
                  <Button
                    component={Link}
                    to="/jobs"
                    variant="outlined"
                    sx={{
                      px: 3,
                      py: 1.4,
                      borderRadius: 2,
                      fontWeight: 800,
                      textTransform: 'none',
                      color: '#fff',
                      borderColor: 'rgba(255,255,255,0.7)',
                    }}
                  >
                    Browse Jobs
                  </Button>
                </Stack>

                {/* ======== ONLY CHANGED SECTION: "Verified/Expert/Real-time" chips responsive for mobile ======== */}
                <Box sx={{ mt: 3 }}>
                  {/* Mobile (xs): 3 chips in a single row */}
                  <Grid container spacing={1} sx={{ display: { xs: 'flex', sm: 'none' } }}>
                    <Grid item xs={4}>
                      <Chip
                        icon={<TaskAlt />}
                        label="Verified"
                        sx={{
                          width: '100%',
                          justifyContent: 'center',
                          backgroundColor: 'rgba(255,255,255,0.12)',
                          color: '#fff',
                          '& .MuiChip-label': { fontSize: '0.7rem' },
                          '& .MuiChip-icon': { mr: 0.5 },
                        }}
                      />
                    </Grid>
                    <Grid item xs={4}>
                      <Chip
                        icon={<ShieldOutlined />}
                        label="Mentors"
                        sx={{
                          width: '100%',
                          justifyContent: 'center',
                          backgroundColor: 'rgba(255,255,255,0.12)',
                          color: '#fff',
                          '& .MuiChip-label': { fontSize: '0.7rem' },
                          '& .MuiChip-icon': { mr: 0.5 },
                        }}
                      />
                    </Grid>
                    <Grid item xs={4}>
                      <Chip
                        icon={<FlashOn />}
                        label="Real-time"
                        sx={{
                          width: '100%',
                          justifyContent: 'center',
                          backgroundColor: 'rgba(255,255,255,0.12)',
                          color: '#fff',
                          '& .MuiChip-label': { fontSize: '0.7rem' },
                          '& .MuiChip-icon': { mr: 0.5 },
                        }}
                      />
                    </Grid>
                  </Grid>

                  {/* sm and up: original layout unchanged */}
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ mt: 0, flexWrap: 'wrap', display: { xs: 'none', sm: 'flex' } }}
                  >
                    <Chip icon={<TaskAlt />} label="Verified Employers" sx={{ backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
                    <Chip icon={<ShieldOutlined />} label="Expert Mentors" sx={{ backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
                    <Chip icon={<FlashOn />} label="Real-time Updates" sx={{ backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
                  </Stack>
                </Box>
                {/* ======== /ONLY CHANGED SECTION ======== */}
              </Box>
            </Grid>

            {/* RIGHT image */}
            <Grid item xs={12} md={6} sx={{ position: 'relative' }}>
              <Box sx={{ position: 'relative', height: { xs: 300, sm: 360, md: 520 } }}>
                <Box
                  sx={{
                    position: 'absolute',
                    right: { xs: '-20%', md: '-8%' },
                    bottom: '10%',
                    width: { xs: 260, sm: 340, md: 460 },
                    height: { xs: 260, sm: 340, md: 460 },
                    borderRadius: '50%',
                    filter: 'blur(40px)',
                    background: 'radial-gradient(closest-side, rgba(255,216,97,0.35), rgba(255,216,97,0) 70%)',
                    zIndex: 1,
                  }}
                />
                <Box
                  component="img"
                  src="/media/assets/devika-lal.png"
                  alt="Placement Portal hero"
                  sx={{
                    position: 'absolute',
                    right: { xs: '50%', md: 0 },
                    transform: { xs: 'translateX(50%)', md: 'none' },
                    bottom: { xs: -6, sm: -10, md: -14, lg: -18 },
                    width: 'min(92%, 560px)',
                    maxWidth: { xs: 340, sm: 420, md: 500, lg: 560 },
                    height: 'auto',
                    display: 'block',
                    objectFit: 'contain',
                    pointerEvents: 'none',
                    userSelect: 'none',
                    zIndex: 1,
                  }}
                />
              </Box>
            </Grid>
          </Grid>
        </Container>
        <HeroWave />
      </Box>
      {/* ============================== /HERO ============================== */}

      {/* ============================== OUR SUCCESS BY NUMBERS ============================== */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 10 }, position: 'relative' }}>
        <SectionHeader title="Our Success by Numbers" subtitle="Making a real impact on student careers" />
        <Grid container spacing={3.5}>
          {stats.map((s, i) => (
            <Grid key={i} item xs={12} sm={6} md={3}>
              <Box
                sx={{
                  p: 0.75,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, rgba(13,166,223,0.35), rgba(8,91,130,0.35))',
                }}
              >
                <Card
                  elevation={0}
                  sx={{
                    borderRadius: 4.5,
                    height: '100%',
                    backgroundColor: '#fff',
                    position: 'relative',
                    overflow: 'hidden',
                    '&:before': {
                      content: '""',
                      position: 'absolute',
                      inset: 0,
                      background:
                        'radial-gradient(1200px 300px at -20% -20%, rgba(16,166,223,0.05), transparent 60%)',
                    },
                    transition: 'transform .25s ease, box-shadow .25s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 18px 40px rgba(16,166,223,0.18), 0 2px 6px rgba(8,91,130,0.08)',
                    },
                  }}
                >
                  <CardContent
                    sx={{
                      position: 'relative',
                      zIndex: 1,
                      p: 3.25,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: 1.25,
                    }}
                  >
                    <Box sx={{ position: 'relative' }}>
                      <Avatar
                        sx={{
                          width: 72,
                          height: 72,
                          bgcolor: '#0a617f',
                          color: '#ffd861',
                          boxShadow: '0 10px 18px rgba(8,97,127,0.25)',
                        }}
                      >
                        {getIcon(s.icon)}
                      </Avatar>
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: -6,
                          borderRadius: '50%',
                          border: '2px solid rgba(16,166,223,0.25)',
                        }}
                      />
                    </Box>
                    <Typography variant="h2" sx={{ fontWeight: 900, color: '#0a5776', lineHeight: 1, mt: 0.5 }}>
                      <AnimatedNumber value={Number(s.value)} />
                      {s.label.toLowerCase().includes('avg') ? '' : '+'}
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                      {s.label}
                    </Typography>
                  </CardContent>
                </Card>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Container>
      {/* ============================== /OUR SUCCESS ============================== */}

      {/* ============================== FEATURED OPPORTUNITIES ============================== */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          py: { xs: 8, md: 10 },
          background: 'linear-gradient(180deg, #083a64 0%, #0a5c93 45%, #cfe9ff 100%)',
        }}
      >
        {/* animated aurora decoration */}
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: -160,
            zIndex: 0,
            pointerEvents: 'none',
            '&:before, &:after': {
              content: '""',
              position: 'absolute',
              width: 720,
              height: 720,
              borderRadius: '50%',
              filter: 'blur(80px)',
              opacity: 0.45,
              background:
                'conic-gradient(from 120deg at 50% 50%, rgba(16,166,223,.55), rgba(255,255,255,.5), rgba(11,111,179,.55), rgba(16,166,223,.55))',
              animation: `${auroraDrift} 26s ease-in-out infinite`,
            },
            '&:before': { top: -40, left: -60 },
            '&:after': { bottom: -40, right: -60, animationDelay: '8s' },
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -0.5, color: '#fff' }}>
              Featured Opportunities
            </Typography>
            <Typography sx={{ mt: 1, color: 'rgba(255,255,255,0.9)' }}>
              Latest job openings from top companies
            </Typography>
          </Box>

          <Grid container spacing={3.5} mb={4}>
            {featuredJobs.map((job) => {
              const deadline = job.last_date || job.lastDate || job.deadline || null;
              const posted = job.posted || job.created_at || job.createdAt || null;

              return (
                <Grid key={job.id} item xs={12} md={4}>
                  <Card
                    elevation={0}
                    sx={{
                      borderRadius: 4,
                      height: '100%',
                      overflow: 'hidden',
                      position: 'relative',
                      background: 'linear-gradient(145deg, rgba(255,255,255,0.92), rgba(255,255,255,0.82))',
                      border: '1px solid rgba(255,255,255,0.65)',
                      boxShadow: '0 12px 30px rgba(2,31,55,0.20), inset 0 1px 0 rgba(255,255,255,0.45)',
                      backdropFilter: 'blur(8px)',
                      transition: 'transform .25s ease, box-shadow .25s ease',
                      '&:hover': {
                        transform: 'translateY(-6px)',
                        boxShadow: '0 20px 44px rgba(2,31,55,0.26), inset 0 1px 0 rgba(255,255,255,0.6)',
                      },
                      '&:before': {
                        content: '""',
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 0,
                        height: 6,
                        background: 'linear-gradient(90deg, #0b6fb3, #10a6df)',
                      },
                    }}
                  >
                    <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <Typography variant="h6" sx={{ fontWeight: 900, color: '#074e6b', mb: 0.75 }}>
                        {job.title}
                      </Typography>

                      <Typography sx={{ fontWeight: 700, color: '#0a6f9f', mb: 1.5 }}>
                        {job.company}
                      </Typography>

                      <Stack spacing={1} mb={2}>
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1.25}
                          sx={{
                            px: 1.25,
                            py: 0.8,
                            borderRadius: 999,
                            backgroundColor: '#eef6ff',
                            width: 'fit-content',
                            border: '1px solid rgba(11,111,179,0.12)',
                          }}
                        >
                          <Public fontSize="small" sx={{ color: '#0a6f9f' }} />
                          <Typography variant="body2" sx={{ color: '#0a6f9f', fontWeight: 700 }}>
                            {job.location}
                          </Typography>
                        </Stack>

                        {(deadline || posted) && (
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1.25}
                            sx={{
                              px: 1.25,
                              py: 0.8,
                              borderRadius: 999,
                              backgroundColor: '#eef6ff',
                              width: 'fit-content',
                              border: '1px solid rgba(11,111,179,0.12)',
                            }}
                          >
                            <AccessTime fontSize="small" sx={{ color: '#0a6f9f' }} />
                            <Typography variant="body2" sx={{ color: '#0a6f9f', fontWeight: 700 }}>
                              {deadline ? `Last date: ${deadline}` : posted}
                            </Typography>
                          </Stack>
                        )}
                      </Stack>

                      <Button
                        fullWidth
                        component={Link}
                        to={`/jobs/${job.id}`}
                        variant="contained"
                        sx={{
                          mt: 'auto',
                          textTransform: 'none',
                          fontWeight: 900,
                          borderRadius: 3,
                          py: 1.25,
                          position: 'relative',
                          overflow: 'hidden',
                          background: 'linear-gradient(135deg, #0b6fb3, #10a6df)',
                          boxShadow: '0 12px 26px rgba(16,166,223,0.28)',
                          '&:hover': { background: 'linear-gradient(135deg, #0a65a4, #0f98d6)' },
                          '&:after': {
                            content: '""',
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: 0,
                            width: '40%',
                            background:
                              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.55) 50%, rgba(255,255,255,0) 100%)',
                            transform: 'translateX(-120%) skewX(-20deg)',
                            animation: `${shine} 2.4s ease-in-out infinite`,
                          },
                        }}
                      >
                        View Details
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          <Stack alignItems="center">
            <Button
              component={Link}
              to="/jobs"
              endIcon={<WorkOutline />}
              variant="contained"
              sx={{
                px: 4,
                py: 1.5,
                borderRadius: 999,
                fontWeight: 900,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #0b6fb3, #10a6df)',
                boxShadow: '0 12px 28px rgba(16,166,223,0.32)',
                position: 'relative',
                overflow: 'hidden',
                '&:hover': { background: 'linear-gradient(135deg, #0a65a4, #0f98d6)' },
                '&:after': {
                  content: '""',
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,.35)',
                },
              }}
            >
              View All Opportunities
            </Button>
          </Stack>
        </Container>
      </Box>
      {/* ============================== /FEATURED OPPORTUNITIES ============================== */}

      {/* ============================== PLACEMENT STATS TABLE ============================== */}
      <Box sx={{ background: '#f6f9ff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <SectionHeader title="Placement Statistics 2024" subtitle="Real numbers, real success. Your future starts here." />
          <PlacementStatistics2024 />
        </Container>
      </Box>

      {/* ============================== PARTNERS ============================== */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <SectionHeader title="Trusted by Leading Companies" subtitle="Industry partnerships for better opportunities" />
        <PartnersMarquee />
      </Container>

      {/* ============================== SUCCESS STORIES ============================== */}
      <Box sx={{ background: '#f6f9ff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <SectionHeader title="Success Stories" subtitle="Hear from our successful students" />
        </Container>

        <Container
          maxWidth="lg"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <Box sx={{ position: 'relative', overflow: 'visible' }}>
            {/* Nav buttons */}
            {total > 1 && (
              <>
                <IconButton
                  aria-label="previous testimonials"
                  onClick={prevTestimonials}
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: { xs: -6, sm: -28, md: -56, lg: -72 },
                    transform: 'translateY(-50%)',
                    zIndex: 2,
                    bgcolor: '#fff',
                    border: '1px solid rgba(0,0,0,0.12)',
                    width: 48,
                    height: 48,
                    '&:hover': { bgcolor: '#f5f5f5' },
                  }}
                >
                  <ArrowBackIosNew fontSize="small" />
                </IconButton>
                <IconButton
                  aria-label="next testimonials"
                  onClick={nextTestimonials}
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    right: { xs: -6, sm: -28, md: -56, lg: -72 },
                    transform: 'translateY(-50%)',
                    zIndex: 2,
                    bgcolor: '#fff',
                    border: '1px solid rgba(0,0,0,0.12)',
                    width: 48,
                    height: 48,
                    '&:hover': { bgcolor: '#f5f5f5' },
                  }}
                >
                  <ArrowForwardIos fontSize="small" />
                </IconButton>
              </>
            )}

            {/* page animation wrapper */}
            <Box key={tIndex} sx={{ animation: `${fadeSoft} .5s ease both` }}>
              <Grid container spacing={3}>
                {visibleTestimonials.map((t, cardIdx) => {
                  const isVideo = (t.media_type || '').toLowerCase() === 'video';
                  const videoSrc = t.video_url_resolved || t.video_url || '';
                  return (
                    <Grid key={t.id ?? `${t.name}-${cardIdx}`} item xs={12} sm={6} md={4}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 3,
                          borderRadius: 4,
                          border: '1px solid rgba(0,0,0,0.06)',
                          height: '100%',
                          transition: 'transform 400ms cubic-bezier(.2,.8,.2,1), box-shadow 300ms',
                          '&:hover': {
                            transform: 'translateY(-6px)',
                            boxShadow: '0 14px 30px rgba(2,31,55,0.12)',
                          },
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 1.25,
                          backgroundColor: '#fff',
                        }}
                      >
                        {isVideo ? (
                          <>
                            <VideoPlayer src={videoSrc} />
                            <Box>
                              <Typography sx={{ fontWeight: 700 }}>{t.name}</Typography>
                              <Typography variant="body2" color="text.secondary">
                                {t.designation}{t.company ? ` @ ${t.company}` : ''}
                              </Typography>
                            </Box>
                          </>
                        ) : (
                          <>
                            <Typography color="text.secondary" sx={{ mb: 2 }}>
                              {t.testimonial}
                            </Typography>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Avatar src={t.photo_url || ''} sx={{ bgcolor: '#095d84' }}>
                                {!t.photo_url ? initialsOf(t.name) : ''}
                              </Avatar>
                              <Box>
                                <Typography sx={{ fontWeight: 700 }}>{t.name}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {t.designation}{t.company ? ` @ ${t.company}` : ''}
                                </Typography>
                              </Box>
                            </Stack>
                          </>
                        )}
                      </Paper>
                    </Grid>
                  );
                })}
                {!total && (
                  <Grid item xs={12}>
                    <Typography align="center" color="text.secondary">
                      No testimonials available yet.
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Box>

            {/* dots */}
            {total > 1 && (
              <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 3 }}>
                {Array.from({ length: dotsCount }).map((_, i) => (
                  <Box
                    key={i}
                    onClick={() => {
                      setTIndex(i % (total || 1));
                      tickStartRef.current = null;
                    }}
                    sx={{
                      width: i === activeDot ? 20 : 10,
                      height: 10,
                      borderRadius: 999,
                      cursor: 'pointer',
                      transition: 'all 220ms ease',
                      backgroundColor: i === activeDot ? '#10a6df' : 'rgba(10,111,159,0.25)',
                    }}
                  />
                ))}
              </Stack>
            )}
          </Box>
        </Container>
      </Box>

      {/* ============================== GALLERY PREVIEW ============================== */}
      <Box sx={{ background: '#fff', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <SectionHeader title="From our Gallery" subtitle="Snapshots & moments from our programs" />
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {galleryItems.map((it) => {
              const isPhoto = it.media_type === 'photo';
              return (
                <Grid key={it.id} item xs={12} sm={4}>
                  <Box
                    sx={{
                      position: 'relative',
                      borderRadius: 3,
                      overflow: 'hidden',
                      aspectRatio: '4 / 3',
                      background: '#f6f6f6',
                      boxShadow: '0 1px 10px rgba(0,0,0,0.06)',
                    }}
                  >
                    {isPhoto ? (
                      <img
                        src={it._media}
                        alt={it.program_name || ''}
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <>
                        <video
                          src={it._media}
                          muted
                          playsInline
                          preload="metadata"
                          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            display: 'grid',
                            placeItems: 'center',
                            background: 'linear-gradient(to top, rgba(0,0,0,.35), rgba(0,0,0,.05))',
                          }}
                        >
                          <PlayCircleOutline sx={{ fontSize: 64, color: '#fff' }} />
                        </Box>
                      </>
                    )}
                  </Box>
                </Grid>
              );
            })}
            {galleryItems.length === 0 && (
              <Grid item xs={12}>
                <Typography align="center" color="text.secondary">No media to show right now.</Typography>
              </Grid>
            )}
          </Grid>

          <Stack alignItems="center">
            <Button
              component={Link}
              to="/gallery"
              variant="contained"
              sx={{
                px: 4,
                py: 1.25,
                borderRadius: 999,
                fontWeight: 900,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #0b6fb3, #10a6df)',
                boxShadow: '0 10px 22px rgba(16,166,223,0.28)',
                '&:hover': { background: 'linear-gradient(135deg, #0a65a4, #0f98d6)' },
              }}
            >
              Explore more
            </Button>
          </Stack>
        </Container>
      </Box>
      {/* ============================== /GALLERY PREVIEW ============================== */}

      {/* ============================== FAQ ============================== */}
      <Box sx={{ background: 'linear-gradient(180deg, #f6f9ff 0%, #ffffff 100%)', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <SectionHeader title="Frequently Asked Questions" />
          <Grid container spacing={6} alignItems="flex-start">
            <Grid item xs={12} md={5}>
              <Box sx={{ position: { md: 'sticky' }, top: { md: 96 } }}>
                <Box
                  component="img"
                  src="/media/assets/faq.png"
                  alt="FAQ"
                  sx={{
                    width: '100%',
                    maxWidth: 520,
                    display: 'block',
                    mx: { xs: 'auto', md: 0 },
                    mb: 2,
                    filter: 'drop-shadow(0 16px 28px rgba(16,166,223,0.20))',
                  }}
                />
                <Typography variant="h5" sx={{ fontWeight: 900, color: '#085b82', textAlign: { xs: 'center', md: 'left' } }}>
                  Got questions? We’ve got answers.
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} md={7}>
              {faqLoading ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <CircularProgress size={24} />
                </Box>
              ) : faqGroups.length === 0 ? (
                <Typography color="text.secondary">
                  {faqError || 'FAQs will appear here once added by the admin.'}
                </Typography>
              ) : (
                <>
                  <Tabs
                    value={faqTab}
                    onChange={(_, v) => setFaqTab(v)}
                    variant="scrollable"
                    allowScrollButtonsMobile
                    sx={{
                      mb: 2,
                      '& .MuiTabs-indicator': { display: 'none' }, // hide the line
                    }}
                  >
                    {faqGroups.map((g) => (
                      <Tab
                        key={g.key}
                        value={g.key}
                        label={g.short}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 800,
                          color: '#085b82',
                          mr: 0.5,
                          '&.Mui-selected': { color: '#0a6f9f', fontWeight: 900 },
                        }}
                      />
                    ))}
                  </Tabs>
                  {renderFaqItems(faqGroups.find((g) => g.key === faqTab)?.items || [])}
                </>
              )}
            </Grid>
          </Grid>
        </Container>
      </Box>
    </Box>
  );
};

export default Home;
