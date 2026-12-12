import Icon from './icons/Icon.jsx';

/** `.page-banner` header used by the Book and My Bookings pages. */
export function PageBanner({ kicker, title, subtitle }) {
  return (
    <div className="page-banner glass-panel">
      <div className="banner-container">
        <div className="banner-text">
          <span className="kicker">{kicker}</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

/** Shared AI loading state (`.loading-card` + pulsing orb + progress bar). */
export function LoadingCard({ iconName, title, subtitle, steps = [] }) {
  return (
    <div className="loading-card glass-panel text-center">
      <div className="ai-orb-pulse">
        <Icon name={iconName} size={36} className="spinning-icon" />
      </div>
      <h2 className="loading-title">{title}</h2>
      <p className="loading-subtitle">{subtitle}</p>
      <div className="loading-bar-wrap">
        <div className="loading-bar-progress"></div>
      </div>
      {steps.length > 0 && (
        <div className="loading-steps-list">
          {steps.map((step, index) => (
            <div key={step} className={`loading-step${index === 0 ? ' active' : ''}`}>
              {step}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Inline error/validation banner. */
export function ErrorBanner({ id, children, className = 'form-error-banner animate-fade-in' }) {
  return (
    <div className={className} id={id} role="alert" aria-live="assertive">
      <Icon name="alertCircle" size={18} className="banner-icon-alert" />
      <div className="banner-message">{children}</div>
    </div>
  );
}

/** Inline success banner. */
export function SuccessBanner({ id, children, className = 'form-success-banner animate-fade-in' }) {
  return (
    <div className={className} id={id} role="status" aria-live="polite">
      <Icon name="checkCircle2" size={18} className="banner-icon-success" />
      <div className="banner-message">{children}</div>
    </div>
  );
}

/** `Live Gemini AI Active` / `Smart Offline Mode` indicator. */
export function AiStatusBadge({ available, loading = false }) {
  if (loading) {
    return (
      <span className="badge-fallback-ai">
        <Icon name="info" size={12} /> Checking AI service...
      </span>
    );
  }

  return available ? (
    <span className="badge-live-ai">
      <Icon name="sparkles" size={12} /> Live Gemini AI Active
    </span>
  ) : (
    <span
      className="badge-fallback-ai"
      title="AI features are currently unavailable — showing curated offline plans"
    >
      <Icon name="info" size={12} /> Smart Offline Mode
    </span>
  );
}

/** Pill shown on AI results to label the generation source. */
export function FallbackPill({ isFallback, liveLabel, fallbackLabel, title }) {
  return isFallback ? (
    <span className="badge-fallback-pill" title={title}>
      <Icon name="info" size={12} /> {fallbackLabel}
    </span>
  ) : (
    <span className="badge-ai-pill">
      <Icon name="sparkles" size={12} /> {liveLabel}
    </span>
  );
}

export default PageBanner;
