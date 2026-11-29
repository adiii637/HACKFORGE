import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './ui/LoadingSpinner';
import Button from './ui/Button';
import Card from './ui/Card';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { token, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Authenticating session..." />
      </div>
    );
  }

  if (!token) {
    const loginPath = requiredRole === 'ADMIN' ? '/admin/login' : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center px-4">
        <Card className="max-w-md w-full text-center border-rose-500/30 p-8">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-100 mb-2">Access Denied</h2>
          <p className="text-sm text-slate-400 mb-6">
            This area requires <span className="font-mono text-rose-300">{requiredRole}</span> privileges.
            Your current role is <span className="font-mono text-slate-300">{user?.role || 'USER'}</span>.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/dashboard">
              <Button variant="secondary" icon={ArrowLeft}>
                Go to Dashboard
              </Button>
            </Link>
            <Link to="/admin/login">
              <Button variant="primary">Admin Sign In</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return children ? children : <Outlet />;
};

export default ProtectedRoute;
