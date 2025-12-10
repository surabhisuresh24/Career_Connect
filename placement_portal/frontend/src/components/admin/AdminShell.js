// src/components/admin/AdminShell.js
import React from 'react';
import { Box, Toolbar } from '@mui/material';

// Must match your Drawer paper width
export const DRAWER_WIDTH = 250;

/**
 * Admin layout wrapper.
 * - Reserves space for the permanent Drawer on md+ screens
 * - Stretches content to fill the remaining width (no horizontal scroll)
 * - Optional Toolbar spacer if your AppBar is position="fixed"
 */
export default function AdminShell({ children, hasFixedAppBar = false }) {
  return (
    <Box
      sx={{
        // leave room for the permanent drawer on md+
        ml: { xs: 0, md: `${DRAWER_WIDTH}px` },
        // actually shrink the content width so it fits without overflow
        width: { xs: '100%', md: `calc(100% - ${DRAWER_WIDTH}px)` },
        // comfortable padding
        px: { xs: 2, md: 3 },
        py: 2,
        boxSizing: 'border-box',
        maxWidth: '100%',
      }}
    >
      {/* Only add this spacer if your AppBar is "fixed".
          Your Navbar uses position="static", so this should be false. */}
      {hasFixedAppBar ? <Toolbar /> : null}

      {children}
    </Box>
  );
}
