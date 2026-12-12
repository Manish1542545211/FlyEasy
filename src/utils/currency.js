// Centralized currency conversion and formatting utility for FlyEasy.
//
// Rules:
// 1. All customer-facing prices are displayed in Indian Rupees (₹).
// 2. Duffel provider amounts and currencies (EUR, USD, etc.) are strictly preserved internally.
// 3. Provider payment calls send ONLY provider amounts/currencies, NEVER converted INR.
// 4. Configurable exchange rate table for college demonstration.

export const EXCHANGE_RATES_TO_INR = {
  INR: 1,
  EUR: 90.0,
  USD: 85.0,
  GBP: 108.0,
  AED: 23.0,
  SGD: 64.0,
  AUD: 55.0,
  CAD: 62.0,
};

/**
 * Converts any amount from a given currency to Indian Rupees (INR).
 *
 * @param {number|string} amount Provider amount
 * @param {string} fromCurrency Provider currency code (e.g. 'EUR', 'USD', 'INR')
 * @returns {number} Converted integer amount in INR
 */
export function convertToINR(amount, fromCurrency = 'INR') {
  const numeric = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  if (!numeric || isNaN(numeric)) return 0;

  const curr = String(fromCurrency || 'INR').trim().toUpperCase();
  const rate = EXCHANGE_RATES_TO_INR[curr] ?? 90.0;
  return Math.round(numeric * rate);
}

/**
 * Formats an amount with the Indian Rupee symbol (₹) and Indian number grouping.
 * E.g. 7740 -> "₹7,740"
 *
 * @param {number|string} inrAmount Amount in INR
 * @returns {string} Formatted INR price string
 */
export function formatINRDisplay(inrAmount) {
  const numeric = typeof inrAmount === 'number' ? inrAmount : parseFloat(inrAmount) || 0;
  return `₹${Math.round(numeric).toLocaleString('en-IN')}`;
}

/**
 * Converts a provider amount to INR and formats it as ₹X,XXX.
 *
 * @param {number|string} amount Provider amount
 * @param {string} fromCurrency Provider currency code
 * @returns {string} Formatted INR price string (e.g. "₹7,740")
 */
export function formatPriceINR(amount, fromCurrency = 'INR') {
  const curr = String(fromCurrency || 'INR').trim().toUpperCase();
  const inr = curr === 'INR' ? Math.round(Number(amount) || 0) : convertToINR(amount, curr);
  return formatINRDisplay(inr);
}

/**
 * Creates a split price model clearly separating display amounts from provider amounts.
 *
 * @param {number|string} rawAmount Raw provider amount
 * @param {string} rawCurrency Raw provider currency
 * @returns {{ displayAmount: number, displayCurrency: string, displayFormatted: string, providerAmount: string, providerCurrency: string }}
 */
export function createPriceBreakdown(rawAmount, rawCurrency = 'INR') {
  const providerCurrency = String(rawCurrency || 'INR').trim().toUpperCase();
  const providerAmount = typeof rawAmount === 'number' ? rawAmount.toFixed(2) : String(rawAmount || '0.00');
  const displayAmount = convertToINR(rawAmount, providerCurrency);

  return {
    displayAmount,
    displayCurrency: 'INR',
    displayFormatted: formatINRDisplay(displayAmount),
    providerAmount,
    providerCurrency,
  };
}
