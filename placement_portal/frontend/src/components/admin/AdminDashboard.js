import React, { useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, CardActionArea, Paper,
  Chip, Stack, Breadcrumbs, Link as MuiLink, Collapse, Button,
  Table, TableHead, TableRow, TableCell, TableBody, alpha, Tooltip,
  Fade, Grow, Zoom, Slide, keyframes
} from '@mui/material';
import { People, Work, Assignment, Person, Download as DownloadIcon, Visibility, VisibilityOff } from '@mui/icons-material';
import { studentAPI, jobAPI, applicationAPI, mentorAPI } from '../../services/api';

/* Lakshya Commerce inspired color palette */
const COLORS = {
  primary: '#2563eb',
  secondary: '#7c3aed',
  success: '#059669',
  warning: '#d97706',
  background: '#f8fafc',
  surface: '#ffffff',
  textPrimary: '#1e293b',
  textSecondary: '#64748b',
  gradient: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)'
};

/* Custom Animations */
const floatAnimation = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-5px); }
`;

const pulseGlow = keyframes`
  0%, 100% { box-shadow: 0 0 20px rgba(37, 99, 235, 0.2); }
  50% { box-shadow: 0 0 30px rgba(37, 99, 235, 0.4); }
`;

const slideInFromBottom = keyframes`
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
`;

const bounceIn = keyframes`
  0% { opacity: 0; transform: scale(0.8); }
  60% { opacity: 1; transform: scale(1.05); }
  100% { opacity: 1; transform: scale(1); }
`;

const shimmer = keyframes`
  0% { background-position: -200px 0; }
  100% { background-position: calc(200px + 100%) 0; }
`;

/* CSV helpers (Unique Code, Name, Email only for table rows) */
const toCSV = (rows) => {
  if (!rows?.length) return '';
  const header = ['Unique Code', 'Name', 'Email'];
  const escape = (v) => `"${String(v ?? '').replaceAll('"', '""').replaceAll('\n', ' ')}"`;
  const body = rows.map((r) => [r.unique_code, r.full_name, r.email].map(escape).join(','));
  return [header.join(','), ...body].join('\n');
};

