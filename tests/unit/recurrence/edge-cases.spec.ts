import { describe, it, expect } from 'vitest';
import {
  DateTime,
  DtStart,
  Frequency,
  Month,
  RRule,
  RRuleSet,
  Weekday,
} from '../../../src';

describe('edge cases', () => {
  describe('BYWEEKNO', () => {
    // Without BYDAY the rule expands to every day of the week (RFC 5545, python-dateutil).
    it('should expand week 20 to every day of the week', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({ frequency: Frequency.Yearly, count: 7, byWeekno: [20] }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1998-05-11T09:00:00.000Z',
        '1998-05-12T09:00:00.000Z',
        '1998-05-13T09:00:00.000Z',
        '1998-05-14T09:00:00.000Z',
        '1998-05-15T09:00:00.000Z',
        '1998-05-16T09:00:00.000Z',
        '1998-05-17T09:00:00.000Z',
      ]);
    });

    it('should find the DTSTART weekday of week 20 each year', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 4,
          byWeekno: [20],
          byWeekday: [Weekday.Tuesday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1998-05-12T09:00:00.000Z',
        '1999-05-18T09:00:00.000Z',
        '2000-05-16T09:00:00.000Z',
        '2001-05-15T09:00:00.000Z',
      ]);
    });

    it('should include days of week 1 that fall in the previous year', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byWeekno: [1],
          byWeekday: [Weekday.Monday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-12-29T09:00:00.000Z',
        '1999-01-04T09:00:00.000Z',
        '2000-01-03T09:00:00.000Z',
      ]);
    });

    it('should include days of week 52 that fall in the next year', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byWeekno: [52],
          byWeekday: [Weekday.Sunday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-12-28T09:00:00.000Z',
        '1998-12-27T09:00:00.000Z',
        '2000-01-02T09:00:00.000Z',
      ]);
    });

    it('should count week numbers from the end', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byWeekno: [-1],
          byWeekday: [Weekday.Sunday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-12-28T09:00:00.000Z',
        '1999-01-03T09:00:00.000Z',
        '2000-01-02T09:00:00.000Z',
      ]);
    });

    it('should only match week 53 in years that have one', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byWeekno: [53],
          byWeekday: [Weekday.Monday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1998-12-28T09:00:00.000Z',
        '2004-12-27T09:00:00.000Z',
        '2009-12-28T09:00:00.000Z',
      ]);
    });

    // RFC 5545 only allows BYWEEKNO with YEARLY.
    it.each([Frequency.Monthly, Frequency.Weekly])(
      'should reject BYWEEKNO with frequency %s',
      (frequency) => {
        const set = new RRuleSet(
          new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
        ).addRRule(new RRule({ frequency, count: 3, byWeekno: [20] }));

        expect(() => set.all()).toThrow(
          '`BYWEEKNO` can not be used with the current frequency',
        );
      },
    );
  });

  describe('BYYEARDAY', () => {
    it('should be limited by BYDAY (negative day)', () => {
      // Day -2 of the year is Dec 30, a Thursday only in some years.
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2027, 12, 30, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 4,
          byYearday: [-2],
          byWeekday: [Weekday.Thursday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2027-12-30T09:00:00.000Z',
        '2032-12-30T09:00:00.000Z',
        '2038-12-30T09:00:00.000Z',
        '2049-12-30T09:00:00.000Z',
      ]);
    });

    it('should only match day 366 in leap years', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2020, 12, 31, 9, 0, 0)),
      ).addRRule(
        new RRule({ frequency: Frequency.Yearly, count: 3, byYearday: [366] }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2020-12-31T09:00:00.000Z',
        '2024-12-31T09:00:00.000Z',
        '2028-12-31T09:00:00.000Z',
      ]);
    });

    it('should match day -366 as Jan 1 of leap years', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2020, 1, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({ frequency: Frequency.Yearly, count: 3, byYearday: [-366] }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2020-01-01T09:00:00.000Z',
        '2024-01-01T09:00:00.000Z',
        '2028-01-01T09:00:00.000Z',
      ]);
    });

    it('should combine day 366 with BYDAY', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2028, 12, 31, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byYearday: [366],
          byWeekday: [Weekday.Sunday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2028-12-31T09:00:00.000Z',
        '2056-12-31T09:00:00.000Z',
        '2084-12-31T09:00:00.000Z',
      ]);
    });

    it('should be limited by BYDAY with an INTERVAL', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 6, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          interval: 2,
          count: 5,
          byYearday: [1, 2, 3, 4, 5, 6, 7],
          byWeekday: [Weekday.Monday],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-06T09:00:00.000Z',
        '2027-01-04T09:00:00.000Z',
        '2029-01-01T09:00:00.000Z',
        '2031-01-06T09:00:00.000Z',
        '2033-01-03T09:00:00.000Z',
      ]);
    });

    it('should be limited by BYMONTHDAY', () => {
      // Day 60 is Mar 1 only in a common year (Feb 29 in a leap year).
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2023, 1, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 6,
          byYearday: [1, 60, 100, 200],
          byMonthday: [1],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2023-01-01T09:00:00.000Z',
        '2023-03-01T09:00:00.000Z',
        '2024-01-01T09:00:00.000Z',
        '2025-01-01T09:00:00.000Z',
        '2025-03-01T09:00:00.000Z',
        '2026-01-01T09:00:00.000Z',
      ]);
    });
  });

  describe('ordinal BYDAY', () => {
    it('should count ordinals over the year when BYMONTHDAY limits them', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2024, 12, 29, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 5,
          byMonthday: [-3, -2],
          byWeekday: [{ n: -1, weekday: Weekday.Sunday }],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2024-12-29T09:00:00.000Z',
        '2029-12-30T09:00:00.000Z',
        '2030-12-29T09:00:00.000Z',
        '2035-12-30T09:00:00.000Z',
        '2040-12-30T09:00:00.000Z',
      ]);
    });

    it('should support large ordinals (13TU, -13TH)', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byWeekday: [
            { n: 13, weekday: Weekday.Tuesday },
            { n: -13, weekday: Weekday.Thursday },
          ],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-10-02T09:00:00.000Z',
        '1998-03-31T09:00:00.000Z',
        '1998-10-08T09:00:00.000Z',
      ]);
    });
  });

  describe('BYMONTHDAY', () => {
    it('should find the last day of February in a common year', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2013, 12, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({ frequency: Frequency.Monthly, count: 4, byMonthday: [-1] }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2013-12-31T09:00:00.000Z',
        '2014-01-31T09:00:00.000Z',
        '2014-02-28T09:00:00.000Z',
        '2014-03-31T09:00:00.000Z',
      ]);
    });

    it('should find the last day of February in a leap year', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2015, 12, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({ frequency: Frequency.Monthly, count: 4, byMonthday: [-1] }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2015-12-31T09:00:00.000Z',
        '2016-01-31T09:00:00.000Z',
        '2016-02-29T09:00:00.000Z',
        '2016-03-31T09:00:00.000Z',
      ]);
    });

    it('should not miss Feb 28', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2013, 1, 1, 0, 0, 0)),
      ).addRRule(
        new RRule({ frequency: Frequency.Monthly, count: 3, byMonthday: [28] }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2013-01-28T00:00:00.000Z',
        '2013-02-28T00:00:00.000Z',
        '2013-03-28T00:00:00.000Z',
      ]);
    });

    it('should find Feb 29 only in leap years', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2020, 2, 29, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 3,
          byMonth: [Month.February],
          byMonthday: [29],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2020-02-29T09:00:00.000Z',
        '2024-02-29T09:00:00.000Z',
        '2028-02-29T09:00:00.000Z',
      ]);
    });
  });

  describe('BYSETPOS', () => {
    it('should keep the first and last position of each minute', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Minutely,
          count: 4,
          bySecond: [0, 15, 30, 45],
          bySetpos: [1, -1],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-09-02T09:00:00.000Z',
        '1997-09-02T09:00:45.000Z',
        '1997-09-02T09:01:00.000Z',
        '1997-09-02T09:01:45.000Z',
      ]);
    });
  });

  describe('COUNT', () => {
    it('should yield nothing for COUNT=0', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0)),
      ).addRRule(new RRule({ frequency: Frequency.Yearly, count: 0 }));

      expect(set.all()).toEqual([]);
    });
  });

  describe('contradictory parts', () => {
    it('should yield nothing for BYYEARDAY=1;BYMONTHDAY=2', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 1,
          byYearday: [1],
          byMonthday: [2],
        }),
      );

      expect(set.all()).toEqual([]);
    });

    it('should yield nothing for BYMONTHDAY=1;BYDAY=2MO', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency: Frequency.Yearly,
          count: 1,
          byMonthday: [1],
          byWeekday: [{ n: 2, weekday: Weekday.Monday }],
        }),
      );

      expect(set.all()).toEqual([]);
    });
  });
});

// A plain weekday combined with an ordinal one (BYDAY=MO,2TU) yields no
// occurrences at all, although each part works on its own.
describe('known bugs', () => {
  it.fails.each([Frequency.Yearly, Frequency.Monthly])(
    'should keep a plain weekday next to an ordinal one (frequency %s)',
    (frequency) => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 9, 0, 0)),
      ).addRRule(
        new RRule({
          frequency,
          count: 5,
          byWeekday: [Weekday.Monday, { n: 2, weekday: Weekday.Tuesday }],
        }),
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-06T09:00:00.000Z',
        '2025-01-13T09:00:00.000Z',
        '2025-01-14T09:00:00.000Z',
        '2025-01-20T09:00:00.000Z',
        '2025-01-27T09:00:00.000Z',
      ]);
    },
  );
});
