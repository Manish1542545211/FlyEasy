import { svgIcon } from '../icons.js';
import { getBookings, getBookingById } from '../state/bookings.js';
import { askFirstTripAssistant } from '../services/geminiService.js';

const AIRPORT_STAGES = [
  {
    step: 1,
    title: 'Packing & Prohibited Items',
    icon: 'luggage',
    summary: 'Separate check-in vs cabin bags. Remember battery rules!',
    details: [
      'Cabin Bag (max 7 kg): Laptop, phone, power banks, camera, keys, medicines, and 1 light jacket. Crucial: Power banks & spare lithium batteries MUST be in cabin bags, never in check-in.',
      'Check-in Bag (max 15 kg): Clothes, liquids over 100ml, deodorants, scissors/nail clippers. Do not put fragile items or cash here.',
      'Documents to Keep Handy: Government Photo ID (Aadhaar, Passport, or Voter ID) and your FlyEasy digital ticket on your phone.'
    ],
    proTip: 'Web check-in opens 24-48 hours before flight. Complete it in advance to get an electronic boarding pass!'
  },
  {
    step: 2,
    title: 'When to Reach the Airport',
    icon: 'clock',
    summary: 'Reach 2 to 2.5 hours before departure for domestic flights.',
    details: [
      'Baggage drop counters close strictly 60 minutes before scheduled takeoff.',
      'Security queues and walking to far gates can take 30–45 minutes during peak hours.',
      'Boarding gates close 25 minutes prior to departure. If you are late, airlines cannot hold the aircraft.'
    ],
    proTip: 'Check your departure terminal on your FlyEasy confirmation before booking your taxi (e.g. T1, T2, or T3).'
  },
  {
    step: 3,
    title: 'Entering the Terminal',
    icon: 'planeTakeoff',
    summary: 'Show ID and digital ticket at the departure entry gates.',
    details: [
      'Look for the departure gates labeled for your airline (e.g. IndiGo, Air India, FlyEasy).',
      'Have your phone open with your FlyEasy ticket/e-pass and physical Government Photo ID.',
      'The CISF security officer checks both and lets you enter the terminal building.'
    ],
    proTip: 'You do not need a paper printout; showing the PDF or SMS on your phone is 100% legally accepted in Indian airports.'
  },
  {
    step: 4,
    title: 'Check-In & Baggage Drop',
    icon: 'tag',
    summary: 'Drop your heavy bags and get your printed boarding pass.',
    details: [
      'Look up at the overhead signs for your airline counters.',
      'Place your suitcase on the weighing belt. Staff attaches a barcode tag to your bag and gives you the baggage claim receipt.',
      'If you did not do web check-in, staff will print your physical boarding pass showing your Gate number and Seat.'
    ],
    proTip: 'Keep your baggage claim sticker safe—you will need it if your bag is delayed or inspected on arrival.'
  },
  {
    step: 5,
    title: 'Security Screening (CISF)',
    icon: 'shieldCheck',
    summary: 'Screening of hand luggage and personal metal detection.',
    details: [
      'Take plastic trays from the conveyor belt.',
      'Tray 1: Put your laptop, tablet, charger, and power banks completely flat.',
      'Tray 2: Put your jacket, watch, belt, coins, and phone.',
      'Tray 3: Place your backpack/cabin bag on the belt.',
      'Step through the metal detector booth when the security officer signals you.'
    ],
    proTip: 'Do not carry water bottles through security. Empty bottles can be refilled for free once you cross security.'
  },
  {
    step: 6,
    title: 'Finding Your Gate',
    icon: 'mapPin',
    summary: 'Locate your departure gate on the large flight screens.',
    details: [
      'Check the large Flight Information Display Screens (FIDS) in the waiting lounge.',
      'Confirm your flight number (e.g. FE-101) and designated Gate Number (e.g. Gate 15B).',
      'Follow the overhead yellow directional signs to your gate and take a seat nearby.'
    ],
    proTip: 'Gates can occasionally change! Listen to audio announcements and check screens 45 minutes before departure.'
  },
  {
    step: 7,
    title: 'Boarding the Aircraft',
    icon: 'armchair',
    summary: 'Line up by boarding zone, scan pass, and enter the plane.',
    details: [
      'Boarding usually starts 35–45 minutes before departure.',
      'Airlines board in zones (e.g. Zone 1, Zone 2 or Back Rows first). Wait until your zone is announced.',
      'Show your boarding pass barcode to the airline agent at the gate door.',
      'Walk down the enclosed aerobridge (or take the tarmac shuttle bus) straight onto the aircraft.'
    ],
    proTip: 'Your boarding pass tells you whether to enter via Front or Rear aircraft doors for quicker seat access.'
  },
  {
    step: 8,
    title: 'During the Flight',
    icon: 'plane',
    summary: 'Stow your bag, buckle up, and switch phone to Flight Mode.',
    details: [
      'Place your small trolley in the overhead bin directly above your seat row, or slide your backpack under the seat in front.',
      'Fasten your seatbelt low and tight across your lap.',
      'Switch all electronic devices to Flight Mode when cabin crew requests.',
      'During takeoff and landing, keep your seat upright, tray table locked, and window shades open.'
    ],
    proTip: 'If your ears pop during takeoff or descent, swallow saliva, chew gum, or yawn gently to equalize ear pressure.'
  },
  {
    step: 9,
    title: 'Landing & Baggage Reclaim',
    icon: 'checkCircle2',
    summary: 'Wait for seatbelt sign off, collect checked bags at baggage belt.',
    details: [
      'Remain seated with your seatbelt buckled until the aircraft comes to a complete halt and the seatbelt chime turns off.',
      'Check your overhead bin carefully so you do not leave jackets or earphones behind.',
      'Follow the green "Arrivals / Baggage Claim" signs into the arrival hall.',
      'Look at the screens to find your Belt Number (e.g. Belt 4), wait for your bag, and head to the exit for prepaid cabs.'
    ],
    proTip: 'Double check the barcode tag on the suitcase before lifting it off the carousel to make sure it is indeed yours!'
  }
];

