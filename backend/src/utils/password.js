import { z } from 'zod';

// Minimum 12 characters with mixed case, a digit and a symbol. Applied to every
// place a password is set (registration, admin reset, self-service change).
export const PASSWORD_MIN_LENGTH = 12;

export const strongPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(128, 'Password must be at most 128 characters')
  .refine((value) => /[a-z]/.test(value), 'Password must include a lowercase letter')
  .refine((value) => /[A-Z]/.test(value), 'Password must include an uppercase letter')
  .refine((value) => /[0-9]/.test(value), 'Password must include a number')
  .refine((value) => /[^A-Za-z0-9]/.test(value), 'Password must include a symbol');

export const PASSWORD_HINT = 'At least 12 characters, including upper/lowercase letters, a number and a symbol.';
