import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { session } = useAuth();
console.log(session, "8-0348523094")
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};