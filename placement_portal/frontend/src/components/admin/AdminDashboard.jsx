// import React from "react";
// import { Typography, Box, Grid, Card, CardContent, Paper } from "@mui/material";
// import { People, Work, Assignment, Person } from "@mui/icons-material";
// import { studentAPI, jobAPI, applicationAPI, mentorAPI } from "../../services/api";

// const AdminDashboard = () => {
//   const [stats, setStats] = React.useState({ students: 0, jobs: 0, applications: 0, mentors: 0 });
//   const [loading, setLoading] = React.useState(true);

//   React.useEffect(() => { fetchStats(); }, []);

//   const getResourceCount = (res) => {
//     const d = res?.data;
//     if (!d) return 0;
//     if (typeof d.count === "number") return d.count;
//     if (Array.isArray(d)) return d.length;
//     if (Array.isArray(d.results)) return d.results.length;
//     return 0;
//   };

//   const fetchStats = async () => {
//     setLoading(true);
//     try {
//       const [s, j, a, m] = await Promise.all([
//         studentAPI.getAll(), jobAPI.getAll(), applicationAPI.getAll(), mentorAPI.getAll()
//       ]);
//       setStats({
//         students: getResourceCount(s),
//         jobs: getResourceCount(j),
//         applications: getResourceCount(a),
//         mentors: getResourceCount(m),
//       });
//     } catch (e) {
//       console.error("Error fetching stats:", e);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const cards = [
//     { title: "Total Students", value: stats.students, icon: <People />, color: "#1976d2" },
//     { title: "Active Jobs", value: stats.jobs, icon: <Work />, color: "#2e7d32" },
//     { title: "Applications", value: stats.applications, icon: <Assignment />, color: "#ed6c02" },
//     { title: "Mentors", value: stats.mentors, icon: <Person />, color: "#9c27b0" },
//   ];

//   return (
//     <Box>
//       <Typography variant="h4" gutterBottom>Admin Dashboard</Typography>
//       <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
//         Welcome to the placement portal admin panel
//       </Typography>

//       <Grid container spacing={3}>
//         {cards.map((c, i) => (
//           <Grid item xs={12} sm={6} md={3} key={i}>
//             <Card>
//               <CardContent>
//                 <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
//                   <Box sx={{ color: c.color, mr: 2 }}>{c.icon}</Box>
//                   <Typography variant="h6">{c.title}</Typography>
//                 </Box>
//                 <Typography variant="h3" sx={{ color: c.color }}>
//                   {loading ? "..." : c.value}
//                 </Typography>
//               </CardContent>
//             </Card>
//           </Grid>
//         ))}
//       </Grid>

//       <Paper sx={{ p: 3, mt: 4 }}>
//         <Typography variant="h6" gutterBottom>Quick Actions</Typography>
//         <Typography variant="body2" color="text.secondary">
//           Use the navigation menu on the left to manage students, jobs, applications, mentors, gallery, statistics, and contact messages.
//         </Typography>
//       </Paper>
//     </Box>
//   );
// };

// export default AdminDashboard;
