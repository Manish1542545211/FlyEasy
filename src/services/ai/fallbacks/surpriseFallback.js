// Dynamic Surprise Me fallbacks (offline / quota-fallback mode).
// Dynamically constructs a destination, itinerary, and budget based on all questionnaire responses.

const DESTINATIONS_BY_VIBE = {
  mountains: [
    {
      name: 'Chopta & Tungnath, Uttarakhand',
      tagline: 'The Switzerland of India with pine meadows and high Himalayan peaks',
      airport: 'Dehradun Jolly Grant (DED)',
      route: (origin) => `Fly from ${origin} to Dehradun (DED), followed by a scenic 6-hour mountain drive through Rudraprayag`,
      highlights: ['Trek to the highest Shiva temple at Tungnath (12,073 ft)', 'Camp under billions of stars in Chopta bugyals (alpine meadows)', 'Sunrise panorama of Chaukhamba and Nanda Devi peaks'],
    },
    {
      name: 'Tirthan Valley, Himachal Pradesh',
      tagline: 'Untouched Himalayan sanctuary where crystal pine rivers meet alpine serenity',
      airport: 'Kullu-Manali (KUU) / Chandigarh (IXC)',
      route: (origin) => `Fly from ${origin} to Chandigarh (IXC), followed by a scenic riverside cab ride through Aut tunnel`,
      highlights: ['Riverbank trout angling and peaceful pine forest hikes', 'Explore Great Himalayan National Park eco-zone gates', 'Hike to the ancient Chehni Kothi 1500-year-old timber tower'],
    },
    {
      name: 'Gurez Valley, Jammu & Kashmir',
      tagline: 'Untamed frontier valley with snow-draped pyramids and Habba Khatoon peak',
      airport: 'Srinagar Sheikh ul-Alam (SXR)',
      route: (origin) => `Fly from ${origin} to Srinagar (SXR), followed by an exhilarating drive across Razdan Pass`,
      highlights: ['Dramatic views of Habba Khatoon peak over the Kishan Ganga river', 'Homestays in wooden villages of Dawar', 'Secluded alpine beauty with zero tourist crowds'],
    },
  ],
  beach: [
    {
      name: 'Gokarna, Karnataka',
      tagline: 'Sacred cliffs, pristine crescent shores, and tranquil Arabian sunsets',
      airport: 'Goa Dabolim (GOI) / Hubli (HBX)',
      route: (origin) => `Fly from ${origin} to Goa (GOI), followed by a scenic 2-hour coastal cab or train to Gokarna`,
      highlights: ['Iconic 5-beach cliff trek (Kudle, Om, Half Moon, Paradise)', 'Sunset acoustic waves at cliffside shacks', 'Day trip to 16th-century mossy Mirjan Fort'],
    },
    {
      name: 'Varkala, Kerala',
      tagline: 'Dramatic red laterite cliffs towering over the golden Arabian Sea',
      airport: 'Trivandrum International (TRV)',
      route: (origin) => `Fly from ${origin} to Thiruvananthapuram (TRV), then a 45-minute coastal drive to North Cliff`,
      highlights: ['Stroll the bustling cliff path filled with cafes and yoga studios', 'Rejuvenating Ayurvedic massage and mineral spring baths', 'Sunset kayaking in the tranquil backwaters of Edava'],
    },
    {
      name: 'Havelock Island (Swaraj Dweep), Andamans',
      tagline: 'Turquoise lagoons, powdery white sands, and vibrant coral reefs',
      airport: 'Port Blair Veer Savarkar (IXZ)',
      route: (origin) => `Fly from ${origin} to Port Blair (IXZ), followed by a 90-minute high-speed catamaran cruise`,
      highlights: ['Sunset at Radhanagar Beach (Asia’s top-rated beach)', 'Snorkel or scuba dive among pristine coral reefs at Elephant Beach', 'Bioluminescent night kayaking in mangrove channels'],
    },
  ],
  nature: [
    {
      name: 'Wayanad, Kerala',
      tagline: 'Misty Western Ghats rainforests, spice plantations, and wildlife corridors',
      airport: 'Calicut International (CCJ)',
      route: (origin) => `Fly from ${origin} to Kozhikode (CCJ), followed by a scenic climb across the Thamarassery Ghat pass`,
      highlights: ['Hike up to Chembra Peak and its natural heart-shaped lake', 'Explore 7,000-year-old Neolithic rock engravings at Edakkal Caves', 'Bamboo rafting in Kuruva Dweep river island'],
    },
    {
      name: 'Dandeli, Karnataka',
      tagline: 'Dense teak forest wilderness and white-water thrills along Kali River',
      airport: 'Hubli (HBX) / Goa (GOI)',
      route: (origin) => `Fly from ${origin} to Hubli (HBX), followed by a 2-hour forest drive`,
      highlights: ['Grade 3 white-water rafting on the roaring Kali River', 'Birdwatching safari spotting the rare Great Indian Hornbill', 'Natural jacuzzi bath in river rapids'],
    },
  ],
  history: [
    {
      name: 'Hampi, Karnataka',
      tagline: 'Ancient UNESCO boulder wonderland and the legendary Vijayanagara capital',
      airport: 'Hubli (HBX) / Jindal Vidyanagar (VDY)',
      route: (origin) => `Fly from ${origin} to Hubli or Jindal Vijaynagar, followed by a scenic drive to Hampi`,
      highlights: ['Marvel at the stone chariot and musical pillars at Vijaya Vittala Temple', 'Sunset bouldering hike to Matanga Hill with 360-degree ancient ruins views', 'Coracle boat ride on the Tungabhadra River'],
    },
    {
      name: 'Orchha, Madhya Pradesh',
      tagline: 'Hidden 16th-century Bundela palaces frozen in time along the Betwa river',
      airport: 'Gwalior (GWL) / Khajuraho (HJR)',
      route: (origin) => `Fly from ${origin} to Gwalior (GWL), followed by a 2.5-hour expressway drive to Orchha`,
      highlights: ['Explore the multi-story courtyards of Jahangir Mahal and Raja Mahal', 'Evening riverbank aarti and light & sound show at the palace', 'Sunset photography over the 14 royal cenotaphs (chhatris)'],
    },
  ],
  peace: [
    {
      name: 'Lansdowne, Uttarakhand',
      tagline: 'Silent colonial cantonment nestled in quiet blue pine and oak forests',
      airport: 'Dehradun Jolly Grant (DED)',
      route: (origin) => `Fly from ${origin} to Dehradun (DED) or take a train to Kotdwar, then a gentle 1-hour mountain climb`,
      highlights: ['Meditative forest walks along quiet ridge trails with zero commercial noise', 'St. Mary’s Church and panoramic views of snow peaks from Tip-in-Top', 'Paddling in the quiet waters of Bhulla Tal lake'],
    },
    {
      name: 'Kausani, Uttarakhand',
      tagline: 'Panoramic 300-km vista of the Great Himalayan peaks and tea gardens',
      airport: 'Pantnagar (PGH) / Dehradun (DED)',
      route: (origin) => `Fly from ${origin} to Pantnagar (PGH) followed by a peaceful scenic drive through Kumaon hills`,
      highlights: ['Witness golden sunrise & alpenglow over Trishul, Nanda Devi & Panchachuli peaks', 'Stroll through organic tea estates and sample mountain green teas', 'Visit Anashakti Ashram where Mahatma Gandhi wrote his treatises on peace'],
    },
  ],
  adventure: [
    {
      name: 'Bir Billing, Himachal Pradesh',
      tagline: 'The world-famous paragliding capital surrounded by Tibetan monasteries',
      airport: 'Kangra-Dharamshala (DHM)',
      route: (origin) => `Fly from ${origin} to Dharamshala (DHM), followed by a 1.5-hour cab through scenic tea gardens`,
      highlights: ['Tandem paragliding flight soaring from Billing (8,000 ft) to Bir landing', 'Bicycle through quiet pine forests and Tibetan craft colonies', 'Sunset hike to the serene Bangoru waterfall'],
    },
  ],
  food: [
    {
      name: 'Amritsar & Countryside, Punjab',
      tagline: 'Golden spiritual warmth, legendary Punjabi dhabas, and heritage living',
      airport: 'Amritsar Sri Guru Ram Dass Jee (ATQ)',
      route: (origin) => `Direct flight from ${origin} to Amritsar International (ATQ)`,
      highlights: ['Early morning tranquil visit to the Golden Temple & world’s largest community kitchen', 'Famous kulcha trails, artisanal lassi, and authentic village dhabas', 'Heritage stay experience in mustard farms with tractor rides and folk music'],
    },
  ],
};

