import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="fullscreen-loader">
        <div className="spinner" aria-hidden="true" />
        <p>Loading FixDesk...</p>
      </div>
    );
  }

  return user ? <DashboardPage /> : <AuthPage />;
}
