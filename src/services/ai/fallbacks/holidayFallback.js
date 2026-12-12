// Deterministic Holiday itinerary fallback (offline / no-API-key mode).

export function getFallbackHolidayItinerary(booking) {
  const dest = booking?.toCity || 'Goa';

  return {
    destination: dest,
    tripTitle: `Unforgettable ${dest} Holiday`,
    dates: `${booking?.date || 'Upcoming'} • 4 Days / 3 Nights`,
    whyFitsYou:
      'Tailored for your travel style with a balanced mix of iconic landmarks, relaxing downtime, and authentic local dining.',
    itinerary: [
      {
        day: 1,
        title: 'Smooth Touchdown & First Impressions',
        highlights: [
          `Arrive on ${booking?.airline || 'FlyEasy'} flight ${booking?.flightNumber || ''} at ${
            booking?.arrivalTime || 'noon'
          }`,
          'Fast-track airport exit and scenic transfer to hotel',
          'Leisurely afternoon orientation walk and welcome refreshments',
          'Dinner featuring signature regional dishes at a curated local restaurant',
        ],
      },
      {
        day: 2,
        title: 'Signature Sights & Hidden Corners',
        highlights: [
          'Morning guided walking tour through historic quarters and architectural gems',
          'Artisan cafe lunch away from the heavy tourist crowds',
          'Scenic viewpoint photography session during golden hour',
          'Evening cultural performance or relaxing riverside/beachside stroll',
        ],
      },
      {
        day: 3,
        title: 'Local Flavors & Leisurely Adventure',
        highlights: [
          'Explore vibrant local markets for indigenous handicrafts, spices, and souvenirs',
          'Authentic culinary cooking demonstration or food tasting trail',
          'Open afternoon for personal shopping, spa, or private leisure',
          'Special multi-course farewell dinner celebration',
        ],
      },
      {
        day: 4,
        title: 'Morning Sun & Departure Home',
        highlights: [
          'Leisurely breakfast with scenic terrace views',
          'Smooth hotel check-out and last-minute packing',
          'Complimentary airport transfer with recommended 2-hour domestic buffer',
          'Effortless boarding and journey back home',
        ],
      },
    ],
    estimatedExpenses: {
      stay: 7500,
      food: 4200,
      activities: 3100,
      localTransport: 1800,
      total: 16600,
    },
    packingTips: [
      'Light comfortable walking shoes and cotton clothing',
      'Valid Government Photo ID and digital boarding pass',
      'Sun protection (sunscreen, shades) and portable charger',
    ],
    localDining: [
      `Taste the authentic traditional specialties celebrated across ${dest}`,
      'Visit historic heritage cafes known for warm hospitality',
    ],
  };
}
