import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { authErrorMessage } from '../auth/authClient';
import { CONFIG_ERROR } from '../lib/config';
import AuthShell from '../components/AuthShell';
import { Button, ErrorState, FormError, TextField, focusFirstError } from '../components/ui';
import { validateEmail } from '../lib/validation';

export default function Login() {
  const { signIn } = useAuth();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {
      email: validateEmail(values.email),
      password: values.password ? undefined : 'Enter your password.',
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      focusFirstError(event.currentTarget);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await signIn({ email: values.email.trim(), password: values.password });
      // PublicOnly redirects once the session arrives.
    } catch (error) {
      setFormError(authErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      description="Continue to your devices, scans and estimates."
      footer={
        <p>
          New to PunarMulya?{' '}
          <Link to="/register" className="inline-flex min-h-11 items-center font-medium text-forest underline underline-offset-4">
            Create an account
          </Link>
        </p>
      }
    >
      {CONFIG_ERROR ? (
        <ErrorState title="Sign-in unavailable" message={CONFIG_ERROR} />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <FormError>{formError}</FormError>
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={update('email')}
            error={errors.email}
            required
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={update('password')}
            error={errors.password}
            required
          />
          <Button type="submit" size="lg" className="w-full" arrow loading={submitting} loadingText="Signing in…">
            Sign in
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
