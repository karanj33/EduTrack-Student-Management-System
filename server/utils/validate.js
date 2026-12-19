const mongoose = require('mongoose');
const crypto = require('crypto');

/** Escapes a string so it can be safely embedded in a RegExp (search input). */
const escapeRegExp = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when the value is a canonical 24-character hexadecimal ObjectId. */
const isValidObjectId = (value) => (
  typeof value === 'string'
  && /^[0-9a-fA-F]{24}$/.test(value)
  && mongoose.Types.ObjectId.isValid(value)
);

/**
 * Normalizes a date to UTC midnight so attendance uniqueness checks are
 * timezone-safe: "2026-12-19" and "2026-12-19T10:00:00Z" map to the same day.
 */
const normalizeToDay = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

/** True when the given date is strictly after today (UTC). */
const isFutureDate = (value) => {
  const date = normalizeToDay(value);
  if (!date) return false;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return date > today;
};

/**
 * Generates a human-friendly temporary password for newly created student
 * accounts, e.g. "Edu@7f3k9q". The student must change it on first login.
 */
const generateTemporaryPassword = () => {
  const suffix = crypto.randomBytes(4).toString('hex');
  return `Edu@${suffix}`;
};

/** Basic email format check (server-side, never trust the client alone). */
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

module.exports = {
  escapeRegExp,
  isValidObjectId,
  normalizeToDay,
  isFutureDate,
  generateTemporaryPassword,
  isValidEmail,
};
