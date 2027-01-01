import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { CONFIG_ERROR } from '../lib/config';
import AuthShell from '../components/AuthShell';
import { Button, ErrorState, FormError, TextField, focusFirstError } from '../components/ui';
import { MIN_PASSWORD_LENGTH, validateEmail, validateFullName, validateNewPassword } from '../lib/validation';

export default function Register() {
  const [values, setValues] = useState({ fullName: '', email: '', password: '' });
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);

  const update = (field) => (event) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  async function handleRegister(event) {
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
      await api.post('/auth/register', {
        full_name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      setOtpStep(true);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOTP(event) {
    event.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setFormError('Please enter a valid 6-digit OTP.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      await api.post('/auth/verify-otp', {
        full_name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        otp,
      });

      setRegistrationComplete(true);
      setValues((v) => ({ ...v, password: '' }));
    } catch (error) {
      setFormError(apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (registrationComplete) {
    return (
      <AuthShell title="Account created successfully">
        <div className="flex items-start gap-3">
          <MailCheck size={24} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
          <p>
            Your email <strong className="break-all">{values.email}</strong> has been verified
            and your account is ready. You can now sign in.
          </p>
        </div>

        <Button to="/login" variant="main" size="lg" className="mt-6 w-full" arrow>
          Go to sign in
        </Button>
      </AuthShell>
    );
  }

  if (otpStep) {
    return (
      <AuthShell title="Verify your email">
        <div className="flex items-start gap-3">
          <MailCheck size={24} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
          <p>
            We sent a 6-digit verification code to{' '}
            <strong className="break-all">{values.email}</strong>. Enter it below to complete
            your registration.
          </p>
        </div>

        <form onSubmit={handleVerifyOTP} noValidate className="mt-6 space-y-6">
          <FormError>{formError}</FormError>

          <TextField
            id="otp"
            label="Verification code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(event) => {
              setOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
              setFormError('');
            }}
            placeholder="Enter 6-digit OTP"
            maxLength={6}
            required
          />

          <Button
            type="submit"
            size="lg"
            className="w-full"
            arrow
            loading={submitting}
            loadingText="Verifying..."
          >
            Verify email
          </Button>
        </form>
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
        <form onSubmit={handleRegister} noValidate className="space-y-6">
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

          <Button
            type="submit"
            size="lg"
            className="w-full"
            arrow
            loading={submitting}
            loadingText="Sending OTP..."
          >
            Create account
          </Button>
        </form>
      )}
    </AuthShell>
  );
}