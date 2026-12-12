// Deterministic First-Trip Assistant fallbacks (offline / no-API-key mode).
// The keyword routing and every string are identical to the original app.

export function getFallbackFirstTripAnswer(question, flight) {
  const q = (question || '').toLowerCase();

  if (q.includes('when') || q.includes('early') || q.includes('reach') || q.includes('time')) {
    return {
      directAnswer: `For your domestic flight${flight ? ` from ${flight.fromCity}` : ''}, you should reach the airport exactly 2 to 2.5 hours before departure time.`,
      steps: [
        'Check your terminal number on your FlyEasy booking confirmation before booking your cab.',
        'Aim to reach the departure entry gate at least 2 hours before your scheduled departure.',
        'Airport departure entry requires your Government Photo ID (Aadhaar/Passport/Voter ID) and flight ticket/e-pass on your phone.',
        'Check-in baggage counters strictly close 60 minutes before departure, and boarding gates close 25 minutes before departure.',
      ],
      proTips: [
        'Complete Web Check-in online 24 hours prior to save 30-40 minutes of queue time at the terminal!',
      ],
      disclaimer:
        'Official Notice: Airline and airport regulations may vary. Please always follow the official announcements and instructions given by airline and airport staff.',
    };
  }

  if (
    q.includes('baggage') ||
    q.includes('luggage') ||
    q.includes('carry') ||
    q.includes('weight') ||
    q.includes('limit') ||
    q.includes('exceed')
  ) {
    return {
      directAnswer:
        'Your ticket allows 1 Cabin Bag (max 7 kg) plus 1 Check-in Bag (max 15 kg for standard domestic economy).',
      steps: [
        'Cabin Bag (7 kg): Carry small trolley/backpack with laptop, phone, power banks, medicines, and valuables. Prohibited items: scissors, knives, lighters, liquids over 100ml.',
        'Check-in Bag (15 kg): Dropped at airline counter. Never put power banks, loose lithium batteries, or e-cigarettes inside check-in luggage (they must be in cabin baggage).',
        'If baggage exceeds the 15 kg limit: Airlines charge an excess baggage fee (typically ₹500–₹850 per extra kg/slab). You can pre-book extra baggage on FlyEasy to save up to 40%.',
      ],
      proTips: [
        'Keep your laptop and chargers in an easy-to-reach pocket since you must place them in separate security trays during CISF screening.',
      ],
      disclaimer:
        'Official Notice: Airline baggage rules are strictly enforced at airport scales. Follow airline baggage limits to avoid last-minute repacking.',
    };
  }

  return {
    directAnswer:
      'Flying for the first time is exciting and very straightforward once you know the step-by-step sequence!',
    steps: [
      'Terminal Entry: Show security guard your digital ticket and Government ID.',
      'Airline Counter: Drop your heavy suitcase and collect your printed boarding pass.',
      'Security Check: Put phone, wallet, watch, and laptop in separate plastic trays. Walk through metal detector.',
      'Find Your Gate: Look at the large TV departure screens (FIDS) to confirm your Gate number.',
      'Boarding: Sit near your gate. When your flight is called, show your boarding pass and walk down the aerobridge to your seat!',
    ],
    proTips: [
      'Don\'t hesitate to ask any uniformed airline staff or CISF security officer if you are unsure where to go—they are there to guide you.',
    ],
    disclaimer:
      'Official Notice: Airport procedures follow national civil aviation security protocols. Always pay attention to gate change announcements.',
  };
}
