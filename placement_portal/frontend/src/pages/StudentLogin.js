import React, { useState } from 'react';
import { Box, Button, Container, Paper, TextField, Typography, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { studentAPI } from '../services/api';

function StudentLogin() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setMsg(null);

    if (!email.trim() || !code.trim()) {
      setMsg({ type: 'error', text: 'Please enter Email and Unique Code.' });
      return;
    }

    try {
      setLoading(true);
      const payload = { email: email.trim(), unique_code: code.trim().toUpperCase(), name: name.trim() };
      const res = await studentAPI.verifyByEmailAndCode(payload);
      const student = res.data;

      // Save to local/session storage
      localStorage.setItem('student_session', JSON.stringify({
        id: student.id,
        email: student.email,
        unique_code: student.unique_code,
        name: student.full_name,
      }));
      sessionStorage.setItem('student_profile_cache', JSON.stringify(student));

      // Redirect with state
      navigate('/student/portal', { replace: true, state: { profile: student } });
    } catch (err) {
      const text =
        err?.data?.detail ||
        err?.data?.unique_code ||
        'Invalid details. Please check and try again.';
      setMsg({ type: 'error', text });
    } finally {
      setLoading(false);
    }
  }

  return React.createElement(
    Box,
    { 
      sx: { 
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4,
        animation: 'gradientShift 8s ease infinite',
        '@keyframes gradientShift': {
          '0%': { background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)' },
          '50%': { background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)' },
          '100%': { background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)' },
        }
      }
    },
    React.createElement(
      Container,
      { 
        maxWidth: 'sm',
        sx: {
          animation: 'slideInUp 0.8s ease-out'
        }
      },
      React.createElement(
        Paper,
        { 
          sx: { 
            p: 4, 
            borderRadius: 3,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            background: 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.3)',
            animation: 'pulseGlow 3s ease-in-out infinite',
            '@keyframes slideInUp': {
              '0%': { 
                opacity: 0,
                transform: 'translateY(30px)'
              },
              '100%': { 
                opacity: 1,
                transform: 'translateY(0)'
              }
            },
            '@keyframes pulseGlow': {
              '0%': { boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
              '50%': { boxShadow: '0 20px 60px rgba(25, 118, 210, 0.3)' },
              '100%': { boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
            }
          }
        },
        React.createElement(
          Box,
          { 
            sx: { 
              textAlign: 'center', 
              mb: 3,
              animation: 'textFocus 1s ease-out'
            }
          },
          React.createElement(
            Typography, 
            { 
              variant: 'h4', 
              component: 'h1',
              sx: { 
                fontWeight: 700,
                background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mb: 1,
                animation: 'textShine 3s ease-in-out infinite',
                '@keyframes textShine': {
                  '0%': { backgroundPosition: '0% 50%' },
                  '50%': { backgroundPosition: '100% 50%' },
                  '100%': { backgroundPosition: '0% 50%' },
                },
                backgroundSize: '200% auto'
              }
            },
            'Student Login'
          ),
          React.createElement(
            Typography,
            { 
              variant: 'body1',
              sx: { 
                color: 'text.secondary',
                animation: 'fadeIn 1s ease-out 0.2s both'
              }
            },
            'Enter your details to access your portal'
          )
        ),
        
        msg ? React.createElement(
          Box,
          {
            sx: {
              animation: msg.type === 'error' ? 'shake 0.5s ease-in-out' : 'slideIn 0.5s ease-out',
              '@keyframes shake': {
                '0%, 100%': { transform: 'translateX(0)' },
                '25%': { transform: 'translateX(-8px)' },
                '75%': { transform: 'translateX(8px)' },
              },
              '@keyframes slideIn': {
                '0%': { 
                  opacity: 0,
                  transform: 'translateY(-10px)'
                },
                '100%': { 
                  opacity: 1,
                  transform: 'translateY(0)'
                }
              }
            }
          },
          React.createElement(Alert, { 
            severity: msg.type, 
            sx: { 
              mb: 2,
              borderRadius: 2,
            } 
          }, msg.text)
        ) : null,
        
        React.createElement(
          Box,
          { 
            component: 'form', 
            onSubmit: handleLogin,
            sx: {
              '& .MuiTextField-root': {
                animation: 'slideInField 0.6s ease-out',
                animationFillMode: 'both',
                '&:nth-of-type(1)': { animationDelay: '0.1s' },
                '&:nth-of-type(2)': { animationDelay: '0.2s' },
                '&:nth-of-type(3)': { animationDelay: '0.3s' },
                transition: 'all 0.3s ease',
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: '#1976d2',
                  animation: 'borderPulse 2s infinite'
                },
                '@keyframes slideInField': {
                  '0%': { 
                    opacity: 0,
                    transform: 'translateX(-20px)'
                  },
                  '100%': { 
                    opacity: 1,
                    transform: 'translateX(0)'
                  }
                },
                '@keyframes borderPulse': {
                  '0%': { borderColor: '#1976d2' },
                  '50%': { borderColor: '#64b5f6' },
                  '100%': { borderColor: '#1976d2' },
                }
              }
            }
          },
          React.createElement(TextField, {
            label: 'Full Name (optional)', 
            value: name,
            onChange: (e) => setName(e.target.value),
            fullWidth: true, 
            sx: { mb: 2 },
            InputProps: {
              sx: { 
                borderRadius: 2,
                animation: 'inputFocus 0.3s ease'
              }
            }
          }),
          React.createElement(TextField, {
            label: 'Email', 
            value: email, 
            type: 'email',
            onChange: (e) => setEmail(e.target.value),
            fullWidth: true, 
            sx: { mb: 2 },
            InputProps: {
              sx: { 
                borderRadius: 2,
                animation: 'inputFocus 0.3s ease'
              }
            }
          }),
          React.createElement(TextField, {
            label: 'Unique Code', 
            value: code,
            onChange: (e) => setCode(e.target.value),
            fullWidth: true, 
            sx: { mb: 3 },
            InputProps: {
              sx: { 
                borderRadius: 2,
                animation: 'inputFocus 0.3s ease'
              }
            }
          }),
          React.createElement(
            Box,
            {
              sx: {
                animation: 'slideInUp 0.8s ease-out 0.4s both'
              }
            },
            React.createElement(
              Button,
              { 
                type: 'submit', 
                variant: 'contained', 
                disabled: loading,
                fullWidth: true,
                size: 'large',
                sx: { 
                  py: 1.5,
                  borderRadius: 2,
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                  boxShadow: '0 4px 15px rgba(25, 118, 210, 0.3)',
                  transition: 'all 0.3s ease',
                  animation: loading ? 'pulse 1.5s ease-in-out infinite' : 'buttonFloat 3s ease-in-out infinite',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: '0 12px 30px rgba(25, 118, 210, 0.5)',
                    background: 'linear-gradient(135deg, #1565c0 0%, #1976d2 100%)',
                    animation: 'none'
                  },
                  '&:disabled': {
                    transform: 'none',
                    boxShadow: '0 4px 15px rgba(25, 118, 210, 0.2)',
                    animation: 'pulse 1.5s ease-in-out infinite'
                  },
                  '@keyframes buttonFloat': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-2px)' },
                  },
                  '@keyframes pulse': {
                    '0%': { 
                      transform: 'scale(1)',
                      boxShadow: '0 4px 15px rgba(25, 118, 210, 0.3)'
                    },
                    '50%': { 
                      transform: 'scale(1.02)',
                      boxShadow: '0 6px 20px rgba(25, 118, 210, 0.4)'
                    },
                    '100%': { 
                      transform: 'scale(1)',
                      boxShadow: '0 4px 15px rgba(25, 118, 210, 0.3)'
                    },
                  }
                }
              },
              loading ? 'Verifying...' : 'Login to Portal'
            )
          )
        )
      )
    )
  );
}

export default StudentLogin;