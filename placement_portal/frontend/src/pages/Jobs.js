// src/pages/Jobs.js
import React, { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Container, Typography, Box, Grid, Card, CardContent,
  Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, Chip, Fade, Zoom, Slide, Grow, alpha,
  Pagination
} from '@mui/material';
import { LocationOn, Business, Schedule, Work, Verified, Search, TrendingUp, HowToReg } from '@mui/icons-material';
import { jobAPI, studentAPI } from '../services/api';

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedJob, setSelectedJob] = useState(null);
  const [applicationOpen, setApplicationOpen] = useState(false);
  const [uniqueCode, setUniqueCode] = useState('');
  const [studentData, setStudentData] = useState(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Success popup state
  const [successOpen, setSuccessOpen] = useState(false);
  const [submittedJob, setSubmittedJob] = useState(null);

  // Animation states
  const [hoveredCard, setHoveredCard] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 9;

  useEffect(() => {
    (async () => {
      try {
        const resp = await jobAPI.getAll();

        // Safety filter: remove expired jobs on the client too.
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const list = (resp.data || []).filter(j => {
          if (!j.last_date) return true; // if not provided, consider it visible
          const d = new Date(j.last_date);
          d.setHours(0, 0, 0, 0);
          return d >= today;
        });

        setJobs(list);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Filter jobs based on search term from ALL jobs
  const filteredJobs = jobs.filter(job =>
    job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.required_skills?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination logic - always paginate from filtered jobs
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);
  const startIndex = (currentPage - 1) * jobsPerPage;
  const currentJobs = filteredJobs.slice(startIndex, startIndex + jobsPerPage);

  // Reset to page 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  function openApplyDialog(job) {
    setSelectedJob(job);
    setApplicationOpen(true);
    setUniqueCode('');
    setStudentData(null);
    setMessage({ type: '', text: '' });
  }

  async function handleVerifyCode() {
    if (!uniqueCode.trim()) {
      setMessage({ type: 'error', text: 'Please enter your unique code' });
      return;
    }
    try {
      const res = await studentAPI.verify(uniqueCode.trim().toUpperCase());
      setStudentData(res.data);
      setMessage({ type: 'success', text: 'Code verified successfully!' });
    } catch {
      setStudentData(null);
      setMessage({ type: 'error', text: 'Invalid unique code. Please check and try again.' });
    }
  }

  async function handleSubmitApplication() {
    if (!studentData || !selectedJob) return;
    setApplicationLoading(true);
    try {
      await jobAPI.apply(selectedJob.id, uniqueCode.trim().toUpperCase());

      // On success: close application dialog and show the success popup
      setSubmittedJob(selectedJob);
      setSuccessOpen(true);

      // Reset dialog state
      setApplicationOpen(false);
      setMessage({ type: '', text: '' });
      setUniqueCode('');
      setStudentData(null);
    } catch (e) {
      const apiMsg =
        e?.response?.data?.error ||
        e?.response?.data?.detail ||
        'Failed to submit application';
      setMessage({ type: 'error', text: apiMsg });
    } finally {
      setApplicationLoading(false);
    }
  }

  function formatDate(dateString) {
    if (!dateString) return '-';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString();
  }

  function isClosed(last_date) {
    if (!last_date) return false;
    const end = new Date(last_date);
    const today = new Date();
    end.setHours(23, 59, 59, 999);
    return end < today;
  }

  const getGradient = (index) => {
    const gradients = [
      'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
      'linear-gradient(135deg, #1565c0 0%, #42a5f5 100%)',
      'linear-gradient(135deg, #0d47a1 0%, #42a5f5 100%)',
      'linear-gradient(135deg, #1976d2 0%, #90caf9 100%)',
    ];
    return gradients[index % gradients.length];
  };

  const handlePageChange = (event, value) => {
    setCurrentPage(value);
    // Scroll to top when page changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {/* Compact Hero Section - Reduced Size */}
      <Box 
        sx={{ 
          textAlign: 'center', 
          mb: 3,
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 2,
          py: 3,
          px: 2,
          background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
          color: 'white',
          boxShadow: '0 4px 20px rgba(25, 118, 210, 0.3)',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.1) 0%, transparent 50%)',
          }
        }}
      >
        <Fade in timeout={600}>
          <Box sx={{ position: 'relative', zIndex: 2 }}>
            <Typography 
              variant="h5" 
              component="h1" 
              gutterBottom
              sx={{ 
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1
              }}
            >
              <Work sx={{ fontSize: 28 }} />
              Career Opportunities
            </Typography>
            <Typography 
              variant="body1" 
              sx={{ 
                opacity: 0.9,
                maxWidth: '400px',
                margin: '0 auto',
                fontWeight: 300
              }}
            >
              Discover your next career move with top companies
            </Typography>
          </Box>
        </Fade>
      </Box>

      {/* Search Section - More Compact */}
      <Box 
        sx={{ 
          mb: 3,
          p: 1.5,
          background: 'linear-gradient(135deg, #f8fbff 0%, #f0f7ff 100%)',
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: '0 2px 12px rgba(25, 118, 210, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <TrendingUp sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 600 }}>
            {filteredJobs.length} Opportunities
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexGrow: 1, maxWidth: '350px', ml: 'auto' }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search jobs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <Search sx={{ color: 'text.secondary', mr: 1, fontSize: 18 }} />,
              sx: {
                background: 'white',
                borderRadius: 1.5,
                fontSize: '0.9rem',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'primary.light',
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'primary.main',
                }
              }
            }}
          />
        </Box>
      </Box>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Box
            sx={{
              width: 50,
              height: 50,
              margin: '0 auto 12px',
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'pulse 2s infinite',
              '@keyframes pulse': {
                '0%': { transform: 'scale(0.95)', opacity: 0.7 },
                '50%': { transform: 'scale(1.05)', opacity: 1 },
                '100%': { transform: 'scale(0.95)', opacity: 0.7 },
              }
            }}
          >
            <Work sx={{ fontSize: 24, color: 'white' }} />
          </Box>
          <Typography variant="h6" color="primary" sx={{ fontWeight: 500, fontSize: '1rem' }}>
            Loading Opportunities...
          </Typography>
        </Box>
      ) : (
        <>
          <Grid container spacing={2}>
            {currentJobs.map((job, index) => {
              const closed = isClosed(job.last_date);
              const jdUrl = job.jd_file_url || job.jd_file || '';
              
              return (
                <Grid item xs={12} md={6} lg={4} key={job.id}>
                  <Grow in timeout={600 + (index * 150)}>
                    <Card 
                      sx={{ 
                        height: '100%', 
                        display: 'flex', 
                        flexDirection: 'column',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        background: getGradient(index),
                        color: 'white',
                        position: 'relative',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        '&:hover': {
                          transform: 'translateY(-4px) scale(1.01)',
                          boxShadow: '0 12px 28px rgba(25, 118, 210, 0.3)',
                        },
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          height: '2px',
                          background: 'linear-gradient(90deg, #fff 0%, transparent 100%)',
                          opacity: 0.4,
                        }
                      }}
                      onMouseEnter={() => setHoveredCard(job.id)}
                      onMouseLeave={() => setHoveredCard(null)}
                    >
                      {/* Floating Elements */}
                      <Box
                        sx={{
                          position: 'absolute',
                          top: -15,
                          right: -15,
                          width: 60,
                          height: 60,
                          borderRadius: '50%',
                          background: 'rgba(255, 255, 255, 0.1)',
                          transition: 'all 0.4s ease',
                          transform: hoveredCard === job.id ? 'scale(1.3)' : 'scale(1)',
                        }}
                      />
                      
                      <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 2, p: 2 }}>
                        {/* Job Title - First and Bigger */}
                        <Typography 
                          variant="h6" 
                          sx={{ 
                            fontWeight: 'bold',
                            mb: 1,
                            lineHeight: 1.3,
                            minHeight: '40px',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            fontSize: '1rem'
                          }}
                        >
                          {job.title}
                        </Typography>

                        {/* Company Name - Second and Bigger */}
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                          <Business sx={{ mr: 1, fontSize: 18, opacity: 0.9 }} />
                          <Typography variant="subtitle1" sx={{ fontWeight: '600', opacity: 0.95, fontSize: '0.9rem' }}>
                            {job.company}
                          </Typography>
                        </Box>

                        {/* Location - As it is now */}
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                          <LocationOn sx={{ mr: 1, fontSize: 16, opacity: 0.8 }} />
                          <Typography variant="body2" sx={{ opacity: 0.9, fontSize: '0.85rem' }}>
                            {job.location}
                          </Typography>
                        </Box>

                        {/* Experience - With neater and bigger icon */}
                        {job.experience && (
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                            <Schedule sx={{ mr: 1, fontSize: 18, opacity: 0.9 }} />
                            <Chip
                              label={job.experience}
                              size="small"
                              sx={{ 
                                background: 'rgba(255, 255, 255, 0.2)',
                                color: 'white',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                                backdropFilter: 'blur(10px)',
                                fontSize: '0.75rem',
                                height: '24px'
                              }}
                            />
                          </Box>
                        )}

                        {/* Skills Preview */}
                        {job.required_skills && (
                          <Box sx={{ mt: 1.5 }}>
                            <Typography variant="caption" sx={{ opacity: 0.8, fontWeight: 'bold', fontSize: '0.65rem' }}>
                              KEY SKILLS:
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.5, opacity: 0.9, lineHeight: 1.4, fontSize: '0.75rem' }}>
                              {String(job.required_skills).length > 80
                                ? String(job.required_skills).slice(0, 80) + '...'
                                : job.required_skills}
                            </Typography>
                          </Box>
                        )}

                        {/* Deadline */}
                        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2, pt: 1.5, borderTop: '1px solid rgba(255, 255, 255, 0.2)' }}>
                          <Box 
                            sx={{ 
                              display: 'flex', 
                              alignItems: 'center',
                              background: 'rgba(255, 255, 255, 0.15)',
                              padding: '3px 8px',
                              borderRadius: '10px',
                              backdropFilter: 'blur(10px)'
                            }}
                          >
                            <Schedule sx={{ mr: 0.5, fontSize: 14, opacity: 0.8 }} />
                            <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: '500', fontSize: '0.7rem' }}>
                              Apply before: {formatDate(job.last_date)}
                            </Typography>
                          </Box>
                          
                          {!closed && (
                            <Chip
                              label="Active"
                              size="small"
                              sx={{
                                background: 'rgba(76, 175, 80, 0.9)',
                                color: 'white',
                                fontSize: '0.65rem',
                                height: 18,
                                ml: 'auto'
                              }}
                            />
                          )}
                        </Box>
                      </CardContent>

                      {/* Action Buttons */}
                      <Box sx={{ p: 1.5, pt: 0, display: 'grid', gap: 1, position: 'relative', zIndex: 2 }}>
                        {job.apply_link ? (
                          <Button
                            variant="contained"
                            fullWidth
                            component="a"
                            href={job.apply_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            disabled={closed}
                            sx={{
                              background: 'rgba(255, 255, 255, 0.95)',
                              color: '#1976d2',
                              fontWeight: 'bold',
                              fontSize: '0.8rem',
                              py: 0.8,
                              minHeight: '36px',
                              '&:hover': {
                                background: 'white',
                                transform: 'translateY(-1px)',
                              },
                              transition: 'all 0.2s ease'
                            }}
                          >
                            🌐 Apply Now
                          </Button>
                        ) : (
                          <Button
                            variant="contained"
                            fullWidth
                            onClick={() => openApplyDialog(job)}
                            disabled={closed}
                            sx={{
                              background: 'rgba(255, 255, 255, 0.95)',
                              color: '#1976d2',
                              fontWeight: 'bold',
                              fontSize: '0.8rem',
                              py: 0.8,
                              minHeight: '36px',
                              '&:hover': {
                                background: 'white',
                                transform: 'translateY(-1px)',
                              },
                              transition: 'all 0.2s ease'
                            }}
                          >
                            ⚡ Quick Apply
                          </Button>
                        )}

                        {jdUrl && (
                          <Button
                            variant="outlined"
                            fullWidth
                            component="a"
                            href={jdUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              borderColor: 'rgba(255, 255, 255, 0.4)',
                              color: 'white',
                              fontSize: '0.75rem',
                              py: 0.6,
                              minHeight: '32px',
                              '&:hover': {
                                borderColor: 'white',
                                background: 'rgba(255, 255, 255, 0.1)',
                              }
                            }}
                          >
                            📄 Job Description
                          </Button>
                        )}
                      </Box>
                    </Card>
                  </Grow>
                </Grid>
              );
            })}

            {!loading && currentJobs.length === 0 && (
              <Grid item xs={12}>
                <Box 
                  sx={{ 
                    textAlign: 'center', 
                    py: 4,
                    background: 'linear-gradient(135deg, #f8fbff 0%, #f0f7ff 100%)',
                    borderRadius: 2,
                    border: '2px dashed #90caf9'
                  }}
                >
                  <Search sx={{ fontSize: 36, color: '#90caf9', mb: 1.5 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontSize: '1.1rem' }}>
                    No opportunities found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.9rem' }}>
                    {searchTerm ? 'Try adjusting your search terms' : 'Check back later for new opportunities'}
                  </Typography>
                </Box>
              </Grid>
            )}
          </Grid>

          {/* Pagination Component */}
          {filteredJobs.length > jobsPerPage && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, mb: 1 }}>
              <Pagination
                count={totalPages}
                page={currentPage}
                onChange={handlePageChange}
                color="primary"
                size="medium"
                sx={{
                  '& .MuiPaginationItem-root': {
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    minWidth: '32px',
                    height: '32px',
                    '&.Mui-selected': {
                      background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                      color: 'white',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #1565c0 0%, #42a5f5 100%)',
                      }
                    }
                  }
                }}
              />
            </Box>
          )}

          {/* Page Info */}
          {filteredJobs.length > 0 && (
            <Box sx={{ textAlign: 'center', mt: 1.5 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                Showing {startIndex + 1}-{Math.min(startIndex + jobsPerPage, filteredJobs.length)} of {filteredJobs.length} opportunities
                {searchTerm && ` for "${searchTerm}"`}
              </Typography>
            </Box>
          )}
        </>
      )}

      {/* Application Dialog - Keep as is since it's fine */}
      <Dialog 
        open={applicationOpen} 
        onClose={() => setApplicationOpen(false)} 
        maxWidth="md" 
        fullWidth
        TransitionComponent={Slide}
        transitionDuration={400}
        PaperProps={{
          sx: {
            borderRadius: 3,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)'
          }
        }}
      >
        <DialogTitle
          sx={{
            background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
            color: 'white',
            py: 2.5
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
            <Work sx={{ fontSize: 24 }} />
            Apply for {selectedJob?.title}
          </Typography>
        </DialogTitle>
        
        <DialogContent sx={{ p: 3 }}>
          {/* Job Summary */}
          {selectedJob && (
            <Box 
              sx={{ 
                mb: 3, 
                p: 2.5, 
                background: 'linear-gradient(135deg, #f0f7ff 0%, #e3f2fd 100%)',
                borderRadius: 2,
                border: '1px solid #e1f5fe'
              }}
            >
              <Typography variant="h6" gutterBottom color="primary" sx={{ fontWeight: 600, fontSize: '1.2rem' }}>
                {selectedJob.title}
              </Typography>
              <Typography variant="subtitle1" color="primary" gutterBottom sx={{ opacity: 0.9, fontSize: '1rem', fontWeight: 600 }}>
                {selectedJob.company}
              </Typography>
              <Typography variant="body2" color="primary" sx={{ opacity: 0.8, mb: 1 }}>
                {selectedJob.location}
              </Typography>
              {selectedJob.experience && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Schedule sx={{ fontSize: 18, color: 'primary.main', opacity: 0.8 }} />
                  <Typography variant="body2" color="primary" sx={{ opacity: 0.8 }}>
                    Experience: {selectedJob.experience}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* Verification Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" gutterBottom color="primary" sx={{ fontWeight: 600, mb: 2 }}>
              Verify Your Identity
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                label="Enter Unique Code"
                value={uniqueCode}
                onChange={(e) => setUniqueCode(e.target.value.toUpperCase())}
                fullWidth
                placeholder="e.g., ABC12345"
                variant="outlined"
                size="small"
              />
              <Button 
                variant="contained" 
                onClick={handleVerifyCode} 
                disabled={!uniqueCode.trim()}
                startIcon={<Verified />}
                sx={{
                  background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                  minWidth: 120,
                  whiteSpace: 'nowrap'
                }}
              >
                Verify
              </Button>
            </Box>
          </Box>

          {message.text && (
            <Alert 
              severity={message.type} 
              sx={{ mb: 2, borderRadius: 2 }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                  flexWrap: 'wrap',
                }}
              >
                <Typography variant="body2">{message.text}</Typography>
                {message.type === 'error' && (
                  <Button
                    component={RouterLink}
                    to="/register"
                    variant="outlined"
                    size="small"
                    startIcon={<HowToReg />}
                    sx={{ borderRadius: 2, whiteSpace: 'nowrap' }}
                  >
                    Register for unique code
                  </Button>
                )}
              </Box>
            </Alert>
          )}

          {/* Student Info */}
          {studentData && (
            <Box 
              sx={{ 
                mt: 2, 
                p: 2.5, 
                background: 'linear-gradient(135deg, #e8f5e8 0%, #f1f8e9 100%)',
                borderRadius: 2,
                border: '1px solid #c8e6c9',
                animation: 'slideUp 0.3s ease-out',
                '@keyframes slideUp': {
                  from: { opacity: 0, transform: 'translateY(10px)' },
                  to: { opacity: 1, transform: 'translateY(0)' },
                }
              }}
            >
              <Typography variant="h6" gutterBottom color="success.main" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Verified sx={{ fontSize: 20 }} />
                Verified Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>Full Name</Typography>
                  <Typography variant="body1">{studentData.name}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>Email Address</Typography>
                  <Typography variant="body1">{studentData.email}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>Phone Number</Typography>
                  <Typography variant="body1">{studentData.phone}</Typography>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button 
            onClick={() => setApplicationOpen(false)}
            variant="outlined"
            sx={{ borderRadius: 2 }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmitApplication}
            variant="contained"
            disabled={!studentData || applicationLoading}
            sx={{
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              minWidth: 140,
              borderRadius: 2,
              fontWeight: 'bold'
            }}
          >
            {applicationLoading ? (
              <>
                <Box 
                  sx={{
                    width: 16,
                    height: 16,
                    border: '2px solid transparent',
                    borderTop: '2px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    marginRight: 1,
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' },
                    }
                  }}
                />
                Submitting...
              </>
            ) : (
              'Submit Application'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success Dialog - Keep as is since it's fine */}
      <Dialog
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        maxWidth="sm"
        fullWidth
        TransitionComponent={Zoom}
        transitionDuration={500}
        PaperProps={{
          sx: {
            borderRadius: 3,
            overflow: 'hidden'
          }
        }}
      >
        <Box
          sx={{
            background: 'linear-gradient(135deg, #4caf50 0%, #66bb6a 100%)',
            color: 'white',
            textAlign: 'center',
            py: 4
          }}
        >
          <Box
            sx={{
              width: 60,
              height: 60,
              background: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              animation: 'bounce 0.6s ease-in-out',
            }}
          >
            <Verified sx={{ fontSize: 32, color: 'white' }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
            Application Submitted!
          </Typography>
        </Box>
        
        <DialogContent sx={{ textAlign: 'center', py: 3 }}>
          {submittedJob && (
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
              You've successfully applied for <strong>{submittedJob.title}</strong> at <strong>{submittedJob.company}</strong>
            </Typography>
          )}
          
          <Typography variant="body2" color="text.secondary">
            We'll contact you via email if you're shortlisted. Good luck!
          </Typography>
        </DialogContent>
        
        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button 
            onClick={() => setSuccessOpen(false)} 
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #4caf50 0%, #66bb6a 100%)',
              minWidth: 120,
              borderRadius: 2,
              fontWeight: 'bold'
            }}
          >
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Jobs;
