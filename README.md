# ts-iso-8601-interval

Parses ISO 8601 interval expressions such as `2024-01-01/P1M` and `P1Y2M/2024-12-31` into structured start, end, and duration components.

```js
import { parseInterval, formatDuration } from 'ts-iso-8601-interval';

const interval = parseInterval('2024-01-01/P1M');
// interval.start    -> { year: 2024, month: 1, day: 1 }
// interval.end      -> null
// interval.duration -> { years: 0, months: 1, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 }

const reverse = parseInterval('P1Y2M/2024-12-31');
// reverse.start    -> null
// reverse.end      -> { year: 2024, month: 12, day: 31 }
// reverse.duration -> { years: 1, months: 2, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 }

formatDuration(reverse.duration); // 'P1Y2M'
```

## Why this exists

An interval string carries two of three pieces of information: a start, an end, and a duration. The missing piece is not always on the same side, so callers cannot assume `start` is non-null. This library makes that asymmetry explicit in the return type: exactly one of `start` and `end` is `null`, and the duration is always present.

The trade-off is scope. Only the calendar-interval subset of ISO 8601 is accepted: dates without a time zone, and durations built from years, months, weeks, days, hours, minutes, and seconds. Ordinal dates, week dates, and offset-bearing timestamps are rejected rather than guessed at. That keeps the parser small and its behaviour predictable.

## The awkward edge

Weeks are special in ISO 8601: a duration may use weeks on their own, but not mixed with other components. `P2W` is valid; `P1W2D` is not. The parser enforces this and throws `Iso8601IntervalError` rather than silently accepting a form that other tools interpret differently.

Impossible calendar dates such as `2024-02-31` are also rejected, so `parseInterval` can throw even when the shape of the string looks correct.

## API

- `parseInterval(input: string)` — returns `{ start, end, duration }`. Throws `Iso8601IntervalError` on malformed input.
- `formatDuration(duration)` — renders a duration component object back to ISO 8601 text. A duration with no non-zero fields formats as `P0D`.
- `Iso8601IntervalError` — the error class thrown by both functions.
