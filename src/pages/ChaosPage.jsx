import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import { getAllFlights } from '../services/flightsService.js';
import { useBookings } from '../context/BookingsContext.jsx';

/* ─────────────────────────────────────────────────────────────
   STATIC DATA
───────────────────────────────────────────────────────────── */
const AIRLINE_HELPLINES = [
  { name: 'IndiGo',    number: '0124-6173838' },
  { name: 'Air India', number: '1860-233-1407' },
  { name: 'SpiceJet',  number: '0987-1803333' },
  { name: 'Vistara',   number: '1860-108-9999' },
];

const LOST_BAG_STEPS = [
  { icon: 'clock',         title: 'Wait 20 Minutes at the Belt',       detail: 'Sometimes bags are loaded late on the same belt. Wait before assuming your bag is lost.' },
  { icon: 'alertTriangle', title: 'Do NOT Exit the Arrival Hall',      detail: 'Once you exit, the airline cannot easily assist you. Stay inside the arrival hall.' },
  { icon: 'mapPin',        title: 'Find the Baggage Services Counter',  detail: "Located inside the arrival hall before the exit. Look for your airline's signboard." },
  { icon: 'tag',           title: 'Carry These Documents',             detail: 'Boarding Pass + Baggage Tag sticker (given at bag drop) + any Photo ID.' },
  { icon: 'info',          title: 'Fill the PIR Form',                 detail: 'Property Irregularity Report — describe bag color, size, brand. You get a reference number via SMS.' },
  { icon: 'checkCircle2',  title: 'Track and Receive at Home',         detail: 'Airline delivers bag to your home FREE within 24-48 hours. Track via reference number on airline website.' },
];

const DAMAGED_BAG_STEPS = [
  { icon: 'alertCircle',   title: 'Take Photos Immediately',           detail: 'At the arrival belt itself — photograph all damage from multiple angles before leaving the area.' },
  { icon: 'alertTriangle', title: 'Do NOT Exit the Arrival Hall',      detail: 'Airlines refuse claims once you exit. This step is critical — stay inside.' },
  { icon: 'mapPin',        title: 'Go to Baggage Services Counter',    detail: 'Inside arrival hall. Carry boarding pass + baggage tag + phone with photos of damage.' },
  { icon: 'info',          title: 'Fill a Damage Report Form',         detail: 'Describe damage in detail. The airline gives you a reference/claim number for follow-up.' },
  { icon: 'calendar',      title: 'Submit Formal Claim Within 7 Days', detail: 'DGCA rule: You have 7 days from the date of travel to file a formal claim with the airline.' },
];

/* ─────────────────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────────────────── */
function getDelayEntitlements(hours) {
  if (hours < 2) return {
    level: 'low',
    title: 'Delay Under 2 Hours',
    entitlements: [
      'No mandatory compensation is required under DGCA rules.',
      'Airline must keep you informed of the updated departure time at regular intervals.',
      'You may request a complimentary refreshment voucher at the gate.',
    ],
    badge: null,
  };
  if (hours < 4) return {
    level: 'medium',
    title: 'Delay 2 - 4 Hours',
    entitlements: [
      'Free meals and refreshments must be provided by the airline.',
      'Updated departure time must be announced every 30 minutes.',
      'You may request a complimentary lounge pass if the airline has one.',
    ],
    badge: 'Meals & Refreshments',
  };
  if (hours < 6) return {
    level: 'high',
    title: 'Delay 4 - 6 Hours',
    entitlements: [
      'Free meals and hotel accommodation if an overnight stay is required.',
      'Free transport to and from the hotel.',
      'You may opt for a full refund if you choose not to travel.',
    ],
    badge: 'Meals + Hotel Stay',
  };
  return {
    level: 'critical',
    title: 'Delay Over 6 Hours',
    entitlements: [
      'Full ticket refund if you choose not to travel — no questions asked.',
      'Hotel accommodation + meals + airport-hotel transport if you choose to wait.',
      'Alternative flight on next available service at no extra charge.',
      'Refund must be credited within 7 working days under DGCA rules.',
    ],
    badge: 'Full Refund + Hotel',
  };
}

