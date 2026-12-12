// Auth form validation. Pure functions, unit-testable and shared by login/signup.

export const MIN_PASSWORD_LENGTH = 8;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_LETTER_REGEX = /[a-zA-Z]/;
export const PASSWORD_NUMBER_REGEX = /[0-9]/;

/** Validates password rules for Sign Up: >= 8 characters, at least 1 letter, at least 1 number. */
export function validateSignUpPassword(password) {
  const str = String(password ?? '');
  if (!str) {
    return 'Password is required.';
  }
  if (
    str.length < MIN_PASSWORD_LENGTH ||
    !PASSWORD_LETTER_REGEX.test(str) ||
    !PASSWORD_NUMBER_REGEX.test(str)
  ) {
    return 'Password must be at least 8 characters and contain at least one letter and one number.';
  }
  return null;
}

/** Returns field errors for sign-up form. */
export function validateSignUpForm(data) {
  const errs = {};
  const name = String(data?.name ?? '').trim();
  const email = String(data?.email ?? '').trim();
  const password = String(data?.password ?? '');
  const confirmPassword = String(data?.confirmPassword ?? '');

  if (!name) {
    errs.name = 'Full name is required.';
  }

  if (!email) {
    errs.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errs.email = 'Please enter a valid email address.';
  }

  const passwordError = validateSignUpPassword(password);
  if (passwordError) {
    errs.password = passwordError;
  }

  if (!confirmPassword) {
    errs.confirmPassword = 'Please confirm your password.';
  } else if (password && confirmPassword !== password) {
    errs.confirmPassword = 'Passwords do not match.';
  }

  return errs;
}

/** Returns field errors for login form. Only checks presence and minimum length to avoid blocking valid accounts. */
export function validateLoginForm(data) {
  const errs = {};
  const email = String(data?.email ?? '').trim();
  const password = String(data?.password ?? '');

  if (!email) {
    errs.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errs.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errs.password = 'Password is required.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errs.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return errs;
}
