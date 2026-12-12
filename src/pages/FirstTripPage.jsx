import { useState, useRef, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import { askFirstTripAssistant } from '../services/geminiService.js';
import { useBookings } from '../context/BookingsContext.jsx';

const AIRPORT_STAGES = [
  {
    step: 1, title: 'Packing & Prohibited Items', icon: 'luggage',
    summary: 'Separate check-in vs cabin bags. Remember battery rules!',
    details: [
      'Cabin Bag (max 7 kg): Laptop, phone, power banks, camera, keys, medicines, and 1 light jacket. Crucial: Power banks & spare lithium batteries MUST be in cabin bags, never in check-in.',
      'Check-in Bag (max 15 kg): Clothes, liquids over 100ml, deodorants, scissors/nail clippers. Do not put fragile items or cash here.',
      'Documents to Keep Handy: Government Photo ID (Aadhaar, Passport, or Voter ID) and your FlyEasy digital ticket on your phone.',
    ],
    proTip: 'Web check-in opens 24-48 hours before flight. Complete it in advance to get an electronic boarding pass!',
  },
  {
    step: 2, title: 'When to Reach the Airport', icon: 'clock',
    summary: 'Reach 2 to 2.5 hours before departure for domestic flights.',
    details: [
      'Baggage drop counters close strictly 60 minutes before scheduled takeoff.',
      'Security queues and walking to far gates can take 30–45 minutes during peak hours.',
      'Boarding gates close 25 minutes prior to departure. If you are late, airlines cannot hold the aircraft.',
    ],
    proTip: 'Check your departure terminal on your FlyEasy confirmation before booking your taxi (e.g. T1, T2, or T3).',
  },
  {
    step: 3, title: 'Entering the Terminal', icon: 'planeTakeoff',
    summary: 'Show ID and digital ticket at the departure entry gates.',
    details: [
      'Look for the departure gates labeled for your airline (e.g. IndiGo, Air India, FlyEasy).',
      'Have your phone open with your FlyEasy ticket/e-pass and physical Government Photo ID.',
      'The CISF security officer checks both and lets you enter the terminal building.',
    ],
    proTip: 'You do not need a paper printout; showing the PDF or SMS on your phone is 100% legally accepted in Indian airports.',
  },
  {
    step: 4, title: 'Check-In & Baggage Drop', icon: 'tag',
    summary: 'Drop your heavy bags and get your printed boarding pass.',
    details: [
      'Look up at the overhead signs for your airline counters.',
      'Place your suitcase on the weighing belt. Staff attaches a barcode tag to your bag and gives you the baggage claim receipt.',
      'If you did not do web check-in, staff will print your physical boarding pass showing your Gate number and Seat.',
    ],
    proTip: 'Keep your baggage claim sticker safe—you will need it if your bag is delayed or inspected on arrival.',
  },
  {
    step: 5, title: 'Security Screening (CISF)', icon: 'shieldCheck',
    summary: 'Screening of hand luggage and personal metal detection.',
    details: [
      'Take plastic trays from the conveyor belt.',
      'Tray 1: Put your laptop, tablet, charger, and power banks completely flat.',
      'Tray 2: Put your jacket, watch, belt, coins, and phone.',
      'Tray 3: Place your backpack/cabin bag on the belt.',
      'Step through the metal detector booth when the security officer signals you.',
    ],
    proTip: 'Do not carry water bottles through security. Empty bottles can be refilled for free once you cross security.',
  },
  {
    step: 6, title: 'Finding Your Gate', icon: 'mapPin',
    summary: 'Locate your departure gate on the large flight screens.',
    details: [
      'Check the large Flight Information Display Screens (FIDS) in the waiting lounge.',
      'Confirm your flight number (e.g. FE-101) and designated Gate Number (e.g. Gate 15B).',
      'Follow the overhead yellow directional signs to your gate and take a seat nearby.',
    ],
    proTip: 'Gates can occasionally change! Listen to audio announcements and check screens 45 minutes before departure.',
  },
  {
    step: 7, title: 'Boarding the Aircraft', icon: 'armchair',
    summary: 'Line up by boarding zone, scan pass, and enter the plane.',
    details: [
      'Boarding usually starts 35–45 minutes before departure.',
      'Airlines board in zones (e.g. Zone 1, Zone 2 or Back Rows first). Wait until your zone is announced.',
      'Show your boarding pass barcode to the airline agent at the gate door.',
      'Walk down the enclosed aerobridge (or take the tarmac shuttle bus) straight onto the aircraft.',
    ],
    proTip: 'Your boarding pass tells you whether to enter via Front or Rear aircraft doors for quicker seat access.',
  },
  {
    step: 8, title: 'During the Flight', icon: 'plane',
    summary: 'Stow your bag, buckle up, and switch phone to Flight Mode.',
    details: [
      'Place your small trolley in the overhead bin directly above your seat row, or slide your backpack under the seat in front.',
      'Fasten your seatbelt low and tight across your lap.',
      'Switch all electronic devices to Flight Mode when cabin crew requests.',
      'During takeoff and landing, keep your seat upright, tray table locked, and window shades open.',
    ],
    proTip: "If your ears pop during takeoff or descent, swallow saliva, chew gum, or yawn gently to equalize ear pressure.",
  },
  {
    step: 9, title: 'Landing & Baggage Reclaim', icon: 'checkCircle2',
    summary: 'Wait for seatbelt sign off, collect checked bags at baggage belt.',
    details: [
      'Remain seated with your seatbelt buckled until the aircraft comes to a complete halt and the seatbelt chime turns off.',
      'Check your overhead bin carefully so you do not leave jackets or earphones behind.',
      'Follow the green "Arrivals / Baggage Claim" signs into the arrival hall.',
      'Look at the screens to find your Belt Number (e.g. Belt 4), wait for your bag, and head to the exit for prepaid cabs.',
    ],
    proTip: 'Double check the barcode tag on the suitcase before lifting it off the carousel to make sure it is indeed yours!',
  },
];

const QUICK_QUESTIONS = [
  { emoji: '⏰', label: 'When to reach airport?', q: 'When should I reach the airport for my flight?' },
  { emoji: '🚫', label: 'Prohibited cabin items?', q: 'What items are strictly prohibited in cabin baggage?' },
  { emoji: '⚖️', label: 'Baggage exceeds limit?', q: 'What should I do if my baggage exceeds the weight limit?' },
  { emoji: '🛂', label: 'What happens at security?', q: 'What happens during airport security check?' },
  { emoji: '🎫', label: 'Ticket vs Boarding Pass?', q: 'What is the difference between booking ticket and boarding pass?' },
];

function ChatBubble({ msg }) {
  return (
    <div className={`chat-bubble-wrap ${msg.sender}`}>
      <div className={`chat-bubble ${msg.sender}`}>
        {msg.sender === 'assistant' && (
          <div className="bubble-tag"><Icon name="sparkles" size={12} /> FlyEasy Assistant</div>
        )}
        <div className="bubble-text">{msg.text}</div>
        {msg.steps && msg.steps.length > 0 && (
          <ul className="bubble-steps mt-2">
            {msg.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        )}
        {msg.proTips && msg.proTips.length > 0 && (
          <div className="bubble-tip mt-2">
            <strong>💡 Pro Tip:</strong> {msg.proTips.join(' ')}
          </div>
        )}
        {msg.disclaimer && (
          <div className="bubble-disclaimer mt-2">{msg.disclaimer}</div>
        )}
      </div>
    </div>
  );
}

export function FirstTripPage() {
  const [searchParams] = useSearchParams();
  const { bookings, getBookingById } = useBookings();

  const queryBookingId = searchParams.get('bookingId');
  const initialBooking = queryBookingId ? getBookingById(queryBookingId) : (bookings.length > 0 ? bookings[0] : null);

  const [activeStage, setActiveStage] = useState(1);
  const [selectedBookingId, setSelectedBookingId] = useState(initialBooking?.id || 'generic');
  const [chatHistory, setChatHistory] = useState([
    { sender: 'assistant', text: "Welcome to FlyEasy's First Trip Assistant! Flying for the first time is thrilling. I can answer any doubt about arrival timings, baggage limits, boarding, or security checks. Ask me anything below!" },
  ]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const chatStreamRef = useRef(null);

  const selectedBooking = selectedBookingId === 'generic' ? null : getBookingById(selectedBookingId);

  useEffect(() => {
    if (chatStreamRef.current) {
      chatStreamRef.current.scrollTop = chatStreamRef.current.scrollHeight;
    }
  }, [chatHistory, isAiThinking]);

  const sendQuestion = useCallback(async (question) => {
    if (!question.trim() || isAiThinking) return;
    setChatHistory((prev) => [...prev, { sender: 'user', text: question }]);
    setIsAiThinking(true);

    try {
      const result = await askFirstTripAssistant(question, selectedBooking);
      const ans = result.data;
      setChatHistory((prev) => [...prev, {
        sender: 'assistant',
        text: ans.directAnswer || 'Here is what you need to know:',
        steps: ans.steps || [],
        proTips: ans.proTips || [],
        disclaimer: ans.disclaimer || 'Official Notice: Always follow official instructions from your airline and airport staff.',
      }]);
    } catch {
      setChatHistory((prev) => [...prev, {
        sender: 'assistant',
        text: 'Please arrive 2 to 2.5 hours before departure, carry valid Government Photo ID, keep electronics in separate trays during security, and listen for gate announcements.',
        steps: ['Arrive 2-2.5 hours early', 'Keep ID ready', 'Check screens for your gate'],
        disclaimer: 'Official Notice: Always follow official instructions from your airline and airport staff.',
      }]);
    } finally {
      setIsAiThinking(false);
    }
  }, [isAiThinking, selectedBooking]);

  function handleSubmit(e) {
    e.preventDefault();
    sendQuestion(inputValue);
    setInputValue('');
  }

  function handleStageClick(step) {
    setActiveStage((prev) => (prev === step ? null : step));
  }

  return (
    <div className="first-trip-page animate-fade-in">
      <div className="first-trip-hero glass-panel">
        <div className="first-trip-hero-inner">
          <div className="hero-badge">
            <Icon name="helpCircle" size={16} />
            <span>First-Time Flyer Concierge</span>
          </div>
          <h1 className="first-trip-title">First Trip <span className="gradient-text">Assistant</span></h1>
          <p className="first-trip-subtitle">
            Never feel lost at an airport again. From packing your suitcase to collecting your bags after landing,
            follow our simple 9-step airport journey or ask our AI assistant any doubt.
          </p>
        </div>
      </div>

      <div className="first-trip-content-container">
        {/* Flight Context Bar */}
        <div className="flight-context-bar glass-panel">
          <div className="context-label">
            <Icon name="plane" size={16} />
            <span>Customized for your flight:</span>
          </div>
          <div className="context-selector-wrap">
            <select
              id="first-trip-flight-select"
              className="select-sm"
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.airline} ({b.flightNumber}) — {b.fromCity} ➔ {b.toCity} ({b.date || 'Upcoming'})
                </option>
              ))}
              <option value="generic">General Domestic Flight (Standard Guidelines)</option>
            </select>
          </div>
        </div>

        <div className="first-trip-layout-grid mt-4">
          {/* Left Column: 9-Step Timeline */}
          <div className="timeline-column">
            <div className="section-title-wrap mb-3">
              <h2 className="column-title"><Icon name="compass" size={20} /> Step-by-Step Airport Journey</h2>
              <p className="column-desc">Click any step to see exact procedures &amp; insider tips:</p>
            </div>

            <div className="stages-stepper">
              {AIRPORT_STAGES.map((st) => {
                const isActive = activeStage === st.step;
                return (
                  <div key={st.step} className={`stage-accordion-item glass-panel${isActive ? ' active' : ''}`}>
                    <div className="stage-accordion-header" onClick={() => handleStageClick(st.step)} style={{ cursor: 'pointer' }}>
                      <div className="stage-step-num">{st.step}</div>
                      <div className="stage-header-text">
                        <h4 className="stage-title">{st.title}</h4>
                        <span className="stage-summary">{st.summary}</span>
                      </div>
                      <div className="stage-chevron"><Icon name="chevronRight" size={16} /></div>
                    </div>

                    {isActive && (
                      <div className="stage-accordion-body animate-fade-in">
                        <ul className="stage-details-list">
                          {st.details.map((d, i) => (
                            <li key={i}><span className="bullet-dot">•</span><span>{d}</span></li>
                          ))}
                        </ul>
                        <div className="stage-pro-tip">
                          <strong>💡 Pro Tip:</strong> {st.proTip}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: AI Q&A Assistant */}
          <div className="assistant-column">
            <div className="ai-assistant-card glass-panel">
              <div className="assistant-card-header">
                <div className="assistant-avatar"><Icon name="sparkles" size={20} /></div>
                <div>
                  <h3 className="assistant-name">First-Trip AI Assistant</h3>
                  <span className="assistant-status">
                    <span className="status-dot"></span> Ready to answer doubts
                  </span>
                </div>
              </div>

              {/* Quick Prompts */}
              <div className="quick-prompts-tray">
                <span className="tray-title">Common First-Flight Questions:</span>
                <div className="chips-scroll">
                  {QUICK_QUESTIONS.map(({ emoji, label, q }) => (
                    <button key={q} type="button" className="quick-q-chip" onClick={() => sendQuestion(q)}>
                      {emoji} {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Stream */}
              <div className="chat-messages-container custom-scrollbar" id="chat-stream" ref={chatStreamRef}>
                {chatHistory.map((msg, i) => <ChatBubble key={i} msg={msg} />)}

                {isAiThinking && (
                  <div className="chat-bubble-wrap assistant animate-pulse">
                    <div className="chat-bubble assistant">
                      <div className="bubble-tag"><Icon name="sparkles" size={12} /> Thinking...</div>
                      <div className="typing-indicator">
                        <span></span><span></span><span></span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <form id="first-trip-chat-form" className="chat-input-form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  id="first-trip-query-input"
                  className="form-control chat-input"
                  placeholder="Ask any question about your first flight..."
                  autoComplete="off"
                  required
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isAiThinking}
                />
                <button type="submit" className="btn btn-primary btn-send-chat" id="send-chat-btn" disabled={isAiThinking}>
                  <Icon name="arrowRight" size={18} />
                </button>
              </form>

              {/* Disclaimer */}
              <div className="official-disclaimer-box">
                <span className="disclaimer-icon"><Icon name="shieldAlert" size={14} /></span>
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
  );
}

export default FirstTripPage;
