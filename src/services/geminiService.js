// Gemini AI service abstraction for FlyEasy.
//
// Every generative operation goes through the same-origin proxy (never the
// provider directly, and never with a key in the browser). Each call returns the
// stable contract `{ data, isFallback }` and falls back to deterministic
// content on any failure: missing key, transport error, timeout, malformed
// response, or a payload that fails runtime validation.

import { getAiStatus, requestGeneratedText, requestGeneratedResult, getStoredClientKey, setStoredClientKey } from './ai/geminiClient.js';

export { getStoredClientKey, setStoredClientKey };
import { cleanAndParseJSON } from './ai/parseAiJson.js';
import {
  validateSurpriseTrip,
  validateHolidayItinerary,
  validateFirstTripAnswer,
  validateChaosAdvice,
} from './ai/aiSchemas.js';
import { getFallbackHolidayItinerary } from './ai/fallbacks/holidayFallback.js';
import { getFallbackFirstTripAnswer } from './ai/fallbacks/firstTripFallback.js';
import { getFallbackChaosAdvice } from './ai/fallbacks/chaosFallback.js';
import { getFallbackSurpriseTrip } from './ai/fallbacks/surpriseFallback.js';

/** Reports whether live AI is available (never throws). */
export async function checkGeminiStatus() {
  return getAiStatus();
}

/**
 * Runs a generation request and validates the parsed payload.
 * Returns the validated data, or `null` when anything went wrong.
 */
async function generateValidated({ prompt, systemInstruction, validate, signal, generationConfig }) {
  const text = await requestGeneratedText({ prompt, systemInstruction, generationConfig, signal });
  if (!text) return null;
  try {
    return validate(cleanAndParseJSON(text));
  } catch (err) {
    console.warn('[GeminiService] AI response could not be parsed/validated:', err?.message || err);
    return null;
  }
}

/* ==========================================================================
   Feature 1: Surprise Me Generator
   ========================================================================== */

export async function generateSurpriseTrip(preferences, { signal } = {}) {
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
${preferences.excludeDestination ? `- Please suggest an alternative destination DIFFERENT from: ${preferences.excludeDestination}` : ''}

IMPORTANT: All costs you provide are AI-generated estimates only. Do NOT claim any prices are live, verified, or guaranteed.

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
    const aiResult = await requestGeneratedResult({
      prompt,
      systemInstruction:
        'You are an elite travel concierge. Always output strictly valid JSON with no conversational text or wrapping besides valid JSON.',
      signal,
    });

    if (aiResult?.success && aiResult.text) {
      try {
        const validated = validateSurpriseTrip(cleanAndParseJSON(aiResult.text));
        if (validated) {
          return { data: validated, isFallback: false, error: null };
        }
      } catch (parseErr) {
        console.warn('[GeminiService] AI output JSON parse error:', parseErr?.message);
      }
    }

    const apiError = aiResult?.error || null;
    const apiMessage = aiResult?.message || null;
    console.warn('[GeminiService] Live AI call did not return valid trip. Error:', apiError, apiMessage);

    // Return rich dynamic fallback customized to user choices
    return {
      data: getFallbackSurpriseTrip(preferences),
      isFallback: true,
      error: apiError,
      errorMessage: apiMessage,
    };
  } catch (err) {
    console.warn('[GeminiService] AI generation exception, using dynamic fallback:', err?.message || err);
    return {
      data: getFallbackSurpriseTrip(preferences),
      isFallback: true,
      error: 'EXCEPTION',
      errorMessage: err?.message,
    };
  }
}

/* ==========================================================================
   Feature 2: Make Me a Holiday Generator
   ========================================================================== */

export async function generateHolidayItinerary(bookingDetails, preferences, { signal } = {}) {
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
    const data = await generateValidated({
      prompt,
      systemInstruction:
        'You are an expert holiday curator. Output strictly valid JSON without extra text.',
      validate: validateHolidayItinerary,
      signal,
    });
    if (data) {
      return { data, isFallback: false };
    }
  } catch (err) {
    console.warn('[GeminiService] Holiday AI generation failed, using fallback:', err?.message || err);
  }

  return { data: getFallbackHolidayItinerary(bookingDetails), isFallback: true };
}

/* ==========================================================================
   Feature 3: First Trip Assistant
   ========================================================================== */

export async function askFirstTripAssistant(userQuestion, flightContext = null, { signal } = {}) {
  const flightInfo = flightContext
    ? `
Flight Context:
- Airline: ${flightContext.airline || 'FlyEasy'}
- Flight: ${flightContext.flightNumber || 'FE-101'}
- Departure: ${flightContext.fromCity} (${flightContext.from}) at ${flightContext.departureTime || 'N/A'}
- Arrival: ${flightContext.toCity} (${flightContext.to}) at ${flightContext.arrivalTime || 'N/A'}
- Cabin Baggage: ${flightContext.cabinBaggage || '7 kg'}
- Check-in Baggage: ${flightContext.checkInBaggage || '15 kg'}
- Gate: ${flightContext.gate || 'Check departure screens on arrival'}
`
    : 'General domestic flight within India.';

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
    const data = await generateValidated({
      prompt,
      systemInstruction: 'You are a warm, reassuring airport guide. Output strictly valid JSON.',
      validate: validateFirstTripAnswer,
      signal,
    });
    if (data) {
      return { data, isFallback: false };
    }
  } catch (err) {
    console.warn('[GeminiService] First Trip AI failed, using fallback:', err?.message || err);
  }

  return { data: getFallbackFirstTripAnswer(userQuestion, flightContext), isFallback: true };
}

/* ==========================================================================
   Feature 4: Chaos Mode AI Advice
   ========================================================================== */

export async function getChaosDisruptionAdvice(scenarioType, details, { signal } = {}) {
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
    const data = await generateValidated({
      prompt,
      validate: validateChaosAdvice,
      signal,
    });
    if (data) {
      return { data, isFallback: false };
    }
  } catch (err) {
    console.warn('[GeminiService] Chaos AI failed, using fallback:', err?.message || err);
  }

  return { data: getFallbackChaosAdvice(scenarioType), isFallback: true };
}
