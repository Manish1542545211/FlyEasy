// Passenger form validation with strict Indian mobile phone rules.
// Messages and boundaries match the original implementation while properly accepting all valid Indian formats.

export function createEmptyPassenger() {
  return { fullName: '', age: '', gender: '', email: '', phone: '' };
}

export function createPassengerForms(count) {
  const safeCount = Number.isInteger(count) && count > 0 ? count : 1;
  return Array.from({ length: safeCount }, () => createEmptyPassenger());
}

/**
 * Normalizes an Indian phone number string to standard E.164 (+91XXXXXXXXXX).
 * Accepts:
 * - 9876543210 -> +919876543210
 * - +919876543210 -> +919876543210
 * - 919876543210 -> +919876543210
 * - 09876543210 -> +919876543210
 * - With spaces, hyphens, parentheses
 *
 * Rejects:
 * - Fewer than 10 digits
 * - More than 10 Indian mobile digits
 * - Obviously invalid formats
 *
 * @param {string} rawPhone
 * @returns {string|null} Normalized E.164 phone string or null if invalid
 */
export function normalizeIndianPhone(rawPhone) {
  if (!rawPhone) return null;
  const str = String(rawPhone).trim();
  const cleaned = str.replace(/[\s\-()]/g, '');

  // 1. Matches +91XXXXXXXXXX (exactly 10 digits after +91)
  if (/^\+91\d{10}$/.test(cleaned)) {
    return cleaned;
  }

  // 2. Matches 91XXXXXXXXXX (12 digits starting with 91)
  if (/^91\d{10}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // 3. Matches 0XXXXXXXXXX (11 digits starting with 0)
  if (/^0\d{10}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }

  // 4. Matches exactly 10 digits
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  return null;
}

/**
 * Validates a single phone number field for Indian traveler details.
 */
export function validatePhoneField(phone) {
  const trimmed = String(phone ?? '').trim();
  if (!trimmed) {
    return 'Phone number is required.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10) {
    return 'Phone number must have at least 10 digits.';
  }
  if (!normalizeIndianPhone(trimmed)) {
    return 'Please enter a valid 10-digit Indian phone number (e.g. 9876543210 or +919876543210).';
  }
  return null;
}

/**
 * Validates a single field of a passenger form for immediate inline validation.
 *
 * @param {'fullName'|'age'|'gender'|'email'|'phone'} field
 * @param {any} value
 * @returns {string|null} Error string or null if valid
 */
export function validatePassengerField(field, value) {
  const val = String(value ?? '').trim();
  switch (field) {
    case 'fullName':
    case 'name':
      if (!val) return 'Full name is required.';
      if (val.length < 2) return 'Full name must be at least 2 characters.';
      return null;

    case 'age': {
      if (val === '') return 'Age is required.';
      const num = Number(val);
      if (isNaN(num) || !Number.isFinite(num) || !Number.isInteger(num) || num < 1 || num > 120) {
        return 'Please enter a valid age (1–120).';
      }
      return null;
    }

    case 'gender':
      if (!val) return 'Please select a gender.';
      return null;

    case 'email':
      if (!val) return 'Email is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'Please enter a valid email address.';
      return null;

    case 'phone':
      return validatePhoneField(value);

    default:
      return null;
  }
}

/**
 * Validates a passenger data object.
 *
 * @param {Object} data Passenger form fields
 * @returns {Object} Object with error strings for failed fields (empty if valid)
 */
export function validatePassenger(data) {
  const errs = {};

  if (!data || typeof data !== 'object') {
    return {
      fullName: 'Full name is required.',
      age: 'Age is required.',
      gender: 'Please select a gender.',
      email: 'Email is required.',
      phone: 'Phone number is required.',
    };
  }

  const nameErr = validatePassengerField('fullName', data.fullName ?? data.name);
  if (nameErr) errs.fullName = nameErr;

  const rawAge = data.age !== undefined && data.age !== null ? data.age : (data.passengerAge ?? '');
  const ageErr = validatePassengerField('age', rawAge);
  if (ageErr) errs.age = ageErr;

  const genderErr = validatePassengerField('gender', data.gender);
  if (genderErr) errs.gender = genderErr;

  const emailErr = validatePassengerField('email', data.email ?? data.passengerEmail);
  if (emailErr) errs.email = emailErr;

  const rawPhone = String(data.phone ?? data.passengerPhone ?? '').trim();
  if (!rawPhone) {
    errs.phone = 'Phone number is required.';
  } else if (/^\d+$/.test(rawPhone) && rawPhone.length < 10) {
    errs.phone = 'Phone number must have at least 10 digits.';
  } else if (!normalizeIndianPhone(rawPhone)) {
    errs.phone = 'Please enter a valid 10-digit Indian phone number (e.g. 9876543210 or +919876543210).';
  }

  return errs;
}

/** Validates every passenger; returns an array of error objects ({} when valid). */
export function validateAllPassengers(formData) {
  if (!Array.isArray(formData)) return [];
  return formData.map((passenger) => validatePassenger(passenger));
}

/** Builds the booking payload with phone normalized to E.164. */
export function buildBookingPayload({ formData, seatsList, flight, departDate, cabinClass, totalPrice }) {
  const passengersArray = formData.map((data, index) => {
    const rawAge = data.age !== undefined && data.age !== null ? data.age : (data.passengerAge ?? '');
    const ageStr = String(rawAge).trim();
    const parsedAge = ageStr !== '' && !isNaN(Number(ageStr)) ? Number(ageStr) : ageStr;
    const rawPhone = String(data.phone ?? data.passengerPhone ?? '').trim();
    const normalizedPhone = normalizeIndianPhone(rawPhone) || rawPhone;

    return {
      fullName: String(data.fullName ?? data.name ?? '').trim(),
      age: parsedAge,
      gender: data.gender || '',
      email: String(data.email ?? data.passengerEmail ?? '').trim(),
      phone: normalizedPhone,
      seatNumber: seatsList?.[index] || '',
    };
  });

  return {
    flightId: flight.id,
    airline: flight.airline,
    flightNumber: flight.flightNumber,
    from: flight.from,
    fromCity: flight.fromCity,
    to: flight.to,
    toCity: flight.toCity,
    departureTime: flight.departureTime,
    arrivalTime: flight.arrivalTime,
    date: departDate,
    passengerName: passengersArray[0].fullName,
    passengerEmail: passengersArray[0].email,
    passengerPhone: passengersArray[0].phone,
    seatNumber: passengersArray[0].seatNumber,
    cabinClass,
    price: totalPrice,
    totalPassengers: passengersArray.length,
    passengers: passengersArray,
  };
}