const downloadCSV = (rows, filename = 'students.csv') => {
  const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.setAttribute('download', filename);
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ students: 0, jobs: 0, applications: 0, mentors: 0 });
  const [students, setStudents] = useState([]);

  // panel state
  const [panelOpen, setPanelOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState(null);      // 'offline' | 'online-hybrid'
  const [selectedCampus, setSelectedCampus] = useState(null);  // campus name when mode === 'offline'

  useEffect(() => {
    const load = async () => {
      try {
        const [s, j, a, m] = await Promise.all([
          studentAPI.getAll(),  // must return mode_of_study & lakshya_campus (backend change above)
          jobAPI.getAll(),
          applicationAPI.getAll(),
          mentorAPI.getAll(),
        ]);
        const list = s?.data ?? [];
        setStudents(list);
        setStats({
          students: list.length,
          jobs: (j?.data ?? []).length,
          applications: (a?.data ?? []).length,
          mentors: (m?.data ?? []).length,
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  /* -------- Mode counts -------- */
  const modeCounts = useMemo(() => {
    let offline = 0, onlineHybrid = 0;
    for (const s of students) {
      const m = String(s.mode_of_study || '').toLowerCase();
      if (m === 'online' || m === 'hybrid' || m === 'online/hybrid') onlineHybrid++;
      else offline++; // default bucket is offline if empty/unknown
    }
    return { offline, onlineHybrid };
  }, [students]);

  /* -------- Campus counts (for OFFLINE only) -------- */
  const campusCounts = useMemo(() => {
    if (selectedMode !== 'offline') return {};
    const map = {};
    for (const s of students) {
      const m = String(s.mode_of_study || '').toLowerCase();
      if (m && m !== 'offline') continue; // only offline
      const campus = s.lakshya_campus || 'Unknown';
      map[campus] = (map[campus] || 0) + 1;
    }
    return map;
  }, [students, selectedMode]);

  /* -------- Rows for the details table -------- */
  const detailsRows = useMemo(() => {
    // For Online/Hybrid: show all online/hybrid students
    if (selectedMode === 'online-hybrid') {
      return students.filter((s) => {
        const m = String(s.mode_of_study || '').toLowerCase();
        return m === 'online' || m === 'hybrid' || m === 'online/hybrid';
      });
    }
    // For Offline + campus selected: show only that campus
    if (selectedMode === 'offline' && selectedCampus) {
      return students.filter((s) => {
        const m = String(s.mode_of_study || '').toLowerCase();
        const campus = s.lakshya_campus || 'Unknown';
        return (m === '' || m === 'offline') && campus === selectedCampus;
      });
    }
    return [];
  }, [students, selectedMode, selectedCampus]);

  /* -------- UI cards at the top -------- */
  const statCards = [
    {
      title: 'Total Students',
      value: stats.students,
      icon: <People />,
      color: COLORS.primary,
      onClick: () => { setPanelOpen((v) => !v); setSelectedMode(null); setSelectedCampus(null); },
      clickable: true,
    },
    { title: 'Active Jobs', value: stats.jobs, icon: <Work />, color: COLORS.success },
    { title: 'Applications', value: stats.applications, icon: <Assignment />, color: COLORS.warning },
    { title: 'Mentors', value: stats.mentors, icon: <Person />, color: COLORS.secondary },
  ];

  return (
    <Box sx={{ 
      background: COLORS.background, 
      minHeight: '100vh', 
      p: 3,
      animation: `${slideInFromBottom} 0.6s ease-out`,
    }}>
      
      {/* Animated Background Elements */}
      <Box
        sx={{
          position: 'fixed',
          top: '10%',
          left: '5%',
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${alpha(COLORS.primary, 0.03)} 0%, transparent 70%)`,
          animation: `${floatAnimation} 8s ease-in-out infinite`,
          zIndex: 0,
        }}
      />
      <Box
        sx={{
          position: 'fixed',
          bottom: '15%',
          right: '8%',
          width: 150,
          height: 150,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${alpha(COLORS.secondary, 0.02)} 0%, transparent 70%)`,
          animation: `${floatAnimation} 6s ease-in-out infinite reverse`,
          zIndex: 0,
        }}
      />

      {/* Header Section */}
      <Box sx={{ mb: 6, position: 'relative', zIndex: 1 }}>
        <Fade in={!loading} timeout={800}>
          <Typography 
            variant="h3" 
            gutterBottom 
            sx={{ 
              fontWeight: 700,
              background: COLORS.gradient,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Admin Dashboard
          </Typography>
        </Fade>
        <Fade in={!loading} timeout={800} style={{ transitionDelay: '200ms' }}>
          <Typography 
            variant="h6" 
            sx={{ 
              color: COLORS.textSecondary,
              fontSize: '1.1rem',
              fontWeight: 400
            }}
          >
            Welcome to the placement portal admin panel
          </Typography>
        </Fade>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 6, position: 'relative', zIndex: 1 }}>
        {statCards.map((card, i) => {
          const Shell = card.clickable ? CardActionArea : React.Fragment;
          const shellProps = card.clickable ? { 
            onClick: card.onClick, 
            sx: { height: '100%' } 
          } : {};
          
          return (
            <Grow in={!loading} timeout={600} style={{ transitionDelay: `${i * 100}ms` }} key={i}>
              <Grid item xs={12} sm={6} md={3}>
                <Card 
                  sx={{ 
                    height: '100%',
                    background: COLORS.surface,
                    border: 'none',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                    borderRadius: 3,
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    overflow: 'hidden',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '3px',
                      background: `linear-gradient(90deg, ${card.color}, ${alpha(card.color, 0.5)})`,
                      transform: 'scaleX(0)',
                      transition: 'transform 0.3s ease',
                    },
                    '&:hover': card.clickable ? {
                      transform: 'translateY(-6px)',
                      boxShadow: `0 12px 30px ${alpha(card.color, 0.15)}`,
                      '&::before': {
                        transform: 'scaleX(1)',
                      },
                      '& .stat-icon': {
                        animation: `${floatAnimation} 2s ease-in-out infinite`,
                      }
                    } : {},
                  }}
                >
                  <Shell {...shellProps}>
                    <CardContent sx={{ p: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                        <Box 
                          className="stat-icon"
                          sx={{ 
                            background: alpha(card.color, 0.1),
                            borderRadius: 2,
                            p: 1,
                            mr: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.3s ease',
                          }}
                        >
                          <Box sx={{ 
                            color: card.color, 
                            fontSize: 28,
                            transition: 'all 0.3s ease',
                          }}>
                            {card.icon}
                          </Box>
                        </Box>
                        <Typography 
                          variant="h6" 
                          sx={{ 
                            color: COLORS.textSecondary,
                            fontWeight: 600,
                            fontSize: '0.95rem',
                            background: loading ? `linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)` : 'none',
                            backgroundSize: '200px 100%',
                            animation: loading ? `${shimmer} 1.5s infinite` : 'none',
                            borderRadius: 1,
                          }}
                        >
                          {card.title}
                        </Typography>
                      </Box>
                      <Typography 
                        variant="h2" 
                        sx={{ 
                          color: card.color,
                          fontWeight: 700,
                          fontSize: '2.5rem',
                          lineHeight: 1.2,
                          background: loading ? `linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)` : 'none',
                          backgroundSize: '200px 100%',
                          animation: loading ? `${shimmer} 1.5s infinite` : 'none',
                          borderRadius: 1,
                        }}
                      >
                        {loading ? '…' : card.value}
                      </Typography>
                    </CardContent>
                  </Shell>
                </Card>
              </Grid>
            </Grow>
          );
        })}
      </Grid>

      {/* Quick Actions with Enhanced Buttons */}
      <Zoom in={!loading} timeout={600} style={{ transitionDelay: '400ms' }}>
        <Paper 
          sx={{ 
            p: 4, 
            mb: 4,
            background: COLORS.surface,
            border: 'none',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            borderRadius: 3,
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '3px',
              background: COLORS.gradient,
              animation: `${slideInFromBottom} 0.6s ease-out`,
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600,
                color: COLORS.textPrimary,
              }}
            >
              Quick Actions
            </Typography>
            
            {/* Action Buttons */}
            <Stack direction="row" spacing={2}>
              <Tooltip title="Open Students panel to view and manage students">
                <Zoom in={!loading} timeout={600} style={{ transitionDelay: '600ms' }}>
                  <Button
                    startIcon={<Visibility />}
                    variant="contained"
                    onClick={() => { setPanelOpen(true); }}
                    sx={{
                      background: COLORS.gradient,
                      borderRadius: 2,
                      px: 3,
                      py: 1,
                      fontWeight: 600,
                      textTransform: 'none',
                      boxShadow: 'none',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        boxShadow: `0 6px 20px ${alpha(COLORS.primary, 0.3)}`,
                        background: COLORS.gradient,
                        transform: 'translateY(-2px)',
                      },
                      '&:active': {
                        transform: 'translateY(0)',
                      },
                    }}
                  >
                    View Students
                  </Button>
                </Zoom>
              </Tooltip>
              
              <Tooltip title="Collapse Students panel">
                <Zoom in={!loading} timeout={600} style={{ transitionDelay: '700ms' }}>
                  <Button
                    startIcon={<VisibilityOff />}
                    variant="outlined"
                    onClick={() => { setPanelOpen(false); }}
                    sx={{
                      borderColor: alpha(COLORS.textSecondary, 0.3),
                      borderRadius: 2,
                      px: 3,
                      py: 1,
                      fontWeight: 600,
                      textTransform: 'none',
                      color: COLORS.textSecondary,
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        borderColor: COLORS.textSecondary,
                        backgroundColor: alpha(COLORS.textSecondary, 0.04),
                        transform: 'translateY(-2px)',
                        boxShadow: `0 4px 15px ${alpha(COLORS.textSecondary, 0.1)}`,
                      },
                      '&:active': {
                        transform: 'translateY(0)',
                      },
                    }}
                  >
                    Hide Panel
                  </Button>
                </Zoom>
              </Tooltip>
            </Stack>
          </Box>
          
          <Typography 
            variant="body1" 
            sx={{ 
              color: COLORS.textSecondary,
              lineHeight: 1.6
            }}
          >
            Use the navigation menu on the left to manage students, jobs, applications, mentors,
            gallery, statistics, and contact messages.
          </Typography>
        </Paper>
      </Zoom>

      {/* Inline "Students" panel opens after clicking Total Students */}
      <Collapse in={panelOpen} timeout={600} unmountOnExit>
        <Slide direction="up" in={panelOpen} timeout={500}>
          <Paper 
            sx={{ 
              p: 4, 
              mt: 3,
              background: COLORS.surface,
              border: 'none',
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
              borderRadius: 3,
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: COLORS.gradient,
              },
            }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 4 }}>
              <Breadcrumbs>
                <MuiLink 
                  component="button" 
                  type="button"
                  onClick={() => { setPanelOpen(false); setSelectedMode(null); setSelectedCampus(null); }}
                  underline="hover"
                  sx={{ 
                    color: COLORS.primary,
                    fontWeight: 500,
                    transition: 'all 0.3s ease',
                    '&:hover': { 
                      color: COLORS.secondary,
                    }
                  }}
                >
                  Dashboard
                </MuiLink>
                <Typography color={COLORS.textPrimary} fontWeight={600}>
                  Students
                </Typography>
              </Breadcrumbs>
              <Stack direction="row" spacing={1} alignItems="center">
                {selectedMode && (
                  <Fade in={true} timeout={400}>
                    <Chip 
                      label={`Mode: ${selectedMode}`} 
                      sx={{ 
                        background: alpha(COLORS.primary, 0.1),
                        color: COLORS.primary,
                        fontWeight: 500,
                        animation: `${bounceIn} 0.5s ease-out`,
                      }} 
                    />
                  </Fade>
                )}
                {selectedCampus && (
                  <Fade in={true} timeout={400}>
                    <Chip 
                      label={`Campus: ${selectedCampus}`}
                      sx={{ 
                        background: alpha(COLORS.secondary, 0.1),
                        color: COLORS.secondary,
                        fontWeight: 500,
                        animation: `${bounceIn} 0.5s ease-out`,
                      }} 
                    />
                  </Fade>
                )}
                <Fade in={true} timeout={400}>
                  <Chip 
                    label={`Total: ${stats.students}`}
                    sx={{ 
                      background: alpha(COLORS.success, 0.1),
                      color: COLORS.success,
                      fontWeight: 600,
                      animation: `${bounceIn} 0.5s ease-out`,
                    }} 
                  />
                </Fade>
              </Stack>
            </Stack>

            {/* Mode boxes */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} sm={6}>
                <Zoom in={true} timeout={500}>
                  <Card 
                    sx={{ 
                      height: '100%',
                      border: `2px solid ${alpha(COLORS.primary, 0.1)}`,
                      borderRadius: 3,
                      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        borderColor: COLORS.primary,
                        transform: 'translateY(-4px)',
                        boxShadow: `0 12px 30px ${alpha(COLORS.primary, 0.15)}`,
                        animation: `${pulseGlow} 2s ease-in-out infinite`,
                      },
                    }}
                  >
                    <CardActionArea 
                      onClick={() => { setSelectedMode('offline'); setSelectedCampus(null); }}
                      sx={{ height: '100%' }}
                    >
                      <CardContent sx={{ p: 3, textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 600, color: COLORS.textPrimary, mb: 1 }}>
                          Offline
                        </Typography>
                        <Typography variant="h2" sx={{ fontWeight: 700, color: COLORS.primary, mb: 2 }}>
                          {modeCounts.offline}
                        </Typography>
                        <Chip 
                          label="Mode" 
                          size="small" 
                          sx={{ 
                            background: alpha(COLORS.primary, 0.1),
                            color: COLORS.primary,
                            fontWeight: 500
                          }} 
                        />
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Zoom>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Zoom in={true} timeout={500} style={{ transitionDelay: '200ms' }}>
                  <Card 
                    sx={{ 
                      height: '100%',
                      border: `2px solid ${alpha(COLORS.secondary, 0.1)}`,
                      borderRadius: 3,
                      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        borderColor: COLORS.secondary,
                        transform: 'translateY(-4px)',
                        boxShadow: `0 12px 30px ${alpha(COLORS.secondary, 0.15)}`,
                        animation: `${pulseGlow} 2s ease-in-out infinite`,
                      },
                    }}
                  >
                    <CardActionArea 
                      onClick={() => { setSelectedMode('online-hybrid'); setSelectedCampus(null); }}
                      sx={{ height: '100%' }}
                    >
                      <CardContent sx={{ p: 3, textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 600, color: COLORS.textPrimary, mb: 1 }}>
                          Online / Hybrid
                        </Typography>
                        <Typography variant="h2" sx={{ fontWeight: 700, color: COLORS.secondary, mb: 2 }}>
                          {modeCounts.onlineHybrid}
                        </Typography>
                        <Chip 
                          label="Mode" 
                          size="small" 
                          sx={{ 
                            background: alpha(COLORS.secondary, 0.1),
                            color: COLORS.secondary,
                            fontWeight: 500
                          }} 
                        />
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Zoom>
              </Grid>
            </Grid>

            {/* Campus boxes (only when Offline is selected) */}
            {selectedMode === 'offline' && (
              <Box sx={{ mt: 3 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.textPrimary }}>
                    Offline · Lakshya Campus-wise
                  </Typography>
                  <Chip 
                    label={`Campuses: ${Object.keys(campusCounts).length}`}
                    sx={{ 
                      background: alpha(COLORS.primary, 0.1),
                      color: COLORS.primary,
                      fontWeight: 600
                    }} 
                  />
                </Stack>

                <Grid container spacing={2}>
                  {Object.entries(campusCounts)
                    .sort((a, b) => b[1] - a[1])
                    .map(([campus, count], index) => (
                      <Grid item xs={12} sm={6} md={4} lg={3} key={campus}>
                        <Grow in={true} timeout={600} style={{ transitionDelay: `${index * 100}ms` }}>
                          <Card 
                            sx={{ 
                              border: `2px solid ${alpha(COLORS.primary, 0.1)}`,
                              borderRadius: 2,
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                borderColor: COLORS.primary,
                                boxShadow: `0 8px 25px ${alpha(COLORS.primary, 0.1)}`,
                                transform: 'translateY(-2px)',
                              },
                            }}
                          >
                            <CardActionArea onClick={() => setSelectedCampus(campus)}>
                              <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
                                <Typography 
                                  variant="h6" 
                                  noWrap 
                                  title={campus}
                                  sx={{ fontWeight: 600, color: COLORS.textPrimary, mb: 1 }}
                                >
                                  {campus}
                                </Typography>
                                <Typography 
                                  variant="h4" 
                                  sx={{ fontWeight: 700, color: COLORS.primary, mb: 1.5 }}
                                >
                                  {count}
                                </Typography>
                                <Chip 
                                  label="Campus" 
                                  size="small" 
                                  sx={{ 
                                    background: alpha(COLORS.primary, 0.1),
                                    color: COLORS.primary,
                                    fontSize: '0.7rem'
                                  }} 
                                />
                              </CardContent>
                            </CardActionArea>
                          </Card>
                        </Grow>
                      </Grid>
                    ))}
                  {Object.keys(campusCounts).length === 0 && (
                    <Grid item xs={12}>
                      <Typography variant="body2" sx={{ color: COLORS.textSecondary, textAlign: 'center', py: 4 }}>
                        No offline students found.
                      </Typography>
                    </Grid>
                  )}
                </Grid>
              </Box>
            )}

            {/* Details table (when Online/Hybrid is selected, or when a Campus is picked under Offline) */}
            {(selectedMode === 'online-hybrid' || (selectedMode === 'offline' && selectedCampus)) && (
              <Box sx={{ mt: 3 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.textPrimary }}>
                    {selectedMode === 'offline' && selectedCampus
                      ? `Offline · ${selectedCampus}`
                      : 'Online / Hybrid · All'}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip 
                      label={`Count: ${detailsRows.length}`}
                      sx={{ 
                        background: alpha(COLORS.success, 0.1),
                        color: COLORS.success,
                        fontWeight: 600
                      }} 
                    />
                    <Button
                      startIcon={<DownloadIcon />}
                      variant="outlined"
                      size="small"
                      onClick={() => downloadCSV(detailsRows, `students-${selectedMode}-${selectedCampus || 'all'}.csv`)}
                      disabled={!detailsRows.length}
                      sx={{
                        borderRadius: 2,
                        px: 2,
                        py: 0.8,
                        fontWeight: 600,
                        textTransform: 'none',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-1px)',
                          boxShadow: `0 4px 12px ${alpha(COLORS.primary, 0.2)}`,
                        },
                      }}
                    >
                      DOWNLOAD CSV
                    </Button>
                  </Stack>
                </Stack>

                <Table size="small"
                  sx={{
                    '& .MuiTableCell-head': {
                      fontWeight: 600,
                      background: alpha(COLORS.primary, 0.05),
                      borderBottom: `2px solid ${alpha(COLORS.primary, 0.1)}`,
                    },
                    '& .MuiTableRow-hover:hover': {
                      background: alpha(COLORS.primary, 0.02),
                    },
                  }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>#</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Unique Code</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {detailsRows.map((s, i) => (
                      <Fade in={true} timeout={500} key={`${s.id}-${i}`}>
                        <TableRow hover>
                          <TableCell>{i + 1}</TableCell>
                          <TableCell>{s.unique_code}</TableCell>
                          <TableCell>{s.full_name}</TableCell>
                          <TableCell>{s.email}</TableCell>
                        </TableRow>
                      </Fade>
                    ))}
                    {!detailsRows.length && (
                      <TableRow>
                        <TableCell colSpan={4}>
                          <Typography variant="body2" sx={{ color: COLORS.textSecondary, textAlign: 'center', py: 4 }}>
                            No students found.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Box>
            )}
          </Paper>
        </Slide>
      </Collapse>
    </Box>
  );
}