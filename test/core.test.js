import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseInterval,
  formatDuration,
  Iso8601IntervalError,
} from '../src/index.js';

test('parses start/duration', () => {
  const result = parseInterval('2024-01-01/P1M');
  assert.deepEqual(result, {
    start: { year: 2024, month: 1, day: 1 },
    end: null,
    duration: { years: 0, months: 1, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 },
  });
});

test('parses duration/end', () => {
  const result = parseInterval('P1Y2M/2024-12-31');
  assert.deepEqual(result, {
    start: null,
    end: { year: 2024, month: 12, day: 31 },
    duration: { years: 1, months: 2, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 },
  });
});

test('parses full duration with time components', () => {
  const result = parseInterval('2024-03-01/P1Y2M3DT4H5M6S');
  assert.deepEqual(result.duration, {
    years: 1, months: 2, weeks: 0, days: 3,
    hours: 4, minutes: 5, seconds: 6,
  });
});

test('parses weeks-only duration', () => {
  const result = parseInterval('P2W/2024-06-01');
  assert.deepEqual(result.duration, {
    years: 0, months: 0, weeks: 2, days: 0,
    hours: 0, minutes: 0, seconds: 0,
  });
  assert.deepEqual(result.end, { year: 2024, month: 6, day: 1 });
});

test('rejects mixing weeks with other components', () => {
  assert.throws(() => parseInterval('P1W2D/2024-01-01'), Iso8601IntervalError);
});

test('rejects two dates', () => {
  assert.throws(() => parseInterval('2024-01-01/2024-02-01'), Iso8601IntervalError);
});

test('rejects two durations', () => {
  assert.throws(() => parseInterval('P1M/P2M'), Iso8601IntervalError);
});

test('rejects missing slash', () => {
  assert.throws(() => parseInterval('2024-01-01'), Iso8601IntervalError);
});

test('rejects multiple slashes', () => {
  assert.throws(() => parseInterval('2024-01-01/P1M/extra'), Iso8601IntervalError);
});

test('rejects empty side', () => {
  assert.throws(() => parseInterval('/P1M'), Iso8601IntervalError);
  assert.throws(() => parseInterval('2024-01-01/'), Iso8601IntervalError);
});

test('rejects impossible calendar dates', () => {
  assert.throws(() => parseInterval('2024-02-31/P1D'), Iso8601IntervalError);
  assert.throws(() => parseInterval('2023-02-29/P1D'), Iso8601IntervalError);
});

test('accepts leap day on a leap year', () => {
  const result = parseInterval('2024-02-29/P1D');
  assert.deepEqual(result.start, { year: 2024, month: 2, day: 29 });
});

test('rejects bare P duration', () => {
  assert.throws(() => parseInterval('P/2024-01-01'), Iso8601IntervalError);
});

test('rejects trailing T with no time component', () => {
  assert.throws(() => parseInterval('2024-01-01/PT'), Iso8601IntervalError);
});

test('rejects non-string input', () => {
  assert.throws(() => parseInterval(42), Iso8601IntervalError);
});

test('formats zero duration as P0D', () => {
  const d = { years: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  assert.equal(formatDuration(d), 'P0D');
});

test('formats a mixed duration', () => {
  const d = { years: 1, months: 2, weeks: 0, days: 3, hours: 4, minutes: 5, seconds: 6 };
  assert.equal(formatDuration(d), 'P1Y2M3DT4H5M6S');
});

test('round-trips a duration through format and parse', () => {
  const original = '2024-05-05/P3M2DT1H';
  const parsed = parseInterval(original);
  const text = formatDuration(parsed.duration);
  const again = parseInterval(`2024-05-05/${text}`);
  assert.deepEqual(again.duration, parsed.duration);
});

test('formatDuration rejects negative fields', () => {
  assert.throws(
    () => formatDuration({ years: -1, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 }),
    Iso8601IntervalError
  );
});

test('formatDuration rejects non-object input', () => {
  assert.throws(() => formatDuration(null), Iso8601IntervalError);
});
