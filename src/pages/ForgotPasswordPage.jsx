import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import { ErrorBanner } from '../components/PageBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ForgotPasswordPage() {
  const { isAuthenticated, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function handleEmailChange(e) {
    setEmail(e.target.value);
    if (fieldError) setFieldError('');
    if (formError) setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldError('');
    setFormError('');

    const trimmed = email.trim();
    if (!trimmed) {
      setFieldError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFieldError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await resetPassword(trimmed);
      if (result.ok) {
        setSentEmail(trimmed);
        setEmail('');
      } else {
        setFormError(result.error || 'Unable to send reset email. Please try again.');
      }
    } catch {
      setFormError('Unable to send reset email. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page animate-fade-in">
      <div className="login-shell" style={{ gridTemplateColumns: '1fr' }}>
        <section className="login-card glass-panel" style={{ maxWidth: '480px', margin: '0 auto' }} aria-labelledby="forgot-heading">
          <div className="login-card-head">
            <div className="logo-icon-wrap" aria-hidden="true">
              <Icon name="lock" className="logo-icon" size={24} />
            </div>
            <h1 id="forgot-heading">Reset Your Password</h1>
            <p>
              Enter the email address linked to your account and we&apos;ll send you a link to
              reset your password.
            </p>
          </div>

          {formError && <ErrorBanner id="forgot-error">{formError}</ErrorBanner>}

          {sentEmail ? (
            <div className="login-success-card animate-fade-in" id="forgot-success" role="status">
              <div className="login-success-icon-wrap" aria-hidden="true">
                <Icon name="mail" size={32} />
              </div>
              <h2>Check Your Email</h2>
              <p>
                If an account exists for <strong>{sentEmail}</strong>, we&apos;ve sent password reset instructions to your inbox.
              </p>
              <p className="login-success-subtext">
                Be sure to check your spam or junk folder if you don&apos;t see the message within a few minutes.
              </p>
              <Link to="/login" className="btn btn-primary btn-full login-submit-btn" id="forgot-back-to-login-btn" style={{ marginTop: '1.5rem' }}>
                Back to Sign In <Icon name="arrowRight" size={18} />
              </Link>
            </div>
          ) : (
            <>
              <form className="login-form" id="forgot-password-form" onSubmit={handleSubmit} noValidate>
                <div className="form-group login-field">
                  <label htmlFor="forgot-email">
                    <Icon name="mail" className="field-icon" size={15} /> Email Address
                  </label>
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    className={`form-control${fieldError ? ' login-input-error' : ''}`}
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={submitting}
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? 'forgot-email-error' : undefined}
                  />
                  {fieldError && (
                    <span className="login-field-error" id="forgot-email-error" role="alert">
                      <Icon name="alertCircle" size={13} /> {fieldError}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full btn-lg login-submit-btn"
                  id="forgot-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Icon name="refreshCw" className="login-spin-icon" size={18} /> Sending...
                    </>
                  ) : (
                    <>
                      Send Reset Link <Icon name="arrowRight" size={18} />
                    </>
                  )}
                </button>
              </form>

              <p className="login-signup-text">
                Remember your password?{' '}
                <Link to="/login" className="login-text-link" id="forgot-login-link">
                  Back to Sign In
                </Link>
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
