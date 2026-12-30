import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

// Admin access is gated by the server-side passcode (AdminLayout +
// /admin/verify-passcode), not by the account role alone. The owner's
// normal account may not carry role='admin' yet, so bouncing non-admin
// users here made /admin unreachable and the passcode screen never
// showed. Any signed-in user reaches the passcode screen; the server
// only grants admin after the correct passcode, and every admin API
// still requires role='admin' on the server.
export default function AdminRoute({ children }) {
  const { token } = useAuthStore();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
