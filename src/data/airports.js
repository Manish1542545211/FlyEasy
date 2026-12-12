// Comprehensive Indian Airports & Cities Reference Dataset.
// Exclusively contains verified Indian domestic airports (IATA codes, airport names, cities, and states).
// Used strictly for airport search and selection — flight results are queried live from the Duffel API.

export const INDIAN_AIRPORTS = [
  // Major Tier-1 Metro Airports
  {
    code: 'DEL',
    city: 'Delhi',
    name: 'Indira Gandhi International Airport',
    state: 'Delhi',
  },
  {
    code: 'BOM',
    city: 'Mumbai',
    name: 'Chhatrapati Shivaji Maharaj International Airport',
    state: 'Maharashtra',
  },
  {
    code: 'BLR',
    city: 'Bengaluru',
    name: 'Kempegowda International Airport',
    state: 'Karnataka',
  },
  {
    code: 'HYD',
    city: 'Hyderabad',
    name: 'Rajiv Gandhi International Airport',
    state: 'Telangana',
  },
  {
    code: 'MAA',
    city: 'Chennai',
    name: 'Chennai International Airport',
    state: 'Tamil Nadu',
  },
  {
    code: 'CCU',
    city: 'Kolkata',
    name: 'Netaji Subhas Chandra Bose International Airport',
    state: 'West Bengal',
  },
  {
    code: 'AMD',
    city: 'Ahmedabad',
    name: 'Sardar Vallabhbhai Patel International Airport',
    state: 'Gujarat',
  },
  {
    code: 'PNQ',
    city: 'Pune',
    name: 'Pune Airport',
    state: 'Maharashtra',
  },
  {
    code: 'GOI',
    city: 'Goa (Dabolim)',
    name: 'Dabolim Airport',
    state: 'Goa',
  },
  {
    code: 'GOX',
    city: 'Goa (Mopa)',
    name: 'Manohar International Airport',
    state: 'Goa',
  },

  // Northern India
  {
    code: 'IXC',
    city: 'Chandigarh',
    name: 'Shaheed Bhagat Singh International Airport',
    state: 'Chandigarh',
  },
  {
    code: 'ATQ',
    city: 'Amritsar',
    name: 'Sri Guru Ram Dass Jee International Airport',
    state: 'Punjab',
  },
  {
    code: 'BUP',
    city: 'Bathinda',
    name: 'Bathinda Airport',
    state: 'Punjab',
  },
  {
    code: 'SXR',
    city: 'Srinagar',
    name: 'Sheikh ul-Alam International Airport',
    state: 'Jammu and Kashmir',
  },
  {
    code: 'IXJ',
    city: 'Jammu',
    name: 'Jammu Airport',
    state: 'Jammu and Kashmir',
  },
  {
    code: 'IXL',
    city: 'Leh',
    name: 'Kushok Bakula Rimpochee Airport',
    state: 'Ladakh',
  },
  {
    code: 'DED',
    city: 'Dehradun',
    name: 'Jolly Grant Airport',
    state: 'Uttarakhand',
  },
  {
    code: 'PGH',
    city: 'Pantnagar',
    name: 'Pantnagar Airport',
    state: 'Uttarakhand',
  },
  {
    code: 'DHM',
    city: 'Dharamshala',
    name: 'Kangra Airport',
    state: 'Himachal Pradesh',
  },
  {
    code: 'KUU',
    city: 'Kullu',
    name: 'Kullu-Manali Airport (Bhuntar)',
    state: 'Himachal Pradesh',
  },
  {
    code: 'SLV',
    city: 'Shimla',
    name: 'Shimla Airport',
    state: 'Himachal Pradesh',
  },

  // Western India & Rajasthan
  {
    code: 'JAI',
    city: 'Jaipur',
    name: 'Jaipur International Airport',
    state: 'Rajasthan',
  },
  {
    code: 'UDR',
    city: 'Udaipur',
    name: 'Maharana Pratap Airport',
    state: 'Rajasthan',
  },
  {
    code: 'JDH',
    city: 'Jodhpur',
    name: 'Jodhpur Airport',
    state: 'Rajasthan',
  },
  {
    code: 'JSA',
    city: 'Jaisalmer',
    name: 'Jaisalmer Airport',
    state: 'Rajasthan',
  },
  {
    code: 'BKB',
    city: 'Bikaner',
    name: 'Nal Airport',
    state: 'Rajasthan',
  },
  {
    code: 'STV',
    city: 'Surat',
    name: 'Surat International Airport',
    state: 'Gujarat',
  },
  {
    code: 'BDQ',
    city: 'Vadodara',
    name: 'Vadodara Airport',
    state: 'Gujarat',
  },
  {
    code: 'RAJ',
    city: 'Rajkot',
    name: 'Rajkot International Airport',
    state: 'Gujarat',
  },
  {
    code: 'BHU',
    city: 'Bhavnagar',
    name: 'Bhavnagar Airport',
    state: 'Gujarat',
  },
  {
    code: 'IXK',
    city: 'Keshod',
    name: 'Keshod Airport',
    state: 'Gujarat',
  },
  {
    code: 'NAG',
    city: 'Nagpur',
    name: 'Dr. Babasaheb Ambedkar International Airport',
    state: 'Maharashtra',
  },
  {
    code: 'IXU',
    city: 'Aurangabad',
    name: 'Chhatrapati Sambhaji Nagar Airport',
    state: 'Maharashtra',
  },
  {
    code: 'KLH',
    city: 'Kolhapur',
    name: 'Chhatrapati Rajaram Maharaj Airport',
    state: 'Maharashtra',
  },
  {
    code: 'SAG',
    city: 'Shirdi',
    name: 'Shirdi Airport',
    state: 'Maharashtra',
  },
  {
    code: 'NDC',
    city: 'Nanded',
    name: 'Shri Guru Gobind Singh Ji Airport',
    state: 'Maharashtra',
  },

  // Central & Eastern India
  {
    code: 'LKO',
    city: 'Lucknow',
    name: 'Chaudhary Charan Singh International Airport',
    state: 'Uttar Pradesh',
  },
  {
    code: 'VNS',
    city: 'Varanasi',
    name: 'Lal Bahadur Shastri International Airport',
    state: 'Uttar Pradesh',
  },
  {
    code: 'IXD',
    city: 'Prayagraj',
    name: 'Prayagraj Airport',
    state: 'Uttar Pradesh',
  },
  {
    code: 'AYJ',
    city: 'Ayodhya',
    name: 'Maharishi Valmiki International Airport',
    state: 'Uttar Pradesh',
  },
  {
    code: 'AGR',
    city: 'Agra',
    name: 'Agra Airport (Kheria)',
    state: 'Uttar Pradesh',
  },
  {
    code: 'KNU',
    city: 'Kanpur',
    name: 'Kanpur Airport (Chakeri)',
    state: 'Uttar Pradesh',
  },
  {
    code: 'GKP',
    city: 'Gorakhpur',
    name: 'Mahayogi Gorakhnath Airport',
    state: 'Uttar Pradesh',
  },
  {
    code: 'BEK',
    city: 'Bareilly',
    name: 'Bareilly Airport',
    state: 'Uttar Pradesh',
  },
  {
    code: 'BHO',
    city: 'Bhopal',
    name: 'Raja Bhoj Airport',
    state: 'Madhya Pradesh',
  },
  {
    code: 'IDR',
    city: 'Indore',
    name: 'Devi Ahilya Bai Holkar Airport',
    state: 'Madhya Pradesh',
  },
  {
    code: 'GWL',
    city: 'Gwalior',
    name: 'Rajmata Vijaya Raje Scindia Airport',
    state: 'Madhya Pradesh',
  },
  {
    code: 'JLR',
    city: 'Jabalpur',
    name: 'Dumna Airport',
    state: 'Madhya Pradesh',
  },
  {
    code: 'HJR',
    city: 'Khajuraho',
    name: 'Khajuraho Airport',
    state: 'Madhya Pradesh',
  },
  {
    code: 'RPR',
    city: 'Raipur',
    name: 'Swami Vivekananda Airport',
    state: 'Chhattisgarh',
  },
  {
    code: 'BBI',
    city: 'Bhubaneswar',
    name: 'Biju Patnaik International Airport',
    state: 'Odisha',
  },
  {
    code: 'JRG',
    city: 'Jharsuguda',
    name: 'Veer Surendra Sai Airport',
    state: 'Odisha',
  },
  {
    code: 'ROU',
    city: 'Rourkela',
    name: 'Rourkela Airport',
    state: 'Odisha',
  },
  {
    code: 'PAT',
    city: 'Patna',
    name: 'Jayprakash Narayan Airport',
    state: 'Bihar',
  },
  {
    code: 'GAY',
    city: 'Gaya',
    name: 'Gaya Airport',
    state: 'Bihar',
  },
  {
    code: 'DBR',
    city: 'Darbhanga',
    name: 'Darbhanga Airport',
    state: 'Bihar',
  },
  {
    code: 'IXR',
    city: 'Ranchi',
    name: 'Birsa Munda Airport',
    state: 'Jharkhand',
  },
  {
    code: 'IXW',
    city: 'Jamshedpur',
    name: 'Sonari Airport',
    state: 'Jharkhand',
  },
  {
    code: 'DGR',
    city: 'Durgapur',
    name: 'Kazi Nazrul Islam Airport',
    state: 'West Bengal',
  },
  {
    code: 'IXB',
    city: 'Bagdogra (Siliguri)',
    name: 'Bagdogra International Airport',
    state: 'West Bengal',
  },

  // Southern India
  {
    code: 'COK',
    city: 'Kochi',
    name: 'Cochin International Airport',
    state: 'Kerala',
  },
  {
    code: 'TRV',
    city: 'Thiruvananthapuram',
    name: 'Thiruvananthapuram International Airport',
    state: 'Kerala',
  },
  {
    code: 'CCJ',
    city: 'Kozhikode',
    name: 'Calicut International Airport',
    state: 'Kerala',
  },
  {
    code: 'CNN',
    city: 'Kannur',
    name: 'Kannur International Airport',
    state: 'Kerala',
  },
  {
    code: 'CJB',
    city: 'Coimbatore',
    name: 'Coimbatore International Airport',
    state: 'Tamil Nadu',
  },
  {
    code: 'IXM',
    city: 'Madurai',
    name: 'Madurai Airport',
    state: 'Tamil Nadu',
  },
  {
    code: 'TRZ',
    city: 'Tiruchirappalli',
    name: 'Tiruchirappalli International Airport',
    state: 'Tamil Nadu',
  },
  {
    code: 'TCR',
    city: 'Thoothukudi',
    name: 'Tuticorin Airport',
    state: 'Tamil Nadu',
  },
  {
    code: 'SXV',
    city: 'Salem',
    name: 'Salem Airport',
    state: 'Tamil Nadu',
  },
  {
    code: 'IXE',
    city: 'Mangaluru',
    name: 'Mangaluru International Airport',
    state: 'Karnataka',
  },
  {
    code: 'HBX',
    city: 'Hubballi',
    name: 'Hubballi Airport',
    state: 'Karnataka',
  },
  {
    code: 'IXG',
    city: 'Belagavi',
    name: 'Belagavi Airport',
    state: 'Karnataka',
  },
  {
    code: 'MYQ',
    city: 'Mysuru',
    name: 'Mysuru Airport',
    state: 'Karnataka',
  },
  {
    code: 'KJB',
    city: 'Kalaburagi',
    name: 'Kalaburagi Airport',
    state: 'Karnataka',
  },
  {
    code: 'VTZ',
    city: 'Visakhapatnam',
    name: 'Visakhapatnam International Airport',
    state: 'Andhra Pradesh',
  },
  {
    code: 'VGA',
    city: 'Vijayawada',
    name: 'Vijayawada International Airport',
    state: 'Andhra Pradesh',
  },
  {
    code: 'TIR',
    city: 'Tirupati',
    name: 'Tirupati Airport',
    state: 'Andhra Pradesh',
  },
  {
    code: 'RJA',
    city: 'Rajahmundry',
    name: 'Rajahmundry Airport',
    state: 'Andhra Pradesh',
  },
  {
    code: 'CDP',
    city: 'Kadapa',
    name: 'Kadapa Airport',
    state: 'Andhra Pradesh',
  },

  // North-Eastern India & Islands
  {
    code: 'GAU',
    city: 'Guwahati',
    name: 'Lokpriya Gopinath Bordoloi International Airport',
    state: 'Assam',
  },
  {
    code: 'DIB',
    city: 'Dibrugarh',
    name: 'Dibrugarh Airport',
    state: 'Assam',
  },
  {
    code: 'IXS',
    city: 'Silchar',
    name: 'Silchar Airport',
    state: 'Assam',
  },
  {
    code: 'JRH',
    city: 'Jorhat',
    name: 'Jorhat Airport (Rowriah)',
    state: 'Assam',
  },
  {
    code: 'TEZ',
    city: 'Tezpur',
    name: 'Tezpur Airport',
    state: 'Assam',
  },
  {
    code: 'IMF',
    city: 'Imphal',
    name: 'Bir Tikendrajit International Airport',
    state: 'Manipur',
  },
  {
    code: 'IXA',
    city: 'Agartala',
    name: 'Maharaja Bir Bikram Airport',
    state: 'Tripura',
  },
  {
    code: 'DMU',
    city: 'Dimapur',
    name: 'Dimapur Airport',
    state: 'Nagaland',
  },
  {
    code: 'AJL',
    city: 'Aizawl',
    name: 'Lengpui Airport',
    state: 'Mizoram',
  },
  {
    code: 'SHL',
    city: 'Shillong',
    name: 'Shillong Airport (Umroi)',
    state: 'Meghalaya',
  },
  {
    code: 'IXZ',
    city: 'Port Blair',
    name: 'Veer Savarkar International Airport',
    state: 'Andaman and Nicobar Islands',
  },
];

