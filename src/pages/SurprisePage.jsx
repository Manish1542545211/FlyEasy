import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import Breadcrumb from '../components/Breadcrumb.jsx';
import { generateSurpriseTrip, checkGeminiStatus, getStoredClientKey, setStoredClientKey } from '../services/geminiService.js';
import { usePreferences } from '../context/PreferencesContext.jsx';

const EXPERIENCE_OPTIONS = [
  { emoji: '🏖', label: 'Beach & Relaxation' },
  { emoji: '🏔', label: 'Mountains & Snow' },
  { emoji: '🌲', label: 'Nature & Wildlife' },
  { emoji: '🏛', label: 'History & Culture' },
  { emoji: '🌆', label: 'City & Nightlife' },
  { emoji: '🧗', label: 'Adventure & Thrills' },
  { emoji: '🧘', label: 'Peace & Wellness' },
  { emoji: '🍜', label: 'Food & Local Experiences' },
  { emoji: '🎨', label: 'Art & Photography' },
];

const BUDGET_OPTIONS = ['₹5,000 – ₹10,000', '₹10,000 – ₹20,000', '₹20,000 – ₹40,000', '₹40,000 – ₹75,000', '₹75,000+'];
const DURATION_OPTIONS = ['1–2 days', '3–4 days', '5–7 days', '1–2 weeks', 'Flexible'];
const FLEXIBILITY_OPTIONS = ['±1 day', '±3 days', '±7 days', 'Any time this month'];
const COMPANION_OPTIONS = [
  { emoji: '🧍', label: 'Solo' }, { emoji: '❤', label: 'Couple' }, { emoji: '👪', label: 'Family' },
  { emoji: '🧑‍🤝‍🧑', label: 'Friends' }, { emoji: '💼', label: 'Business' }, { label: 'Other' },
];
const WEATHER_OPTIONS = [
  { emoji: '❄', label: 'Cold' }, { emoji: '🌤', label: 'Pleasant' }, { emoji: '☀', label: 'Warm' },
  { emoji: '🌧', label: 'Rainy / Monsoon' }, { emoji: '🤷', label: "Doesn't matter" },
];
const STOPS_OPTIONS = [
  { emoji: '🚀', label: 'Direct flights only' }, { emoji: '👍', label: 'One stop is okay' },
  { emoji: '💰', label: 'Multiple stops are okay if significantly cheaper' }, { emoji: '🤷', label: "Doesn't matter" },
];
const ACCOMMODATION_OPTIONS = [
  { emoji: '🎒', label: 'Budget hostel' }, { emoji: '🏨', label: 'Budget hotel' },
  { emoji: '⭐', label: 'Comfortable hotel' }, { emoji: '💎', label: 'Luxury' },
  { emoji: '🌿', label: 'Unique stays / resorts' }, { emoji: '🤷', label: 'Surprise me' },
];
const ACTIVITY_OPTIONS = [
  { emoji: '📸', label: 'Photography' }, { emoji: '🍜', label: 'Trying local food' },
  { emoji: '🏖', label: 'Relaxing' }, { emoji: '🥾', label: 'Hiking' },
  { emoji: '🤿', label: 'Water activities' }, { emoji: '🛍', label: 'Shopping' },
  { emoji: '🏛', label: 'Exploring historical places' }, { emoji: '🎉', label: 'Nightlife' },
  { emoji: '🌿', label: 'Nature' }, { emoji: '🧘', label: 'Relaxation' }, { emoji: '🎭', label: 'Local culture' },
];
const UNFORGETTABLE_OPTIONS = [
  { id: 'Peace', icon: '🧘', title: 'Peace', desc: 'I want to disconnect from everything.' },
  { id: 'Adventure', icon: '🏔', title: 'Adventure', desc: 'Give me a story to tell.' },
  { id: 'Memories', icon: '❤', title: 'Memories', desc: 'I want beautiful moments with my people.' },
  { id: 'Instagram-worthy', icon: '📸', title: 'Instagram-worthy', desc: "I want places I've never seen before." },
  { id: 'Experience', icon: '🍜', title: 'Experience', desc: 'I want to live like a local.' },
  { id: 'Surprise me completely', icon: '🎲', title: 'Surprise me completely', desc: 'You decide everything.' },
];

