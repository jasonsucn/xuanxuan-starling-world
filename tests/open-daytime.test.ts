import { describe, expect, it } from 'vitest';
import { makeNewProgress } from '../src/content/defaults';
import { applyDayDurationChange, dayDurationMs, formatRemaining, prepareDayOnLaunch, remainingMs, restAtHome, tickDay } from '../src/open/daytime';

describe('parent-controlled real-time days', () => {
  it.each([1, 2, 3, 5, 10, 15, 20, 30])('converts %s minutes', m => expect(dayDurationMs(m)).toBe(m * 60000));
  it('bounds invalid duration values', () => { expect(dayDurationMs(NaN)).toBe(300000); expect(dayDurationMs(-2)).toBe(60000); expect(dayDurationMs(100)).toBe(3600000); });
  it('launching a day gives a fresh full timer without changing the day number', () => {
    const p = makeNewProgress(); p.day.day = 3; const out = prepareDayOnLaunch(p, 300000, 1000);
    expect(out).toEqual({ changed: true, wokeNewDay: false }); expect(p.day).toEqual({ day: 3, phase: 'day', startedAt: 1000, endsAt: 301000 }); expect(remainingMs(p.day, 1000)).toBe(300000);
  });
  it('launching a night cannot bypass bedtime', () => {
    const p = makeNewProgress(); p.day = { day: 3, phase: 'night', startedAt: 10, endsAt: 20 }; const out = prepareDayOnLaunch(p, 300000, 999999);
    expect(out.wokeNewDay).toBe(false); expect(p.day).toEqual({ day: 3, phase: 'night', startedAt: null, endsAt: null }); expect(remainingMs(p.day, 0)).toBe(0);
  });
  it('nightfall fires exactly once at the boundary', () => {
    const p = makeNewProgress(); prepareDayOnLaunch(p, 1000, 0); expect(tickDay(p.day, 999)).toBe('none'); expect(remainingMs(p.day, 999)).toBe(1);
    expect(tickDay(p.day, 1000)).toBe('nightfall'); expect(tickDay(p.day, 2000)).toBe('none'); expect(p.day.phase).toBe('night'); expect(p.day.endsAt).toBeNull();
  });
  it('rest -> rested save -> next launch increments one day with full time', () => {
    const p = makeNewProgress(); p.day.phase = 'night'; restAtHome(p.day); expect(p.day.phase).toBe('rested');
    expect(prepareDayOnLaunch(p, 120000, 1000).wokeNewDay).toBe(true); expect(p.day).toEqual({ day: 2, phase: 'day', startedAt: 1000, endsAt: 121000 });
    expect(prepareDayOnLaunch(p, 120000, 2000).wokeNewDay).toBe(false); expect(p.day.day).toBe(2);
  });
  it('restarts timer on a parent duration change but never changes night/rested', () => {
    const p = makeNewProgress(); applyDayDurationChange(p, 600000, 1000); expect(remainingMs(p.day, 1000)).toBe(600000);
    p.day.phase = 'night'; applyDayDurationChange(p, 300000, 9000); expect(p.day.phase).toBe('night');
    restAtHome(p.day); applyDayDurationChange(p, 300000, 10000); expect(p.day.phase).toBe('rested');
  });
  it('caps day number and handles missing timers', () => { const p = makeNewProgress(); expect(tickDay(p.day, 999999)).toBe('none'); p.day.day = 9999; restAtHome(p.day); prepareDayOnLaunch(p, 1000, 0); expect(p.day.day).toBe(9999); });
  it.each([[0, '00:00'], [-9, '00:00'], [1, '00:01'], [1000, '00:01'], [59999, '01:00'], [300000, '05:00'], [1800000, '30:00']])('formats %s as %s', (ms, text) => expect(formatRemaining(Number(ms))).toBe(text));
});
