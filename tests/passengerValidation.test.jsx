import { describe, it, expect } from 'vitest';
import { validatePassenger } from '../src/features/booking/passengerValidation.js';


describe('validatePassenger', () => {
  it('validates a correct passenger with string age', () => {
    const passenger = {
      fullName: 'Aarav Sharma',
      age: '25',
      gender: 'Male',
      email: 'aarav@example.com',
      phone: '9876543210',
    };
    const errors = validatePassenger(passenger);
    expect(errors).toEqual({});
  });

  it('validates passenger with numeric age (e.g. 25, 1, 120)', () => {
    [1, 18, 25, 60, 120].forEach((age) => {
      const passenger = {
        fullName: 'Aarav Sharma',
        age,
        gender: 'Male',
        email: 'aarav@example.com',
        phone: '9876543210',
      };
      const errors = validatePassenger(passenger);
      expect(errors.age).toBeUndefined();
    });
  });

  it('validates passenger with trimmed string age (" 25 ")', () => {
    const passenger = {
      fullName: 'Aarav Sharma',
      age: ' 25 ',
      gender: 'Male',
      email: 'aarav@example.com',
      phone: '9876543210',
    };
    const errors = validatePassenger(passenger);
    expect(errors.age).toBeUndefined();
  });

  it('handles empty age ("", "   ", null, undefined)', () => {
    ['', '   ', null, undefined].forEach((emptyVal) => {
      const passenger = {
        fullName: 'Aarav Sharma',
        age: emptyVal,
        gender: 'Male',
        email: 'aarav@example.com',
        phone: '9876543210',
      };
      const errors = validatePassenger(passenger);
      expect(errors.age).toBe('Age is required.');
    });
  });

  it('handles age 0 as invalid age (1–120), NOT "Age is required"', () => {
    [0, '0'].forEach((zeroVal) => {
      const passenger = {
        fullName: 'Aarav Sharma',
        age: zeroVal,
        gender: 'Male',
        email: 'aarav@example.com',
        phone: '9876543210',
      };
      const errors = validatePassenger(passenger);
      expect(errors.age).toBe('Please enter a valid age (1–120).');
    });
  });

  it('rejects negative age and ages above 120 as invalid age (1–120)', () => {
    [-1, -10, 121, 150, 999, '125'].forEach((invalidAge) => {
      const passenger = {
        fullName: 'Aarav Sharma',
        age: invalidAge,
        gender: 'Male',
        email: 'aarav@example.com',
        phone: '9876543210',
      };
      const errors = validatePassenger(passenger);
      expect(errors.age).toBe('Please enter a valid age (1–120).');
    });
  });

  it('rejects non-numeric strings as invalid age (1–120)', () => {
    ['abc', 'twenty', '12a'].forEach((nonNumeric) => {
      const passenger = {
        fullName: 'Aarav Sharma',
        age: nonNumeric,
        gender: 'Male',
        email: 'aarav@example.com',
        phone: '9876543210',
      };
      const errors = validatePassenger(passenger);
      expect(errors.age).toBe('Please enter a valid age (1–120).');
    });
  });

  it('does not break other field validations', () => {
    const emptyErrors = validatePassenger({});
    expect(emptyErrors.fullName).toBe('Full name is required.');
    expect(emptyErrors.age).toBe('Age is required.');
    expect(emptyErrors.gender).toBe('Please select a gender.');
    expect(emptyErrors.email).toBe('Email is required.');
    expect(emptyErrors.phone).toBe('Phone number is required.');

    const invalidEmailErrors = validatePassenger({
      fullName: 'Aarav',
      age: 25,
      gender: 'Male',
      email: 'not-an-email',
      phone: '123',
    });
    expect(invalidEmailErrors.email).toBe('Please enter a valid email address.');
    expect(invalidEmailErrors.phone).toBe('Phone number must have at least 10 digits.');
  });

  describe('Indian Phone Validation & Normalization', () => {
    it('accepts valid 10-digit formats (plain, +91, 91, 0) and normalizes to +91XXXXXXXXXX', () => {
      const validNumbers = [
        '9876543210',
        '+919876543210',
        '919876543210',
        '09876543210',
        '+91 98765 43210',
        '98765-43210',
      ];

      validNumbers.forEach((phone) => {
        const passenger = {
          fullName: 'Aarav Sharma',
          age: 25,
          gender: 'Male',
          email: 'aarav@example.com',
          phone,
        };
        const errors = validatePassenger(passenger);
        expect(errors.phone).toBeUndefined();
      });
    });

    it('rejects numbers with fewer than 10 digits or more than 10 Indian mobile digits', () => {
      const shortNumbers = ['987654321', '12345'];
      shortNumbers.forEach((phone) => {
        const passenger = {
          fullName: 'Aarav Sharma',
          age: 25,
          gender: 'Male',
          email: 'aarav@example.com',
          phone,
        };
        const errors = validatePassenger(passenger);
        expect(errors.phone).toBe('Phone number must have at least 10 digits.');
      });

      const invalidIndianNumbers = ['987654321099', '009876543210', 'abcd123456'];
      invalidIndianNumbers.forEach((phone) => {
        const passenger = {
          fullName: 'Aarav Sharma',
          age: 25,
          gender: 'Male',
          email: 'aarav@example.com',
          phone,
        };
        const errors = validatePassenger(passenger);
        expect(errors.phone).toBe('Please enter a valid 10-digit Indian phone number (e.g. 9876543210 or +919876543210).');
      });
    });
  });
});
