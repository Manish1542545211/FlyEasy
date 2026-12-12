import { useState, useEffect, useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import Breadcrumb from '../components/Breadcrumb.jsx';
import { getAllFlights, verifyOffer, createFlightOrder } from '../services/flightsService.js';
import { useBookings } from '../context/BookingsContext.jsx';
import AuthContext from '../context/AuthContext.jsx';
import {
  createPassengerForms,
  validateAllPassengers,
  validatePassengerField,
  normalizeIndianPhone,
  buildBookingPayload,
} from '../features/booking/passengerValidation.js';
import { totalPrice as calcTotalPrice } from '../features/booking/pricing.js';
import { convertToINR, formatINR } from '../utils/format.js';

export function PassengerDetailsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addBooking } = useBookings();
  const auth = useContext(AuthContext);
  const user = auth?.user || null;

  const flightId = searchParams.get('flightId') || '';
  const seatsParam = searchParams.get('seats') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const departDate = searchParams.get('departDate') || '';
  const passengers = searchParams.get('passengers') || '1';
  const cabinClass = searchParams.get('cabinClass') || 'Economy';
  const seatServiceIdsParam = searchParams.get('seatServiceIds') || '';
  const seatServiceIds = seatServiceIdsParam ? seatServiceIdsParam.split(',').filter(Boolean) : [];

  const seatsList = seatsParam ? seatsParam.split(',').filter(Boolean) : [];
  const parsedCount = Number(passengers);
  const passengerCount = seatsList.length || (Number.isInteger(parsedCount) && parsedCount > 0 ? parsedCount : 1);

  const [flight, setFlight] = useState(() => getAllFlights().find((f) => f.id === flightId) || null);
  const [isVerifyingFlight, setIsVerifyingFlight] = useState(() => !flight && Boolean(flightId?.startsWith('off_')));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Restore flight data if page was refreshed directly
  useEffect(() => {
    if (!flight && flightId?.startsWith('off_')) {
      let isMounted = true;
      setIsVerifyingFlight(true);
      verifyOffer(flightId, { cabinClass })
        .then((result) => {
          if (!isMounted) return;
          if (result.success && result.flight) {
            setFlight(result.flight);
          }
          setIsVerifyingFlight(false);
        })
        .catch(() => {
          if (isMounted) setIsVerifyingFlight(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [flight, flightId, cabinClass]);

  const [formData, setFormData] = useState(() => createPassengerForms(passengerCount));
  const [errors, setErrors] = useState(() => Array.from({ length: passengerCount }, () => ({})));
  const [touched, setTouched] = useState(() => Array.from({ length: passengerCount }, () => ({})));

  function handleFieldChange(index, field, value) {
    setFormData((prev) => {
      return prev.map((p, i) => (i === index ? { ...p, [field]: value } : p));
    });

    // If the field was already touched, validate inline immediately
    if (touched[index]?.[field]) {
      const err = validatePassengerField(field, value);
      setErrors((prev) =>
        prev.map((e, i) => {
          if (i !== index) return e;
          const copy = { ...e };
          if (err) copy[field] = err;
          else delete copy[field];
          return copy;
        })
      );
    } else {
      // Clear error while typing before blur
      setErrors((prev) =>
        prev.map((e, i) => {
          if (i !== index) return e;
          const copy = { ...e };
          delete copy[field];
          return copy;
        })
      );
    }
  }

  function handleFieldBlur(index, field) {
    setTouched((prev) =>
      prev.map((t, i) => (i === index ? { ...t, [field]: true } : t))
    );
    const value = formData[index]?.[field];
    const err = validatePassengerField(field, value);
    setErrors((prev) =>
      prev.map((e, i) => {
        if (i !== index) return e;
        const copy = { ...e };
        if (err) copy[field] = err;
        else delete copy[field];
        return copy;
      })
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    // Mark all touched and validate all
    setTouched(Array.from({ length: passengerCount }, () => ({
      fullName: true,
      age: true,
      gender: true,
      email: true,
      phone: true,
    })));

    const newErrors = validateAllPassengers(formData);
    const hasErrors = newErrors.some((errObj) => Object.values(errObj).some(Boolean));
    setErrors(newErrors);
    if (hasErrors) return;

    setSubmitError('');
    setIsSubmitting(true);

    try {
      const isDuffelFlight = Boolean(flightId && flightId.startsWith('off_'));
      let duffelOrderResult = null;

      // Normalize phone numbers for each passenger to +91XXXXXXXXXX
      const normalizedPassengers = formData.map((p) => ({
        ...p,
        phone: normalizeIndianPhone(p.phone) || p.phone,
      }));

      if (isDuffelFlight) {
        duffelOrderResult = await createFlightOrder({
          offerId: flight?.offerId || flightId,
          passengers: normalizedPassengers,
          services: seatServiceIds,
        });

        if (!duffelOrderResult.success) {
          setIsSubmitting(false);
          setSubmitError(duffelOrderResult.message || 'Unable to create booking with flight service.');
          return;
        }
      }

      const isDuffelOffer = Boolean(flight?.offerId || flight?.id?.startsWith('off_'));
      const flightPriceINR = flight.displayAmount || (flight.currency === 'INR' ? flight.price : convertToINR(flight.price, flight.currency));
      const calculatedTotalINR = isDuffelOffer ? flightPriceINR * passengerCount : calcTotalPrice(flightPriceINR, cabinClass, passengerCount);

      const providerAmount = duffelOrderResult?.order?.totalAmount || String(flight.providerAmount || flight.price);
      const providerCurrency = duffelOrderResult?.order?.totalCurrency || flight.providerCurrency || flight.currency || 'INR';

      const inrTotal = providerCurrency === 'INR'
        ? Math.round(parseFloat(providerAmount))
        : convertToINR(parseFloat(providerAmount), providerCurrency) || calculatedTotalINR;

      const basePayload = buildBookingPayload({
        formData: normalizedPassengers,
        seatsList,
        flight,
        departDate,
        cabinClass,
        totalPrice: inrTotal,
      });

      const finalPayload = {
        ...basePayload,
        userId: user?.uid || null,
        price: inrTotal,
        displayAmount: inrTotal,
        displayCurrency: 'INR',
        providerAmount,
        providerCurrency,
        currency: 'INR',
        status: duffelOrderResult?.order?.status || 'Confirmed',
        providerStatus: duffelOrderResult?.order?.providerStatus || 'confirmed',
        ...(duffelOrderResult?.order
          ? {
              isDuffelTestOrder: true,
              duffelOrderId: duffelOrderResult.order.id,
              bookingReference: duffelOrderResult.order.bookingReference,
              id: duffelOrderResult.order.bookingReference || duffelOrderResult.order.id,
              duffelServices: duffelOrderResult.order.services || [],
              duffelPassengers: duffelOrderResult.order.passengers || [],
            }
          : {}),
      };

      const createdBooking = addBooking(finalPayload);
      navigate(`/confirmation/${createdBooking.id}`);
    } catch (err) {
      console.error('[Passenger Details Error]', err);
      setIsSubmitting(false);
      setSubmitError('An unexpected error occurred while processing your booking. Please try again.');
    }
  }

  function handleBack() {
    const qs = new URLSearchParams({
      from,
      to,
      departDate,
      passengers,
      cabinClass,
    }).toString();
    navigate(`/seat-selection/${flightId}?${qs}`);
  }

  if (isVerifyingFlight) {
    return (
      <div className="passenger-details-page animate-fade-in">
        <div className="loading-card glass-panel text-center" style={{ margin: '60px auto' }}>
          <div className="ai-orb-pulse">
            <Icon name="plane" size={32} />
          </div>
          <h3 className="loading-title">Verifying Traveler Details...</h3>
          <p className="loading-subtitle">
            Connecting to airline reservations service.
          </p>
          <div className="loading-bar-wrap">
            <div className="loading-bar-progress"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!flight) {
    return (
      <div className="passenger-details-page animate-fade-in">
        <div className="fd-not-found glass-panel">
          <Icon name="plane" size={48} />
          <h2>Flight Not Found</h2>
          <p>Could not find the selected flight. Please go back and try again.</p>
          <button type="button" className="btn btn-primary" id="pd-not-found-back-btn" onClick={() => navigate('/book')}>
            <Icon name="arrowLeft" size={16} /> Back to Search
          </button>
        </div>
      </div>
    );
  }

  const isDuffelOffer = Boolean(flight.offerId || flight.id?.startsWith('off_'));
  const flightPriceINR = flight.displayAmount || (flight.currency === 'INR' ? flight.price : convertToINR(flight.price, flight.currency));
  const totalFlightPrice = isDuffelOffer ? flightPriceINR * passengerCount : calcTotalPrice(flightPriceINR, cabinClass, passengerCount);

  return (
    <div className="passenger-details-page animate-fade-in">
      <Breadcrumb
        backLabel="Back to Seat Selection"
        backId="pd-breadcrumb-back-btn"
        onBack={handleBack}
        steps={['Search', 'Results', 'Details', 'Seat']}
        active="Passenger Details"
      />

      <div className="pd-container">
        <div className="pd-header-block">
          <h1 className="pd-page-title">Traveler &amp; Contact Details</h1>
          <p className="pd-page-subtitle">
            Please enter passenger details exactly as they appear on official government identification.
          </p>
        </div>

        {/* Top Flight & Seat Summary Card */}
        <div className="pd-summary glass-panel">
          <div className="pd-summary-grid">
            <div className="pd-summary-item">
              <span className="pd-summary-label">Flight</span>
              <span className="pd-summary-value">{flight.id?.startsWith('off_') ? 'Air India' : (flight.airline || 'Air India')} — {flight.flightNumber}</span>
            </div>
            <div className="pd-summary-item">
              <span className="pd-summary-label">Route</span>
              <span className="pd-summary-value">
                {flight.fromCity} ({flight.from}) → {flight.toCity} ({flight.to})
              </span>
            </div>
            <div className="pd-summary-item">
              <span className="pd-summary-label">Selected Seat{seatsList.length > 1 ? 's' : ''}</span>
              <span className="pd-summary-value">
                {seatsList.length > 0 ? (
                  seatsList.map((seat, i) => (
                    <span key={i} className="pd-seat-badge">{seat}{i < seatsList.length - 1 ? ' ' : ''}</span>
                  ))
                ) : (
                  <span className="pd-unassigned-badge">Assigned at check-in</span>
                )}
              </span>
            </div>
            <div className="pd-summary-item">
              <span className="pd-summary-label">Cabin Class</span>
              <span className="pd-summary-value">{cabinClass}</span>
            </div>
            <div className="pd-summary-item">
              <span className="pd-summary-label">Total Fare</span>
              <span className="pd-summary-value pd-price-highlight">
                ₹{totalFlightPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Passenger Forms */}
        <form id="passenger-details-form" noValidate onSubmit={handleSubmit}>
          {formData.map((data, index) => (
            <div key={index} className="pd-form glass-panel pd-passenger-section">
              <div className="pd-section-header">
                <div className="pd-section-title-wrap">
                  <span className="pax-badge">P{index + 1}</span>
                  <h2 className="pd-form-title">
                    Passenger {index + 1}
                  </h2>
                </div>
                {seatsList[index] && (
                  <span className="pd-seat-tag">
                    <Icon name="armchair" size={14} /> Seat {seatsList[index]}
                  </span>
                )}
              </div>

              {/* Full Name */}
              <div className="pd-field">
                <label htmlFor={`pd-fullName-${index}`}>
                  <Icon name="user" size={14} /> Full Name <span className="pd-required">*</span>
                </label>
                <input
                  type="text"
                  id={`pd-fullName-${index}`}
                  name="fullName"
                  value={data.fullName}
                  placeholder="e.g. Aarav Sharma"
                  className={`pd-input${errors[index]?.fullName ? ' pd-input-error' : ''}`}
                  onChange={(e) => handleFieldChange(index, 'fullName', e.target.value)}
                  onBlur={() => handleFieldBlur(index, 'fullName')}
                />
                {errors[index]?.fullName && (
                  <span className="pd-error-text">
                    <Icon name="alertCircle" size={13} /> {errors[index].fullName}
                  </span>
                )}
              </div>

              {/* Age & Gender */}
              <div className="pd-field-row">
                <div className="pd-field">
                  <label htmlFor={`pd-age-${index}`}>
                    Age <span className="pd-required">*</span>
                  </label>
                  <input
                    type="number"
                    id={`pd-age-${index}`}
                    name="age"
                    value={data.age ?? ''}
                    placeholder="e.g. 25"
                    min="1"
                    max="120"
                    className={`pd-input${errors[index]?.age ? ' pd-input-error' : ''}`}
                    onChange={(e) => handleFieldChange(index, 'age', e.target.value)}
                    onInput={(e) => handleFieldChange(index, 'age', e.target.value)}
                    onBlur={() => handleFieldBlur(index, 'age')}
                  />

                  {errors[index]?.age && (
                    <span className="pd-error-text">
                      <Icon name="alertCircle" size={13} /> {errors[index].age}
                    </span>
                  )}
                </div>

                <div className="pd-field">
                  <label htmlFor={`pd-gender-${index}`}>
                    Gender <span className="pd-required">*</span>
                  </label>
                  <select
                    id={`pd-gender-${index}`}
                    name="gender"
                    value={data.gender}
                    className={`pd-input${errors[index]?.gender ? ' pd-input-error' : ''}`}
                    onChange={(e) => handleFieldChange(index, 'gender', e.target.value)}
                    onBlur={() => handleFieldBlur(index, 'gender')}
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors[index]?.gender && (
                    <span className="pd-error-text">
                      <Icon name="alertCircle" size={13} /> {errors[index].gender}
                    </span>
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div className="pd-contact-subgroup">
                <h3 className="pd-subgroup-title">
                  <Icon name="mail" size={14} /> Contact Details (For E-Ticket &amp; Flight Updates)
                </h3>
                <div className="pd-field-row">
                  {/* Email */}
                  <div className="pd-field">
                    <label htmlFor={`pd-email-${index}`}>
                      <Icon name="mail" size={13} /> Email Address <span className="pd-required">*</span>
                    </label>
                    <input
                      type="email"
                      id={`pd-email-${index}`}
                      name="email"
                      value={data.email}
                      placeholder="e.g. aarav@example.com"
                      className={`pd-input${errors[index]?.email ? ' pd-input-error' : ''}`}
                      onChange={(e) => handleFieldChange(index, 'email', e.target.value)}
                      onBlur={() => handleFieldBlur(index, 'email')}
                    />
                    {errors[index]?.email && (
                      <span className="pd-error-text">
                        <Icon name="alertCircle" size={13} /> {errors[index].email}
                      </span>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="pd-field">
                    <label htmlFor={`pd-phone-${index}`}>
                      <Icon name="phone" size={13} /> Phone Number <span className="pd-required">*</span>
                    </label>
                    <input
                      type="tel"
                      id={`pd-phone-${index}`}
                      name="phone"
                      value={data.phone}
                      placeholder="e.g. 9876543210 or +91 98765 43210"
                      className={`pd-input${errors[index]?.phone ? ' pd-input-error' : ''}`}
                      onChange={(e) => handleFieldChange(index, 'phone', e.target.value)}
                      onBlur={() => handleFieldBlur(index, 'phone')}
                    />
                    {errors[index]?.phone && (
                      <span className="pd-error-text">
                        <Icon name="alertCircle" size={13} /> {errors[index].phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Error Message Banner */}
          {submitError && (
            <div
              className="ss-error-msg animate-fade-in"
              id="pd-error-banner"
              style={{
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
              role="alert"
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="alertCircle" size={18} /> {submitError}
              </span>
              {submitError.toLowerCase().includes('expired') && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate('/book')}
                >
                  <Icon name="arrowLeft" size={14} /> Search New Flights
                </button>
              )}
            </div>
          )}

          {/* Navigation Actions */}
          <div className="fd-actions">
            <button
              type="button"
              className="btn btn-secondary fd-back-action"
              id="pd-back-action-btn"
              onClick={handleBack}
            >
              <Icon name="arrowLeft" size={16} /> Back to Seat Selection
            </button>
            <button
              type="submit"
              className="btn btn-primary fd-continue-btn"
              id="pd-confirm-booking-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Icon name="rotateCw" className="login-spin-icon" size={16} /> Confirming Booking with Airline...
                </>
              ) : (
                <>
                  Confirm &amp; Book Flight (₹{totalFlightPrice.toLocaleString('en-IN')}) <Icon name="arrowRight" size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PassengerDetailsPage;
