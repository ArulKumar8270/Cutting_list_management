import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthForm } from '../components/AuthForm';
import { MainLayout } from '../components/MainLayout';
import { Dashboard } from '../pages/Dashboard';
import { NewProject } from '../pages/NewProject';
import { AnalyzePage } from '../pages/AnalyzePage';
import { ResultsPage } from '../pages/ResultsPage';
import { UploadPage } from '../pages/UploadPage';
import { HistoryPage } from '../pages/HistoryPage';
import { SettingsPage } from '../pages/SettingsPage';
import { SubscriptionPage } from '../pages/SubscriptionPage';
import { CuttingListPage } from '../pages/CuttingListPage';
import { OptimizerPage } from '../pages/OptimizerPage';

export const AppRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth(); // make sure useAuth exposes isLoading

  console.log(isLoading, 'isAuthenticated:', isAuthenticated);
  if (isLoading) {
    return <div>Loading...</div>; // or a proper spinner
  }

  return (
    <Routes>
      {!isAuthenticated ? (
        <>
          <Route path="/login" element={<AuthForm mode="login" />} />
          <Route path="/register" element={<AuthForm mode="register" />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </>
      ) : (
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/OptimizerPage" element={<OptimizerPage />} />
          <Route path="/new-project" element={<NewProject />} />
          <Route path="/Cutting-ListPage/:projectId" element={<CuttingListPage />} />
          <Route path="/analyze/:projectId/:drawingId" element={<AnalyzePage />} />
          <Route path="/results/:projectId/:drawingId" element={<ResultsPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/subscriptionPage" element={<SubscriptionPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      )}
    </Routes>
  );
};
