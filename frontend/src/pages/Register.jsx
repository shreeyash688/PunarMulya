import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { authErrorMessage } from '../auth/authClient';
import { CONFIG_ERROR } from '../lib/config';
import AuthShell from '../components/AuthShell';
import { Button, ErrorState, FormError, TextField, focusFirstError } from '../components/ui';
import { MIN_PASSWORD_LENGTH, validateEmail, validateFullName, validateNewPassword } from '../lib/validation';

export default function Register() {
  const { signUp } = useAuth();
  const [values, setValues] = useState({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmEmailFor, setConfirmEmailFor] = useState('');

  const update = (field) => (event) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {
      fullName: validateFullName(values.fullName),
      email: validateEmail(values.email),
      password: validateNewPassword(values.password),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(event.currentTarget);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const email = values.email.trim();
      const { needsConfirmation } = await signUp({
        email,
        password: values.password,
        fullName: values.fullName.trim(),
      });
      if (needsConfirmation) {
        setConfirmEmailFor(email);
        setSubmitting(false);
      }
      // Otherwise a session exists and the guards continue to profile setup.
    } catch (error) {
      setFormError(authErrorMessage(error));
      setSubmitting(false);
    }
  }

  if (confirmEmailFor) {
    return (
      <AuthShell title="Check your email">
        <div className="flex items-start gap-3">
          <MailCheck size={24} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
          <p>
            We sent a confirmation link to <strong className="break-all">{confirmEmailFor}</strong>. Open it, then sign
            in to finish setting up your account.
          </p>
        </div>
        <Button to="/login" variant="main" size="lg" className="mt-6 w-full" arrow>
          Go to sign in
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      description="Keep track of your e-waste and see what its materials may be worth."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="inline-flex min-h-11 items-center font-medium text-forest underline underline-offset-4">
            Sign in
          </Link>
        </p>
      }
    >
      {CONFIG_ERROR ? (
        <ErrorState title="Sign-up unavailable" message={CONFIG_ERROR} />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <FormError>{formError}</FormError>
          <TextField
            id="fullName"
            label="Full name"
            autoComplete="name"
            value={values.fullName}
            onChange={update('fullName')}
            error={errors.fullName}
            maxLength={100}
            required
          />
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
            hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={update('password')}
            error={errors.password}
            required
          />
          <Button type="submit" size="lg" className="w-full" arrow loading={submitting} loadingText="Creating account…">
            Create account
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
