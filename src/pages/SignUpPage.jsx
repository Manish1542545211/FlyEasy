import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import GoogleMark from '../components/icons/GoogleMark.jsx';
import { ErrorBanner } from '../components/PageBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateSignUpForm } from '../features/auth/loginValidation.js';

export function SignUpPage() {
  const navigate = useNavigate();
  const { isAuthenticated, signUp, signInWithGoogle } = useAuth();

  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const isBusy = submitting || googleSubmitting;

  if (isAuthenticated && !successNotice) {
    return <Navigate to="/" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((c) => ({ ...c, [name]: value }));
    setErrors((c) => {
      if (!c[name]) return c;
      const next = { ...c };
      delete next[name];
      return next;
    });
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateSignUpForm(formData);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await signUp({
        email: formData.email,
        password: formData.password,
        displayName: formData.name.trim(),
      });
      if (result.ok) {
        if (result.verificationEmailSent) {
          setSuccessNotice(`Account created! A verification link has been sent to ${formData.email}.`);
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 2400);
        } else {
          navigate('/', { replace: true });
        }
      } else {
        setFormError(result.error || 'Unable to create account. Please try again.');
        setSubmitting(false);
      }
    } catch {
      setFormError('Unable to create account. Please try again.');
      setSubmitting(false);
    }
  }

  async function handleGoogleSignUp() {
    if (isBusy) return;
    setGoogleSubmitting(true);
    setFormError('');
    try {
      const result = await signInWithGoogle({ rememberMe: true });
      if (result.ok) {
        navigate('/', { replace: true });
      } else {
        setFormError(result.error || 'Google sign-in could not be completed.');
      }
    } catch {
      setFormError('Unable to connect with Google. Please try again.');
    } finally {
      setGoogleSubmitting(false);
    }
  }

  return (
    <div className="login-page animate-fade-in">
      <div className="login-shell" style={{ gridTemplateColumns: '1fr' }}>
        <section className="login-card glass-panel" style={{ maxWidth: '520px', margin: '0 auto' }} aria-labelledby="signup-heading">
          <div className="login-card-head">
            <div className="logo-icon-wrap" aria-hidden="true">
              <Icon name="plane" className="logo-icon" size={24} />
            </div>
            <h1 id="signup-heading">Create Your Account</h1>
            <p>Join FlyEasy to manage bookings, save preferences and fly smarter.</p>
          </div>

          {formError && <ErrorBanner id="signup-form-error">{formError}</ErrorBanner>}

          {successNotice ? (
            <div className="login-success-card animate-fade-in" id="signup-success-notice" role="status">
              <div className="login-success-icon-wrap" aria-hidden="true">
                <Icon name="checkCircle2" size={32} />
              </div>
              <h2>Account Created!</h2>
              <p>
                A verification link has been sent to <strong>{formData.email}</strong>.
              </p>
              <p className="login-success-subtext">
                Your verification link has been sent to your email address. Please check your inbox to confirm your account.
              </p>
              <div className="login-success-redirect-note">
                <Icon name="refreshCw" className="login-spin-icon" size={15} />
                <span>Redirecting you to your account...</span>
              </div>
            </div>
          ) : (
            <>
              <form className="login-form" id="signup-form" onSubmit={handleSubmit} noValidate>
                {/* Full Name */}
                <div className="form-group login-field">
                  <label htmlFor="signup-name">
                    <Icon name="user" className="field-icon" size={15} /> Full Name
                  </label>
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    className={`form-control${errors.name ? ' login-input-error' : ''}`}
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Jane Doe"
                    autoComplete="name"
                    disabled={isBusy}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'signup-name-error' : undefined}
                  />
                  {errors.name && (
                    <span className="login-field-error" id="signup-name-error" role="alert">
                      <Icon name="alertCircle" size={13} /> {errors.name}
                    </span>
                  )}
                </div>

                {/* Email */}
                <div className="form-group login-field">
                  <label htmlFor="signup-email">
                    <Icon name="mail" className="field-icon" size={15} /> Email Address
                  </label>
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    className={`form-control${errors.email ? ' login-input-error' : ''}`}
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={isBusy}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'signup-email-error' : undefined}
                  />
                  {errors.email && (
                    <span className="login-field-error" id="signup-email-error" role="alert">
                      <Icon name="alertCircle" size={13} /> {errors.email}
                    </span>
                  )}
                </div>

                {/* Password */}
                <div className="form-group login-field">
                  <label htmlFor="signup-password">
                    <Icon name="lock" className="field-icon" size={15} /> Password
                  </label>
                  <div className="login-input-wrap">
                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      className={`form-control${errors.password ? ' login-input-error' : ''}`}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="At least 8 characters (letters & numbers)"
                      autoComplete="new-password"
                      disabled={isBusy}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? 'signup-password-error' : 'signup-password-hint'}
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      id="signup-password-toggle-btn"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
                    </button>
                  </div>
                  <div className="login-field-hint" id="signup-password-hint">
                    <Icon name="info" size={13} /> At least 8 characters, including a letter and a number.
                  </div>
                  {errors.password && (
                    <span className="login-field-error" id="signup-password-error" role="alert">
                      <Icon name="alertCircle" size={13} /> {errors.password}
                    </span>
                  )}
                </div>

                {/* Confirm Password */}
                <div className="form-group login-field">
                  <label htmlFor="signup-confirm-password">
                    <Icon name="lock" className="field-icon" size={15} /> Confirm Password
                  </label>
                  <input
                    id="signup-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-control${errors.confirmPassword ? ' login-input-error' : ''}`}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    disabled={isBusy}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? 'signup-confirm-error' : undefined}
                  />
                  {errors.confirmPassword && (
                    <span className="login-field-error" id="signup-confirm-error" role="alert">
                      <Icon name="alertCircle" size={13} /> {errors.confirmPassword}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full btn-lg login-submit-btn"
                  id="signup-submit-btn"
                  disabled={isBusy}
                >
                  {submitting ? (
                    <>
                      <Icon name="refreshCw" className="login-spin-icon" size={18} /> Creating account...
                    </>
                  ) : (
                    <>
                      Create Account <Icon name="arrowRight" size={18} />
                    </>
                  )}
                </button>
              </form>

              <div className="login-divider" role="separator" aria-label="Alternative sign-up methods">
                <span>or continue with</span>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-full login-google-btn"
                id="signup-google-btn"
                onClick={handleGoogleSignUp}
                disabled={isBusy}
              >
                {googleSubmitting ? (
                  <>
                    <Icon name="refreshCw" className="login-spin-icon" size={18} />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleMark size={18} /> Continue with Google
                  </>
                )}
              </button>

              <p className="login-signup-text">
                Already have an account?{' '}
                <Link to="/login" className="login-text-link" id="signup-login-link">
                  Sign In
                </Link>
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default SignUpPage;
