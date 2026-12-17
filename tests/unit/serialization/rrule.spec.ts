import { DateTime, Frequency, RRule, Weekday } from '../../../src';
import { describe, it, expect } from 'vitest';

describe(RRule, () => {
  it.each([
    {
      input:
        'FREQ=WEEKLY;INTERVAL=2;UNTIL=19971224T000000Z;WKST=SU;BYDAY=MO,WE,FR',
      expected: {
        frequency: Frequency.Weekly,
        interval: 2,
        until: DateTime.create(1997, 12, 24, 0, 0, 0, true),
        weekstart: Weekday.Sunday,
        byWeekday: [
          { weekday: Weekday.Monday },
          { weekday: Weekday.Wednesday },
          { weekday: Weekday.Friday },
        ],
        asString:
          'RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=19971224T000000Z;BYDAY=MO,WE,FR;WKST=SU',
      },
    },
    {
      input: 'RRULE: FREQ=MONTHLY;INTERVAL=2;COUNT=10;BYDAY=1SU,-1SU',
      expected: {
        frequency: Frequency.Monthly,
        interval: 2,
        count: 10,
        byWeekday: [
          { n: 1, weekday: Weekday.Sunday },
          { n: -1, weekday: Weekday.Sunday },
        ],
        asString: 'RRULE:FREQ=MONTHLY;INTERVAL=2;COUNT=10;BYDAY=1SU,-1SU',
      },
    },
  ])('should properly parse $input', ({ input, expected }) => {
    const rule = RRule.fromString(input);

    expect(rule.frequency).toBe(expected.frequency);
    expect(rule.interval).toBe(expected.interval);
    expect(rule.until).toEqualPlain(expected.until);
    expect(rule.weekstart).toBe(expected.weekstart);
    expect(rule.byWeekday).toEqual(expected.byWeekday);
    expect(rule.toString()).toBe(expected.asString);
  });

  it('should throw error on invalid individual recurrence rule', () => {
    const act = () => RRule.fromString('Invalid');

    expect(act).toThrowError('Invalid RRULE: Invalid');
  });

  it('should throw error on invalid individual recurrence rule frequency', () => {
    const act = () => RRule.fromString('FREQ=Invalid');

    expect(act).toThrow('Invalid FREQ value: Invalid');
  });

  it('should throw error on invalid individual recurrence rule interval', () => {
    const act = () => RRule.fromString('FREQ=DAILY;INTERVAL=Invalid');

    expect(act).toThrow('Invalid INTERVAL value: Invalid');
  });

  it('should parse and serialize an interval above 65535', () => {
    const rule = RRule.fromString('FREQ=SECONDLY;INTERVAL=90061;COUNT=3');

    expect(rule.interval).toBe(90061);
    expect(rule.toString()).toBe('RRULE:FREQ=SECONDLY;INTERVAL=90061;COUNT=3');
  });

  it('should throw error on invalid individual recurrence rule until', () => {
    const act = () => RRule.fromString('FREQ=DAILY;UNTIL=Invalid');

    expect(act).toThrow('Invalid UNTIL value: Invalid');
  });

  it('should throw error on invalid individual recurrence rule week start', () => {
    const act = () => RRule.fromString('FREQ=DAILY;WKST=Invalid');

    expect(act).toThrow('Invalid WKST value: Invalid');
  });

  it.each(['DAILY', 'WEEKLY', 'HOURLY'])(
    'should parse and serialize a numeric weekday with %s',
    (freq) => {
      const rule = RRule.fromString(`FREQ=${freq};COUNT=3;BYDAY=1TU,-1TH`);

      expect(rule.byWeekday).toEqual([
        { n: 1, weekday: Weekday.Tuesday },
        { n: -1, weekday: Weekday.Thursday },
      ]);
      expect(rule.toString()).toBe(`RRULE:FREQ=${freq};COUNT=3;BYDAY=1TU,-1TH`);
    },
  );
});
