import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import HackathonDiscovery from './pages/HackathonDiscovery';
import HackathonDetails from './pages/HackathonDetails';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import MyTeams from './pages/MyTeams';
import TeamDiscovery from './pages/TeamDiscovery';
import Matching from './pages/Matching';
import Notifications from './pages/Notifications';

// Workspace Pages
import WorkspaceLayout from './pages/workspace/WorkspaceLayout';
import WorkspaceOverview from './pages/workspace/WorkspaceOverview';
import KanbanBoard from './pages/workspace/KanbanBoard';
import Milestones from './pages/workspace/Milestones';
import Resources from './pages/workspace/Resources';
import Chat from './pages/workspace/Chat';
import Members from './pages/workspace/Members';
import SubmissionCentre from './pages/workspace/SubmissionCentre';

// AI Studio Pages
import AILayout from './pages/ai/AILayout';
import ProblemAnalyzer from './pages/ai/ProblemAnalyzer';
import ProjectPlanner from './pages/ai/ProjectPlanner';
import ArchitectureGenerator from './pages/ai/ArchitectureGenerator';
import DocumentGenerator from './pages/ai/DocumentGenerator';

// Integrations Pages
import GitHubIntegration from './pages/integrations/GitHubIntegration';
import MentorsIntegration from './pages/integrations/MentorsIntegration';

// Mentor Pages
import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorRequests from './pages/mentor/MentorRequests';
import MentorTeams from './pages/mentor/MentorTeams';
import MentorChat from './pages/mentor/MentorChat';

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <Routes>
      {/* ─── Public Routes with Top Navbar & Footer ─────────────────────────── */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/hackathons" element={<HackathonDiscovery />} />
        <Route path="/hackathons/:id" element={<HackathonDetails />} />
      </Route>

      {/* ─── Authenticated Dashboard Routes ─────────────────────────────────── */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />
        <Route path="teams" element={<MyTeams />} />
        <Route path="teams/discover" element={<TeamDiscovery />} />
        <Route path="matching" element={<Matching />} />
        <Route path="notifications" element={<Notifications />} />

        {/* Team Workspace Routes */}
        <Route path="workspace/:teamId" element={<WorkspaceLayout />}>
          <Route index element={<WorkspaceOverview />} />
          <Route path="tasks" element={<KanbanBoard />} />
          <Route path="milestones" element={<Milestones />} />
          <Route path="resources" element={<Resources />} />
          <Route path="chat" element={<Chat />} />
          <Route path="members" element={<Members />} />
          <Route path="submission" element={<SubmissionCentre />} />
        </Route>

        {/* AI Studio Routes */}
        <Route path="ai" element={<AILayout />}>
          <Route path="analyze" element={<ProblemAnalyzer />} />
          <Route path="plan" element={<ProjectPlanner />} />
          <Route path="architecture" element={<ArchitectureGenerator />} />
          <Route path="documents" element={<DocumentGenerator />} />
        </Route>

        {/* Ecosystem Integrations */}
        <Route path="integrations/github" element={<GitHubIntegration />} />
        <Route path="integrations/mentors" element={<MentorsIntegration />} />

        {/* Mentor Experience */}
        <Route path="mentor" element={<MentorDashboard />} />
        <Route path="mentor/requests" element={<MentorRequests />} />
        <Route path="mentor/teams" element={<MentorTeams />} />
        <Route path="mentor/chat" element={<MentorChat />} />
      </Route>

      {/* ─── Admin Routes ───────────────────────────────────────────────────── */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <Navigate to="/admin/dashboard" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
