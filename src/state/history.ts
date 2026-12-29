export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  lastGroupKey: string | null;
  lastPushTime: number;
}

export const MAX_HISTORY_SIZE = 50;
export const SLIDER_GROUP_WINDOW_MS = 600;

export function createHistory<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
    lastGroupKey: null,
    lastPushTime: 0,
  };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  groupKey?: string,
  now = Date.now()
): HistoryState<T> {
  const isGrouped =
    Boolean(groupKey) &&
    state.lastGroupKey === groupKey &&
    now - state.lastPushTime <= SLIDER_GROUP_WINDOW_MS &&
    state.past.length > 0;

  if (isGrouped) {
    // Replace present without adding another intermediate slider entry
    return {
      ...state,
      present: next,
      future: [],
      lastGroupKey: groupKey ?? null,
      lastPushTime: now,
    };
  }

  const nextPast = [...state.past, state.present];
  if (nextPast.length > MAX_HISTORY_SIZE) {
    nextPast.shift();
  }

  return {
    past: nextPast,
    present: next,
    future: [],
    lastGroupKey: groupKey ?? null,
    lastPushTime: now,
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);
  return {
    past: nextPast,
    present: previous,
    future: [state.present, ...state.future].slice(0, MAX_HISTORY_SIZE),
    lastGroupKey: null,
    lastPushTime: 0,
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  const nextFuture = state.future.slice(1);
  return {
    past: [...state.past, state.present].slice(-MAX_HISTORY_SIZE),
    present: next,
    future: nextFuture,
    lastGroupKey: null,
    lastPushTime: 0,
  };
}
