// Gemini AI Service Abstraction for FlyEasy
// All generative and reasoning operations route through here to the secure backend proxy

export async function checkGeminiStatus() {
  try {
    const res = await fetch('/api/gemini/status');
    if (!res.ok) return { available: false, hasKey: false };
    return await res.json();
  } catch {
    return { available: false, hasKey: false };
  }
}

/**
 * Clean and parse JSON from LLM responses (stripping markdown fences)
 */
function cleanAndParseJSON(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from AI');
  }

  // Remove markdown code blocks if present
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n?/, '').replace(/```\s*$/, '').trim();
  }

  // Find start of JSON object or array
  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  
  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    const lastBrace = cleaned.lastIndexOf('}');
    if (lastBrace !== -1) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }
  } else if (firstBracket !== -1) {
    const lastBracket = cleaned.lastIndexOf(']');
    if (lastBracket !== -1) {
      cleaned = cleaned.substring(firstBracket, lastBracket + 1);
    }
  }

  return JSON.parse(cleaned);
}

/**
 * Feature 1: Surprise Me Generator
 */
export async function generateSurpriseTrip(preferences) {
  const prompt = `
You are the travel brain of FlyEasy Airlines.
Generate an extraordinary personalized surprise holiday for a traveler based on their detailed inputs below:

User Inputs:
- Desired Experience: ${(preferences.experiences || []).join(', ') || 'Scenic & Adventure'}
- Starting From: ${preferences.origin || 'Delhi (DEL)'}
- Total Budget: ${preferences.budget || '₹20,000 – ₹40,000'} (${preferences.budgetScope || 'Per person'})
- Duration: ${preferences.duration || '5–7 days'}
- Travel Timing: ${preferences.datesType === 'flexible' ? `Flexible (${preferences.flexibility || '±3 days'})` : (preferences.specificDate || 'Next month')}
- Companions: ${preferences.companions || 'Friends'}
- Preferred Weather: ${preferences.weather || 'Pleasant'}
- Crowd Level: ${preferences.crowd || 'Hidden Gem'} (${preferences.crowd === 'Hidden Gem' ? 'Prefers peace and untouched nature' : preferences.crowd === 'Balanced' ? 'Balanced vibe, not overcrowded' : 'Vibrant and energetic'})
- Money vs Time Priority: ${preferences.moneyVsTime || 50}% Save Money, ${100 - (preferences.moneyVsTime || 50)}% Save Time
- Flight Stops: ${preferences.stopsPreference || 'One stop okay'}
- Accommodation Style: ${preferences.accommodation || 'Comfortable hotel'}
- Top 3 Activities: ${(preferences.activities || []).join(', ') || 'Local food, hiking, sightseeing'}
- Unforgettable Factor: ${preferences.unforgettable || 'Adventure'}

Return ONLY a valid, parseable JSON object with this exact structure:
{
  "destination": "Destination Name, State/Country",
  "tagline": "Captivating 1-line hook",
  "nearestAirport": "Nearest Airport Name (CODE)",
  "flightRouteSuggestion": "Suggested flight option from origin",
  "reason": [
    "Matches your preference for...",
    "Fits your X-day duration...",
    "Stays well within budget...",
    "Matches low crowd preference...",
    "Ideal weather conditions..."
  ],
  "recommendedDates": {
    "start": "e.g. 12 Oct",
    "end": "e.g. 17 Oct"
  },
  "estimatedCosts": {
    "travel": 5500,
    "accommodation": 6000,
    "food": 3500,
    "activities": 2500,
    "total": 17500
  },
  "itinerary": [
    {
      "day": 1,
      "title": "Arrival + local exploration",
      "activities": ["Activity 1", "Activity 2"]
    },
    {
      "day": 2,
      "title": "Scenic Discovery",
      "activities": ["Activity 1", "Activity 2"]
    }
  ],
  "whyThisTrip": "A punchy 2-sentence explanation of why these specific dates, weather, and crowd levels make this the ultimate surprise choice."
}
`;

  try {
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        systemInstruction: 'You are an elite travel concierge. Always output strictly valid JSON with no conversational text or wrapping besides valid JSON.',
      })
    });

    const data = await res.json();
    if (data.success && data.text) {
      const parsed = cleanAndParseJSON(data.text);
      return {
        data: parsed,
        isFallback: false,
      };
    }
  } catch (err) {
    console.warn('[GeminiService] AI generation failed, using intelligent fallback:', err);
  }

  // Deterministic Fallback Generator
  return {
    data: getFallbackSurpriseTrip(preferences),
    isFallback: true,
  };
}

/**
 * Feature 2: Make Me a Holiday Generator
 */
export async function generateHolidayItinerary(bookingDetails, preferences) {
  const destination = bookingDetails.toCity || bookingDetails.to || 'Goa';
  const origin = bookingDetails.fromCity || bookingDetails.from || 'Delhi';
  const departDate = bookingDetails.date || 'Upcoming';
  const tripTypes = preferences?.tripTypes || ['beach', 'relaxation'];
  const flightPrefs = preferences?.flightPreferences || ['comfort'];

  const prompt = `
Generate a personalized, day-by-day vacation holiday itinerary for a traveler with a booked flight on FlyEasy.

Trip Context:
- Origin: ${origin}
- Destination: ${destination}
- Confirmed Flight: ${bookingDetails.airline || 'FlyEasy'} ${bookingDetails.flightNumber || ''} (${bookingDetails.departureTime || 'Morning'})
- Travel Date: ${departDate}
- User Travel Preferences: ${tripTypes.join(', ')}
- Priority Style: ${flightPrefs.join(', ')}

Return ONLY valid JSON with this structure:
{
  "destination": "${destination}",
  "tripTitle": "Catchy vacation title",
  "dates": "${departDate} — 4 Days / 3 Nights",
  "whyFitsYou": "Personalized note explaining how this itinerary aligns with their ${tripTypes.join(', ')} preferences.",
  "itinerary": [
    {
      "day": 1,
      "title": "Arrival & Sunset Welcome",
      "highlights": [
        "Touch down at airport and transfer to hotel",
        "Leisurely afternoon exploring nearby cafes and local culture",
        "Scenic sunset viewpoints and evening dinner"
      ]
    },
    {
      "day": 2,
      "title": "Adventure & Sightseeing",
      "highlights": [
        "Morning visit to historic and cultural landmark",
        "Authentic regional dining experience",
        "Relaxing afternoon activity matching traveler style"
      ]
    },
    {
      "day": 3,
      "title": "Hidden Gems & Local Secrets",
      "highlights": [
        "Off-the-beaten-path viewpoints with low crowd",
        "Artisan shopping and local street food trail",
        "Celebratory evening dinner under the stars"
      ]
    },
    {
      "day": 4,
      "title": "Souvenirs & Smooth Departure",
      "highlights": [
        "Morning leisurely breakfast and packing",
        "Last-minute souvenir hunting and coastal/mountain stroll",
        "Comfortable airport transfer for return flight"
      ]
    }
  ],
  "estimatedExpenses": {
    "stay": 7500,
    "food": 4500,
    "activities": 3000,
    "localTransport": 2000,
    "total": 17000
  },
  "packingTips": [
    "Light breathable clothing and comfortable walking shoes",
    "Universal power bank and camera gear",
    "Valid government photo ID and booking printouts"
  ],
  "localDining": [
    "Try traditional authentic delicacies at heritage eateries",
    "Sample freshly brewed local beverages and treats"
  ]
}
`;

  try {
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        systemInstruction: 'You are an expert holiday curator. Output strictly valid JSON without extra text.',
      })
    });

    const data = await res.json();
    if (data.success && data.text) {
      const parsed = cleanAndParseJSON(data.text);
      return {
        data: parsed,
        isFallback: false,
      };
    }
  } catch (err) {
    console.warn('[GeminiService] Holiday AI generation failed, using fallback:', err);
  }

  return {
    data: getFallbackHolidayItinerary(bookingDetails, preferences),
    isFallback: true,
  };
}

/**
 * Feature 3: First Trip Assistant
 */
export async function askFirstTripAssistant(userQuestion, flightContext = null) {
  const flightInfo = flightContext ? `
Flight Context:
- Airline: ${flightContext.airline || 'FlyEasy'}
- Flight: ${flightContext.flightNumber || 'FE-101'}
- Departure: ${flightContext.fromCity} (${flightContext.from}) at ${flightContext.departureTime || 'N/A'}
- Arrival: ${flightContext.toCity} (${flightContext.to}) at ${flightContext.arrivalTime || 'N/A'}
- Cabin Baggage: ${flightContext.cabinBaggage || '7 kg'}
- Check-in Baggage: ${flightContext.checkInBaggage || '15 kg'}
- Gate: ${flightContext.gate || 'Check departure screens on arrival'}
` : 'General domestic flight within India.';

  const prompt = `
You are the friendly, reassuring First-Time Flyer Assistant for FlyEasy Airlines.
A first-time flyer is asking you for help. Answer in simple, comforting, practical bullet points.
${flightInfo}

User's Question: "${userQuestion}"

Instructions:
1. Explain in clear, jargon-free English.
2. If flight details are available, use them to provide concrete timings and baggage guidance.
3. Be supportive and friendly to alleviate flight anxiety.
4. Always end with a short, prominent disclaimer that airport and airline rules can vary, and they should follow official airport and airline staff instructions.

Return ONLY valid JSON with this format:
{
  "directAnswer": "Brief reassuring 1-2 sentence direct answer",
  "steps": [
    "Step 1...",
    "Step 2...",
    "Step 3..."
  ],
  "proTips": [
    "Helpful insider tip for airport navigation"
  ],
  "disclaimer": "Official Notice: Airline and airport regulations may vary. Please always follow the official announcements and instructions given by airline and security staff at the airport."
}
`;

  try {
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        systemInstruction: 'You are a warm, reassuring airport guide. Output strictly valid JSON.',
      })
    });

    const data = await res.json();
    if (data.success && data.text) {
      const parsed = cleanAndParseJSON(data.text);
      return {
        data: parsed,
        isFallback: false,
      };
    }
  } catch (err) {
    console.warn('[GeminiService] First Trip AI failed, using fallback:', err);
  }

  return {
    data: getFallbackFirstTripAnswer(userQuestion, flightContext),
    isFallback: true,
  };
}

/**
 * Feature 4: Chaos Mode AI Advice
 */
export async function getChaosDisruptionAdvice(scenarioType, details) {
  const prompt = `
You are FlyEasy's Crisis & Disruption Resolution Advisor.
Explain the options and provide calming, practical next steps for the following travel disruption:

Scenario: ${scenarioType}
Details: ${JSON.stringify(details)}

Give a structured explanation with:
1. "situation": Brief clear explanation of what happened.
2. "actionableAdvice": 3-4 bullet steps the passenger should take immediately.
3. "rightsAndCompensation": What the passenger is entitled to (e.g. DGCA passenger charter guidelines in India).

Return strictly valid JSON:
{
  "situation": "...",
  "actionableAdvice": ["Step 1", "Step 2", "Step 3"],
  "rightsAndCompensation": "..."
}
`;

  try {
    const res = await fetch('/api/gemini/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });
    const data = await res.json();
    if (data.success && data.text) {
      return {
        data: cleanAndParseJSON(data.text),
        isFallback: false,
      };
    }
  } catch (err) {
    console.warn('[GeminiService] Chaos AI failed, using fallback:', err);
  }

  return {
    data: getFallbackChaosAdvice(scenarioType, details),
    isFallback: true,
  };
}

/* ==========================================================================
   FALLBACK DATA GENERATORS (Reliable, high-quality, strictly matching Doc1)
========================================================================== */

function getFallbackSurpriseTrip(prefs) {
  const isMountains = (prefs.experiences || []).some((e) => e.toLowerCase().includes('mountain') || e.toLowerCase().includes('adventure'));

  if (isMountains) {
    return {
      destination: "Tirthan Valley, Himachal Pradesh",
      tagline: "The untouched Himalayan sanctuary where pine rivers meet alpine serenity",
      nearestAirport: "Kullu-Manali Airport (KUU) / Chandigarh (IXC)",
      flightRouteSuggestion: `Fly from ${prefs.origin || 'Chandigarh'} to Chandigarh/Bhuntar followed by scenic riverside cab`,
      reason: [
        "✓ Matches your mountain & adventure preference perfectly",
        "✓ Ideal duration for a 5-day rejuvenating getaway",
        "✓ Well within your selected budget range",
        "✓ Off-the-beaten-path with tranquil, low crowd levels",
        "✓ Pristine pine forest hiking trails & Great Himalayan National Park access",
        "✓ Crisp, cold mountain weather during your flexible window"
      ],
      recommendedDates: {
        start: "12 Oct",
        end: "17 Oct"
      },
      estimatedCosts: {
        travel: 5200,
        accommodation: 5800,
        food: 3200,
        activities: 2300,
        total: 16500
      },
      itinerary: [
        {
          day: 1,
          title: "Arrival & Riverbank Check-in",
          activities: [
            "Scenic drive along the gushing Tirthan river",
            "Check-in to a traditional wooden riverside eco-cottage",
            "Evening riverside bonfire and organic Himachali trout or vegetarian dinner"
          ]
        },
        {
          day: 2,
          title: "Great Himalayan National Park Gateway Trek",
          activities: [
            "Guided scenic morning walk towards the GHNP eco-zone gate",
            "Packed picnic by the crystal clear mountain stream",
            "Visit picturesque traditional stone-and-wood villages of Gushaini"
          ]
        },
        {
          day: 3,
          title: "Secret Waterfalls & Jalori Pass Viewpoint",
          activities: [
            "Short hike to the hidden Chhoie waterfall for serene photography",
            "Drive to Jalori Pass (10,800 ft) for 360-degree Himalayan snow peak panoramas",
            "Trek to the pristine waters of Serolsar Lake nestled in oak forests"
          ]
        },
        {
          day: 4,
          title: "Local Culture & Riverside Angling / Meditation",
          activities: [
            "Visit the 1500-year-old Chehni Kothi fortified tower temple",
            "Learn traditional Himachali weaving and local culinary secrets",
            "Peaceful afternoon relaxation by the riverside"
          ]
        },
        {
          day: 5,
          title: "Farewell to the Valley",
          activities: [
            "Sunrise mountain tea overlooking apple orchards",
            "Pick up local honey and dried forest herbs",
            "Smooth scenic transfer back for departure flight"
          ]
        }
      ],
      whyThisTrip: "We chose these dates because they offer a better combination of price, crisp mountain weather, and lower expected crowd levels based on available travel data."
    };
  }

  // Default Coastal / Beach Fallback
  return {
    destination: "Gokarna, Karnataka",
    tagline: "Sacred cliffs, pristine crescent shores, and tranquil Arabian sunsets",
    nearestAirport: "Goa Dabolim (GOI) / Hubli (HBX)",
    flightRouteSuggestion: `Fly to Goa (GOI) followed by scenic 2-hour coastal train/cab to Gokarna`,
    reason: [
      "✓ Matches your relaxation and coastal beach preference",
      "✓ Perfect pacing for a 4-to-5 day escape",
      "✓ Far more peaceful and less crowded than mainstream party beaches",
      "✓ Exceptional value for money with budget-friendly beachfront stays",
      "✓ Scenic cliffside trekking linking 5 secluded beaches",
      "✓ Pleasant coastal breeze and golden sunsets"
    ],
    recommendedDates: {
      start: "18 Nov",
      end: "22 Nov"
    },
    estimatedCosts: {
      travel: 4800,
      accommodation: 4500,
      food: 3000,
      activities: 1800,
      total: 14100
    },
    itinerary: [
      {
        day: 1,
        title: "Arrival & Kudle Beach Welcome",
        activities: [
          "Arrive and settle into beachside stone-cottage",
          "Relaxed barefoot stroll on Kudle Beach with fresh coconut water",
          "Sunset dinner at a cliffside shack with acoustic ocean waves"
        ]
      },
      {
        day: 2,
        title: "The Iconic 5-Beach Cliff Trek",
        activities: [
          "Scenic morning hike from Belekan beach to Half Moon beach and Paradise beach",
          "Swim in gentle crystal-clear coves accessible only on foot",
          "Boat ride back to Om Beach for evening chai"
        ]
      },
      {
        day: 3,
        title: "Mirjan Fort & Coastal Cuisine",
        activities: [
          "Morning exploration of the moss-covered 16th century Mirjan Fort",
          "Authentic South Indian coastal thali dining",
          "Peaceful yoga and sunset meditation overlooking the Arabian sea"
        ]
      },
      {
        day: 4,
        title: "Local Bazaars & Departure",
        activities: [
          "Morning stroll through ancient temple street bazaars for spices and brass handicrafts",
          "Final seaside brunch",
          "Comfortable transfer back to airport"
        ]
      }
    ],
    whyThisTrip: "We chose this destination because it gives you the beauty of the sea without the high noise and crowds of regular tourist hubs, maximizing relaxation and value."
  };
}

function getFallbackHolidayItinerary(booking, _prefs) {
  const dest = booking.toCity || 'Goa';
  return {
    destination: dest,
    tripTitle: `Unforgettable ${dest} Holiday`,
    dates: `${booking.date || 'Upcoming'} • 4 Days / 3 Nights`,
    whyFitsYou: `Tailored for your travel style with a balanced mix of iconic landmarks, relaxing downtime, and authentic local dining.`,
    itinerary: [
      {
        day: 1,
        title: "Smooth Touchdown & First Impressions",
        highlights: [
          `Arrive on ${booking.airline || 'FlyEasy'} flight ${booking.flightNumber || ''} at ${booking.arrivalTime || 'noon'}`,
          "Fast-track airport exit and scenic transfer to hotel",
          "Leisurely afternoon orientation walk and welcome refreshments",
          "Dinner featuring signature regional dishes at a curated local restaurant"
        ]
      },
      {
        day: 2,
        title: "Signature Sights & Hidden Corners",
        highlights: [
          "Morning guided walking tour through historic quarters and architectural gems",
          "Artisan cafe lunch away from the heavy tourist crowds",
          "Scenic viewpoint photography session during golden hour",
          "Evening cultural performance or relaxing riverside/beachside stroll"
        ]
      },
      {
        day: 3,
        title: "Local Flavors & Leisurely Adventure",
        highlights: [
          "Explore vibrant local markets for indigenous handicrafts, spices, and souvenirs",
          "Authentic culinary cooking demonstration or food tasting trail",
          "Open afternoon for personal shopping, spa, or private leisure",
          "Special multi-course farewell dinner celebration"
        ]
      },
      {
        day: 4,
        title: "Morning Sun & Departure Home",
        highlights: [
          "Leisurely breakfast with scenic terrace views",
          "Smooth hotel check-out and last-minute packing",
          "Complimentary airport transfer with recommended 2-hour domestic buffer",
          "Effortless boarding and journey back home"
        ]
      }
    ],
    estimatedExpenses: {
      stay: 7500,
      food: 4200,
      activities: 3100,
      localTransport: 1800,
      total: 16600
    },
    packingTips: [
      "Light comfortable walking shoes and cotton clothing",
      "Valid Government Photo ID and digital boarding pass",
      "Sun protection (sunscreen, shades) and portable charger"
    ],
    localDining: [
      `Taste the authentic traditional specialties celebrated across ${dest}`,
      "Visit historic heritage cafes known for warm hospitality"
    ]
  };
}

function getFallbackFirstTripAnswer(question, flight) {
  const q = (question || '').toLowerCase();
  
  if (q.includes('when') || q.includes('early') || q.includes('reach') || q.includes('time')) {
    return {
      directAnswer: `For your domestic flight${flight ? ` from ${flight.fromCity}` : ''}, you should reach the airport exactly 2 to 2.5 hours before departure time.`,
      steps: [
        "Check your terminal number on your FlyEasy booking confirmation before booking your cab.",
        "Aim to reach the departure entry gate at least 2 hours before your scheduled departure.",
        "Airport departure entry requires your Government Photo ID (Aadhaar/Passport/Voter ID) and flight ticket/e-pass on your phone.",
        "Check-in baggage counters strictly close 60 minutes before departure, and boarding gates close 25 minutes before departure."
      ],
      proTips: [
        "Complete Web Check-in online 24 hours prior to save 30-40 minutes of queue time at the terminal!"
      ],
      disclaimer: "Official Notice: Airline and airport regulations may vary. Please always follow the official announcements and instructions given by airline and airport staff."
    };
  }

  if (q.includes('baggage') || q.includes('luggage') || q.includes('carry') || q.includes('weight') || q.includes('limit') || q.includes('exceed')) {
    return {
      directAnswer: `Your ticket allows 1 Cabin Bag (max 7 kg) plus 1 Check-in Bag (max 15 kg for standard domestic economy).`,
      steps: [
        "Cabin Bag (7 kg): Carry small trolley/backpack with laptop, phone, power banks, medicines, and valuables. Prohibited items: scissors, knives, lighters, liquids over 100ml.",
        "Check-in Bag (15 kg): Dropped at airline counter. Never put power banks, loose lithium batteries, or e-cigarettes inside check-in luggage (they must be in cabin baggage).",
        "If baggage exceeds the 15 kg limit: Airlines charge an excess baggage fee (typically ₹500–₹850 per extra kg/slab). You can pre-book extra baggage on FlyEasy to save up to 40%."
      ],
      proTips: [
        "Keep your laptop and chargers in an easy-to-reach pocket since you must place them in separate security trays during CISF screening."
      ],
      disclaimer: "Official Notice: Airline baggage rules are strictly enforced at airport scales. Follow airline baggage limits to avoid last-minute repacking."
    };
  }

  // General First Trip Advice
  return {
    directAnswer: "Flying for the first time is exciting and very straightforward once you know the step-by-step sequence!",
    steps: [
      "Terminal Entry: Show security guard your digital ticket and Government ID.",
      "Airline Counter: Drop your heavy suitcase and collect your printed boarding pass.",
      "Security Check: Put phone, wallet, watch, and laptop in separate plastic trays. Walk through metal detector.",
      "Find Your Gate: Look at the large TV departure screens (FIDS) to confirm your Gate number.",
      "Boarding: Sit near your gate. When your flight is called, show your boarding pass and walk down the aerobridge to your seat!"
    ],
    proTips: [
      "Don't hesitate to ask any uniformed airline staff or CISF security officer if you are unsure where to go—they are there to guide you."
    ],
    disclaimer: "Official Notice: Airport procedures follow national civil aviation security protocols. Always pay attention to gate change announcements."
  };
}

function getFallbackChaosAdvice(scenarioType, _details) {
  if (scenarioType === 'missed_flight') {
    return {
      situation: "You missed your scheduled flight departure.",
      actionableAdvice: [
        "Immediately locate the airline's customer service counter inside the terminal.",
        "Request 'Flat Tire' or 'Gate No-Show' standby assistance—most airlines offer rebooking on the next available flight for a nominal fee rather than buying a full new ticket.",
        "Check the available alternatives listed below to pick the earliest or cheapest next flight in the next 24 hours.",
        "If you had already checked baggage, inform the airline counter so they can retrieve or transfer your luggage."
      ],
      rightsAndCompensation: "Under DGCA regulations, missing a flight due to personal delay does not warrant full refund, but taxes and fuel surcharges are refundable, and rebooking fee waivers are at airline discretion."
    };
  }

  if (scenarioType === 'delayed_flight') {
    return {
      situation: "Your flight has been delayed by 45 minutes due to air traffic / operational reasons.",
      actionableAdvice: [
        "If 45 minutes is manageable, keeping your current flight is usually best as your baggage is already routed.",
        "Take advantage of terminal cafes, seating with charging ports, or complimentary airport lounge access.",
        "If you have a tight connecting flight, alert the gate agent immediately so they can arrange priority transit."
      ],
      rightsAndCompensation: "For delays under 2 hours, airlines are not legally required to provide meals, but will announce updated boarding times at 15-minute intervals."
    };
  }

  return {
    situation: "Your flight schedule or seat assignment has encountered an operational adjustment.",
    actionableAdvice: [
      "Review the automated alternatives on FlyEasy.",
      "Select an alternative seat or alternative departure flight with 1 click.",
      "Save your updated digital boarding pass immediately."
    ],
    rightsAndCompensation: "Airlines must provide alternative seating in the same or higher class at zero extra charge when operational aircraft changes occur."
  };
}