function buildInitialFormData(prefs) {
  const base = {
    experiences: ['Mountains & Snow', 'Adventure & Thrills'],
    origin: 'Chandigarh (IXC)',
    budget: '₹20,000 – ₹40,000',
    budgetScope: 'Per person',
    duration: '5–7 days',
    datesType: 'flexible',
    flexibility: '±3 days',
    specificDate: '',
    companions: 'Friends',
    weather: 'Cold',
    crowd: 'Hidden Gem',
    moneyVsTime: 70,
    stopsPreference: 'One stop okay',
    accommodation: 'Budget hotel',
    activities: ['Hiking', 'Trying local food', 'Photography'],
    unforgettable: 'Adventure',
  };

  if (prefs?.tripTypes?.length > 0) {
    const mapped = [];
    if (prefs.tripTypes.includes('mountains')) mapped.push('Mountains & Snow');
    if (prefs.tripTypes.includes('beach')) mapped.push('Beach & Relaxation');
    if (prefs.tripTypes.includes('nature')) mapped.push('Nature & Wildlife');
    if (prefs.tripTypes.includes('historical')) mapped.push('History & Culture');
    if (prefs.tripTypes.includes('city')) mapped.push('City & Nightlife');
    if (prefs.tripTypes.includes('adventure')) mapped.push('Adventure & Thrills');
    if (mapped.length > 0) base.experiences = mapped;
  }

  return base;
}

