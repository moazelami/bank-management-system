/**
 * Shared utility helpers — extracted from root app.js.
 * Pure functions only; no HTTP or database knowledge.
 */

const ORA_MESSAGES = {
  'ORA-00001': 'A record with the same unique value already exists.',
  'ORA-01400': 'A required field is missing.',
  'ORA-01722': 'A number field contains invalid characters.',
  'ORA-01861': 'A date field has an invalid format.',
  'ORA-02290': 'The data violates a database check constraint.',
  'ORA-02291': 'The selected related record does not exist.',
  'ORA-02292': 'This record cannot be deleted because other records depend on it.',
  'ORA-12899': 'A value is too long.',
  'ORA-20001': 'Amount must be greater than zero.',
  'ORA-20002': 'The account is not active.',
  'ORA-20003': 'Account not found.',
  'ORA-20004': 'Insufficient balance.',
  'ORA-20005': 'Cannot transfer to the same account.',
  'ORA-20006': 'The accounts use different currencies.',
  'ORA-20010': 'Client must be at least 18 years old.',
  'ORA-20011': 'Employee must be at least 18 years old.',
  'ORA-20012': 'The manager must work in the branch they manage.',
  'ORA-20013': 'Manager employee not found.',
  'ORA-20014': 'A closed account must have a zero balance.',
  'ORA-20015': 'Card expiry date must be in the future.',
  'ORA-20016': 'Cannot issue a card for a closed account.',
  'ORA-20017': 'Card account not found.',
  'ORA-20018': 'Source account is not active.',
  'ORA-20019': 'Destination account is not active.',
  'ORA-20020': 'Transfer accounts must have the same currency.',
  'ORA-20021': 'Transaction account not found.'
};

function lowerKeys(object) {
  const result = {};
  for (const [key, value] of Object.entries(object || {})) {
    result[key.toLowerCase()] = value;
  }
  return result;
}

function clean(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

function numberOrNull(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function isDigits(value, min, max) {
  return new RegExp(`^[0-9]{${min},${max}}$`).test(value);
}

function isEmail(value) {
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
}

function dateInput(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function formatDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB');
}

function formatDateTime(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

function friendlyError(error) {
  const match = String(error && error.message).match(/ORA-\d{5}/);
  if (match) return ORA_MESSAGES[match[0]] || 'The database rejected this operation.';
  if (String(error && error.message).includes('NJS-')) {
    return 'Could not connect to the database. Check the server configuration.';
  }
  return 'The operation could not be completed. Please check the entered data.';
}

function redirectMessage(res, pathname, type, message) {
  const separator = pathname.includes('?') ? '&' : '?';
  res.redirect(`${pathname}${separator}${type}=${encodeURIComponent(message)}`);
}

module.exports = {
  lowerKeys,
  clean,
  numberOrNull,
  isDigits,
  isEmail,
  dateInput,
  formatDate,
  formatDateTime,
  money,
  ORA_MESSAGES,
  friendlyError,
  redirectMessage
};