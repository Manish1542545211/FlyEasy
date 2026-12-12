import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import GoogleMark from '../components/icons/GoogleMark.jsx';
import { ErrorBanner } from '../components/PageBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateLoginForm } from '../features/auth/loginValidation.js';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isConfigured, signIn, signInWithGoogle } = useAuth();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submittingMode, setSubmittingMode] = useState(null); // 'email' | 'google' | null
  const submitting = Boolean(submittingMode);

  const redirectTo = typeof location.state?.from === 'string' ? location.state.from : '/';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setFormError('');
  }

  async function submitSignIn(request, mode = 'email') {
    if (submitting) return;
    setSubmittingMode(mode);
    setFormError('');
    try {
      const result = await request();
      if (result.ok) {
        navigate(redirectTo, { replace: true });
      } else {
        setFormError(result.error || 'We could not sign you in. Please check your credentials.');
      }
    } catch {
      setFormError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmittingMode(null);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateLoginForm(formData);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    return submitSignIn(
      () => signIn({ email: formData.email, password: formData.password, rememberMe }),
      'email'
    );
  }

  function handleGoogleSignIn() {
    return submitSignIn(() => signInWithGoogle({ rememberMe }), 'google');
  }

  return (
    <div className="login-page animate-fade-in">
      <div className="login-shell">
        <aside className="login-brand-panel">
          <span className="hero-badge">
            <Icon name="plane" size={15} /> FlyEasy Airlines
          </span>
          <h2>Your travel plans, all in one place</h2>
          <p>
            Sign in to pick up where you left off, keep every boarding pass together and follow the
            fares that match your travel style.
          </p>

          <div className="login-brand-points">
            <div className="login-brand-point">
              <span className="login-brand-point-icon">
                <Icon name="shieldCheck" size={17} />
              </span>
              <div>
                <strong>Secure sign-in</strong>
                <span>Firebase Authentication with secure token sessions.</span>
              </div>
            </div>
            <div className="login-brand-point">
              <span className="login-brand-point-icon">
                <Icon name="clock" size={17} />
              </span>
              <div>
                <strong>Quick booking</strong>
                <span>Saved details mean faster checkouts.</span>
              </div>
            </div>
            <div className="login-brand-point">
              <span className="login-brand-point-icon">
                <Icon name="bookmark" size={17} />
              </span>
              <div>
                <strong>Bookings at hand</strong>
                <span>Seats, baggage and boarding passes together.</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="login-card glass-panel" aria-labelledby="login-heading">
          <div className="login-card-head">
            <div className="logo-icon-wrap" aria-hidden="true">
              <Icon name="plane" className="logo-icon" size={24} />
            </div>
            <h1 id="login-heading">Welcome Back</h1>
            <p>Sign in to your FlyEasy account to manage bookings and continue your journey.</p>
          </div>

          {!isConfigured && (
            <div
              className="login-config-notice animate-fade-in"
              role="alert"
              style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '12px',
                padding: '14px 16px',
                marginBottom: '18px',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                lineHeight: 1.5,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: 600,
                  color: '#ef4444',
                  marginBottom: '4px',
                }}
              >
                <Icon name="alertCircle" size={16} /> Firebase Setup Required
              </div>
              <span style={{ color: 'var(--text-secondary)' }}>
                Please add your Firebase project keys to <code>.env.local</code> to enable real
                authentication. See <code>.env.example</code> for details.
              </span>
            </div>
          )}

          {formError && <ErrorBanner id="login-form-error">{formError}</ErrorBanner>}

          <form className="login-form" id="login-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group login-field">
              <label htmlFor="login-email">
                <Icon name="mail" className="field-icon" size={15} /> Email Address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                className={`form-control${errors.email ? ' login-input-error' : ''}`}
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={submitting}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
              />
              {errors.email && (
                <span className="login-field-error" id="login-email-error" role="alert">
                  <Icon name="alertCircle" size={13} /> {errors.email}
                </span>
              )}
            </div>

            <div className="form-group login-field">
              <label htmlFor="login-password">
                <Icon name="lock" className="field-icon" size={15} /> Password
              </label>
              <div className="login-input-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-control${errors.password ? ' login-input-error' : ''}`}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  autoComplete="current-password"
                  disabled={submitting}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  id="login-password-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
                </button>
              </div>
              {errors.password && (
                <span className="login-field-error" id="login-password-error" role="alert">
                  <Icon name="alertCircle" size={13} /> {errors.password}
                </span>
              )}
            </div>

            <div className="login-form-row">
              <label className="login-checkbox" htmlFor="login-remember-me">
                <input
                  id="login-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  disabled={submitting}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="login-text-link"
                id="login-forgot-password-btn"
                onClick={() => navigate('/forgot-password')}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg login-submit-btn"
              id="login-submit-btn"
              disabled={submitting}
            >
              {submittingMode === 'email' ? (
                <>
                  <Icon name="refreshCw" className="login-spin-icon" size={18} />
                  <span>Signing in...</span>
                  <span className="sr-only"> (Logging in...)</span>
                </>
              ) : (
                <>
                  Sign In <Icon name="arrowRight" size={18} />
                </>
              )}
            </button>
          </form>

          <div className="login-divider" role="separator" aria-label="Alternative sign-in methods">
            <span>or continue with</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-full login-google-btn"
            id="login-google-btn"
            onClick={handleGoogleSignIn}
            disabled={submitting}
          >
            {submittingMode === 'google' ? (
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
            Don&apos;t have an account?{' '}
            <button
              type="button"
              className="login-text-link"
              id="login-signup-btn"
              onClick={() => navigate('/signup')}
            >
              Sign Up
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}

export default LoginPage;