function getCancelEntitlements(notice) {
  if (notice === 'twoweeks') return {
    title: 'Informed 2+ Weeks Before Flight',
    entitlements: [
      'Full refund of the ticket price within 7 working days.',
      'No additional monetary compensation required by DGCA.',
      'You may rebook on next available flight at no extra charge.',
    ],
    badge: 'Full Refund',
    extra: null,
  };
  if (notice === 'oneday') return {
    title: 'Informed Between 24 Hours - 2 Weeks',
    entitlements: [
      'Full refund OR alternative flight — your choice.',
      'Meals and refreshments while waiting at airport.',
      'Refund must be processed within 7 working days.',
    ],
    badge: 'Refund or Rebook',
    extra: null,
  };
  return {
    title: 'Informed Less Than 24 Hours / At Airport',
    entitlements: [
      'Full refund within 7 working days — mandatory.',
      'Alternative flight at no extra charge.',
      'Meals + hotel accommodation if required.',
      'Additional distress compensation from the airline.',
    ],
    badge: 'Refund + Compensation',
    extra: 'Compensation: Up to Rs.10,000 for the inconvenience caused (at airline discretion under DGCA guidelines).',
  };
}

/* ─────────────────────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────────────────────── */
export function ChaosPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { bookings: allBookings } = useBookings();

  const queryFlightId = searchParams.get('flightId');
  const matchedBooking = queryFlightId
    ? allBookings.find((b) => b.flightId === queryFlightId)
    : (allBookings[0] || null);

  const currentFlight = matchedBooking || {
    id: 'FE-101',
    flightNumber: '6E-204',
    airline: 'IndiGo Express',
    from: 'DEL',
    fromCity: 'Delhi',
    to: 'BOM',
    toCity: 'Mumbai',
    departureTime: '11:30 AM',
    arrivalTime: '01:45 PM',
    seatNumber: '14B',
    price: 4650,
    checkInBaggage: '15 kg',
  };

  const [activeScenario, setActiveScenario] = useState('A');
  const [scenarioBChoice, setScenarioBChoice] = useState(null);
  const [delayHours, setDelayHours]           = useState(2);
  const [cancelNotice, setCancelNotice]       = useState(null);
  const [cancelChoice, setCancelChoice]       = useState(null);
  const [baggageTab, setBaggageTab]           = useState('lost');
  const [expandedStep, setExpandedStep]       = useState(0);

  const allFlights       = getAllFlights();
  const sameRouteFlights = allFlights.filter(
    (f) => f.from === currentFlight.from && f.to === currentFlight.to && f.flightNumber !== currentFlight.flightNumber
  );
  const cheapestAlternative = sameRouteFlights.length > 0
    ? [...sameRouteFlights].sort((a, b) => a.price - b.price)[0]
    : allFlights[0];
  const earliestAlternative = sameRouteFlights.length > 0 ? sameRouteFlights[0] : allFlights[1];

  function calculateFareDiff(newPrice) {
    const diff = (newPrice || 0) - currentFlight.price;
    return diff > 0 ? `+Rs.${diff.toLocaleString('en-IN')}` : `Rs.0 (Free Rebooking)`;
  }

  const delayInfo  = getDelayEntitlements(delayHours);
  const cancelInfo = cancelNotice ? getCancelEntitlements(cancelNotice) : null;

  const SOS_STEPS = [
    { icon: 'alertTriangle', title: 'Do NOT exit the terminal',       detail: 'Stay inside — your options disappear once you leave the secure departure zone.' },
    { icon: 'users',         title: 'Find the Airline Service Desk',  detail: `Look for the ${currentFlight.airline} check-in or service counter on the departures level.` },
    { icon: 'helpCircle',   title: 'Ask for the Flat Tire Rule',      detail: 'Politely explain you were delayed en route. Many staff waive rebooking fees under this informal airline policy.' },
    { icon: 'luggage',       title: 'Report Your Checked Bags',       detail: 'If bags were checked in, ask staff to retrieve or transfer them to your rebooked flight immediately.' },
    { icon: 'phone',         title: 'Rebook via App or Counter',      detail: 'Use the alternatives above to rebook. App is faster — counter queues can take 20-30 minutes.' },
  ];

  return (
    <div className="chaos-page animate-fade-in">

      {/* Hero */}
      <div className="chaos-hero glass-panel">
        <div className="chaos-hero-inner">
          <div className="hero-badge amber">
            <Icon name="alertTriangle" size={16} />
            <span>Travel Disruption Resolver</span>
          </div>
          <h1 className="chaos-title">
            Chaos <span className="gradient-text">Mode</span>
          </h1>
          <p className="chaos-subtitle">
            Missed flight? Long delay? Flight cancelled? Baggage issue?
            FlyEasy resolves every travel disruption with step-by-step guidance and your legal rights under DGCA.
          </p>
        </div>
      </div>

      <div className="chaos-container">

        {/* Tabs */}
        <div className="scenario-tabs-bar glass-panel">
          {[
            { id: 'A', label: 'Missed Flight' },
            { id: 'B', label: 'Flight Delayed' },
            { id: 'C', label: 'Flight Cancelled' },
            { id: 'D', label: 'Baggage Issue' },
          ].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`scenario-tab ${activeScenario === id ? 'active' : ''}`}
              onClick={() => setActiveScenario(id)}
            >
              <span className="tab-code">Scenario {id}</span>
              <span className="tab-label">{label}</span>
            </button>
          ))}
        </div>

        <div className="scenario-workspace mt-4">

          {/* ── SCENARIO A: Missed Flight + Airport SOS ── */}
          {activeScenario === 'A' && (
            <div className="scenario-card glass-panel animate-fade-in">
              <div className="scenario-alert-header red">
                <div className="alert-icon-wrap"><Icon name="alertCircle" size={28} /></div>
                <div>
                  <h2 className="alert-headline">You missed your flight.</h2>
                  <p className="alert-subline">
                    Flight <strong>{currentFlight.airline} ({currentFlight.flightNumber})</strong> from{' '}
                    <strong>{currentFlight.fromCity} to {currentFlight.toCity}</strong> departed without you.
                  </p>
                </div>
              </div>

              <div className="scenario-body mt-4">
                <h3 className="scenario-section-heading">Alternative Flights Available Now</h3>
                <p className="section-subtext">Next available flights on the same route:</p>

                <div className="alternatives-grid mt-3">
                  {earliestAlternative && (
                    <div className="alt-flight-card glass-panel hover-lift">
                      <div className="alt-card-badge blue"><Icon name="clock" size={14} /> EARLIEST ALTERNATIVE</div>
                      <div className="alt-flight-info">
                        <h4>{earliestAlternative.airline}</h4>
                        <span className="alt-num">{earliestAlternative.flightNumber} &bull; {earliestAlternative.aircraft}</span>
                      </div>
                      <div className="alt-times-row">
                        <div><span className="alt-time">{earliestAlternative.departureTime}</span><span className="alt-city">{earliestAlternative.from}</span></div>
                        <div className="alt-arrow">&#x2794;</div>
                        <div><span className="alt-time">{earliestAlternative.arrivalTime}</span><span className="alt-city">{earliestAlternative.to}</span></div>
                      </div>
                      <div className="alt-cost-row">
                        <span className="alt-cost-label">Additional estimated cost:</span>
                        <span className="alt-cost-val">{calculateFareDiff(earliestAlternative.price)}</span>
                      </div>
                      <button type="button" className="btn btn-primary btn-full mt-3" onClick={() => navigate(`/flights/${earliestAlternative.id}`)}>
                        <Icon name="arrowRight" size={16} /> Rebook Earliest Flight
                      </button>
                    </div>
                  )}
                  {cheapestAlternative && (
                    <div className="alt-flight-card glass-panel hover-lift">
                      <div className="alt-card-badge green"><Icon name="dollarSign" size={14} /> CHEAPEST ALTERNATIVE</div>
                      <div className="alt-flight-info">
                        <h4>{cheapestAlternative.airline}</h4>
                        <span className="alt-num">{cheapestAlternative.flightNumber} &bull; {cheapestAlternative.aircraft}</span>
                      </div>
                      <div className="alt-times-row">
                        <div><span className="alt-time">{cheapestAlternative.departureTime}</span><span className="alt-city">{cheapestAlternative.from}</span></div>
                        <div className="alt-arrow">&#x2794;</div>
                        <div><span className="alt-time">{cheapestAlternative.arrivalTime}</span><span className="alt-city">{cheapestAlternative.to}</span></div>
                      </div>
                      <div className="alt-cost-row">
                        <span className="alt-cost-label">Additional estimated cost:</span>
                        <span className="alt-cost-val">{calculateFareDiff(cheapestAlternative.price)}</span>
                      </div>
                      <button type="button" className="btn btn-secondary btn-full mt-3" onClick={() => navigate(`/flights/${cheapestAlternative.id}`)}>
                        <Icon name="arrowRight" size={16} /> Rebook Cheapest Flight
                      </button>
                    </div>
                  )}
                </div>

                {/* AI Advice Box */}
                <div className="ai-disruption-box glass-panel mt-4">
                  <div className="ai-box-header">
                    <Icon name="sparkles" size={18} />
                    <h4>FlyEasy AI Disruption Advisor</h4>
                  </div>
                  <div className="ai-box-content">
                    <p><strong>What to do right now at the airport:</strong></p>
                    <ul>
                      <li>Head to the <strong>{currentFlight.airline}</strong> service desk in the Departures hall immediately.</li>
                      <li>Mention you missed your flight due to a transit delay. Staff frequently invoke the Flat Tire standby rule to waive cancellation penalties.</li>
                      <li>If you had checked baggage, alert the luggage ground team to retrieve your bags from the holding carousel.</li>
                    </ul>
                  </div>
                </div>

                {/* AIRPORT SOS */}
                <div className="sos-section glass-panel mt-4">
                  <div className="sos-header">
                    <div className="sos-badge">
                      <Icon name="alertTriangle" size={15} />
                      <span>AIRPORT SOS</span>
                    </div>
                    <h3>Step-by-Step: What To Do Right Now</h3>
                    <p className="section-subtext">Follow these steps in exact order. Do not panic, act fast.</p>
                  </div>
                  <div className="sos-steps mt-3">
                    {SOS_STEPS.map((s, i) => (
                      <div key={i} className="sos-step-row">
                        <div className="sos-step-num">{i + 1}</div>
                        <div className="sos-step-icon"><Icon name={s.icon} size={16} /></div>
                        <div className="sos-step-content">
                          <div className="sos-step-title">{s.title}</div>
                          <div className="sos-step-detail">{s.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="helpline-strip mt-4">
                    <div className="helpline-label"><Icon name="phone" size={13} /> Quick Helplines:</div>
                    <div className="helpline-pills">
                      {AIRLINE_HELPLINES.map((a) => (
                        <span key={a.name} className="helpline-pill"><strong>{a.name}:</strong> {a.number}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── SCENARIO B: Flight Delayed + Compensation Calculator ── */}
          {activeScenario === 'B' && (
            <div className="scenario-card glass-panel animate-fade-in">
              <div className="scenario-alert-header amber">
                <div className="alert-icon-wrap"><Icon name="clock" size={28} /></div>
                <div>
                  <h2 className="alert-headline">Your flight has been delayed.</h2>
                  <p className="alert-subline">
                    Flight <strong>{currentFlight.airline} ({currentFlight.flightNumber})</strong> scheduled for{' '}
                    <strong>{currentFlight.departureTime}</strong> is currently delayed.
                  </p>
                </div>
              </div>

              <div className="scenario-body mt-4">
                <h3 className="scenario-section-heading">What would you like to do?</h3>
                <div className="scenario-btn-group-row mt-3">
                  <button type="button" className={`btn ${scenarioBChoice === 'alt' ? 'btn-primary' : 'btn-secondary'} btn-lg`} onClick={() => setScenarioBChoice('alt')}>
                    <Icon name="shuffle" size={16} /> Take Alternative Flight
                  </button>
                  <button type="button" className={`btn ${scenarioBChoice === 'keep' ? 'btn-primary' : 'btn-secondary'} btn-lg`} onClick={() => setScenarioBChoice('keep')}>
                    <Icon name="checkCircle2" size={16} /> Keep Current Flight
                  </button>
                  <button type="button" className={`btn ${scenarioBChoice === 'nearby' ? 'btn-primary' : 'btn-secondary'} btn-lg`} onClick={() => setScenarioBChoice('nearby')}>
                    <Icon name="mapPin" size={16} /> View Nearby Flights
                  </button>
                </div>

                {scenarioBChoice === 'keep' && (
                  <div className="action-result-box glass-panel animate-fade-in mt-4">
                    <div className="result-box-tag green"><Icon name="checkCircle2" size={14} /> Current Flight Retained</div>
                    <h4>Your seat {currentFlight.seatNumber} and checked bags remain confirmed.</h4>
                    <p>Make the most of your wait time at the terminal:</p>
                    <div className="amenities-pills mt-2">
                      <span className="amenity-pill"><Icon name="coffee" size={14} /> Cafe / Coffee Bar</span>
                      <span className="amenity-pill"><Icon name="zap" size={14} /> Device Fast-Charging Hub</span>
                      <span className="amenity-pill"><Icon name="armchair" size={14} /> Quiet Lounge Zone</span>
                    </div>
                  </div>
                )}
                {scenarioBChoice === 'alt' && (
                  <div className="action-result-box glass-panel animate-fade-in mt-4">
                    <div className="result-box-tag blue"><Icon name="shuffle" size={14} /> Immediate Alternative Available</div>
                    <h4>{earliestAlternative?.airline} ({earliestAlternative?.flightNumber}) — Departs {earliestAlternative?.departureTime}</h4>
                    <p>Non-stop route to {earliestAlternative?.toCity}. Complimentary transfer eligibility verified.</p>
                    <button type="button" className="btn btn-primary btn-sm mt-2" onClick={() => navigate(`/flights/${earliestAlternative?.id}`)}>
                      Confirm Switch to Flight {earliestAlternative?.flightNumber}
                    </button>
                  </div>
                )}
                {scenarioBChoice === 'nearby' && (
                  <div className="action-result-box glass-panel animate-fade-in mt-4">
                    <div className="result-box-tag gold"><Icon name="mapPin" size={14} /> Upcoming Departures Today</div>
                    <div className="nearby-list mt-2">
                      {sameRouteFlights.slice(0, 3).map((f) => (
                        <div key={f.id || f.flightNumber} className="nearby-flight-row">
                          <span><strong>{f.airline}</strong> ({f.flightNumber})</span>
                          <span>{f.departureTime} to {f.arrivalTime}</span>
                          <span>Rs.{f.price.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* COMPENSATION CALCULATOR */}
                <div className="comp-calc-box glass-panel mt-4">
                  <div className="comp-calc-header">
                    <div className="comp-badge">
                      <Icon name="shieldCheck" size={15} />
                      <span>DGCA COMPENSATION CALCULATOR</span>
                    </div>
                    <h3>Know What You Are Legally Owed</h3>
                    <p className="section-subtext">Select your delay duration to see your entitlements under Indian aviation law.</p>
                  </div>
                  <div className="delay-selector mt-3">
                    <label className="calc-label">How long has your flight been delayed?</label>
                    <div className="delay-options-row mt-2">
                      {[
                        { label: 'Under 2 hrs', value: 1 },
                        { label: '2 - 4 hrs',   value: 2 },
                        { label: '4 - 6 hrs',   value: 5 },
                        { label: '6 + hrs',     value: 7 },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`delay-btn ${delayHours === opt.value ? 'active' : ''}`}
                          onClick={() => setDelayHours(opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={`entitlement-card mt-3 entitlement-${delayInfo.level}`}>
                    <div className="entitlement-top">
                      <h4 className="entitlement-title">{delayInfo.title}</h4>
                      {delayInfo.badge && <span className="entitlement-badge">{delayInfo.badge}</span>}
                    </div>
                    <ul className="entitlement-list mt-2">
                      {delayInfo.entitlements.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                    <div className="dgca-note mt-3">
                      <Icon name="info" size={13} />
                      <span>As per DGCA Civil Aviation Requirements (CAR) — Section 3, Series M, Part IV</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── SCENARIO C: Flight Cancelled (NEW) ── */}
          {activeScenario === 'C' && (
            <div className="scenario-card glass-panel animate-fade-in">
              <div className="scenario-alert-header red">
                <div className="alert-icon-wrap"><Icon name="alertCircle" size={28} /></div>
                <div>
                  <h2 className="alert-headline">Your flight has been cancelled.</h2>
                  <p className="alert-subline">
                    Flight <strong>{currentFlight.airline} ({currentFlight.flightNumber})</strong> from{' '}
                    <strong>{currentFlight.fromCity} to {currentFlight.toCity}</strong> has been cancelled by the airline.
                  </p>
                </div>
              </div>

              <div className="scenario-body mt-4">
                <h3 className="scenario-section-heading">When were you informed about the cancellation?</h3>
                <p className="section-subtext">Your legal rights change based on how much notice the airline gave you.</p>

                <div className="cancel-notice-row mt-3">
                  {[
                    { key: 'twoweeks',  icon: 'calendar',      label: '2+ Weeks Before',        sub: 'Advance notice' },
                    { key: 'oneday',    icon: 'clock',          label: '24 hrs - 2 Weeks',       sub: 'Short notice' },
                    { key: 'atairport', icon: 'alertTriangle',  label: 'At Airport / Under 24hrs', sub: 'Last-minute' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`cancel-notice-btn ${cancelNotice === opt.key ? 'active' : ''}`}
                      onClick={() => { setCancelNotice(opt.key); setCancelChoice(null); }}
                    >
                      <Icon name={opt.icon} size={16} />
                      <span className="cn-label">{opt.label}</span>
                      <span className="cn-sub">{opt.sub}</span>
                    </button>
                  ))}
                </div>

                {cancelInfo && (
                  <div className="cancel-rights-card glass-panel animate-fade-in mt-4">
                    <div className="cancel-rights-header">
                      <h4>{cancelInfo.title}</h4>
                      <span className="entitlement-badge">{cancelInfo.badge}</span>
                    </div>
                    <ul className="entitlement-list mt-3">
                      {cancelInfo.entitlements.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                    {cancelInfo.extra && (
                      <div className="cancel-extra-highlight mt-3">
                        <Icon name="dollarSign" size={15} />
                        <span>{cancelInfo.extra}</span>
                      </div>
                    )}
                    <div className="dgca-note mt-3">
                      <Icon name="info" size={13} />
                      <span>As per DGCA Passenger Charter Rights — Civil Aviation Requirements</span>
                    </div>

                    <h3 className="scenario-section-heading mt-4">What do you want to do?</h3>
                    <div className="cancel-action-row mt-3">
                      <button type="button" className={`btn btn-lg ${cancelChoice === 'refund' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setCancelChoice('refund')}>
                        <Icon name="dollarSign" size={16} /> Claim Full Refund
                      </button>
                      <button type="button" className={`btn btn-lg ${cancelChoice === 'rebook' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setCancelChoice('rebook')}>
                        <Icon name="shuffle" size={16} /> Rebook Alternative
                      </button>
                    </div>

                    {cancelChoice === 'refund' && (
                      <div className="action-result-box glass-panel green animate-fade-in mt-3">
                        <div className="result-box-tag green"><Icon name="checkCircle2" size={14} /> Refund Process</div>
                        <ul className="entitlement-list mt-2">
                          <li>Visit the airline counter or go to the airline official app or website.</li>
                          <li>Select your booking and request Cancel and Refund.</li>
                          <li>Refund must be credited within <strong>7 working days</strong> under DGCA rules.</li>
                          <li>If refund is delayed, file a complaint at <strong>airsewa.gov.in</strong> — the DGCA passenger grievance portal.</li>
                        </ul>
                      </div>
                    )}
                    {cancelChoice === 'rebook' && (
                      <div className="action-result-box glass-panel animate-fade-in mt-3">
                        <div className="result-box-tag blue"><Icon name="shuffle" size={14} /> Next Available Flights</div>
                        <div className="rebook-list mt-2">
                          {[earliestAlternative, cheapestAlternative]
                            .filter(Boolean)
                            .filter((f, i, arr) => arr.findIndex((x) => x?.id === f?.id) === i)
                            .map((f) => (
                              <div key={f.id} className="rebook-alt-row">
                                <div className="rebook-alt-info">
                                  <strong>{f.airline}</strong>
                                  <span className="rebook-alt-num"> ({f.flightNumber})</span>
                                  <span className="rebook-alt-time"> {f.departureTime} to {f.arrivalTime}</span>
                                </div>
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(`/flights/${f.id}`)}>
                                  Rebook
                                </button>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── SCENARIO D: Baggage Lost / Damaged (NEW) ── */}
          {activeScenario === 'D' && (
            <div className="scenario-card glass-panel animate-fade-in">
              <div className="scenario-alert-header amber">
                <div className="alert-icon-wrap"><Icon name="luggage" size={28} /></div>
                <div>
                  <h2 className="alert-headline">Baggage Issue at Destination</h2>
                  <p className="alert-subline">
                    Bag not arrived on belt or arrived damaged? Follow these exact steps to protect your claim under DGCA rules.
                  </p>
                </div>
              </div>

              <div className="scenario-body mt-4">
                <div className="baggage-subtabs">
                  <button type="button" className={`baggage-subtab ${baggageTab === 'lost' ? 'active' : ''}`} onClick={() => { setBaggageTab('lost'); setExpandedStep(0); }}>
                    <Icon name="search" size={15} /> Bag Not Arrived / Lost
                  </button>
                  <button type="button" className={`baggage-subtab ${baggageTab === 'damaged' ? 'active' : ''}`} onClick={() => { setBaggageTab('damaged'); setExpandedStep(0); }}>
                    <Icon name="alertTriangle" size={15} /> Bag Arrived Damaged
                  </button>
                </div>

                <div className="dgca-rule-strip mt-3">
                  <Icon name="shieldCheck" size={15} />
                  {baggageTab === 'lost' ? (
                    <span><strong>DGCA Rule:</strong> Report BEFORE exiting arrival hall. Compensation: Rs.350/kg if bag permanently lost (after 21 days).</span>
                  ) : (
                    <span><strong>DGCA Rule:</strong> File damage claim within <strong>7 days</strong> of travel date. Compensation equals repair or replacement cost.</span>
                  )}
                </div>

                <div className="bag-steps-list mt-3 animate-fade-in">
                  {(baggageTab === 'lost' ? LOST_BAG_STEPS : DAMAGED_BAG_STEPS).map((s, i) => (
                    <div
                      key={`${baggageTab}-${i}`}
                      className={`bag-step-card glass-panel ${expandedStep === i ? 'active-step' : ''}`}
                      onClick={() => setExpandedStep(expandedStep === i ? -1 : i)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setExpandedStep(expandedStep === i ? -1 : i)}
                    >
                      <div className="bag-step-left">
                        <div className="bag-step-num">{i + 1}</div>
                        <div className="bag-step-icon-wrap"><Icon name={s.icon} size={16} /></div>
                        <div className="bag-step-title">{s.title}</div>
                      </div>
                      <div className="bag-step-chevron">
                        <Icon
                          name="chevronDown"
                          size={15}
                          style={{ transform: expandedStep === i ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
                        />
                      </div>
                      {expandedStep === i && (
                        <div className="bag-step-detail animate-fade-in">{s.detail}</div>
                      )}
                    </div>
                  ))}
                </div>

                {/* DGCA Rights Box */}
                <div className="dgca-rights-box glass-panel mt-4">
                  <h4 className="rights-box-title">
                    <Icon name="shieldCheck" size={17} /> Your DGCA Baggage Rights
                  </h4>
                  <div className="rights-grid mt-3">
                    {[
                      { label: 'Lost bag compensation',  val: 'Rs.350 / kg' },
                      { label: 'Report deadline',        val: 'Before exiting hall' },
                      { label: 'Home delivery',          val: 'FREE by airline' },
                      { label: 'Declared lost after',    val: '21 days' },
                      { label: 'Damage claim window',    val: '7 days' },
                      { label: 'Damage compensation',    val: 'Repair / Replace cost' },
                    ].map((r) => (
                      <div key={r.label} className="right-item">
                        <span className="right-label">{r.label}</span>
                        <span className="right-val">{r.val}</span>
                      </div>
                    ))}
                  </div>
                  <div className="helpline-strip mt-4">
                    <div className="helpline-label"><Icon name="phone" size={13} /> Airline Baggage Helplines:</div>
                    <div className="helpline-pills">
                      {AIRLINE_HELPLINES.map((a) => (
                        <span key={a.name} className="helpline-pill"><strong>{a.name}:</strong> {a.number}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default ChaosPage;