function parseNumDays(durationStr) {
  if (!durationStr) return 4;
  if (durationStr.includes('1–2 days') || durationStr.includes('1-2 days')) return 2;
  if (durationStr.includes('3–4 days') || durationStr.includes('3-4 days')) return 4;
  if (durationStr.includes('5–7 days') || durationStr.includes('5-7 days')) return 5;
  if (durationStr.includes('1–2 weeks') || durationStr.includes('1-2 weeks')) return 7;
  return 4;
}

function parseBudgetTotal(budgetStr, style) {
  let target = 25000;
  if (budgetStr?.includes('5,000')) target = 8500;
  else if (budgetStr?.includes('10,000')) target = 16000;
  else if (budgetStr?.includes('20,000')) target = 28000;
  else if (budgetStr?.includes('40,000')) target = 52000;
  else if (budgetStr?.includes('75,000')) target = 85000;

  const mult = style?.toLowerCase().includes('luxury') ? 1.4 : style?.toLowerCase().includes('hostel') ? 0.75 : 1.0;
  const total = Math.round(target * mult);

  const travel = Math.round(total * 0.38);
  const accommodation = Math.round(total * 0.32);
  const food = Math.round(total * 0.18);
  const activities = total - (travel + accommodation + food);

  return { travel, accommodation, food, activities, total };
}

