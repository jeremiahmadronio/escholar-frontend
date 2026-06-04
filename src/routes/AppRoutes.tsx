import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from '../features/landing/LandingPage';
import LoginPage from '../features/auth/LoginPage';
import RegisterPage from '../features/auth/RegisterPage';
import CompleteProfilePage from '../features/auth/CompleteProfilePage';
import ForgotPasswordPage from '../features/auth/ForgotPasswordPage';
import MainLayout from '../layouts/MainLayout';
import StudentDashboardPage from '../features/student/StudentDashboardPage';
import BrowseScholarshipsPage from '../features/student/BrowseScholarshipsPage';
import MyApplicationsPage from '../features/student/MyApplicationsPage';
import StudentApplicationDetailsPage from '../features/student/StudentApplicationDetailsPage';
import StudentSettingsPage from '../features/student/StudentSettingsPage';
import ProviderDashboardPage from '../features/provider/ProviderDashboardPage';
import ProviderCreateScholarshipPage from '../features/provider/ProviderCreateScholarshipPage';
import ProviderScholarshipsPage from '../features/provider/ProviderScholarshipsPage';
import ProviderScholarshipDetailsPage from '../features/provider/ProviderScholarshipDetailsPage';
import ApplicantPipelinePage from '../features/provider/ApplicantPipelinePage';
import ProviderApplicantDetailsPage from '../features/provider/ProviderApplicantDetailsPage';
import ActiveScholarsPage from '../features/provider/ActiveScholarsPage';
import ProviderSettingsPage from '../features/provider/ProviderSettingsPage';
import AdminDashboardPage from '../features/admin/AdminDashboardPage';
import ProviderAccountsPage from '../features/admin/ProviderAccountsPage';
import ProviderDetailsPage from '../features/admin/ProviderDetailsPage';
import StudentDetailsPage from '../features/admin/StudentDetailsPage';
import UserAccountsPage from '../features/admin/UserAccountsPage';
import AuditTrailPage from '../features/admin/AuditTrailPage';
import AdminReportsPage from '../features/admin/AdminReportsPage';
import { ArchiveManagementPage } from '../features/admin/ArchiveManagementPage';
import AdminSettingsPage from '../features/admin/AdminSettingsPage';

/** Top-level route table covering public, auth, student, provider, and admin portals. */
const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Portal */}
      <Route path="/" element={<LandingPage />} />

      {/* Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/complete-profile" element={<CompleteProfilePage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Student Portal */}
      <Route path="/student" element={<MainLayout role="STUDENT" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboardPage />} />
        <Route
          path="scholarships"
          element={<BrowseScholarshipsPage />}
        />
        <Route
          path="saved"
          element={<BrowseScholarshipsPage mode="saved" />}
        />
        <Route
          path="applications"
          element={<MyApplicationsPage />}
        />
        <Route
          path="applications/:applicationId"
          element={<StudentApplicationDetailsPage />}
        />
        <Route
          path="settings"
          element={<StudentSettingsPage />}
        />
      </Route>

      {/* Provider Portal */}
      <Route path="/provider" element={<MainLayout role="PROVIDER" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<ProviderDashboardPage />} />
        <Route
          path="programs"
          element={<ProviderScholarshipsPage />}
        />
        <Route
          path="programs/:scholarshipId"
          element={<ProviderScholarshipDetailsPage />}
        />
        <Route
          path="programs/:scholarshipId/edit"
          element={<ProviderCreateScholarshipPage />}
        />
        <Route
          path="programs/create"
          element={<ProviderCreateScholarshipPage />}
        />
        <Route
          path="applicants"
          element={<ApplicantPipelinePage />}
        />
        <Route
          path="applicants/:applicationId"
          element={<ProviderApplicantDetailsPage />}
        />
        <Route
          path="scholars"
          element={<ActiveScholarsPage />}
        />
        <Route
          path="settings"
          element={<ProviderSettingsPage />}
        />
      </Route>

      {/* Admin Portal */}
      <Route path="/admin" element={<MainLayout role="ADMIN" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="providers" element={<ProviderAccountsPage />} />
        <Route path="providers/:providerId" element={<ProviderDetailsPage />} />
        <Route path="users" element={<UserAccountsPage />} />
        <Route path="users/:studentId" element={<StudentDetailsPage />} />
        <Route path="archive" element={<ArchiveManagementPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="audit" element={<AuditTrailPage />} />
        <Route
          path="settings"
          element={<AdminSettingsPage />}
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
