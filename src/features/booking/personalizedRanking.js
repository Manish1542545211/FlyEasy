// Personalised flight ranking — a behaviour-preserving port of the original
// `computePersonalizedScores` / `getFilteredAndSortedFlights` logic.
// Weights, normalisation, the 99-point clamp, the single "recommended" flag and
// every reason string must stay byte-identical.

import { toMins } from '../../utils/format.js';

export const DEFAULT_FLIGHT_PREFS = ['lowestPrice', 'fewerLayovers'];

export function computePersonalizedScores(flightsList, userPrefs) {
  if (flightsList.length === 0) return [];

  const prices = flightsList.map((f) => f.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  const durations = flightsList.map((f) => toMins(f.duration));
  const minDuration = Math.min(...durations);
  const maxDuration = Math.max(...durations);

  const flightPrefs = userPrefs?.flightPreferences || DEFAULT_FLIGHT_PREFS;

  let wPrice = 0.25;
  let wDuration = 0.2;
  let wStops = 0.2;
  let wTime = 0.15;
  let wComfort = 0.1;
  let wBaggage = 0.1;

  if (flightPrefs.includes('lowestPrice')) wPrice += 0.2;
  if (flightPrefs.includes('shortestDuration')) wDuration += 0.2;
  if (flightPrefs.includes('fewerLayovers')) wStops += 0.15;
  if (flightPrefs.includes('comfort')) wComfort += 0.15;
  if (flightPrefs.includes('convenientTime')) wTime += 0.15;
  if (flightPrefs.includes('baggageAllowance')) wBaggage += 0.15;

  const totalWeight = wPrice + wDuration + wStops + wTime + wComfort + wBaggage;
  wPrice /= totalWeight;
  wDuration /= totalWeight;
  wStops /= totalWeight;
  wTime /= totalWeight;
  wComfort /= totalWeight;
  wBaggage /= totalWeight;

  const scored = flightsList.map((flight) => {
    const priceScore =
      maxPrice === minPrice
        ? 100
        : Math.round(100 - ((flight.price - minPrice) / (maxPrice - minPrice)) * 40);

    const durMins = toMins(flight.duration);
    const durationScore =
      maxDuration === minDuration
        ? 100
        : Math.round(100 - ((durMins - minDuration) / (maxDuration - minDuration)) * 40);

    const stopScore = flight.stops === 'Non-stop' ? 100 : 65;

    let timeScore = 80;
    if (flight.departureTime.includes('AM') && !flight.departureTime.startsWith('12')) {
      timeScore = 95;
    } else if (
      flight.departureTime.includes('PM') &&
      (flight.departureTime.startsWith('01') ||
        flight.departureTime.startsWith('02') ||
        flight.departureTime.startsWith('03'))
    ) {
      timeScore = 90;
    }

    let comfortScore = 75;
    if (flight.aircraft && (flight.aircraft.includes('787') || flight.aircraft.includes('A321neo'))) comfortScore += 15;
    if (flight.amenities && flight.amenities.includes('Wi-Fi')) comfortScore += 10;

    const baggageScore = 90;

    const totalScore = Math.min(
      99,
      Math.round(
        priceScore * wPrice +
          durationScore * wDuration +
          stopScore * wStops +
          timeScore * wTime +
          comfortScore * wComfort +
          baggageScore * wBaggage
      )
    );

    const reasons = [];
    if (flightPrefs.includes('lowestPrice') && flight.price <= minPrice + 400)
      reasons.push('lowest price');
    if (flightPrefs.includes('fewerLayovers') && flight.stops === 'Non-stop')
      reasons.push('direct flight');
    if (flightPrefs.includes('shortestDuration') && durMins <= minDuration + 20)
      reasons.push('fastest travel time');
    if (flightPrefs.includes('comfort') && comfortScore >= 85) reasons.push('high cabin comfort');

    const matchReason =
      reasons.length > 0
        ? `Recommended because you prioritize ${reasons.join(' and ')}.`
        : `Matches your travel style with ${flight.stops} convenience.`;

    return { ...flight, matchScore: totalScore, matchReason, isRecommended: false };
  });

  if (scored.length > 0) {
    let bestIndex = 0;
    let maxScore = -1;
    scored.forEach((flight, index) => {
      if (flight.matchScore > maxScore) {
        maxScore = flight.matchScore;
        bestIndex = index;
      }
    });
    scored[bestIndex].isRecommended = true;
  }

  return scored;
}

/** Filters by route/stops then applies the personalised scoring and sorting. */
export function filterAndSortFlights({ flights, from, to, filterStops, sortBy, userPrefs }) {
  const rawMatches = flights.filter((flight) => {
    const matchesRoute = flight.from === from && flight.to === to;
    if (!matchesRoute) return false;
    if (filterStops === 'NONSTOP') return flight.stops === 'Non-stop';
    if (filterStops === '1STOP') return flight.stops === '1 Stop';
    return true;
  });

  const scoredFlights = computePersonalizedScores(rawMatches, userPrefs);

  return scoredFlights.sort((a, b) => {
    if (sortBy === 'PERSONALIZED') return b.matchScore - a.matchScore;
    if (sortBy === 'CHEAPEST') return a.price - b.price;
    if (sortBy === 'EXPENSIVE') return b.price - a.price;
    if (sortBy === 'DURATION') return toMins(a.duration) - toMins(b.duration);
    return 0;
  });
}