function buildItinerary(dest, daysCount, prefs) {
  const acts = prefs.activities?.length > 0 ? prefs.activities : ['Sightseeing', 'Local food', 'Photography'];
  const itinerary = [];

  itinerary.push({
    day: 1,
    title: `Arrival, Check-in & First Exploration`,
    activities: [
      `Arrive near ${dest.airport} and take scenic transfer to your stay.`,
      `Check in to your ${prefs.accommodation || 'comfortable stay'} and unwind.`,
      `Evening walk enjoying ${dest.highlights[0] || 'local scenery'}.`,
    ],
  });

  for (let i = 2; i < daysCount; i++) {
    const actTopic = acts[(i - 2) % acts.length];
    const highlight = dest.highlights[(i - 1) % dest.highlights.length];
    itinerary.push({
      day: i,
      title: `${actTopic} & Regional Discovery`,
      activities: [
        `Morning excursion: ${highlight}`,
        `Midday experience focused on ${actTopic.toLowerCase()} with low crowd pacing.`,
        `Enjoy authentic local dining matching your ${prefs.weather || 'pleasant'} weather vibe.`,
      ],
    });
  }

  itinerary.push({
    day: daysCount,
    title: `Farewell & Departure Journey`,
    activities: [
      `Catch the sunrise view and savor a leisurely breakfast.`,
      `Pick up locally handcrafted souvenirs and special spices/tea.`,
      `Comfortable transfer back to airport for your return flight.`,
    ],
  });

  return itinerary;
}

export function getFallbackSurpriseTrip(prefs = {}) {
  const experiences = (prefs.experiences || []).map((e) => e.toLowerCase());
  const origin = prefs.origin || 'Delhi (DEL)';
  const duration = prefs.duration || '3–4 days';
  const daysCount = parseNumDays(duration);
  const costs = parseBudgetTotal(prefs.budget, prefs.accommodation);

  // Pick suitable category
  let category = 'mountains';
  if (experiences.some((e) => e.includes('beach') || e.includes('relax'))) category = 'beach';
  else if (experiences.some((e) => e.includes('nature') || e.includes('wildlife'))) category = 'nature';
  else if (experiences.some((e) => e.includes('history') || e.includes('culture'))) category = 'history';
  else if (experiences.some((e) => e.includes('peace') || e.includes('wellness'))) category = 'peace';
  else if (experiences.some((e) => e.includes('adventure'))) category = 'adventure';
  else if (experiences.some((e) => e.includes('food'))) category = 'food';

  const list = DESTINATIONS_BY_VIBE[category] || DESTINATIONS_BY_VIBE.mountains;
  // If excludeDestination was provided (e.g. user clicked regenerate), skip it
  const filtered = prefs.excludeDestination
    ? list.filter((d) => !d.name.toLowerCase().includes(prefs.excludeDestination.toLowerCase()))
    : list;
  const dest = (filtered.length > 0 ? filtered : list)[Math.floor(Math.random() * (filtered.length || 1))];

  return {
    destination: dest.name,
    tagline: dest.tagline,
    nearestAirport: dest.airport,
    flightRouteSuggestion: dest.route(origin),
    reason: [
      `✓ Handpicked for your desire for ${(prefs.experiences || ['Scenic views']).join(' & ')}.`,
      `✓ Perfect ${daysCount}-day pacing tailored for ${prefs.companions || 'travelers'}.`,
      `✓ Keeps you well within your selected budget of ${prefs.budget || '₹20,000 – ₹40,000'}.`,
      `✓ Matches your preference for ${prefs.crowd || 'Hidden Gem'} environments with low tourist congestion.`,
      `✓ Ideal ${prefs.weather || 'pleasant'} weather conditions during your requested dates.`,
    ],
    recommendedDates: {
      start: '12 Nov',
      end: `${12 + daysCount} Nov`,
    },
    estimatedCosts: costs,
    itinerary: buildItinerary(dest, daysCount, prefs),
    whyThisTrip: `We chose ${dest.name} because it perfectly balances your ${prefs.budget || 'target budget'}, ${daysCount}-day duration, and desire to experience ${dest.tagline.toLowerCase()} without tourist crowds.`,
  };
}
