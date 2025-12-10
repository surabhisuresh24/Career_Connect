import React from 'react';
import {
  AppBar,
  Toolbar,
  Container,
  Box,
  Button,
  Stack,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import {
  Home as HomeIcon,
  HowToReg,
  PeopleAlt,
  Announcement as AnnouncementIcon,
  MailOutline,
  Login as LoginIcon,
  WorkOutline as BriefcaseIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
} from '@mui/icons-material';

const navItems = [
  { to: '/', label: 'Home', icon: <HomeIcon /> },
  { to: '/register', label: 'Register', icon: <HowToReg /> },
  { to: '/jobs', label: 'Jobs', icon: <BriefcaseIcon /> },
  { to: '/mentors', label: 'Mentors', icon: <PeopleAlt /> },
  { to: '/announcements', label: 'Announcements', icon: <AnnouncementIcon /> },
  { to: '/contact', label: 'Contact', icon: <MailOutline /> },
];

const ACTIVE_STYLES = {
  background: 'linear-gradient(135deg, #0c6fb4, #0f8dcd)',
  color: '#fff',
  boxShadow: '0 8px 18px rgba(15,141,205,0.28)',
};

const Navbar = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = React.useState(false);

  const toggleDrawer = (next) => () => setOpen(next);

  const Logo = (
    <Box
      component={Link}
      to="/"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        mr: { xs: 0, md: 2 },
        textDecoration: 'none',
        minWidth: 44,
      }}
    >
      <Box
        component="img"
        src="/media/assets/BLUE.png"
        alt="Company logo"
        sx={{
          height: { xs: 36, sm: 40, md: 44 },
          width: 'auto',
          display: 'block',
        }}
      />
    </Box>
  );

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: '#fff',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2, py: { xs: 0.5, md: 1 } }}>
          {/* Left: Hamburger (mobile) */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, mr: 1 }}>
            <IconButton
              aria-label="Open navigation menu"
              onClick={toggleDrawer(true)}
              edge="start"
              size="large"
              sx={{ color: 'text.primary' }}
            >
              <MenuIcon />
            </IconButton>
          </Box>

          {/* Logo */}
          {Logo}

          {/* Desktop nav */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ ml: 'auto', alignItems: 'center', display: { xs: 'none', md: 'flex' } }}
          >
            {navItems.map((item) => {
              const active = pathname === item.to;
              return (
                <Button
                  key={item.to}
                  component={Link}
                  to={item.to}
                  startIcon={item.icon}
                  variant={active ? 'contained' : 'text'}
                  sx={{
                    px: 2.2,
                    py: 1,
                    minHeight: 48,
                    borderRadius: 2,
                    whiteSpace: 'nowrap',
                    ...(active ? ACTIVE_STYLES : { color: 'text.primary' }),
                    textTransform: 'none',
                    fontWeight: 700,
                    '& .MuiButton-startIcon': { mr: 1 },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}

            {/* Student Login – desktop */}
            <Button
              component={Link}
              to="/student/login"
              endIcon={<LoginIcon />}
              variant="contained"
              sx={{
                px: 2.2,
                py: 1,
                minHeight: 48,
                borderRadius: 2,
                whiteSpace: 'nowrap',
                fontWeight: 700,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #0b6fb3 0%, #0f8dcd 60%, #10a6df 100%)',
                boxShadow: '0 8px 18px rgba(15,141,205,0.28)',
                '& .MuiButton-endIcon': { ml: 1 },
              }}
            >
              Student Login
            </Button>
          </Stack>

          {/* Right: Mobile spacer to keep logo centered */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, ml: 'auto' }} />
        </Toolbar>
      </Container>

      {/* Mobile drawer */}
      <Drawer
        anchor="left"
        open={open}
        onClose={toggleDrawer(false)}
        PaperProps={{
          sx: {
            width: Math.min(typeof window !== 'undefined' ? window.innerWidth * 0.85 : 320, 360),
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1 }}>
          {Logo}
          <Box sx={{ ml: 'auto' }}>
            <IconButton aria-label="Close navigation menu" onClick={toggleDrawer(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
        <Divider />
        <List sx={{ py: 0 }}>
          {navItems.map((item) => {
            const active = pathname === item.to;
            return (
              <ListItem key={item.to} disablePadding>
                <ListItemButton
                  component={Link}
                  to={item.to}
                  onClick={toggleDrawer(false)}
                  selected={active}
                  sx={{
                    '&.Mui-selected': { bgcolor: 'action.selected' },
                    '&.Mui-selected:hover': { bgcolor: 'action.selected' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.label} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        <Box sx={{ p: 2 }}>
          <Button
            fullWidth
            component={Link}
            to="/student/login"
            endIcon={<LoginIcon />}
            variant="contained"
            onClick={toggleDrawer(false)}
            sx={{
              py: 1.2,
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #0b6fb3 0%, #0f8dcd 60%, #10a6df 100%)',
              boxShadow: '0 8px 18px rgba(15,141,205,0.28)',
            }}
          >
            Student Login
          </Button>
        </Box>
      </Drawer>
    </AppBar>
  );
};

export default Navbar;
