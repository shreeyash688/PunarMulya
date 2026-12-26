import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import AuthShell from '../components/AuthShell';
import { Button, ErrorState, FormError, LoadingState, TextField, focusFirstError } from '../components/ui';
import { validateFullName } from '../lib/validation';

/** First sign-in: create the backend profile (POST /users/profile) before anything else. */
export default function ProfileSetup() {
  const { user, profileStatus, profileError, reloadProfile, createProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name ?? '');
  const [fieldError, setFieldError] = useState();
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (profileStatus === 'ready') return <Navigate to="/" replace />;

  const signOutLink = (
    <button type="button" onClick={signOut} className="inline-flex min-h-11 items-center text-ink/80 underline underline-offset-4 hover:text-ink">
      Not you? Sign out
    </button>
  );

  if (profileStatus === 'idle' || profileStatus === 'loading') {
    return (
      <AuthShell title="Set up your profile">
        <LoadingState label="Checking your profile" />
      </AuthShell>
    );
  }

  if (profileStatus === 'error') {
    return (
      <AuthShell title="Set up your profile" footer={signOutLink}>
        <ErrorState title="Profile unavailable" message={profileError} onRetry={reloadProfile} />
      </AuthShell>
    );
  }

  if (profileStatus === 'inactive') {
    return (
      <AuthShell title="Your account is inactive" footer={signOutLink}>
        <p className="text-muted">This account has been deactivated. Please contact the PunarMulya team.</p>
      </AuthShell>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const error = validateFullName(fullName);
    setFieldError(error);
    if (error) {
      focusFirstError(event.currentTarget);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await createProfile(fullName.trim());
      navigate('/', { replace: true });
    } catch (err) {
      setFormError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Set up your profile"
      description="One last step. Your profile is needed before you can add devices or run scans."
      footer={signOutLink}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <FormError>{formError}</FormError>
        <div>
          <p className="font-medium">Email</p>
          <p className="mt-1 break-all text-muted">{user?.email}</p>
        </div>
        <TextField
          id="fullName"
          label="Full name"
          autoComplete="name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            setFieldError(undefined);
          }}
          error={fieldError}
          maxLength={100}
          required
        />
        <Button type="submit" className="w-full py-3" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save and continue'}
        </Button>
      </form>
    </AuthShell>
  );
}
