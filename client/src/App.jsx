import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/ui/Toast';
import ProtectedRoute from './components/ui/ProtectedRoute';
import Spinner from './components/ui/Spinner';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

import HomePage from './pages/public/HomePage';
import FeaturesPage from './pages/public/FeaturesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import AboutPage from './pages/public/AboutPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

// Code-split authenticated app routes to keep initial bundle lean
const DashboardPage = lazy(() => import('./pages/app/DashboardPage'));
const ProjectsPage = lazy(() => import('./pages/app/ProjectsPage'));
const ProjectDetailsPage = lazy(() => import('./pages/app/ProjectDetailsPage'));
const AllBugsPage = lazy(() => import('./pages/app/AllBugsPage'));
const ReportBugPage = lazy(() => import('./pages/app/ReportBugPage'));
const BugDetailsPage = lazy(() => import('./pages/app/BugDetailsPage'));
const EditBugPage = lazy(() => import('./pages/app/EditBugPage'));
const MyAssignedBugsPage = lazy(() => import('./pages/app/MyAssignedBugsPage'));
const KanbanBoardPage = lazy(() => import('./pages/app/KanbanBoardPage'));
const AnalyticsPage = lazy(() => import('./pages/app/AnalyticsPage'));
const AIBugAnalyzerPage = lazy(() => import('./pages/app/AIBugAnalyzerPage'));
const ErrorLogAnalyzerPage = lazy(() => import('./pages/app/ErrorLogAnalyzerPage'));
const ApiHealthMonitorPage = lazy(() => import('./pages/app/ApiHealthMonitorPage'));
const NotificationsPage = lazy(() => import('./pages/app/NotificationsPage'));
const ProfileSettingsPage = lazy(() => import('./pages/app/ProfileSettingsPage'));
const TeamManagementPage = lazy(() => import('./pages/app/TeamManagementPage'));

function PageFallback() {
  return (
    <div className="flex justify-center py-20">
      <Spinner size="lg" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                {/* Public Routes */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/features" element={<FeaturesPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>

                {/* Authenticated Routes */}
                <Route
                  element={
                    <ProtectedRoute>
                      <DashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:id" element={<ProjectDetailsPage />} />
                  <Route path="/bugs" element={<AllBugsPage />} />
                  <Route path="/kanban" element={<KanbanBoardPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/ai-analyzer" element={<AIBugAnalyzerPage />} />
                  <Route path="/log-analyzer" element={<ErrorLogAnalyzerPage />} />
                  <Route path="/monitors" element={<ApiHealthMonitorPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route
                    path="/my-bugs"
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'developer']}>
                        <MyAssignedBugsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/bugs/new"
                    element={
                      <ProtectedRoute allowedRoles={['admin', 'tester']}>
                        <ReportBugPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/bugs/:id" element={<BugDetailsPage />} />
                  <Route path="/bugs/:id/edit" element={<EditBugPage />} />
                  <Route path="/profile" element={<ProfileSettingsPage />} />
                  <Route
                    path="/team"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <TeamManagementPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
