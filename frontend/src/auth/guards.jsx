import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Button, ErrorState, FullPageMessage, LoadingState } from '../components/ui';
import AuthShell from '../components/AuthShell';

export function FullPageLoading({ label }) {
  return (
    <div className="pm-container grid min-h-screen place-items-center">
      <LoadingState label={label} />
    </div>
  );
}

/** Signed-in users only. Others go to /login and come back afterwards. */
export function RequireAuth() {
  const { authReady, session } = useAuth();
  const location = useLocation();

  if (!authReady) return <FullPageLoading label="Checking your sign-in" />;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Requires a backend profile (GET /users/me) before any app page is shown. */
export function RequireProfile() {
  const { profileStatus, profileError, reloadProfile, signOut } = useAuth();

  if (profileStatus === 'idle' || profileStatus === 'loading') return <FullPageLoading label="Loading your profile" />;
  if (profileStatus === 'missing') return <Navigate to="/setup-profile" replace />;
  if (profileStatus === 'inactive') return <InactiveAccount onSignOut={signOut} />;
  if (profileStatus === 'error') {
    return (
      <AuthShell title="We couldn’t load your profile">
        <ErrorState title="Profile unavailable" message={profileError} onRetry={reloadProfile} />
        <Button variant="secondary" className="mt-4" onClick={signOut}>
          Sign out
        </Button>
      </AuthShell>
    );
  }
  return <Outlet />;
}

function InactiveAccount({ onSignOut }) {
  return (
    <FullPageMessage
      title="Your account is inactive"
      message="This account has been deactivated, so it can’t be used right now. Please contact the PunarMulya team."
      action={
        <Button variant="secondary" onClick={onSignOut}>
          Sign out
        </Button>
      }
    />
  );
}

/** Login and register pages: signed-in users are sent on to where they were going. */
export function PublicOnly({ children }) {
  const { authReady, session } = useAuth();
  const location = useLocation();

  if (!authReady) return <FullPageLoading label="Checking your sign-in" />;
  if (session) {
    const from = location.state?.from;
    const target = from ? `${from.pathname}${from.search ?? ''}` : '/';
    return <Navigate to={target} replace />;
  }
  return children;
}