export function renderFirstTripPage(container, { searchParams }) {
  const queryBookingId = searchParams.get('bookingId');
  const allBookings = getBookings();
  const selectedBooking = queryBookingId 
    ? getBookingById(queryBookingId) 
    : (allBookings.length > 0 ? allBookings[0] : null);

  let state = {
    activeStage: 1,
    selectedBooking: selectedBooking,
    chatHistory: [
      {
        sender: 'assistant',
        text: `Welcome to FlyEasy's First Trip Assistant! Flying for the first time is thrilling. I can answer any doubt about arrival timings, baggage limits, boarding, or security checks. Ask me anything below!`
      }
    ],
    isAiThinking: false,
  };

  function render() {
    const flight = state.selectedBooking;

    container.innerHTML = `
      <div class="first-trip-page animate-fade-in">
        <!-- Hero Header -->
        <div class="first-trip-hero glass-panel">
          <div class="first-trip-hero-inner">
            <div class="hero-badge">
              ${svgIcon('helpCircle', { size: 16 })}
              <span>First-Time Flyer Concierge</span>
            </div>
            <h1 class="first-trip-title">First Trip <span class="gradient-text">Assistant</span></h1>
            <p class="first-trip-subtitle">
              Never feel lost at an airport again. From packing your suitcase to collecting your bags after landing, 
              follow our simple 9-step airport journey or ask our AI assistant any doubt.
            </p>
          </div>
        </div>

        <div class="first-trip-content-container">
          <!-- Flight Context Bar -->
          <div class="flight-context-bar glass-panel">
            <div class="context-label">
              ${svgIcon('plane', { size: 16 })}
              <span>Customized for your flight:</span>
            </div>
            <div class="context-selector-wrap">
              <select id="first-trip-flight-select" class="select-sm">
                ${allBookings.map((b) => `
                  <option value="${b.id}" ${flight && flight.id === b.id ? 'selected' : ''}>
                    ${b.airline} (${b.flightNumber}) — ${b.fromCity} ➔ ${b.toCity} (${b.date || 'Upcoming'})
                  </option>
                `).join('')}
                <option value="generic" ${!flight ? 'selected' : ''}>
                  General Domestic Flight (Standard Guidelines)
                </option>
              </select>
            </div>
          </div>

          <!-- Two Column Layout: Journey Timeline (Left) & AI Q&A Assistant (Right) -->
          <div class="first-trip-layout-grid mt-4">
            
            <!-- Left Column: Interactive 9-Step Airport Timeline -->
            <div class="timeline-column">
              <div class="section-title-wrap mb-3">
                <h2 class="column-title">
                  ${svgIcon('compass', { size: 20 })} Step-by-Step Airport Journey
                </h2>
                <p class="column-desc">Click any step to see exact procedures &amp; insider tips:</p>
              </div>

              <div class="stages-stepper">
                ${AIRPORT_STAGES.map((st) => {
                  const isActive = state.activeStage === st.step;
                  return `
                    <div class="stage-accordion-item glass-panel ${isActive ? 'active' : ''}" data-step="${st.step}">
                      <div class="stage-accordion-header">
                        <div class="stage-step-num">${st.step}</div>
                        <div class="stage-header-text">
                          <h4 class="stage-title">${st.title}</h4>
                          <span class="stage-summary">${st.summary}</span>
                        </div>
                        <div class="stage-chevron">
                          ${svgIcon('chevronRight', { size: 16 })}
                        </div>
                      </div>

                      ${isActive ? `
                        <div class="stage-accordion-body animate-fade-in">
                          <ul class="stage-details-list">
                            ${st.details.map((d) => `
                              <li>
                                <span class="bullet-dot">•</span>
                                <span>${d}</span>
                              </li>
                            `).join('')}
                          </ul>
                          <div class="stage-pro-tip">
                            <strong>💡 Pro Tip:</strong> ${st.proTip}
                          </div>
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- Right Column: Interactive AI Assistant Grounded in Flight Info -->
            <div class="assistant-column">
              <div class="ai-assistant-card glass-panel">
                <div class="assistant-card-header">
                  <div class="assistant-avatar">
                    ${svgIcon('sparkles', { size: 20 })}
                  </div>
                  <div>
                    <h3 class="assistant-name">First-Trip AI Assistant</h3>
                    <span class="assistant-status">
                      <span class="status-dot"></span> Ready to answer doubts
                    </span>
                  </div>
                </div>

                <!-- Quick Prompts Chips -->
                <div class="quick-prompts-tray">
                  <span class="tray-title">Common First-Flight Questions:</span>
                  <div class="chips-scroll">
                    <button type="button" class="quick-q-chip" data-q="When should I reach the airport for my flight?">
                      ⏰ When to reach airport?
                    </button>
                    <button type="button" class="quick-q-chip" data-q="What items are strictly prohibited in cabin baggage?">
                      🚫 Prohibited cabin items?
                    </button>
                    <button type="button" class="quick-q-chip" data-q="What should I do if my baggage exceeds the weight limit?">
                      ⚖️ Baggage exceeds limit?
                    </button>
                    <button type="button" class="quick-q-chip" data-q="What happens during airport security check?">
                      🛂 What happens at security?
                    </button>
                    <button type="button" class="quick-q-chip" data-q="What is the difference between booking ticket and boarding pass?">
                      🎫 Ticket vs Boarding Pass?
                    </button>
                  </div>
                </div>

                <!-- Chat Messages Stream -->
                <div class="chat-messages-container custom-scrollbar" id="chat-stream">
                  ${state.chatHistory.map((msg) => `
                    <div class="chat-bubble-wrap ${msg.sender}">
                      <div class="chat-bubble ${msg.sender}">
                        ${msg.sender === 'assistant' ? `<div class="bubble-tag">${svgIcon('sparkles', { size: 12 })} FlyEasy Assistant</div>` : ''}
                        <div class="bubble-text">${msg.text}</div>
                        ${msg.steps && msg.steps.length > 0 ? `
                          <ul class="bubble-steps mt-2">
                            ${msg.steps.map((s) => `<li>${s}</li>`).join('')}
                          </ul>
                        ` : ''}
                        ${msg.proTips && msg.proTips.length > 0 ? `
                          <div class="bubble-tip mt-2">
                            <strong>💡 Pro Tip:</strong> ${msg.proTips.join(' ')}
                          </div>
                        ` : ''}
                        ${msg.disclaimer ? `
                          <div class="bubble-disclaimer mt-2">
                            ${msg.disclaimer}
                          </div>
                        ` : ''}
                      </div>
                    </div>
                  `).join('')}

                  ${state.isAiThinking ? `
                    <div class="chat-bubble-wrap assistant animate-pulse">
                      <div class="chat-bubble assistant">
                        <div class="bubble-tag">${svgIcon('sparkles', { size: 12 })} Thinking...</div>
                        <div class="typing-indicator">
                          <span></span><span></span><span></span>
                        </div>
                      </div>
                    </div>
                  ` : ''}
                </div>

                <!-- Chat Input Row -->
                <form id="first-trip-chat-form" class="chat-input-form">
                  <input 
                    type="text" 
                    id="first-trip-query-input" 
                    class="form-control chat-input" 
                    placeholder="Ask any question about your first flight..." 
                    autocomplete="off"
                    required
                  />
                  <button type="submit" class="btn btn-primary btn-send-chat" id="send-chat-btn" ${state.isAiThinking ? 'disabled' : ''}>
                    ${svgIcon('arrowRight', { size: 18 })}
                  </button>
                </form>

                <!-- Official Airport Disclaimer -->
                <div class="official-disclaimer-box">
                  <span class="disclaimer-icon">${svgIcon('shieldAlert', { size: 14 })}</span>
                  <p>
                    <strong>Official Notice:</strong> Airport and airline regulations can vary by carrier and terminal. 
                    Always follow the official instructions provided by your airline and airport security staff.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    // Flight context dropdown
    const select = container.querySelector('#first-trip-flight-select');
    if (select) {
      select.onchange = (e) => {
        const val = e.target.value;
        state.selectedBooking = val === 'generic' ? null : getBookingById(val);
        render();
      };
    }

    // Accordion steps
    container.querySelectorAll('.stage-accordion-item').forEach((item) => {
      const header = item.querySelector('.stage-accordion-header');
      if (header) {
        header.onclick = () => {
          const step = Number(item.getAttribute('data-step'));
          state.activeStage = state.activeStage === step ? null : step;
          render();
        };
      }
    });

    // Quick chips
    container.querySelectorAll('.quick-q-chip').forEach((chip) => {
      chip.onclick = () => {
        const q = chip.getAttribute('data-q');
        sendQuestion(q);
      };
    });

    // Chat form
    const form = container.querySelector('#first-trip-chat-form');
    const input = container.querySelector('#first-trip-query-input');
    if (form && input) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const query = input.value.trim();
        if (!query) return;
        input.value = '';
        sendQuestion(query);
      };
    }
  }

  async function sendQuestion(question) {
    state.chatHistory.push({
      sender: 'user',
      text: question
    });
    state.isAiThinking = true;
    render();

    // Scroll chat to bottom
    const stream = container.querySelector('#chat-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;

    try {
      const result = await askFirstTripAssistant(question, state.selectedBooking);
      const ans = result.data;
      state.chatHistory.push({
        sender: 'assistant',
        text: ans.directAnswer || "Here is what you need to know:",
        steps: ans.steps || [],
        proTips: ans.proTips || [],
        disclaimer: ans.disclaimer || "Official Notice: Always follow official instructions from your airline and airport staff."
      });
    } catch {
      state.chatHistory.push({
        sender: 'assistant',
        text: "Please arrive 2 to 2.5 hours before departure, carry valid Government Photo ID, keep electronics in separate trays during security, and listen for gate announcements.",
        steps: ["Arrive 2-2.5 hours early", "Keep ID ready", "Check screens for your gate"],
        disclaimer: "Official Notice: Always follow official instructions from your airline and airport staff."
      });
    } finally {
      state.isAiThinking = false;
      render();
      const s = container.querySelector('#chat-stream');
      if (s) s.scrollTop = s.scrollHeight;
    }
  }

  render();
}
