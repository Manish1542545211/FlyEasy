// Passenger Details Page Module
import { INITIAL_FLIGHTS } from '../data/mockFlights.js';
import { addBooking } from '../state/bookings.js';
import { svgIcon } from '../icons.js';
import { navigate } from '../router.js';

export function renderPassengerDetailsPage(container, { searchParams }) {
  const flightId = searchParams.get('flightId') || '';
  const seatsParam = searchParams.get('seats') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const departDate = searchParams.get('departDate') || '';
  const passengers = searchParams.get('passengers') || '1';
  const cabinClass = searchParams.get('cabinClass') || 'Economy';

  const seatsList = seatsParam ? seatsParam.split(',') : [];
  const passengerCount = seatsList.length || Number(passengers);

  const flight = INITIAL_FLIGHTS.find((f) => f.id === flightId);

  const handleBack = () => {
    const qs = new URLSearchParams({ from, to, departDate, passengers, cabinClass }).toString();
    navigate(`/seat-selection/${flightId}?${qs}`);
  };

  // Guard: flight not found
  if (!flight) {
    container.innerHTML = `
      <div class="passenger-details-page animate-fade-in">
        <div class="fd-not-found glass-panel">
          ${svgIcon('plane', { size: 48 })}
          <h2>Flight Not Found</h2>
          <p>Could not find the selected flight. Please go back and try again.</p>
          <button type="button" class="btn btn-primary" id="pd-not-found-back-btn">
            ${svgIcon('arrowLeft', { size: 16 })} Back to Search
          </button>
        </div>
      </div>
    `;
    const backBtn = container.querySelector('#pd-not-found-back-btn');
    if (backBtn) backBtn.onclick = () => navigate('/book');
    return;
  }

  // Create forms state
  const formData = Array.from({ length: passengerCount }, () => ({
    fullName: '',
    age: '',
    gender: '',
    email: '',
    phone: '',
  }));

  const errors = Array.from({ length: passengerCount }, () => ({}));

  function validatePassenger(data) {
    const errs = {};

    if (!data.fullName.trim()) {
      errs.fullName = 'Full name is required.';
    }

    if (!data.age) {
      errs.age = 'Age is required.';
    } else if (isNaN(data.age) || Number(data.age) < 1 || Number(data.age) > 120) {
      errs.age = 'Please enter a valid age (1–120).';
    }

    if (!data.gender) {
      errs.gender = 'Please select a gender.';
    }

    if (!data.email.trim()) {
      errs.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!data.phone.trim()) {
      errs.phone = 'Phone number is required.';
    } else if (!/\d{10,}/.test(data.phone.replace(/\D/g, ''))) {
      errs.phone = 'Phone number must have at least 10 digits.';
    }

    return errs;
  }

  function validateAll() {
    let hasErrors = false;
    for (let i = 0; i < passengerCount; i++) {
      errors[i] = validatePassenger(formData[i]);
      if (Object.keys(errors[i]).length > 0) {
        hasErrors = true;
      }
    }
    return !hasErrors;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateAll()) {
      render();
      return;
    }

    let multiplier = 1;
    if (cabinClass === 'Business') multiplier = 1.8;
    else if (cabinClass === 'First') multiplier = 2.5;

    const pricePerSeat = Math.round(flight.price * multiplier);
    const totalPrice = pricePerSeat * passengerCount;

    const passengersArray = formData.map((data, i) => ({
      fullName: data.fullName.trim(),
      age: data.age,
      gender: data.gender,
      email: data.email.trim(),
      phone: data.phone.trim(),
      seatNumber: seatsList[i] || '',
    }));

    const bookingData = {
      flightId: flightId,
      airline: flight.airline,
      flightNumber: flight.flightNumber,
      from: flight.from,
      fromCity: flight.fromCity,
      to: flight.to,
      toCity: flight.toCity,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      date: departDate,
      // Primary passenger fields
      passengerName: passengersArray[0].fullName,
      passengerEmail: passengersArray[0].email,
      passengerPhone: passengersArray[0].phone,
      seatNumber: passengersArray[0].seatNumber,
      cabinClass: cabinClass,
      price: totalPrice,
      totalPassengers: passengerCount,
      passengers: passengersArray,
    };

    const createdBooking = addBooking(bookingData);
    navigate(`/confirmation/${createdBooking.id}`);
  }

  function render() {
    container.innerHTML = `
      <div class="passenger-details-page animate-fade-in">
        <!-- Breadcrumb -->
        <div class="fd-breadcrumb">
          <div class="fd-breadcrumb-inner">
            <button type="button" class="fd-back-btn" id="pd-breadcrumb-back-btn">
              ${svgIcon('arrowLeft', { size: 16 })} Back to Seat Selection
            </button>
            <div class="fd-breadcrumb-path">
              <span>Search</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span>Results</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span>Details</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span>Seat</span>
              ${svgIcon('chevronRight', { size: 14 })}
              <span class="fd-breadcrumb-active">Passenger Details</span>
            </div>
          </div>
        </div>

        <div class="pd-container">
          <h1 class="pd-page-title">Passenger Details</h1>

          <!-- Flight & Seat Summary -->
          <div class="pd-summary glass-panel">
            <div class="pd-summary-row">
              <span class="pd-summary-label">Flight</span>
              <span class="pd-summary-value">${flight.airline} — ${flight.flightNumber}</span>
            </div>
            <div class="pd-summary-row">
              <span class="pd-summary-label">Route</span>
              <span class="pd-summary-value">${flight.fromCity} (${flight.from}) → ${flight.toCity} (${flight.to})</span>
            </div>
            <div class="pd-summary-row">
              <span class="pd-summary-label">Selected Seat${seatsList.length > 1 ? 's' : ''}</span>
              <span class="pd-summary-value">
                ${seatsList.map((seat, i) => `
                  <span class="pd-seat-badge">
                    ${seat}${i < seatsList.length - 1 ? ' ' : ''}
                  </span>
                `).join('')}
              </span>
            </div>
            <div class="pd-summary-row">
              <span class="pd-summary-label">Cabin Class</span>
              <span class="pd-summary-value">${cabinClass}</span>
            </div>
            ${passengerCount > 1 ? `
              <div class="pd-summary-row">
                <span class="pd-summary-label">Passengers</span>
                <span class="pd-summary-value">${passengerCount}</span>
              </div>
            ` : ''}
          </div>

          <!-- Passenger Forms -->
          <form id="passenger-details-form" novalidate>
            ${formData.map((data, index) => `
              <div class="pd-form glass-panel pd-passenger-section">
                <h2 class="pd-form-title">
                  ${svgIcon('user', { size: 20 })}
                  Passenger ${index + 1}
                  <span class="pd-seat-tag">
                    ${svgIcon('armchair', { size: 14 })} Seat ${seatsList[index] || ''}
                  </span>
                </h2>

                <!-- Full Name -->
                <div class="pd-field">
                  <label for="pd-fullName-${index}">
                    ${svgIcon('user', { size: 14 })} Full Name <span class="pd-required">*</span>
                  </label>
                  <input
                    type="text"
                    id="pd-fullName-${index}"
                    name="fullName"
                    data-index="${index}"
                    value="${data.fullName}"
                    placeholder="e.g. Aarav Sharma"
                    class="pd-input ${errors[index].fullName ? 'pd-input-error' : ''}"
                  />
                  ${errors[index].fullName ? `
                    <span class="pd-error-text">${svgIcon('alertCircle', { size: 13 })} ${errors[index].fullName}</span>
                  ` : ''}
                </div>

                <!-- Age and Gender -->
                <div class="pd-field-row">
                  <div class="pd-field">
                    <label for="pd-age-${index}">
                      Age <span class="pd-required">*</span>
                    </label>
                    <input
                      type="number"
                      id="pd-age-${index}"
                      name="age"
                      data-index="${index}"
                      value="${data.age}"
                      placeholder="e.g. 25"
                      min="1"
                      max="120"
                      class="pd-input ${errors[index].age ? 'pd-input-error' : ''}"
                    />
                    ${errors[index].age ? `
                      <span class="pd-error-text">${svgIcon('alertCircle', { size: 13 })} ${errors[index].age}</span>
                    ` : ''}
                  </div>

                  <div class="pd-field">
                    <label for="pd-gender-${index}">
                      Gender <span class="pd-required">*</span>
                    </label>
                    <select
                      id="pd-gender-${index}"
                      name="gender"
                      data-index="${index}"
                      class="pd-input ${errors[index].gender ? 'pd-input-error' : ''}"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male" ${data.gender === 'Male' ? 'selected' : ''}>Male</option>
                      <option value="Female" ${data.gender === 'Female' ? 'selected' : ''}>Female</option>
                      <option value="Other" ${data.gender === 'Other' ? 'selected' : ''}>Other</option>
                    </select>
                    ${errors[index].gender ? `
                      <span class="pd-error-text">${svgIcon('alertCircle', { size: 13 })} ${errors[index].gender}</span>
                    ` : ''}
                  </div>
                </div>

                <!-- Email -->
                <div class="pd-field">
                  <label for="pd-email-${index}">
                    ${svgIcon('mail', { size: 14 })} Email Address <span class="pd-required">*</span>
                  </label>
                  <input
                    type="email"
                    id="pd-email-${index}"
                    name="email"
                    data-index="${index}"
                    value="${data.email}"
                    placeholder="e.g. aarav@example.com"
                    class="pd-input ${errors[index].email ? 'pd-input-error' : ''}"
                  />
                  ${errors[index].email ? `
                    <span class="pd-error-text">${svgIcon('alertCircle', { size: 13 })} ${errors[index].email}</span>
                  ` : ''}
                </div>

                <!-- Phone -->
                <div class="pd-field">
                  <label for="pd-phone-${index}">
                    ${svgIcon('phone', { size: 14 })} Phone Number <span class="pd-required">*</span>
                  </label>
                  <input
                    type="tel"
                    id="pd-phone-${index}"
                    name="phone"
                    data-index="${index}"
                    value="${data.phone}"
                    placeholder="e.g. +91 98765 43210"
                    class="pd-input ${errors[index].phone ? 'pd-input-error' : ''}"
                  />
                  ${errors[index].phone ? `
                    <span class="pd-error-text">${svgIcon('alertCircle', { size: 13 })} ${errors[index].phone}</span>
                  ` : ''}
                </div>
              </div>
            `).join('')}

            <!-- Actions -->
            <div class="pd-form-actions">
              <button type="button" class="btn btn-secondary" id="pd-back-action-btn">
                ${svgIcon('arrowLeft', { size: 16 })} Back
              </button>
              <button type="submit" class="btn btn-primary fd-continue-btn" id="pd-submit-btn">
                ${svgIcon('checkCircle2', { size: 16 })} Confirm &amp; Book
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    // Hook Back buttons
    const breadcrumbBack = container.querySelector('#pd-breadcrumb-back-btn');
    if (breadcrumbBack) breadcrumbBack.onclick = handleBack;

    const actionBack = container.querySelector('#pd-back-action-btn');
    if (actionBack) actionBack.onclick = handleBack;

    // Attach input listeners for live updates and error clearing
    const inputs = container.querySelectorAll('input, select');
    inputs.forEach((input) => {
      const idx = Number(input.getAttribute('data-index'));
      const name = input.getAttribute('name');

      input.oninput = (e) => {
        formData[idx][name] = e.target.value;
        if (errors[idx][name]) {
          errors[idx][name] = '';
          // Remove error styling directly from input and clear message
          input.classList.remove('pd-input-error');
          const errorSpan = input.parentElement.querySelector('.pd-error-text');
          if (errorSpan) errorSpan.remove();
        }
      };

      input.onchange = (e) => {
        formData[idx][name] = e.target.value;
        if (errors[idx][name]) {
          errors[idx][name] = '';
          input.classList.remove('pd-input-error');
          const errorSpan = input.parentElement.querySelector('.pd-error-text');
          if (errorSpan) errorSpan.remove();
        }
      };
    });

    const form = container.querySelector('#passenger-details-form');
    if (form) form.onsubmit = handleSubmit;
  }

  render();
}