/**
 * Searches the Indian airport dataset matching query against:
 * city name, airport name, IATA code, and state.
 *
 * @param {string} query Search query string
 * @returns {Array} List of matching airport objects
 */
export function searchAirports(query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return INDIAN_AIRPORTS;

  return INDIAN_AIRPORTS.filter((airport) => {
    const code = airport.code.toLowerCase();
    const city = airport.city.toLowerCase();
    const name = airport.name.toLowerCase();
    const state = (airport.state || '').toLowerCase();

    return (
      code.includes(q) ||
      city.includes(q) ||
      name.includes(q) ||
      state.includes(q)
    );
  });
}

/**
 * Finds a single airport by its 3-letter IATA code.
 *
 * @param {string} code 3-letter IATA code (e.g. "DEL")
 * @returns {Object|null} Airport object or null
 */
export function getAirportByCode(code = '') {
  if (!code) return null;
  const clean = String(code).trim().toUpperCase();
  return INDIAN_AIRPORTS.find((a) => a.code === clean) || null;
}

/**
 * Backwards-compatible CITIES array for existing references.
 */
export const CITIES = INDIAN_AIRPORTS.map((a) => ({
  code: a.code,
  city: a.city,
  name: `${a.city} (${a.code})`,
  airportName: a.name,
  state: a.state,
}));

export default INDIAN_AIRPORTS;
