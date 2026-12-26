import type { OpenDayState, SaveProgress } from '../content/types';

/** Pure helpers for the parent-set real-time day/night cycle. All timestamps are epoch milliseconds. */
export function dayDurationMs(dayMinutes: number): number { return Math.max(1, Math.min(60, Math.round(Number(dayMinutes) || 5))) * 60_000; }

/** Called once when the app launches (before the title/day starts): a rested save wakes into a fresh morning; a day save gets a fresh timer; a night save stays night until the child goes home to rest. */
export function prepareDayOnLaunch(progress: SaveProgress, durationMs: number, now: number): { wokeNewDay: boolean; changed: boolean } {
  const day = progress.day; const before = JSON.stringify(day);
  if (day.phase === 'rested') progress.day = { day: Math.min(9999, day.day + 1), phase: 'day', startedAt: now, endsAt: now + durationMs };
  else if (day.phase === 'day') progress.day = { day: day.day, phase: 'day', startedAt: now, endsAt: now + durationMs };
  else progress.day = { day: day.day, phase: 'night', startedAt: null, endsAt: null };
  return { wokeNewDay: day.phase === 'rested', changed: JSON.stringify(progress.day) !== before };
}

/** Parent changed the daytime length while a day is running: restart the current day's countdown with the new length. */
export function applyDayDurationChange(progress: SaveProgress, durationMs: number, now: number): void {
  if (progress.day.phase === 'day') progress.day = { day: progress.day.day, phase: 'day', startedAt: now, endsAt: now + durationMs };
}

/** Advance the clock. Returns 'nightfall' exactly on the day→night transition (so callers can clear spawns & notify). */
export function tickDay(day: OpenDayState, now: number): 'none' | 'nightfall' {
  if (day.phase === 'day' && day.endsAt != null && now >= day.endsAt) {
    day.phase = 'night'; day.startedAt = null; day.endsAt = null; return 'nightfall';
  }
  return 'none';
}

/** The child rests at home at night: persist the rested state; next launch wakes into a new day. */
export function restAtHome(day: OpenDayState): void { day.phase = 'rested'; day.startedAt = null; day.endsAt = null; }

export function remainingMs(day: OpenDayState, now: number): number {
  if (day.phase !== 'day' || day.endsAt == null) return 0;
  return Math.max(0, day.endsAt - now);
}

export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000)); const m = Math.floor(total / 60), s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
