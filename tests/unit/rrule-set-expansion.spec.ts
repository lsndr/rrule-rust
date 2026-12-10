import { DtStart, DateTime, Frequency, RRule, RRuleSet } from '../../src';
import { describe, it, expect } from 'vitest';

function daily(count: number): RRuleSet<DateTime<any>> {
  return new RRuleSet({
    dtstart: new DtStart(DateTime.local(2024, 3, 1, 2, 30, 0), 'US/Eastern'),
    rrules: [new RRule({ frequency: Frequency.Daily, count })],
  });
}

const strings = (dates: Iterable<{ toString(): string }>): string[] =>
  [...dates].map((date) => date.toString());

describe('RRuleSet expansion', () => {
  it.each([0, 1, 2, 3, 31, 32, 33, 63, 64, 200])(
    'should iterate the same %i dates that all() returns',
    (count) => {
      const set = daily(count || 1);
      if (count === 0) set.cache.disable();

      expect(strings(set)).toEqual(strings(set.all()));
    },
  );

  it('should resume iteration after a partially consumed iterator', () => {
    const set = daily(50);

    for (const date of set) {
      if (date.day === 5) break;
    }

    expect(strings(set)).toEqual(strings(set.all()));
  });

  it('should expand the new rules after setFromString', () => {
    const set = daily(2);
    set.all();

    const updated = set.setFromString('RRULE:FREQ=YEARLY;BYMONTH=6;COUNT=2');

    expect(strings(updated.all())).toEqual([
      '20240301T023000',
      '20240302T023000',
      '20240601T023000',
      '20250601T023000',
    ]);
  });
});
