// Public entry point for ts-iso-8601-interval.
// Re-exports the small, focused surface defined in core.js so consumers can
// import from the package root without knowing the internal file layout.
export {
  parseInterval,
  formatDuration,
  Iso8601IntervalError,
} from './core.js';
