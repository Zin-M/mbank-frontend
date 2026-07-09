
import { Outlet } from '@tanstack/react-router';

export const AuthLayout: React.FC = () => {
  return (
    <div className="auth-page">
      {/* Floating decorative shapes */}
      <div className="floating-shape" />
      <div className="floating-shape" />
      <div className="floating-shape" />

      <Outlet />
    </div>
  );
};
