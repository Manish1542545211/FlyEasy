// Runtime validation + normalisation of AI-generated payloads.
//
// Any payload that does not match the expected shape is rejected (returns null)
// so the caller falls back to deterministic content instead of rendering a
// half-formed object. Normalisers only fill safe defaults; they never inject
// markup and they never convert untrusted values into attributes.

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
const isArray = Array.isArray;

function parseCost(val, fallback = 0) {
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? fallback : Math.round(num);
  }
  return fallback;
}

export function validateSurpriseTrip(data) {
  if (!data || typeof data !== 'object') return null;
  const destination = isNonEmptyString(data.destination)
    ? data.destination.trim()
    : isNonEmptyString(data.place)
    ? data.place.trim()
    : null;
  if (!destination) return null;

  // Extract reason list flexibly
  let reasons = [];
  if (isArray(data.reason)) {
    reasons = data.reason.filter(isNonEmptyString);
  } else if (isArray(data.reasons)) {
    reasons = data.reasons.filter(isNonEmptyString);
  } else if (isNonEmptyString(data.reason)) {
    reasons = [data.reason];
  } else if (isNonEmptyString(data.whyThisTrip)) {
    reasons = [data.whyThisTrip];
  }

  // Extract itinerary flexibly
  let rawItinerary = isArray(data.itinerary) ? data.itinerary : [];
  if (rawItinerary.length === 0 && isArray(data.days)) {
    rawItinerary = data.days;
  }

  const itinerary = rawItinerary
    .filter((day) => day && typeof day === 'object')
    .map((day, index) => {
      let activities = [];
      if (isArray(day.activities)) {
        activities = day.activities.filter(isNonEmptyString);
      } else if (isNonEmptyString(day.activity)) {
        activities = [day.activity];
      } else if (isNonEmptyString(day.description)) {
        activities = [day.description];
      }
      return {
        day: Number(day.day) || index + 1,
        title: isNonEmptyString(day.title) ? day.title : `Day ${index + 1}`,
        activities,
      };
    });

  const costs = data.estimatedCosts && typeof data.estimatedCosts === 'object' ? data.estimatedCosts : {};
  const travelCost = parseCost(costs.travel, 6000);
  const stayCost = parseCost(costs.accommodation || costs.stay, 6500);
  const foodCost = parseCost(costs.food, 3500);
  const activityCost = parseCost(costs.activities || costs.activity, 2500);
  const totalCost = parseCost(costs.total, travelCost + stayCost + foodCost + activityCost);

  // Extract dates
  let recommendedDates = { start: 'Flexible', end: 'Flexible' };
  if (data.recommendedDates && typeof data.recommendedDates === 'object') {
    recommendedDates = {
      start: String(data.recommendedDates.start || 'Flexible'),
      end: String(data.recommendedDates.end || 'Flexible'),
    };
  } else if (isNonEmptyString(data.recommendedDates)) {
    const parts = data.recommendedDates.split(/[-–—to]/i).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      recommendedDates = { start: parts[0], end: parts[1] };
    } else {
      recommendedDates = { start: data.recommendedDates, end: 'Flexible' };
    }
  }

  return {
    ...data,
    destination,
    tagline: isNonEmptyString(data.tagline) ? data.tagline : 'An extraordinary destination tailored just for you',
    nearestAirport: isNonEmptyString(data.nearestAirport) ? data.nearestAirport : 'Regional Airport',
    flightRouteSuggestion: isNonEmptyString(data.flightRouteSuggestion)
      ? data.flightRouteSuggestion
      : '',
    reason: reasons.length > 0 ? reasons : ['Matches your preferred vibe and travel desires.'],
    recommendedDates,
    estimatedCosts: {
      travel: travelCost,
      accommodation: stayCost,
      food: foodCost,
      activities: activityCost,
      total: totalCost,
    },
    itinerary: itinerary.length > 0 ? itinerary : [
      { day: 1, title: 'Arrival & Check-in', activities: ['Settle in and explore local surroundings'] }
    ],
    whyThisTrip: isNonEmptyString(data.whyThisTrip) ? data.whyThisTrip : '',
  };
}

export function validateHolidayItinerary(data) {
  if (!data || typeof data !== 'object') return null;
  if (!isNonEmptyString(data.destination)) return null;
  if (!isArray(data.itinerary) || data.itinerary.length === 0) return null;

  const expenses = data.estimatedExpenses && typeof data.estimatedExpenses === 'object'
    ? data.estimatedExpenses
    : {};

  return {
    ...data,
    destination: data.destination.trim(),
    tripTitle: isNonEmptyString(data.tripTitle) ? data.tripTitle : `Holiday in ${data.destination.trim()}`,
    dates: isNonEmptyString(data.dates) ? data.dates : 'Upcoming Vacation',
    whyFitsYou: isNonEmptyString(data.whyFitsYou)
      ? data.whyFitsYou
      : 'Designed to balance relaxation, scenic highlights, and cultural exploration.',
    itinerary: data.itinerary
      .filter((day) => day && typeof day === 'object')
      .map((day, index) => ({
        day: Number(day.day) || index + 1,
        title: isNonEmptyString(day.title) ? day.title : `Day ${index + 1}`,
        highlights: isArray(day.highlights) ? day.highlights.filter(isNonEmptyString) : [],
      })),
    estimatedExpenses: {
      stay: Number(expenses.stay) || 0,
      food: Number(expenses.food) || 0,
      activities: Number(expenses.activities) || 0,
      localTransport: Number(expenses.localTransport) || 0,
      total: Number(expenses.total) || 0,
    },
    packingTips: isArray(data.packingTips) ? data.packingTips.filter(isNonEmptyString) : [],
    localDining: isArray(data.localDining) ? data.localDining.filter(isNonEmptyString) : [],
  };
}

export const OFFICIAL_DISCLAIMER =
  'Official Notice: Always follow official instructions from your airline and airport staff.';

export function validateFirstTripAnswer(data) {
  if (!data || typeof data !== 'object') return null;
  if (!isNonEmptyString(data.directAnswer)) return null;
  if (!isArray(data.steps) || data.steps.length === 0) return null;

  return {
    directAnswer: data.directAnswer.trim(),
    steps: data.steps.filter(isNonEmptyString),
    proTips: isArray(data.proTips) ? data.proTips.filter(isNonEmptyString) : [],
    disclaimer: isNonEmptyString(data.disclaimer) ? data.disclaimer : OFFICIAL_DISCLAIMER,
  };
}

export function validateChaosAdvice(data) {
  if (!data || typeof data !== 'object') return null;
  if (!isNonEmptyString(data.situation)) return null;
  if (!isArray(data.actionableAdvice) || data.actionableAdvice.length === 0) return null;

  return {
    situation: data.situation.trim(),
    actionableAdvice: data.actionableAdvice.filter(isNonEmptyString),
    rightsAndCompensation: isNonEmptyString(data.rightsAndCompensation)
      ? data.rightsAndCompensation
      : '',
  };
}
