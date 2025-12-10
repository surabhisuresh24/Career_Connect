// src/pages/StudentThankYou.jsx
export default function StudentThankYou() {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h5" gutterBottom>Thank you!</Typography>
        <Typography>Your profile was updated successfully. You’ve been logged out.</Typography>
      </Paper>
    </Container>
  );
}
