// Surprise Me Page Module — 13-Question Questionnaire & AI Generator
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';
import { generateSurpriseTrip, checkGeminiStatus } from '../services/geminiService.js';
import { getPreferences } from '../state/preferences.js';

export function renderSurprisePage(container) {
  // Pre-fill defaults from stored user preferences if available
  const userPrefs = getPreferences();

  let state = {
    step: 'FORM', // 'FORM' | 'LOADING' | 'RESULT'
    hasKey: false,
    formData: {
      experiences: ['Mountains & Snow', 'Adventure & Thrills'],
      origin: 'Chandigarh (IXC)',
      budget: '₹20,000 – ₹40,000',
      budgetScope: 'Per person',
      duration: '5–7 days',
      datesType: 'flexible', // 'flexible' | 'specific'
      flexibility: '±3 days',
      specificDate: '',
      companions: 'Friends',
      weather: 'Cold',
      crowd: 'Hidden Gem',
      moneyVsTime: 70, // 0 to 100 (% save money)
      stopsPreference: 'One stop okay',
      accommodation: 'Budget hotel',
      activities: ['Hiking', 'Trying local food', 'Photography'],
      unforgettable: 'Adventure',
    },
    aiResult: null,
    isFallback: false,
    errorMessage: '',
  };

  // If user has preferred trip types, map them into default experiences
  if (userPrefs && userPrefs.tripTypes && userPrefs.tripTypes.length > 0) {
    const mapped = [];
    if (userPrefs.tripTypes.includes('mountains')) mapped.push('Mountains & Snow');
    if (userPrefs.tripTypes.includes('beach')) mapped.push('Beach & Relaxation');
    if (userPrefs.tripTypes.includes('nature')) mapped.push('Nature & Wildlife');
    if (userPrefs.tripTypes.includes('historical')) mapped.push('History & Culture');
    if (userPrefs.tripTypes.includes('city')) mapped.push('City & Nightlife');
    if (userPrefs.tripTypes.includes('adventure')) mapped.push('Adventure & Thrills');
    if (mapped.length > 0) state.formData.experiences = mapped;
  }

  // Check API key status asynchronously
  checkGeminiStatus().then((status) => {
    state.hasKey = status.available;
    const keyBadge = container.querySelector('#gemini-key-indicator');
    if (keyBadge) {
      keyBadge.innerHTML = state.hasKey
        ? `<span class="badge-live-ai">${svgIcon('sparkles', { size: 12 })} Live Gemini AI Active</span>`
        : `<span class="badge-fallback-ai" title="Add GEMINI_API_KEY to .env for live AI">${svgIcon('info', { size: 12 })} Smart Offline Mode</span>`;
    }
  });

  function render() {
    if (state.step === 'LOADING') {
      renderLoading();
    } else if (state.step === 'RESULT' && state.aiResult) {
      renderResult();
    } else {
      renderForm();
    }
  }

  function renderForm() {
    container.innerHTML = `
      <div class="surprise-page animate-fade-in">
        <!-- Hero Header -->
        <div class="surprise-hero glass-panel">
          <div class="surprise-hero-inner">
            <div class="hero-badge">
              ${svgIcon('gift', { size: 16 })}
              <span>Signature Experience</span>
            </div>
            <h1 class="surprise-title">Surprise Me <span class="gradient-text">Holiday</span></h1>
            <p class="surprise-subtitle">
              Answer 13 questions about your vibe, budget, and travel desires. 
              Our Gemini AI will craft an unforgettable, less-crowded destination with a full custom itinerary.
            </p>
            <div id="gemini-key-indicator" class="mt-2">
              <span class="badge-fallback-ai">${svgIcon('info', { size: 12 })} Checking AI service...</span>
            </div>
          </div>
        </div>

        <div class="surprise-form-container">
          <form id="surprise-questionnaire-form" class="surprise-form">

            <!-- 1. EXPERIENCE -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">01</span>
                <div>
                  <h3 class="q-title">What kind of experience are you looking for?</h3>
                  <p class="q-desc">Select one or more vibes for this trip:</p>
                </div>
              </div>
              <div class="chip-grid" id="q1-experiences">
                ${[
                  '🏖 Beach & Relaxation',
                  '🏔 Mountains & Snow',
                  '🌲 Nature & Wildlife',
                  '🏛 History & Culture',
                  '🌆 City & Nightlife',
                  '🧗 Adventure & Thrills',
                  '🧘 Peace & Wellness',
                  '🍜 Food & Local Experiences',
                  '🎨 Art & Photography'
                ].map((exp) => {
                  const val = exp.replace(/^[^\s]+\s/, '');
                  const isChecked = state.formData.experiences.includes(val);
                  return `
                    <button type="button" class="q-chip ${isChecked ? 'active' : ''}" data-type="experience" data-value="${val}">
                      ${exp}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 2. ORIGIN -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">02</span>
                <div>
                  <h3 class="q-title">Where are you travelling from?</h3>
                  <p class="q-desc">City or departure airport code (e.g. Chandigarh (IXC), Delhi (DEL), Mumbai (BOM)):</p>
                </div>
              </div>
              <div class="origin-input-row">
                <div class="input-with-icon">
                  ${svgIcon('planeTakeoff', { size: 18, className: 'field-icon' })}
                  <input 
                    type="text" 
                    id="q2-origin" 
                    class="form-control" 
                    placeholder="e.g. Chandigarh (IXC) or Delhi (DEL)" 
                    value="${state.formData.origin}"
                    required
                  />
                </div>
                <div class="quick-origins">
                  <span class="quick-label">Quick select:</span>
                  <button type="button" class="btn-xs-pill" data-origin="Chandigarh (IXC)">Chandigarh</button>
                  <button type="button" class="btn-xs-pill" data-origin="Delhi (DEL)">Delhi</button>
                  <button type="button" class="btn-xs-pill" data-origin="Mumbai (BOM)">Mumbai</button>
                  <button type="button" class="btn-xs-pill" data-origin="Bangalore (BLR)">Bangalore</button>
                </div>
              </div>
            </div>

            <!-- 3. BUDGET -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">03</span>
                <div>
                  <h3 class="q-title">What is your total budget for the entire trip?</h3>
                  <p class="q-desc">Includes estimated flights, stay, food, and activities:</p>
                </div>
              </div>
              <div class="pill-options-grid" id="q3-budget">
                ${[
                  '₹5,000 – ₹10,000',
                  '₹10,000 – ₹20,000',
                  '₹20,000 – ₹40,000',
                  '₹40,000 – ₹75,000',
                  '₹75,000+'
                ].map((b) => `
                  <button type="button" class="q-pill-card ${state.formData.budget === b ? 'active' : ''}" data-type="budget" data-value="${b}">
                    <span class="pill-bold">${b}</span>
                  </button>
                `).join('')}
              </div>

              <div class="sub-question-row mt-3">
                <span class="sub-q-label">Is this budget per person or for everyone?</span>
                <div class="radio-toggle-group">
                  <label class="radio-toggle ${state.formData.budgetScope === 'Per person' ? 'active' : ''}">
                    <input type="radio" name="budgetScope" value="Per person" ${state.formData.budgetScope === 'Per person' ? 'checked' : ''} />
                    👤 Per person
                  </label>
                  <label class="radio-toggle ${state.formData.budgetScope === 'Entire group' ? 'active' : ''}">
                    <input type="radio" name="budgetScope" value="Entire group" ${state.formData.budgetScope === 'Entire group' ? 'checked' : ''} />
                    👥 Entire group
                  </label>
                </div>
              </div>
            </div>

            <!-- 4. DURATION -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">04</span>
                <div>
                  <h3 class="q-title">How long do you want to escape?</h3>
                  <p class="q-desc">Pick your ideal trip timeframe:</p>
                </div>
              </div>
              <div class="pill-options-grid" id="q4-duration">
                ${['1–2 days', '3–4 days', '5–7 days', '1–2 weeks', 'Flexible'].map((d) => `
                  <button type="button" class="q-pill-card ${state.formData.duration === d ? 'active' : ''}" data-type="duration" data-value="${d}">
                    ${d}
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- 5. DATES & FLEXIBILITY -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">05</span>
                <div>
                  <h3 class="q-title">When do you want to travel?</h3>
                  <p class="q-desc">Flexible dates allow AI to find significantly cheaper flights and less crowded periods.</p>
                </div>
              </div>
              <div class="radio-toggle-group mb-3">
                <label class="radio-toggle ${state.formData.datesType === 'flexible' ? 'active' : ''}">
                  <input type="radio" name="datesType" value="flexible" ${state.formData.datesType === 'flexible' ? 'checked' : ''} />
                  ✨ I'm flexible (Best prices)
                </label>
                <label class="radio-toggle ${state.formData.datesType === 'specific' ? 'active' : ''}">
                  <input type="radio" name="datesType" value="specific" ${state.formData.datesType === 'specific' ? 'checked' : ''} />
                  🗓 Specific date
                </label>
              </div>

              ${state.formData.datesType === 'flexible' ? `
                <div class="sub-question-row">
                  <span class="sub-q-label">How flexible are you?</span>
                  <div class="pill-options-grid">
                    ${['±1 day', '±3 days', '±7 days', 'Any time this month'].map((f) => `
                      <button type="button" class="q-pill-card ${state.formData.flexibility === f ? 'active' : ''}" data-type="flexibility" data-value="${f}">
                        ${f}
                      </button>
                    `).join('')}
                  </div>
                </div>
              ` : `
                <div class="form-group" style="max-width: 300px;">
                  <label for="q5-specific-date">Select Starting Travel Date</label>
                  <input type="date" id="q5-specific-date" class="form-control" value="${state.formData.specificDate}" min="${new Date().toISOString().split('T')[0]}" />
                </div>
              `}
            </div>

            <!-- 6. COMPANIONS -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">06</span>
                <div>
                  <h3 class="q-title">Who are you travelling with?</h3>
                  <p class="q-desc">Companions dramatically shape the recommendations:</p>
                </div>
              </div>
              <div class="pill-options-grid" id="q6-companions">
                ${[
                  '🧍 Solo',
                  '❤ Couple',
                  '👪 Family',
                  '🧑🤝🧑 Friends',
                  '💼 Business',
                  'Other'
                ].map((comp) => {
                  const val = comp.replace(/^[^\s]+\s/, '');
                  return `
                    <button type="button" class="q-pill-card ${state.formData.companions === val ? 'active' : ''}" data-type="companions" data-value="${val}">
                      ${comp}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 7. WEATHER -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">07</span>
                <div>
                  <h3 class="q-title">What kind of weather do you want?</h3>
                  <p class="q-desc">AI uses weather suitability for seasonal travel:</p>
                </div>
              </div>
              <div class="pill-options-grid" id="q7-weather">
                ${[
                  '❄ Cold',
                  '🌤 Pleasant',
                  '☀ Warm',
                  '🌧 Rainy / Monsoon',
                  '🤷 Doesn\'t matter'
                ].map((w) => {
                  const val = w.replace(/^[^\s]+\s/, '');
                  return `
                    <button type="button" class="q-pill-card ${state.formData.weather === val ? 'active' : ''}" data-type="weather" data-value="${val}">
                      ${w}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 8. CROWD PREFERENCE (Signature Question) -->
            <div class="question-card signature-card glass-panel">
              <div class="q-header">
                <span class="q-number">08</span>
                <div>
                  <div class="signature-tag">${svgIcon('star', { size: 12 })} Signature Question</div>
                  <h3 class="q-title">How much crowd can you handle?</h3>
                  <p class="q-desc">How do you want your destination to feel?</p>
                </div>
              </div>

              <div class="crowd-options-grid">
                <div class="crowd-card ${state.formData.crowd === 'Hidden Gem' ? 'active' : ''}" data-crowd="Hidden Gem">
                  <div class="crowd-icon">🤫</div>
                  <h4>Hidden Gem</h4>
                  <p>"I want peace. Keep me away from crowds."</p>
                </div>

                <div class="crowd-card ${state.formData.crowd === 'Balanced' ? 'active' : ''}" data-crowd="Balanced">
                  <div class="crowd-icon">🙂</div>
                  <h4>Balanced</h4>
                  <p>"Some people are okay, but I don't want it packed."</p>
                </div>

                <div class="crowd-card ${state.formData.crowd === 'Vibrant' ? 'active' : ''}" data-crowd="Vibrant">
                  <div class="crowd-icon">🎉</div>
                  <h4>Vibrant</h4>
                  <p>"Give me the popular places and the energy!"</p>
                </div>
              </div>
            </div>

            <!-- 9. MONEY VS TIME SLIDER -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">09</span>
                <div>
                  <h3 class="q-title">What's more important to you?</h3>
                  <p class="q-desc">Slide to guide the trade-off between ticket price and flight duration:</p>
                </div>
              </div>

              <div class="slider-box">
                <div class="slider-labels">
                  <span class="slider-side-label save-money">
                    ${svgIcon('dollarSign', { size: 15 })} SAVE MONEY (${state.formData.moneyVsTime}%)
                  </span>
                  <span class="slider-side-label save-time">
                    SAVE TIME (${100 - state.formData.moneyVsTime}%) ${svgIcon('clock', { size: 15 })}
                  </span>
                </div>

                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value="${state.formData.moneyVsTime}" 
                  class="custom-range-slider" 
                  id="money-vs-time-range"
                />

                <div class="slider-explanation">
                  ${state.formData.moneyVsTime >= 65 
                    ? '💡 AI will prioritize cheaper flights with 1 stop or nearby secondary airports.' 
                    : state.formData.moneyVsTime <= 35
                    ? '💡 AI will prioritize direct non-stop flights and fastest flight times.'
                    : '💡 AI will balance reasonable fare with comfortable duration.'
                  }
                </div>
              </div>
            </div>

            <!-- 10. FLIGHT STOPS -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">10</span>
                <div>
                  <h3 class="q-title">How do you feel about flight stops?</h3>
                  <p class="q-desc">Choose your layover tolerance:</p>
                </div>
              </div>
              <div class="pill-options-grid" id="q10-stops">
                ${[
                  '🚀 Direct flights only',
                  '👍 One stop is okay',
                  '💰 Multiple stops are okay if significantly cheaper',
                  '🤷 Doesn\'t matter'
                ].map((s) => {
                  const val = s.replace(/^[^\s]+\s/, '');
                  return `
                    <button type="button" class="q-pill-card ${state.formData.stopsPreference === val ? 'active' : ''}" data-type="stopsPreference" data-value="${val}">
                      ${s}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 11. ACCOMMODATION -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">11</span>
                <div>
                  <h3 class="q-title">What type of stay do you prefer?</h3>
                  <p class="q-desc">Your accommodation preference sets the vibe and cost estimate:</p>
                </div>
              </div>
              <div class="pill-options-grid" id="q11-stay">
                ${[
                  '🎒 Budget hostel',
                  '🏨 Budget hotel',
                  '⭐ Comfortable hotel',
                  '💎 Luxury',
                  '🌿 Unique stays / resorts',
                  '🤷 Surprise me'
                ].map((stay) => {
                  const val = stay.replace(/^[^\s]+\s/, '');
                  return `
                    <button type="button" class="q-pill-card ${state.formData.accommodation === val ? 'active' : ''}" data-type="accommodation" data-value="${val}">
                      ${stay}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 12. TOP ACTIVITIES (Select up to 3) -->
            <div class="question-card glass-panel">
              <div class="q-header">
                <span class="q-number">12</span>
                <div>
                  <h3 class="q-title">What do you want to spend your time doing?</h3>
                  <p class="q-desc">Select your top 3 favorite activities (${state.formData.activities.length}/3 selected):</p>
                </div>
              </div>
              <div class="chip-grid" id="q12-activities">
                ${[
                  '📸 Photography',
                  '🍜 Trying local food',
                  '🏖 Relaxing',
                  '🥾 Hiking',
                  '🤿 Water activities',
                  '🛍 Shopping',
                  '🏛 Exploring historical places',
                  '🎉 Nightlife',
                  '🌿 Nature',
                  '🧘 Relaxation',
                  '🎭 Local culture'
                ].map((act) => {
                  const val = act.replace(/^[^\s]+\s/, '');
                  const isChecked = state.formData.activities.includes(val);
                  return `
                    <button type="button" class="q-chip ${isChecked ? 'active' : ''}" data-type="activity" data-value="${val}">
                      ${act}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 13. UNFORGETTABLE FACTOR -->
            <div class="question-card signature-card glass-panel">
              <div class="q-header">
                <span class="q-number">13</span>
                <div>
                  <div class="signature-tag">${svgIcon('heart', { size: 12 })} The X-Factor</div>
                  <h3 class="q-title">What would make this trip unforgettable?</h3>
                  <p class="q-desc">Give your surprise trip a unique soul:</p>
                </div>
              </div>

              <div class="unforgettable-grid">
                ${[
                  { id: 'Peace', icon: '🧘', title: 'Peace', desc: 'I want to disconnect from everything.' },
                  { id: 'Adventure', icon: '🏔', title: 'Adventure', desc: 'Give me a story to tell.' },
                  { id: 'Memories', icon: '❤', title: 'Memories', desc: 'I want beautiful moments with my people.' },
                  { id: 'Instagram-worthy', icon: '📸', title: 'Instagram-worthy', desc: 'I want places I\'ve never seen before.' },
                  { id: 'Experience', icon: '🍜', title: 'Experience', desc: 'I want to live like a local.' },
                  { id: 'Surprise me completely', icon: '🎲', title: 'Surprise me completely', desc: 'You decide everything.' },
                ].map((u) => `
                  <div class="unforgettable-card ${state.formData.unforgettable === u.id ? 'active' : ''}" data-unforgettable="${u.id}">
                    <div class="u-icon">${u.icon}</div>
                    <h4>${u.title}</h4>
                    <p>${u.desc}</p>
                  </div>
                `).join('')}
              </div>
            </div>

            ${state.errorMessage ? `
              <div class="form-error-banner animate-fade-in">
                ${svgIcon('alertCircle', { size: 18 })} ${state.errorMessage}
              </div>
            ` : ''}

            <!-- SUBMIT BUTTON -->
            <div class="surprise-submit-row">
              <button type="submit" class="btn btn-primary btn-lg btn-surprise-submit" id="submit-surprise-btn">
                ${svgIcon('sparkles', { size: 20 })} Generate My Surprise Trip
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    bindFormEvents();
  }

  function bindFormEvents() {
    // 1. Experiences toggle
    container.querySelectorAll('[data-type="experience"]').forEach((btn) => {
      btn.onclick = () => {
        const val = btn.getAttribute('data-value');
        if (state.formData.experiences.includes(val)) {
          state.formData.experiences = state.formData.experiences.filter((x) => x !== val);
        } else {
          state.formData.experiences.push(val);
        }
        btn.classList.toggle('active');
      };
    });

    // 2. Origin quick-select chips & input
    const originInput = container.querySelector('#q2-origin');
    if (originInput) {
      originInput.oninput = (e) => {
        state.formData.origin = e.target.value;
      };
    }
    container.querySelectorAll('[data-origin]').forEach((btn) => {
      btn.onclick = () => {
        const orig = btn.getAttribute('data-origin');
        state.formData.origin = orig;
        if (originInput) originInput.value = orig;
      };
    });

    // 3. Budget pills & radios
    container.querySelectorAll('[data-type="budget"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="budget"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.budget = btn.getAttribute('data-value');
      };
    });
    container.querySelectorAll('input[name="budgetScope"]').forEach((radio) => {
      radio.onchange = (e) => {
        state.formData.budgetScope = e.target.value;
        render();
      };
    });

    // 4. Duration pills
    container.querySelectorAll('[data-type="duration"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="duration"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.duration = btn.getAttribute('data-value');
      };
    });

    // 5. Dates type & flexibility
    container.querySelectorAll('input[name="datesType"]').forEach((radio) => {
      radio.onchange = (e) => {
        state.formData.datesType = e.target.value;
        render();
      };
    });
    container.querySelectorAll('[data-type="flexibility"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="flexibility"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.flexibility = btn.getAttribute('data-value');
      };
    });
    const specificDateInput = container.querySelector('#q5-specific-date');
    if (specificDateInput) {
      specificDateInput.onchange = (e) => {
        state.formData.specificDate = e.target.value;
      };
    }

    // 6. Companions
    container.querySelectorAll('[data-type="companions"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="companions"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.companions = btn.getAttribute('data-value');
      };
    });

    // 7. Weather
    container.querySelectorAll('[data-type="weather"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="weather"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.weather = btn.getAttribute('data-value');
      };
    });

    // 8. Crowd
    container.querySelectorAll('.crowd-card').forEach((card) => {
      card.onclick = () => {
        container.querySelectorAll('.crowd-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        state.formData.crowd = card.getAttribute('data-crowd');
      };
    });

    // 9. Slider
    const slider = container.querySelector('#money-vs-time-range');
    if (slider) {
      slider.oninput = (e) => {
        state.formData.moneyVsTime = Number(e.target.value);
        const saveMoneyLabel = container.querySelector('.slider-side-label.save-money');
        const saveTimeLabel = container.querySelector('.slider-side-label.save-time');
        const expBox = container.querySelector('.slider-explanation');
        if (saveMoneyLabel) saveMoneyLabel.textContent = `SAVE MONEY (${state.formData.moneyVsTime}%)`;
        if (saveTimeLabel) saveTimeLabel.textContent = `SAVE TIME (${100 - state.formData.moneyVsTime}%)`;
        if (expBox) {
          expBox.textContent = state.formData.moneyVsTime >= 65 
            ? '💡 AI will prioritize cheaper flights with 1 stop or nearby secondary airports.' 
            : state.formData.moneyVsTime <= 35
            ? '💡 AI will prioritize direct non-stop flights and fastest flight times.'
            : '💡 AI will balance reasonable fare with comfortable duration.';
        }
      };
    }

    // 10. Stops
    container.querySelectorAll('[data-type="stopsPreference"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="stopsPreference"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.stopsPreference = btn.getAttribute('data-value');
      };
    });

    // 11. Stay
    container.querySelectorAll('[data-type="accommodation"]').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('[data-type="accommodation"]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.formData.accommodation = btn.getAttribute('data-value');
      };
    });

    // 12. Activities (max 3)
    container.querySelectorAll('[data-type="activity"]').forEach((btn) => {
      btn.onclick = () => {
        const val = btn.getAttribute('data-value');
        if (state.formData.activities.includes(val)) {
          state.formData.activities = state.formData.activities.filter((x) => x !== val);
          btn.classList.remove('active');
        } else {
          if (state.formData.activities.length >= 3) {
            // Remove first if already 3
            const removed = state.formData.activities.shift();
            const oldBtn = container.querySelector(`[data-type="activity"][data-value="${removed}"]`);
            if (oldBtn) oldBtn.classList.remove('active');
          }
          state.formData.activities.push(val);
          btn.classList.add('active');
        }
        // Update counter label
        const counterLabel = container.querySelector('#q12-activities')?.parentElement?.querySelector('.q-desc');
        if (counterLabel) {
          counterLabel.textContent = `Select your top 3 favorite activities (${state.formData.activities.length}/3 selected):`;
        }
      };
    });

    // 13. Unforgettable
    container.querySelectorAll('.unforgettable-card').forEach((card) => {
      card.onclick = () => {
        container.querySelectorAll('.unforgettable-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        state.formData.unforgettable = card.getAttribute('data-unforgettable');
      };
    });

    // Form submission
    const form = container.querySelector('#surprise-questionnaire-form');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        state.errorMessage = '';

        if (!state.formData.origin.trim()) {
          state.errorMessage = 'Please enter your starting location/city.';
          render();
          return;
        }

        if (state.formData.experiences.length === 0) {
          state.errorMessage = 'Please select at least one experience vibe.';
          render();
          return;
        }

        // Switch to loading state
        state.step = 'LOADING';
        render();

        try {
          const result = await generateSurpriseTrip(state.formData);
          state.aiResult = result.data;
          state.isFallback = result.isFallback;
          state.step = 'RESULT';
          render();
        } catch {
          state.step = 'FORM';
          state.errorMessage = 'Unable to generate surprise trip at this moment. Please try again.';
          render();
        }
      };
    }
  }

  function renderLoading() {
    container.innerHTML = `
      <div class="surprise-loading-page animate-fade-in">
        <div class="loading-card glass-panel text-center">
          <div class="ai-orb-pulse">
            ${svgIcon('sparkles', { size: 36, className: 'spinning-icon' })}
          </div>
          <h2 class="loading-title">Thinking &amp; Personalizing...</h2>
          <p class="loading-subtitle">
            Consulting weather trends, seasonal crowd data, and flight routes from 
            <strong>${state.formData.origin}</strong> to find your dream hidden destination.
          </p>
          <div class="loading-bar-wrap">
            <div class="loading-bar-progress"></div>
          </div>
          <div class="loading-steps-list">
            <div class="loading-step active">Analyzing ${state.formData.experiences.join(' & ')} preferences</div>
            <div class="loading-step">Balancing budget (${state.formData.budget}) and time priorities</div>
            <div class="loading-step">Selecting secret viewpoints with low crowd levels</div>
            <div class="loading-step">Assembling daily itinerary and budget breakdown</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderResult() {
    const res = state.aiResult;
    const costs = res.estimatedCosts || { travel: 0, accommodation: 0, food: 0, activities: 0, total: 0 };
    const dates = res.recommendedDates || { start: 'Flexible', end: 'Flexible' };

    container.innerHTML = `
      <div class="surprise-result-page animate-fade-in">
        <!-- Breadcrumb / Back Action -->
        <div class="fd-breadcrumb">
          <div class="fd-breadcrumb-inner" style="max-width: 1100px;">
            <button type="button" class="fd-back-btn" id="modify-surprise-btn">
              ${svgIcon('arrowLeft', { size: 16 })} Modify Answers
            </button>
            <div class="fd-breadcrumb-path">
              <span>Surprise Me</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span class="fd-breadcrumb-active">Your Personalized Trip</span>
            </div>
          </div>
        </div>

        <div class="result-content-container">
          <!-- Destination Header Card -->
          <div class="surprise-result-hero glass-panel">
            <div class="hero-top-meta">
              <span class="dest-badge">
                ${svgIcon('gift', { size: 14 })} YOUR SURPRISE TRIP
              </span>
              ${state.isFallback ? `
                <span class="badge-fallback-pill" title="Generated using deterministic travel engine (configure GEMINI_API_KEY for live AI)">
                  ${svgIcon('info', { size: 12 })} Smart Curated Trip
                </span>
              ` : `
                <span class="badge-ai-pill">
                  ${svgIcon('sparkles', { size: 12 })} Gemini AI Generated
                </span>
              `}
            </div>

            <h1 class="result-destination-title">
              ${res.destination}
            </h1>
            <p class="result-tagline">${res.tagline || 'An extraordinary destination tailored just for you'}</p>

            <div class="result-quick-stats">
              <div class="stat-item">
                <span class="stat-label">${svgIcon('calendar', { size: 14 })} Recommended Dates</span>
                <span class="stat-value">${dates.start} – ${dates.end}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">${svgIcon('plane', { size: 14 })} Nearest Airport</span>
                <span class="stat-value">${res.nearestAirport || 'Local Regional Airport'}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">${svgIcon('tag', { size: 14 })} Est. Total Budget</span>
                <span class="stat-value text-accent-green">₹${(costs.total || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <!-- Why We Chose It & Cost Grid -->
          <div class="result-two-col-grid">
            <!-- Left: Why We Chose It -->
            <div class="result-card glass-panel">
              <h3 class="card-section-title">
                ${svgIcon('shieldCheck', { size: 18 })} Why We Chose It
              </h3>
              <ul class="reasons-list">
                ${(res.reason || []).map((r) => `
                  <li class="reason-item">
                    ${r.startsWith('✓') ? '' : '<span class="check-mark">✓</span>'}
                    <span>${r}</span>
                  </li>
                `).join('')}
              </ul>

              ${res.flightRouteSuggestion ? `
                <div class="route-hint-box mt-3">
                  <strong>${svgIcon('plane', { size: 14 })} Recommended Route:</strong>
                  <p>${res.flightRouteSuggestion}</p>
                </div>
              ` : ''}
            </div>

            <!-- Right: Cost Breakdown -->
            <div class="result-card glass-panel">
              <h3 class="card-section-title">
                ${svgIcon('dollarSign', { size: 18 })} Estimated Expenses
              </h3>
              <div class="cost-breakdown-table">
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('plane', { size: 14 })} Estimated Flight / Travel</span>
                  <span class="cost-val">₹${(costs.travel || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('armchair', { size: 14 })} Accommodation (${state.formData.accommodation})</span>
                  <span class="cost-val">₹${(costs.accommodation || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('coffee', { size: 14 })} Food &amp; Dining</span>
                  <span class="cost-val">₹${(costs.food || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row">
                  <span class="cost-label">${svgIcon('compass', { size: 14 })} Activities &amp; Sightseeing</span>
                  <span class="cost-val">₹${(costs.activities || 0).toLocaleString('en-IN')}</span>
                </div>
                <div class="cost-row total-row">
                  <span class="cost-label"><strong>Total Estimated Cost</strong></span>
                  <span class="cost-val total-val">₹${(costs.total || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
              <p class="cost-disclaimer mt-2">
                * Note: Clearly distinguished estimated costs from confirmed flight ticket prices.
              </p>
            </div>
          </div>

          <!-- Day-by-Day Itinerary -->
          <div class="result-card glass-panel mt-4">
            <h3 class="card-section-title">
              ${svgIcon('calendar', { size: 18 })} Your Day-by-Day Itinerary
            </h3>
            <div class="itinerary-timeline">
              ${(res.itinerary || []).map((dayItem) => `
                <div class="itinerary-day-card">
                  <div class="day-badge-col">
                    <span class="day-number-badge">DAY ${dayItem.day}</span>
                  </div>
                  <div class="day-content">
                    <h4 class="day-title">${dayItem.title}</h4>
                    <ul class="day-activities-list">
                      ${(dayItem.activities || []).map((act) => `
                        <li>${act}</li>
                      `).join('')}
                    </ul>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- WHY THIS TRIP (AI Decision Explanation from Doc1) -->
          <div class="result-card decision-card glass-panel mt-4">
            <div class="decision-icon">🔥</div>
            <div class="decision-content">
              <h3>WHY THIS TRIP?</h3>
              <p class="decision-text">
                "${res.whyThisTrip || 'We chose these dates because they offer a superior combination of competitive flight price, ideal weather, and expected low crowd levels based on travel data.'}"
              </p>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="result-actions-row mt-4">
            <button type="button" class="btn btn-primary btn-lg" id="book-surprise-flight-btn">
              ${svgIcon('plane', { size: 18 })} Search Flights for This Trip
            </button>
            <button type="button" class="btn btn-secondary btn-lg" id="regenerate-surprise-btn">
              ${svgIcon('refreshCw', { size: 18 })} Generate Another Surprise
            </button>
          </div>
        </div>
      </div>
    `;

    // Event handlers
    const modifyBtn = container.querySelector('#modify-surprise-btn');
    if (modifyBtn) {
      modifyBtn.onclick = () => {
        state.step = 'FORM';
        render();
      };
    }

    const regenBtn = container.querySelector('#regenerate-surprise-btn');
    if (regenBtn) {
      regenBtn.onclick = async () => {
        state.step = 'LOADING';
        render();
        const result = await generateSurpriseTrip(state.formData);
        state.aiResult = result.data;
        state.isFallback = result.isFallback;
        state.step = 'RESULT';
        render();
      };
    }

    const bookFlightBtn = container.querySelector('#book-surprise-flight-btn');
    if (bookFlightBtn) {
      bookFlightBtn.onclick = () => {
        // Navigate to book page with origin prefilled
        navigate('/book');
      };
    }
  }

  render();
}
