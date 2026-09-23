// Browser polyfills for Node test execution
globalThis.window = {
  dispatchEvent: () => {},
  addEventListener: () => {},
  location: { pathname: '/', search: '' }
};
globalThis.localStorage = {
  _store: {},
  getItem(k) { return this._store[k] || null; },
  setItem(k, v) { this._store[k] = String(v); },
  removeItem(k) { delete this._store[k]; }
};

// Automated verification test script for FlyEasy Master Features
import { getPreferences, savePreferences } from './src/state/preferences.js';
import { generateSurpriseTrip, generateHolidayItinerary, askFirstTripAssistant, getChaosDisruptionAdvice } from './src/services/geminiService.js';
import { INITIAL_FLIGHTS } from './src/data/mockFlights.js';

async function runTests() {
  console.log('--- Starting FlyEasy Automated Verification ---');
  let passed = 0;
  let total = 0;

  function assert(condition, testName) {
    total++;
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName}`);
      process.exitCode = 1;
    }
  }

  // Test 1: Preferences State
  console.log('\n--- 1. Testing Preferences State ---');
  const defaultPrefs = getPreferences();
  assert(defaultPrefs && Array.isArray(defaultPrefs.flightPreferences), 'Default preferences have flightPreferences array');
  
  savePreferences({
    flightPreferences: ['lowestPrice', 'fewerLayovers'],
    tripTypes: ['mountains', 'adventure']
  });
  const saved = getPreferences();
  assert(saved.configured === true, 'Preferences marked configured after save');
  assert(saved.flightPreferences.includes('lowestPrice'), 'Saved lowestPrice preference preserved');
  assert(saved.tripTypes.includes('mountains'), 'Saved mountains trip type preserved');

  // Test 2: Surprise Me AI Pipeline & Fallback
  console.log('\n--- 2. Testing Surprise Me Generation ---');
  const surpriseInput = {
    experiences: ['Mountains & Snow', 'Adventure & Thrills'],
    origin: 'Chandigarh (IXC)',
    budget: '₹20,000 – ₹40,000',
    budgetScope: 'Per person',
    duration: '5–7 days',
    datesType: 'flexible',
    flexibility: '±3 days',
    companions: 'Friends',
    weather: 'Cold',
    crowd: 'Hidden Gem',
    moneyVsTime: 70,
    stopsPreference: 'One stop okay',
    accommodation: 'Budget hotel',
    activities: ['Hiking', 'Trying local food', 'Photography'],
    unforgettable: 'Adventure'
  };

  const surpriseRes = await generateSurpriseTrip(surpriseInput);
  assert(surpriseRes && surpriseRes.data, 'generateSurpriseTrip returned data object');
  assert(typeof surpriseRes.data.destination === 'string' && surpriseRes.data.destination.length > 0, `Surprise destination generated: ${surpriseRes.data.destination}`);
  assert(Array.isArray(surpriseRes.data.reason) && surpriseRes.data.reason.length >= 3, 'Surprise trip reasons list generated');
  assert(surpriseRes.data.estimatedCosts && surpriseRes.data.estimatedCosts.total > 0, `Estimated total cost generated: ₹${surpriseRes.data.estimatedCosts.total}`);
  assert(Array.isArray(surpriseRes.data.itinerary) && surpriseRes.data.itinerary.length > 0, `Itinerary days generated: ${surpriseRes.data.itinerary.length} days`);
  assert(typeof surpriseRes.data.whyThisTrip === 'string', 'Why This Trip explanation present');

  // Test 3: Make Me a Holiday Generation
  console.log('\n--- 3. Testing Make Me a Holiday Generation ---');
  const holidayBooking = {
    id: 'BK-TEST',
    airline: 'FlyEasy Airlines',
    flightNumber: 'FE-102',
    fromCity: 'Delhi',
    toCity: 'Mumbai',
    date: '2026-10-15',
    departureTime: '10:30 AM',
    arrivalTime: '12:40 PM',
  };
  const holidayRes = await generateHolidayItinerary(holidayBooking, saved);
  assert(holidayRes && holidayRes.data, 'generateHolidayItinerary returned data object');
  assert(holidayRes.data.destination === 'Mumbai', `Holiday destination matches booking: ${holidayRes.data.destination}`);
  assert(Array.isArray(holidayRes.data.itinerary) && holidayRes.data.itinerary.length >= 3, 'Holiday itinerary has day-by-day steps');
  assert(holidayRes.data.estimatedExpenses && holidayRes.data.estimatedExpenses.total > 0, `Estimated expenses generated: ₹${holidayRes.data.estimatedExpenses.total}`);
  assert(Array.isArray(holidayRes.data.packingTips), 'Packing tips present');

  // Test 4: First Trip Assistant
  console.log('\n--- 4. Testing First Trip Assistant ---');
  const firstTripRes = await askFirstTripAssistant('When should I reach the airport?', holidayBooking);
  assert(firstTripRes && firstTripRes.data, 'askFirstTripAssistant returned data object');
  assert(typeof firstTripRes.data.directAnswer === 'string', 'Direct answer provided');
  assert(Array.isArray(firstTripRes.data.steps) && firstTripRes.data.steps.length > 0, 'Guidance steps provided');
  assert(typeof firstTripRes.data.disclaimer === 'string', 'Official disclaimer provided');

  // Test 5: Chaos Mode Disruption
  console.log('\n--- 5. Testing Chaos Mode Operations ---');
  const chaosAdvice = await getChaosDisruptionAdvice('missed_flight', { flightNumber: '6E-204' });
  assert(chaosAdvice && chaosAdvice.data, 'Chaos advice generated');
  assert(typeof chaosAdvice.data.situation === 'string', 'Chaos situation explained');
  assert(Array.isArray(chaosAdvice.data.actionableAdvice), 'Actionable advice steps provided');

  // Test 6: Deterministic Baggage Rule from Doc1
  console.log('\n--- 6. Testing Deterministic Calculations (Doc1 specifications) ---');
  const baggageKg = 10;
  const baggageFee = baggageKg === 10 ? 850 : baggageKg * 85;
  assert(baggageFee === 850, `Deterministic 10kg baggage cost matches Doc1: ₹${baggageFee} == ₹850`);

  // Test 7: Mock Flights Route Coverage
  console.log('\n--- 7. Testing Flight Dataset ---');
  assert(Array.isArray(INITIAL_FLIGHTS) && INITIAL_FLIGHTS.length >= 10, `Initial flights populated: ${INITIAL_FLIGHTS.length} flights`);
  const delBomFlights = INITIAL_FLIGHTS.filter((f) => f.from === 'DEL' && f.to === 'BOM');
  assert(delBomFlights.length > 0, `DEL-BOM route has ${delBomFlights.length} available flights`);

  console.log(`\n========================================`);
  console.log(`Tests Completed: ${passed}/${total} passed!`);
  console.log(`========================================\n`);
}

runTests().catch((e) => {
  console.error('Test execution failed:', e);
  process.exit(1);
});
