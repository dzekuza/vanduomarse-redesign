/** The window of days a horizontally scrolled calendar renders, in days from today. */
export interface DayWindow {
  from: number;
  to: number;
}

export const INITIAL_DAY_WINDOW: DayWindow = { from: -28, to: 56 };

/** Days added at a time, and how close to an edge (in days) the scroll may get before more are added. */
const STEP = 28;
const EDGE = 7;

/** The window after scrolling to `first` (column index of the leftmost day) with `visible` days on screen. */
export function growDayWindow(window: DayWindow, first: number, visible: number): DayWindow {
  const count = window.to - window.from;
  const from = first < EDGE ? window.from - STEP : window.from;
  const to = first + visible > count - EDGE ? window.to + STEP : window.to;
  return from === window.from && to === window.to ? window : { from, to };
}