function LoadingView({ formData }) {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    `Analyzing your ${(formData.experiences || []).join(' & ') || 'vacation'} vibes & preferences`,
    `Balancing budget (${formData.budget || 'standard'}) and routes from ${formData.origin || 'your city'}`,
    `Curating secret viewpoints with low crowd levels matching ${formData.crowd || 'Hidden Gem'}`,
    `Assembling personalized daily itinerary and estimated expenses with Gemini AI`,
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1600);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="surprise-loading-page animate-fade-in">
      <div className="loading-card glass-panel text-center">
        <div className="ai-orb-pulse">
          <Icon name="sparkles" size={36} className="spinning-icon" />
        </div>
        <h2 className="loading-title">Crafting Your Surprise Trip...</h2>
        <p className="loading-subtitle">
          Consulting weather trends, seasonal crowd data, and flight routes from{' '}
          <strong>{formData.origin}</strong> to find your dream hidden destination.
        </p>
        <div className="loading-bar-wrap">
          <div className="loading-bar-progress"></div>
        </div>
        <div className="loading-steps-list">
          {steps.map((text, idx) => (
            <div
              key={idx}
              className={`loading-step ${idx === activeStep ? 'active' : ''} ${idx < activeStep ? 'completed text-accent-green' : ''}`}
            >
              {idx < activeStep ? '✓ ' : idx === activeStep ? '⏳ ' : '○ '}
              {text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResultView({ aiResult, isFallback, apiError, formData, onModify, onRegenerate, onOpenKeyModal }) {
  const navigate = useNavigate();
  const res = aiResult;
  const costs = res.estimatedCosts || { travel: 0, accommodation: 0, food: 0, activities: 0, total: 0 };
  const dates = res.recommendedDates || { start: 'Flexible', end: 'Flexible' };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="surprise-result-page animate-fade-in">
      <Breadcrumb
        backLabel="Modify Answers"
        backId="modify-surprise-btn"
        onBack={onModify}
        steps={['Surprise Me']}
        active="Your Personalized Trip"
        wide
      />

      <div className="result-content-container">
        <div className="surprise-result-hero glass-panel">
          <div className="hero-top-meta">
            <span className="dest-badge"><Icon name="gift" size={14} /> YOUR SURPRISE TRIP</span>
            {isFallback ? (
              <button
                type="button"
                className="badge-fallback-pill"
                onClick={onOpenKeyModal}
                title="Generated with our dynamic travel engine. Click to connect Live Gemini AI."
                style={{ cursor: 'pointer', border: 'none' }}
              >
                <Icon name="info" size={12} /> Smart Dynamic Trip · <span style={{ textDecoration: 'underline' }}>Connect Live AI</span>
              </button>
            ) : (
              <span className="badge-ai-pill"><Icon name="sparkles" size={12} /> Gemini AI Generated</span>
            )}
          </div>

          {(apiError === 'QUOTA_EXCEEDED' || apiError === 'API_ERROR_429') && (
            <div style={{ marginTop: '12px', padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', color: '#92400e', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span>
                <strong>⚠️ Google Gemini Free-Tier Quota Exceeded (429):</strong> The current key reached its daily Google API limit. We generated this customized trip dynamically for your answers.
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={onOpenKeyModal}
                style={{ fontSize: '0.8rem', padding: '4px 10px' }}
              >
                Paste Fresh Key
              </button>
            </div>
          )}

          <h1 className="result-destination-title">{res.destination}</h1>
          <p className="result-tagline">{res.tagline || 'An extraordinary destination tailored just for you'}</p>

          <div className="result-quick-stats">
            <div className="stat-item">
              <span className="stat-label"><Icon name="calendar" size={14} /> Recommended Dates</span>
              <span className="stat-value">{dates.start} – {dates.end}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label"><Icon name="plane" size={14} /> Nearest Airport</span>
              <span className="stat-value">{res.nearestAirport || 'Local Regional Airport'}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label"><Icon name="tag" size={14} /> Est. Total Budget</span>
              <span className="stat-value text-accent-green">₹{(costs.total || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="result-two-col-grid">
          <div className="result-card glass-panel">
            <h3 className="card-section-title"><Icon name="shieldCheck" size={18} /> Why We Chose It</h3>
            <ul className="reasons-list">
              {(res.reason || []).map((r, i) => (
                <li key={i} className="reason-item">
                  {!r.startsWith('✓') && <span className="check-mark">✓</span>}
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            {res.flightRouteSuggestion && (
              <div className="route-hint-box mt-3">
                <strong><Icon name="plane" size={14} /> Recommended Route:</strong>
                <p>{res.flightRouteSuggestion}</p>
              </div>
            )}
          </div>

          <div className="result-card glass-panel">
            <h3 className="card-section-title"><Icon name="dollarSign" size={18} /> Estimated Expenses</h3>
            <div className="cost-breakdown-table">
              <div className="cost-row">
                <span className="cost-label"><Icon name="plane" size={14} /> Estimated Flight / Travel</span>
                <span className="cost-val">₹{(costs.travel || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row">
                <span className="cost-label"><Icon name="armchair" size={14} /> Estimated Stay ({formData.accommodation})</span>
                <span className="cost-val">₹{(costs.accommodation || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row">
                <span className="cost-label"><Icon name="coffee" size={14} /> Estimated Food &amp; Dining</span>
                <span className="cost-val">₹{(costs.food || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row">
                <span className="cost-label"><Icon name="compass" size={14} /> Estimated Activities &amp; Sightseeing</span>
                <span className="cost-val">₹{(costs.activities || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="cost-row total-row">
                <span className="cost-label"><strong>Total Estimated Cost</strong></span>
                <span className="cost-val total-val">₹{(costs.total || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
            <p className="cost-disclaimer mt-2">* All costs shown are AI-generated estimates only. Actual flight prices, hotel rates, and availability may vary. These figures are not sourced from live booking data.</p>
          </div>
        </div>

        <div className="result-card glass-panel mt-4">
          <h3 className="card-section-title"><Icon name="calendar" size={18} /> Your Day-by-Day Itinerary</h3>
          <div className="itinerary-timeline">
            {(res.itinerary || []).map((dayItem) => (
              <div key={dayItem.day} className="itinerary-day-card">
                <div className="day-badge-col">
                  <span className="day-number-badge">DAY {dayItem.day}</span>
                </div>
                <div className="day-content">
                  <h4 className="day-title">{dayItem.title}</h4>
                  <ul className="day-activities-list">
                    {(dayItem.activities || []).map((act, i) => <li key={i}>{act}</li>)}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="result-card decision-card glass-panel mt-4">
          <div className="decision-icon">🔥</div>
          <div className="decision-content">
            <h3>WHY THIS TRIP?</h3>
            <p className="decision-text">
              &ldquo;{res.whyThisTrip || 'We chose these dates because they offer a superior combination of competitive flight price, ideal weather, and expected low crowd levels based on travel data.'}&rdquo;
            </p>
          </div>
        </div>

        <div className="result-actions-row mt-4">
          <button type="button" className="btn btn-primary btn-lg" id="book-surprise-flight-btn" onClick={() => navigate('/book')}>
            <Icon name="plane" size={18} /> Search Flights for This Trip
          </button>
          <button type="button" className="btn btn-secondary btn-lg" id="regenerate-surprise-btn" onClick={onRegenerate}>
            <Icon name="refreshCw" size={18} /> Generate Another Surprise
          </button>
        </div>
      </div>
    </div>
  );
}

function ApiKeyModal({ isOpen, onClose, onSave }) {
  const [keyInput, setKeyInput] = useState(() => getStoredClientKey());
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    setStoredClientKey(keyInput.trim());
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onSave();
      onClose();
    }, 500);
  };

  const handleClear = () => {
    setStoredClientKey('');
    setKeyInput('');
    onSave();
    onClose();
  };

  return (
    <div className="modal-backdrop animate-fade-in" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
      <div className="modal-content glass-panel" style={{ maxWidth: '480px', width: '100%', padding: '24px', borderRadius: '16px', background: 'var(--bg-card, #fff)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="sparkles" size={18} />
            Gemini AI API Key
          </h3>
          <button type="button" className="btn-icon" onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>
            ✕
          </button>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted, #64748b)', marginBottom: '16px', lineHeight: 1.5 }}>
          Paste your Gemini API key below to unlock live AI trip generation. You can also set it in <code>.env.local</code> as <code>GEMINI_API_KEY=...</code>.
        </p>

        <div className="form-group mb-3">
          <input
            id="modal-gemini-key"
            type="password"
            className="form-control"
            placeholder="Paste AIzaSy... key here"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
          />
        </div>

        <div style={{ fontSize: '0.8rem', marginBottom: '16px' }}>
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#2563eb', textDecoration: 'underline' }}
          >
            Get a free key from Google AI Studio &rarr;
          </a>
        </div>

        {savedSuccess && (
          <div style={{ padding: '8px', borderRadius: '6px', background: '#ecfdf5', color: '#065f46', fontSize: '0.85rem', marginBottom: '12px', textAlign: 'center' }}>
            ✓ Key saved successfully! Live AI activated.
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          {keyInput && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
              Clear
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
            Save &amp; Activate
          </button>
        </div>
      </div>
    </div>
  );
}

export function SurprisePage() {
  const { preferences } = usePreferences();
  const [step, setStep] = useState('FORM'); // 'FORM' | 'LOADING' | 'RESULT'
  const [hasKey, setHasKey] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [formData, setFormData] = useState(() => buildInitialFormData(preferences));
  const [aiResult, setAiResult] = useState(null);
  const [isFallback, setIsFallback] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    checkGeminiStatus().then((status) => setHasKey(status.available));
  }, []);

  function updateForm(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function toggleExperience(val) {
    setFormData((prev) => ({
      ...prev,
      experiences: prev.experiences.includes(val)
        ? prev.experiences.filter((x) => x !== val)
        : [...prev.experiences, val],
    }));
  }

  function toggleActivity(val) {
    setFormData((prev) => {
      const acts = prev.activities;
      if (acts.includes(val)) return { ...prev, activities: acts.filter((x) => x !== val) };
      if (acts.length >= 3) return { ...prev, activities: [...acts.slice(1), val] };
      return { ...prev, activities: [...acts, val] };
    });
  }

  const handleGenerate = useCallback(async () => {
    setErrorMessage('');
    if (!formData.origin.trim()) { setErrorMessage('Please enter your starting location/city.'); return; }
    if (formData.experiences.length === 0) { setErrorMessage('Please select at least one experience vibe.'); return; }

    setStep('LOADING');
    try {
      const result = await generateSurpriseTrip(formData);
      if (!result?.data) {
        setStep('FORM');
        setErrorMessage(result?.error || 'Unable to generate surprise trip. Please try again.');
        return;
      }
      setAiResult(result.data);
      setIsFallback(result.isFallback);
      setApiError(result.error || null);
      setStep('RESULT');
    } catch {
      setStep('FORM');
      setErrorMessage('Unable to generate surprise trip at this moment. Please try again.');
    }
  }, [formData]);

  async function handleRegenerate() {
    setErrorMessage('');
    setStep('LOADING');
    try {
      const result = await generateSurpriseTrip({
        ...formData,
        excludeDestination: aiResult?.destination,
      });
      if (!result?.data) {
        setStep('FORM');
        setErrorMessage(result?.error || 'Unable to generate surprise trip. Please try again.');
        return;
      }
      setAiResult(result.data);
      setIsFallback(result.isFallback);
      setApiError(result.error || null);
      setStep('RESULT');
    } catch {
      setStep('FORM');
      setErrorMessage('Unable to regenerate surprise trip. Please try again.');
    }
  }

  if (step === 'LOADING') return <LoadingView formData={formData} />;
  if (step === 'RESULT' && aiResult) {
    return (
      <ResultView
        aiResult={aiResult}
        isFallback={isFallback}
        apiError={apiError}
        formData={formData}
        onModify={() => setStep('FORM')}
        onRegenerate={handleRegenerate}
        onOpenKeyModal={() => setShowKeyModal(true)}
      />
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="surprise-page animate-fade-in">
      <div className="surprise-hero glass-panel">
        <div className="surprise-hero-inner">
          <div className="hero-badge">
            <Icon name="gift" size={16} />
            <span>Signature Experience</span>
          </div>
          <h1 className="surprise-title">Surprise Me <span className="gradient-text">Holiday</span></h1>
          <p className="surprise-subtitle">
            Answer 13 questions about your vibe, budget, and travel desires.
            Our Gemini AI will craft an unforgettable, less-crowded destination with a full custom itinerary.
          </p>
          <div className="mt-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {hasKey ? (
              <button
                type="button"
                className="badge-live-ai"
                onClick={() => setShowKeyModal(true)}
                title="Gemini AI is connected. Click to change API key."
                style={{ cursor: 'pointer', border: 'none' }}
              >
                <Icon name="sparkles" size={12} /> Live Gemini AI Active
              </button>
            ) : (
              <button
                type="button"
                className="badge-fallback-ai"
                onClick={() => setShowKeyModal(true)}
                title="Click to enter your Gemini API Key directly in the browser"
                style={{ cursor: 'pointer', border: 'none' }}
              >
                <Icon name="info" size={12} /> Smart Offline Mode · <span style={{ textDecoration: 'underline', fontWeight: 600 }}>Click to Add Key</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ApiKeyModal
        isOpen={showKeyModal}
        onClose={() => setShowKeyModal(false)}
        onSave={() => {
          checkGeminiStatus().then((status) => setHasKey(status.available));
        }}
      />

      <div className="surprise-form-container">
        <form id="surprise-questionnaire-form" className="surprise-form" onSubmit={(e) => { e.preventDefault(); handleGenerate(); }}>

          {/* Q1: Experience */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">01</span>
              <div>
                <h3 className="q-title">What kind of experience are you looking for?</h3>
                <p className="q-desc">Select one or more vibes for this trip:</p>
              </div>
            </div>
            <div className="chip-grid">
              {EXPERIENCE_OPTIONS.map(({ emoji, label }) => (
                <button key={label} type="button" className={`q-chip${formData.experiences.includes(label) ? ' active' : ''}`} onClick={() => toggleExperience(label)}>
                  {emoji} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Q2: Origin */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">02</span>
              <div>
                <h3 className="q-title">Where are you travelling from?</h3>
                <p className="q-desc">City or departure airport code (e.g. Chandigarh (IXC), Delhi (DEL), Mumbai (BOM)):</p>
              </div>
            </div>
            <div className="origin-input-row">
              <div className="input-with-icon">
                <Icon name="planeTakeoff" size={18} className="field-icon" />
                <input
                  type="text" id="q2-origin" className="form-control"
                  placeholder="e.g. Chandigarh (IXC) or Delhi (DEL)"
                  value={formData.origin}
                  onChange={(e) => updateForm('origin', e.target.value)}
                  required
                />
              </div>
              <div className="quick-origins">
                <span className="quick-label">Quick select:</span>
                {['Chandigarh (IXC)', 'Delhi (DEL)', 'Mumbai (BOM)', 'Bangalore (BLR)'].map((o) => (
                  <button key={o} type="button" className="btn-xs-pill" onClick={() => updateForm('origin', o)}>
                    {o.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Q3: Budget */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">03</span>
              <div>
                <h3 className="q-title">What is your total budget for the entire trip?</h3>
                <p className="q-desc">Includes estimated flights, stay, food, and activities:</p>
              </div>
            </div>
            <div className="pill-options-grid">
              {BUDGET_OPTIONS.map((b) => (
                <button key={b} type="button" className={`q-pill-card${formData.budget === b ? ' active' : ''}`} onClick={() => updateForm('budget', b)}>
                  <span className="pill-bold">{b}</span>
                </button>
              ))}
            </div>
            <div className="sub-question-row mt-3">
              <span className="sub-q-label">Is this budget per person or for everyone?</span>
              <div className="radio-toggle-group">
                {['Per person', 'Entire group'].map((scope) => (
                  <label key={scope} className={`radio-toggle${formData.budgetScope === scope ? ' active' : ''}`}>
                    <input type="radio" name="budgetScope" value={scope} checked={formData.budgetScope === scope} onChange={() => updateForm('budgetScope', scope)} />
                    {scope === 'Per person' ? '👤' : '👥'} {scope}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Q4: Duration */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">04</span>
              <div>
                <h3 className="q-title">How long do you want to escape?</h3>
                <p className="q-desc">Pick your ideal trip timeframe:</p>
              </div>
            </div>
            <div className="pill-options-grid">
              {DURATION_OPTIONS.map((d) => (
                <button key={d} type="button" className={`q-pill-card${formData.duration === d ? ' active' : ''}`} onClick={() => updateForm('duration', d)}>{d}</button>
              ))}
            </div>
          </div>

          {/* Q5: Dates & Flexibility */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">05</span>
              <div>
                <h3 className="q-title">When do you want to travel?</h3>
                <p className="q-desc">Flexible dates allow AI to find significantly cheaper flights and less crowded periods.</p>
              </div>
            </div>
            <div className="radio-toggle-group mb-3">
              <label className={`radio-toggle${formData.datesType === 'flexible' ? ' active' : ''}`}>
                <input type="radio" name="datesType" value="flexible" checked={formData.datesType === 'flexible'} onChange={() => updateForm('datesType', 'flexible')} />
                ✨ I'm flexible (Best prices)
              </label>
              <label className={`radio-toggle${formData.datesType === 'specific' ? ' active' : ''}`}>
                <input type="radio" name="datesType" value="specific" checked={formData.datesType === 'specific'} onChange={() => updateForm('datesType', 'specific')} />
                🗓 Specific date
              </label>
            </div>
            {formData.datesType === 'flexible' ? (
              <div className="sub-question-row">
                <span className="sub-q-label">How flexible are you?</span>
                <div className="pill-options-grid">
                  {FLEXIBILITY_OPTIONS.map((f) => (
                    <button key={f} type="button" className={`q-pill-card${formData.flexibility === f ? ' active' : ''}`} onClick={() => updateForm('flexibility', f)}>{f}</button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="form-group" style={{ maxWidth: '300px' }}>
                <label htmlFor="q5-specific-date">Select Starting Travel Date</label>
                <input type="date" id="q5-specific-date" className="form-control" value={formData.specificDate} min={todayStr} onChange={(e) => updateForm('specificDate', e.target.value)} />
              </div>
            )}
          </div>

          {/* Q6: Companions */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">06</span>
              <div>
                <h3 className="q-title">Who are you travelling with?</h3>
                <p className="q-desc">Companions dramatically shape the recommendations:</p>
              </div>
            </div>
            <div className="pill-options-grid">
              {COMPANION_OPTIONS.map(({ emoji, label }) => (
                <button key={label} type="button" className={`q-pill-card${formData.companions === label ? ' active' : ''}`} onClick={() => updateForm('companions', label)}>
                  {emoji} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Q7: Weather */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">07</span>
              <div>
                <h3 className="q-title">What kind of weather do you want?</h3>
                <p className="q-desc">AI uses weather suitability for seasonal travel:</p>
              </div>
            </div>
            <div className="pill-options-grid">
              {WEATHER_OPTIONS.map(({ emoji, label }) => (
                <button key={label} type="button" className={`q-pill-card${formData.weather === label ? ' active' : ''}`} onClick={() => updateForm('weather', label)}>
                  {emoji} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Q8: Crowd (Signature) */}
          <div className="question-card signature-card glass-panel">
            <div className="q-header">
              <span className="q-number">08</span>
              <div>
                <div className="signature-tag"><Icon name="star" size={12} /> Signature Question</div>
                <h3 className="q-title">How much crowd can you handle?</h3>
                <p className="q-desc">How do you want your destination to feel?</p>
              </div>
            </div>
            <div className="crowd-options-grid">
              {[
                { id: 'Hidden Gem', icon: '🤫', title: 'Hidden Gem', desc: '"I want peace. Keep me away from crowds."' },
                { id: 'Balanced', icon: '🙂', title: 'Balanced', desc: '"Some people are okay, but I don\'t want it packed."' },
                { id: 'Vibrant', icon: '🎉', title: 'Vibrant', desc: '"Give me the popular places and the energy!"' },
              ].map((c) => (
                <div key={c.id} className={`crowd-card${formData.crowd === c.id ? ' active' : ''}`} onClick={() => updateForm('crowd', c.id)}>
                  <div className="crowd-icon">{c.icon}</div>
                  <h4>{c.title}</h4>
                  <p>{c.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Q9: Money vs Time Slider */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">09</span>
              <div>
                <h3 className="q-title">What's more important to you?</h3>
                <p className="q-desc">Slide to guide the trade-off between ticket price and flight duration:</p>
              </div>
            </div>
            <div className="slider-box">
              <div className="slider-labels">
                <span className="slider-side-label save-money">
                  <Icon name="dollarSign" size={15} /> SAVE MONEY ({formData.moneyVsTime}%)
                </span>
                <span className="slider-side-label save-time">
                  SAVE TIME ({100 - formData.moneyVsTime}%) <Icon name="clock" size={15} />
                </span>
              </div>
              <input
                type="range" min="0" max="100" value={formData.moneyVsTime}
                className="custom-range-slider" id="money-vs-time-range"
                onChange={(e) => updateForm('moneyVsTime', Number(e.target.value))}
              />
              <div className="slider-explanation">
                {formData.moneyVsTime >= 65
                  ? '💡 AI will prioritize cheaper flights with 1 stop or nearby secondary airports.'
                  : formData.moneyVsTime <= 35
                  ? '💡 AI will prioritize direct non-stop flights and fastest flight times.'
                  : '💡 AI will balance reasonable fare with comfortable duration.'}
              </div>
            </div>
          </div>

          {/* Q10: Stops */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">10</span>
              <div>
                <h3 className="q-title">How do you feel about flight stops?</h3>
                <p className="q-desc">Choose your layover tolerance:</p>
              </div>
            </div>
            <div className="pill-options-grid">
              {STOPS_OPTIONS.map(({ emoji, label }) => (
                <button key={label} type="button" className={`q-pill-card${formData.stopsPreference === label ? ' active' : ''}`} onClick={() => updateForm('stopsPreference', label)}>
                  {emoji} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Q11: Accommodation */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">11</span>
              <div>
                <h3 className="q-title">What type of stay do you prefer?</h3>
                <p className="q-desc">Your accommodation preference sets the vibe and cost estimate:</p>
              </div>
            </div>
            <div className="pill-options-grid">
              {ACCOMMODATION_OPTIONS.map(({ emoji, label }) => (
                <button key={label} type="button" className={`q-pill-card${formData.accommodation === label ? ' active' : ''}`} onClick={() => updateForm('accommodation', label)}>
                  {emoji} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Q12: Activities */}
          <div className="question-card glass-panel">
            <div className="q-header">
              <span className="q-number">12</span>
              <div>
                <h3 className="q-title">What do you want to spend your time doing?</h3>
                <p className="q-desc">Select your top 3 favorite activities ({formData.activities.length}/3 selected):</p>
              </div>
            </div>
            <div className="chip-grid">
              {ACTIVITY_OPTIONS.map(({ emoji, label }) => (
                <button key={label} type="button" className={`q-chip${formData.activities.includes(label) ? ' active' : ''}`} onClick={() => toggleActivity(label)}>
                  {emoji} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Q13: Unforgettable (Signature) */}
          <div className="question-card signature-card glass-panel">
            <div className="q-header">
              <span className="q-number">13</span>
              <div>
                <div className="signature-tag"><Icon name="heart" size={12} /> The X-Factor</div>
                <h3 className="q-title">What would make this trip unforgettable?</h3>
                <p className="q-desc">Give your surprise trip a unique soul:</p>
              </div>
            </div>
            <div className="unforgettable-grid">
              {UNFORGETTABLE_OPTIONS.map((u) => (
                <div key={u.id} className={`unforgettable-card${formData.unforgettable === u.id ? ' active' : ''}`} onClick={() => updateForm('unforgettable', u.id)}>
                  <div className="u-icon">{u.icon}</div>
                  <h4>{u.title}</h4>
                  <p>{u.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {errorMessage && (
            <div className="form-error-banner animate-fade-in">
              <Icon name="alertCircle" size={18} /> {errorMessage}
            </div>
          )}

          <div className="surprise-submit-row">
            <button type="submit" className="btn btn-primary btn-lg btn-surprise-submit" id="submit-surprise-btn">
              <Icon name="sparkles" size={20} /> Generate My Surprise Trip
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SurprisePage;
