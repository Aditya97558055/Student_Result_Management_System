/**
 * App.jsx — Root router with role-based route protection
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// ── Layouts ────────────────────────────────────────────────────────────────────
import DashboardLayout from './components/common/DashboardLayout';
import LoadingScreen from './components/common/LoadingScreen';

// ── Auth pages ─────────────────────────────────────────────────────────────────
import LoginPage from './pages/LoginPage';

// ── Admin pages ────────────────────────────────────────────────────────────────
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentsPage from './pages/admin/StudentsPage';
import TeachersPage from './pages/admin/TeachersPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import ResultsAdminPage from './pages/admin/ResultsAdminPage';

// ── Teacher pages ──────────────────────────────────────────────────────────────
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import EnterMarksPage from './pages/teacher/EnterMarksPage';
import TeacherResultsPage from './pages/teacher/TeacherResultsPage';

// ── Student pages ──────────────────────────────────────────────────────────────
import StudentDashboard from './pages/student/StudentDashboard';
import MyResultsPage from './pages/student/MyResultsPage';
import ResultDetailPage from './pages/student/ResultDetailPage';

// ── Protected Route wrapper ────────────────────────────────────────────────────
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }
  return children;
};

// ── Root redirect based on role ────────────────────────────────────────────────
const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}/dashboard`} replace />;
};

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RootRedirect />} />

      {/* ── Admin Routes ─────────────────────────────────────────────────── */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="subjects" element={<SubjectsPage />} />
        <Route path="results" element={<ResultsAdminPage />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* ── Teacher Routes ────────────────────────────────────────────────── */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="enter-marks" element={<EnterMarksPage />} />
        <Route path="results" element={<TeacherResultsPage />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* ── Student Routes ────────────────────────────────────────────────── */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="results" element={<MyResultsPage />} />
        <Route path="results/:id" element={<ResultDetailPage />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
