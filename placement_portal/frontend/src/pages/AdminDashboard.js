import React, { useState, useEffect } from 'react';
import {
  Typography, Box, Drawer, List, ListItem, ListItemText,
  ListItemIcon, IconButton, Button
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Routes, Route, Link } from 'react-router-dom';
import { 
  Dashboard as DashboardIcon, 
  People as PeopleIcon, 
  Work as WorkIcon, 
  Assignment as AssignmentIcon,
  Person as PersonIcon,
  PhotoLibrary as PhotoLibraryIcon,
  BarChart as BarChartIcon,
  ContactMail as ContactMailIcon,
  Menu as MenuIcon,
  Campaign as CampaignIcon,
  Reviews as ReviewsIcon,
} from '@mui/icons-material';

import AdminDashboard from '../components/admin/AdminDashboard';
import StudentsManagement from '../components/admin/StudentsManagement';
import JobsManagement from '../components/admin/JobsManagement';
import ApplicationsManagement from '../components/admin/ApplicationsManagement';
import MentorsManagement from '../components/admin/MentorsManagement';
import GalleryManagement from '../components/admin/GalleryManagement';
import StatisticsManagement from '../components/admin/StatisticsManagement';
import ContactManagement from '../components/admin/ContactManagement';
import AnnouncementsManagement from '../components/admin/AnnouncementsManagement';
import TestimonialsManagement from '../components/admin/TestimonialsManagement';
import FAQsManagement from '../components/admin/FAQsManagement'; // ✅ NEW

const DRAWER_WIDTH = 260;

const AdminDashboardPage = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated()) navigate('/admin/login');
  }, [isAuthenticated, navigate]);

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/admin' },
    { text: 'Students', icon: <PeopleIcon />, path: '/admin/students' },
    { text: 'Jobs', icon: <WorkIcon />, path: '/admin/jobs' },
    { text: 'Applications', icon: <AssignmentIcon />, path: '/admin/applications' },
    { text: 'Mentors', icon: <PersonIcon />, path: '/admin/mentors' },
    { text: 'Gallery', icon: <PhotoLibraryIcon />, path: '/admin/gallery' },
    { text: 'Statistics', icon: <BarChartIcon />, path: '/admin/statistics' },
    { text: 'Announcements', icon: <CampaignIcon />, path: '/admin/announcements' },
    { text: 'Testimonials', icon: <ReviewsIcon />, path: '/admin/testimonials' },
    // ✅ NEW: FAQs (placed right after Testimonials)
    { text: 'FAQs', icon: <AssignmentIcon />, path: '/admin/faqs' },
    { text: 'Contact Messages', icon: <ContactMailIcon />, path: '/admin/contact' },
  ];

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  const drawer = (
    <Box sx={{ width: DRAWER_WIDTH }}>
      <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
        <Typography variant="h6">Admin Panel</Typography>
      </Box>
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <Button
              component={Link}
              to={item.path}
              sx={{ 
                width: '100%',
                justifyContent: 'flex-start',
                px: 3,
                py: 1.5,
                textAlign: 'left'
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </Button>
          </ListItem>
        ))}
        <ListItem disablePadding>
          <Button
            onClick={logout}
            sx={{ 
              width: '100%',
              justifyContent: 'flex-start',
              px: 3,
              py: 1.5,
              textAlign: 'left',
              color: 'error.main'
            }}
          >
            <ListItemText primary="Logout" />
          </Button>
        </ListItem>
      </List>
    </Box>
  );

  if (!isAuthenticated()) return null;

  return (
    <Box sx={{ display: 'flex' }}>
      {/* Permanent drawer on desktop */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
        }}
        open
      >
        {drawer}
      </Drawer>

      {/* Temporary drawer on mobile */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
        }}
      >
        {drawer}
      </Drawer>

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          ml: { xs: 0, sm: `${DRAWER_WIDTH}px` },
          minHeight: '100vh',
        }}
      >
        {/* Mobile menu toggle button */}
        <Box sx={{ display: { xs: 'block', sm: 'none' }, mb: 2 }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
          >
            <MenuIcon />
          </IconButton>
        </Box>

        {/* RELATIVE child routes (compose under /admin/*) */}
        <Routes>
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<StudentsManagement />} />
          <Route path="jobs" element={<JobsManagement />} />
          <Route path="applications" element={<ApplicationsManagement />} />
          <Route path="mentors" element={<MentorsManagement />} />
          <Route path="gallery" element={<GalleryManagement />} />
          <Route path="statistics" element={<StatisticsManagement />} />
          <Route path="announcements" element={<AnnouncementsManagement />} />
          <Route path="testimonials" element={<TestimonialsManagement />} />
          {/* ✅ NEW FAQs route */}
          <Route path="faqs" element={<FAQsManagement />} />
          <Route path="contact" element={<ContactManagement />} />
        </Routes>
      </Box>
    </Box>
  );
};

export default AdminDashboardPage;
