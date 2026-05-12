/**
 * Input validation utilities
 */

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidDate(dateStr) {
  // Accepts YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(dateStr);
  return d instanceof Date && !isNaN(d);
}

function isValidTime(timeStr) {
  // Accepts HH:MM or HH:MM:SS format
  return /^\d{2}:\d{2}(:\d{2})?$/.test(timeStr);
}

module.exports = { isValidEmail, isValidDate, isValidTime };
