import { RRule, RRuleSet, Frequency, DateTime, DtStart } from '../../../src';
import { describe, it, expect } from 'vitest';

describe('Secondly', () => {
  it('Secondly for 5 occurrences', () => {
    const rrule = new RRule(Frequency.Secondly).setCount(5);
    const set = new RRuleSet(
      new DtStart({
        value: DateTime.create(2024, 6, 8, 4, 0, 0, false),
        tzid: 'America/Cancun',
      }),
    ).addRRule(rrule);

    const dates = set.all();
    const asString = set.toString();

    expect(asString).toBe(
      'DTSTART;TZID=America/Cancun:20240608T040000\nRRULE:FREQ=SECONDLY;COUNT=5',
    );
    expect(dates).toEqualPlain([
      DateTime.create(2024, 6, 8, 4, 0, 0, false),
      DateTime.create(2024, 6, 8, 4, 0, 1, false),
      DateTime.create(2024, 6, 8, 4, 0, 2, false),
      DateTime.create(2024, 6, 8, 4, 0, 3, false),
      DateTime.create(2024, 6, 8, 4, 0, 4, false),
    ]);
    expect([...set]).toEqualPlain(dates);
  });

  // BUG: INTERVAL above 65535 throws "Failed to convert u32 to u16",
  // but RFC 5545 allows any positive integer.
  it.fails('secondly with a large interval', () => {
    const rrule = new RRule(Frequency.Secondly).setCount(3).setInterval(90061);
    const set = new RRuleSet(
      new DtStart({
        value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
        tzid: 'US/Eastern',
      }),
    ).addRRule(rrule);

    expect(set.all()).toEqualPlain([
      DateTime.create(1997, 9, 2, 9, 0, 0, false),
      DateTime.create(1997, 9, 3, 10, 1, 1, false),
      DateTime.create(1997, 9, 4, 11, 2, 2, false),
    ]);
  });
});
