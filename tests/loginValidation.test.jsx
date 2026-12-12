import { describe, it, expect } from 'vitest';
import {
  MIN_PASSWORD_LENGTH,
  validateLoginForm,
  validateSignUpPassword,
  validateSignUpForm,
} from '../src/features/auth/loginValidation.js';

describe('validateLoginForm', () => {
  it('accepts a valid email and password', () => {
    expect(validateLoginForm({ email: 'demo@flyeasy.test', password: 'FlyEasy@123' })).toEqual({});
  });

  it('trims the email before validating', () => {
    expect(validateLoginForm({ email: '  demo@flyeasy.test ', password: 'FlyEasy@123' })).toEqual({});
  });

  it('reports missing fields', () => {
    const errors = validateLoginForm({ email: '', password: '' });
    expect(errors.email).toBe('Email is required.');
    expect(errors.password).toBe('Password is required.');
  });

  it('reports an invalid email format', () => {
    expect(validateLoginForm({ email: 'not-an-email', password: 'FlyEasy@123' }).email).toBe(
      'Please enter a valid email address.'
    );
  });

  it('reports a password shorter than the minimum length', () => {
    expect(validateLoginForm({ email: 'demo@flyeasy.test', password: 'short' }).password).toBe(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
    );
    expect(
      validateLoginForm({ email: 'demo@flyeasy.test', password: 'a'.repeat(MIN_PASSWORD_LENGTH) }).password
    ).toBeUndefined();
  });

  it('handles missing input safely', () => {
    const errors = validateLoginForm();
    expect(errors.email).toBe('Email is required.');
    expect(errors.password).toBe('Password is required.');
  });
});

describe('validateSignUpPassword', () => {
  it('requires a password', () => {
    expect(validateSignUpPassword('')).toBe('Password is required.');
    expect(validateSignUpPassword(null)).toBe('Password is required.');
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(validateSignUpPassword('Pass1')).toBe(
      'Password must be at least 8 characters and contain at least one letter and one number.'
    );
  });

  it('rejects passwords without numbers', () => {
    expect(validateSignUpPassword('PasswordOnly')).toBe(
      'Password must be at least 8 characters and contain at least one letter and one number.'
    );
  });

  it('rejects passwords without letters', () => {
    expect(validateSignUpPassword('12345678')).toBe(
      'Password must be at least 8 characters and contain at least one letter and one number.'
    );
  });

  it('accepts passwords with 8+ characters, letters and numbers', () => {
    expect(validateSignUpPassword('Password123')).toBeNull();
    expect(validateSignUpPassword('flyEasy2026!')).toBeNull();
  });
});

describe('validateSignUpForm', () => {
  it('accepts valid signup data', () => {
    const data = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'SecurePass1',
      confirmPassword: 'SecurePass1',
    };
    expect(validateSignUpForm(data)).toEqual({});
  });

  it('requires all fields', () => {
    const errors = validateSignUpForm({});
    expect(errors.name).toBe('Full name is required.');
    expect(errors.email).toBe('Email is required.');
    expect(errors.password).toBe('Password is required.');
    expect(errors.confirmPassword).toBe('Please confirm your password.');
  });

  it('detects password mismatch', () => {
    const data = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'SecurePass1',
      confirmPassword: 'DifferentPass2',
    };
    const errors = validateSignUpForm(data);
    expect(errors.confirmPassword).toBe('Passwords do not match.');
  });

  it('validates email format', () => {
    const data = {
      name: 'John Doe',
      email: 'invalid-email',
      password: 'SecurePass1',
      confirmPassword: 'SecurePass1',
    };
    const errors = validateSignUpForm(data);
    expect(errors.email).toBe('Please enter a valid email address.');
  });
});
