// Core parsing logic for ISO 8601 interval expressions.
//
// The two supported interval forms are:
//   <start>/<duration>   e.g. '2024-01-01/P1M'
//   <duration>/<end>     e.g. 'P1Y2M/2024-12-31'
//
// A duration-only or date-only string is not an interval and is rejected.
// Only the subset of ISO 8601 needed for calendar intervals is implemented:
// years, months, weeks, days, hours, minutes, seconds. The 'T' separator is
// required before any time component, matching ISO 8601.

/**
 * Error thrown for any malformed interval expression.
 *
 * A dedicated class lets callers distinguish parse failures from unrelated
 * runtime errors without string matching on the message.
 */
export class Iso8601IntervalError extends Error {
  constructor(message) {
    super(message);
    this.name = 'Iso8601IntervalError';
  }
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Duration grammar: P [nY] [nM] [nW] [nD] [T [nH] [nM] [nS]]
// At least one component is required, and 'T' must be followed by a time
// component. Weeks cannot be combined with other components per ISO 8601.
const DURATION_RE = /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/;

function isValidDate(year, month, day) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  // Date.UTC normalises overflowing days, so compare the round-trip to catch
  // impossible dates such as 2024-02-31.
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function parseDate(text) {
  const m = DATE_RE.exec(text);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!isValidDate(year, month, day)) return null;
  return { year, month, day };
}

function parseDuration(text) {
  const m = DURATION_RE.exec(text);
  if (!m) return null;
  const [, years, months, weeks, days, hours, minutes, seconds] = m;
  // The regex allows an empty trailing 'T'; reject it explicitly.
  if (text.endsWith('T')) return null;
  if (!years && !months && !weeks && !days && !hours && !minutes && !seconds) {
    return null;
  }
  // ISO 8601 forbids mixing weeks with other components.
  if (weeks && (years || months || days || hours || minutes || seconds)) {
    return null;
  }
  return {
    years: years ? Number(years) : 0,
    months: months ? Number(months) : 0,
    weeks: weeks ? Number(weeks) : 0,
    days: days ? Number(days) : 0,
    hours: hours ? Number(hours) : 0,
    minutes: minutes ? Number(minutes) : 0,
    seconds: seconds ? Number(seconds) : 0,
  };
}

/**
 * Parse an ISO 8601 interval into its structured components.
 *
 * Returns an object with `start`, `end`, and `duration`. Exactly one of
 * `start` or `end` is null, depending on which side of the slash the
 * duration appeared. Dates are returned as `{year, month, day}` objects;
 * durations as `{years, months, weeks, days, hours, minutes, seconds}`.
 *
 * Throws Iso8601IntervalError on any malformed input.
 *
 * @param {string} input
 * @returns {{start: object|null, end: object|null, duration: object}}
 */
export function parseInterval(input) {
  if (typeof input !== 'string') {
    throw new Iso8601IntervalError('interval must be a string');
  }
  const slash = input.indexOf('/');
  if (slash === -1) {
    throw new Iso8601IntervalError('interval must contain a single slash');
  }
  if (input.indexOf('/', slash + 1) !== -1) {
    throw new Iso8601IntervalError('interval must contain a single slash');
  }
  const left = input.slice(0, slash);
  const right = input.slice(slash + 1);
  if (left === '' || right === '') {
    throw new Iso8601IntervalError('interval sides must not be empty');
  }

  const leftDate = parseDate(left);
  const rightDate = parseDate(right);
  const leftDuration = parseDuration(left);
  const rightDuration = parseDuration(right);

  if (leftDate && rightDuration) {
    return { start: leftDate, end: null, duration: rightDuration };
  }
  if (leftDuration && rightDate) {
    return { start: null, end: rightDate, duration: leftDuration };
  }
  if (leftDate && rightDate) {
    throw new Iso8601IntervalError(
      'interval requires a duration on one side of the slash'
    );
  }
  throw new Iso8601IntervalError('interval sides must be a date and a duration');
}

/**
 * Render a duration component object back to ISO 8601 text.
 *
 * Useful for round-tripping and for tests; it is the inverse of the duration
 * half of parseInterval.
 *
 * @param {object} duration
 * @returns {string}
 */
export function formatDuration(duration) {
  if (!duration || typeof duration !== 'object') {
    throw new Iso8601IntervalError('duration must be an object');
  }
  const fields = ['years', 'months', 'weeks', 'days', 'hours', 'minutes', 'seconds'];
  const out = [];
  let hasTime = false;
  for (const field of fields) {
    const value = duration[field];
    if (value === undefined || value === null) continue;
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Iso8601IntervalError(`invalid duration field: ${field}`);
    }
    if (value === 0) continue;
    if (field === 'hours' || field === 'minutes' || field === 'seconds') {
      if (!hasTime) {
        out.push('T');
        hasTime = true;
      }
      out.push(`${value}${field[0].toUpperCase()}`);
    } else {
      out.push(`${value}${field[0].toUpperCase()}`);
    }
  }
  if (out.length === 0) return 'P0D';
  return 'P' + out.join('');
}
