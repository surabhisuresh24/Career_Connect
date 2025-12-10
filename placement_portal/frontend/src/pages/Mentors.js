import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Grid,
  Card, CardContent, Fade, Grow, Zoom
} from '@mui/material';
import { mentorAPI } from '../services/api';

const h = React.createElement;

const Mentors = () => {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredCard, setHoveredCard] = useState(null);

  useEffect(function () {
    (async function fetchMentors() {
      try {
        const res = await mentorAPI.getPublic();
        setMentors(res.data || []);
      } catch (e) {
        console.error('Error fetching mentors:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return h(
      Container,
      { maxWidth: 'lg', sx: { py: 8 } },
      h(
        Box,
        { 
          sx: { 
            textAlign: 'center', 
            py: 8,
            background: '#1976d2',
            borderRadius: 4,
            color: 'white'
          }
        },
        h(
          Box,
          {
            sx: {
              width: 80,
              height: 80,
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              animation: 'pulse 2s infinite',
              '@keyframes pulse': {
                '0%': { transform: 'scale(0.95)', opacity: 0.7 },
                '50%': { transform: 'scale(1.05)', opacity: 1 },
                '100%': { transform: 'scale(0.95)', opacity: 0.7 },
              }
            }
          }
        ),
        h(
          Typography, 
          { 
            variant: 'h5', 
            sx: { fontWeight: 600, mb: 1 } 
          }, 
          'Loading Mentors...'
        ),
        h(
          Typography,
          { variant: 'body1', sx: { opacity: 0.9 } },
          'Connecting you with industry experts'
        )
      )
    );
  }

  const gridChildren = mentors.length
    ? mentors.map(function (m, index) {
        const imageElement = m.photo
          ? h('img', {
              src: m.photo,
              alt: m.name,
              style: {
                width: '100%',
                height: '200px',
                objectFit: 'cover',
                objectPosition: 'top center',
                borderTopLeftRadius: '12px',
                borderTopRightRadius: '12px',
                transition: 'transform 0.3s ease',
                transform: hoveredCard === m.id ? 'scale(1.05)' : 'scale(1)'
              }
            })
          : h('div', {
              style: {
                width: '100%',
                height: '200px',
                background: '#1976d2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '3rem',
                fontWeight: 'bold',
                color: 'white',
                borderTopLeftRadius: '12px',
                borderTopRightRadius: '12px',
                transition: 'all 0.3s ease',
                transform: hoveredCard === m.id ? 'scale(1.05)' : 'scale(1)'
              },
              children: (m.name || '?').charAt(0).toUpperCase()
            });

        return h(
          Grid,
          { item: true, xs: 12, sm: 6, md: 4, lg: 3, key: m.id },
          h(
            Grow,
            { in: true, timeout: 800 + (index * 200) },
            h(
              Card,
              {
                sx: {
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  background: '#ffffff',
                  border: '1px solid',
                  borderColor: '#e0e0e0',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
                  }
                },
                onMouseEnter: () => setHoveredCard(m.id),
                onMouseLeave: () => setHoveredCard(null)
              },
              
              // Image container
              h(
                Box,
                {
                  sx: {
                    position: 'relative',
                    width: '100%',
                    overflow: 'hidden'
                  }
                },
                imageElement
              ),
              
              h(
                CardContent,
                {
                  sx: {
                    textAlign: 'center',
                    flexGrow: 1,
                    py: 3,
                    px: 2,
                    width: '100%'
                  }
                },
                // Name
                h(
                  Typography,
                  {
                    variant: 'h6',
                    gutterBottom: true,
                    sx: { 
                      fontWeight: 600, 
                      color: '#1976d2',
                      mb: 1
                    }
                  },
                  m.name
                ),
                
                // Designation
                m.designation
                  ? h(
                      Typography,
                      {
                        variant: 'subtitle1',
                        sx: { 
                          fontSize: '0.9rem', 
                          color: '#555',
                          fontWeight: 500,
                          mb: 0.5
                        }
                      },
                      m.designation
                    )
                  : null,
                
                // Company
                m.company
                  ? h(
                      Typography,
                      {
                        variant: 'body2',
                        sx: { 
                          color: '#757575',
                          fontWeight: 400
                        }
                      },
                      m.company
                    )
                  : null
              )
            )
          )
        );
      })
    : null;

  return h(
    Container,
    { maxWidth: 'lg', sx: { py: 6 } },
    // Hero Section
    h(
      Fade,
      { in: true, timeout: 800 },
      h(
        Box,
        {
          sx: {
            textAlign: 'center',
            mb: 6,
            background: '#1976d2',
            borderRadius: 3,
            py: 5,
            px: 3,
            color: 'white',
            boxShadow: '0 8px 32px rgba(25, 118, 210, 0.3)'
          }
        },
        h(
          Typography,
          {
            variant: 'h4',
            component: 'h1',
            gutterBottom: true,
            sx: { 
              fontWeight: 700
            }
          },
          'Our Mentors'
        ),
        h(
          Typography,
          {
            variant: 'h6',
            sx: { 
              opacity: 0.9,
              maxWidth: '600px',
              margin: '0 auto',
              fontWeight: 300,
              lineHeight: 1.6
            }
          },
          'Learn from industry experts and seasoned professionals'
        )
      )
    ),

    // Mentors Grid
    mentors.length
      ? h(
          Zoom,
          { in: true, timeout: 1000 },
          h(
            Grid,
            {
              container: true,
              spacing: 3,
              justifyContent: 'center'
            },
            gridChildren
          )
        )
      : h(
          Fade,
          { in: true, timeout: 800 },
          h(
            Box,
            { 
              sx: { 
                textAlign: 'center', 
                py: 8,
                background: '#f8f9fa',
                borderRadius: 3,
                border: '1px dashed',
                borderColor: '#dee2e6'
              } 
            },
            h(
              Typography,
              { 
                variant: 'h5', 
                gutterBottom: true,
                sx: { fontWeight: 600, color: '#6c757d' } 
              },
              'No Mentors Available'
            ),
            h(
              Typography,
              { 
                variant: 'body1', 
                color: '#6c757d',
                sx: { maxWidth: '400px', margin: '0 auto' }
              },
              'We are currently onboarding new mentors. Check back soon!'
            )
          )
        )
  );
};

export default Mentors;