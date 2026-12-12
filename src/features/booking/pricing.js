// Cabin pricing + baggage rules shared by the flight-details, seat-selection and
// passenger-details steps. Values match the original implementation exactly.

export function cabinMultiplier(cabinClass) {
  if (cabinClass === 'Business') return 1.8;
  if (cabinClass === 'First') return 2.5;
  return 1;
}

export function pricePerSeat(basePrice, cabinClass) {
  return Math.round(basePrice * cabinMultiplier(cabinClass));
}

export function totalPrice(basePrice, cabinClass, passengers) {
  return pricePerSeat(basePrice, cabinClass) * passengers;
}

/** Baggage allowance table used on the flight-details page. */
export function baggageFor(flight, cabinClass) {
  const baggageInfo = {
    Economy: {
      cabin: flight?.cabinBaggage || '7 kg',
      checkIn: flight?.checkInBaggage || '15 kg',
      fare: 'Standard Economy',
    },
    Business: { cabin: '15 kg', checkIn: '25 kg', fare: 'Business Class' },
    First: { cabin: '20 kg', checkIn: '35 kg', fare: 'First Class' },
  };
  return baggageInfo[cabinClass] || baggageInfo.Economy;
}

/** Chaos Mode baggage calculator (Doc1 rule: 10 kg costs ₹850, else ₹85/kg). */
export function extraBaggageCost(kg) {
  return kg === 10 ? 850 : kg * 85;
}
