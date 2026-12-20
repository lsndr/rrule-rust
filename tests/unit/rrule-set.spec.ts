import {
  DtStart,
  DateTime,
  Frequency,
  RRule,
  RRuleSet,
  ExDate,
  RDate,
} from '../../src';
import { describe, it, expect } from 'vitest';

describe(RRuleSet, () => {
  describe('constructor', () => {
    it('should create rrule set from object', () => {
      const rrule = new RRule(Frequency.Weekly).setCount(10);
      const exrule = new RRule(Frequency.Weekly).setCount(10);
      const exdate = new ExDate(DateTime.create(1997, 9, 2, 9, 0, 0, false));
      const rdate = new RDate([DateTime.create(1997, 9, 2, 9, 0, 0, false)]);
      const set = new RRuleSet({
        dtstart: new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'US/Eastern',
        }),
        rrules: [rrule],
        exrules: [exrule],
        exdates: [exdate],
        rdates: [rdate],
      });

      expect(set.dtstart.value).toEqual(
        DateTime.create(1997, 9, 2, 9, 0, 0, false),
      );
      expect(set.dtstart.tzid).toBe('US/Eastern');
      expect(set.rrules).toEqual([rrule]);
      expect(set.exrules).toEqual([exrule]);
      expect(set.exdates).toEqual([exdate]);
      expect(set.rdates).toEqual([rdate]);
    });

    it('should creat rrule set from dtstart', () => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'US/Eastern',
        }),
      );

      expect(set.dtstart.value).toEqual(
        DateTime.create(1997, 9, 2, 9, 0, 0, false),
      );
      expect(set.dtstart.tzid).toBe('US/Eastern');
      expect(set.rrules).toEqual([]);
      expect(set.exrules).toEqual([]);
      expect(set.exdates).toEqual([]);
      expect(set.rdates).toEqual([]);
    });
  });

  describe('addRrule', () => {
    it('should add rrule', () => {
      const rrule = new RRule(Frequency.Weekly).setCount(10);
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.addRRule(rrule);

      expect(set.rrules).toEqual([]);
      expect(newSet.rrules).toEqual([rrule]);
    });
  });

  describe('addExrule', () => {
    it('should add exrule', () => {
      const exrule = new RRule(Frequency.Weekly).setCount(10);
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.addExRule(exrule);

      expect(set.exrules).toEqual([]);
      expect(newSet.exrules).toEqual([exrule]);
    });
  });

  describe('addExdate', () => {
    it('should add exdate', () => {
      const exdate = new ExDate([DateTime.create(1997, 9, 2, 9, 0, 0, false)]);
      const set = new RRuleSet(
        new DtStart(DateTime.create(1997, 9, 2, 9, 0, 0, false)).setTzid(
          'Asia/Tbilisi',
        ),
      );

      const newSet = set.addExDate(exdate);

      expect(set.exdates).toEqual([]);
      expect(newSet.exdates).toEqual([exdate]);
    });
  });

  describe('addRdate', () => {
    it('should add rdate', () => {
      const rdate = new RDate([DateTime.create(1997, 9, 2, 9, 0, 0, false)]);
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.addRDate(rdate);

      expect(set.rdates).toEqual([]);
      expect(newSet.rdates).toEqual([rdate]);
    });
  });

  describe('setRrules', () => {
    it('should set rrules', () => {
      const rrule = new RRule(Frequency.Weekly).setCount(10);
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.setRRules([rrule]);

      expect(set.rrules).toEqual([]);
      expect(newSet.rrules).toEqual([rrule]);
    });
  });

  describe('setExrules', () => {
    it('should set exrules', () => {
      const exrule = new RRule(Frequency.Weekly).setCount(10);
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.setExRules([exrule]);

      expect(set.exrules).toEqual([]);
      expect(newSet.exrules).toEqual([exrule]);
    });
  });

  describe('setExdates', () => {
    it('should set exdates', () => {
      const exdate = new ExDate(DateTime.create(1997, 9, 2, 9, 0, 0, false));
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.setExDates([exdate]);

      expect(set.exdates).toEqual([]);
      expect(newSet.exdates).toEqual([exdate]);
    });
  });

  describe('setRdates', () => {
    it('should set rdates', () => {
      const rdate = new RDate([DateTime.create(1997, 9, 2, 9, 0, 0, false)]);
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.create(1997, 9, 2, 9, 0, 0, false),
          tzid: 'Asia/Tbilisi',
        }),
      );

      const newSet = set.setRDates([rdate]);

      expect(set.rdates).toEqual([]);
      expect(newSet.rdates).toEqual([rdate]);
    });
  });

  describe('exdate semantics', () => {
    it('should exclude specific dates from a daily recurrence', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(10))
        .addExDate(new ExDate(DateTime.utc(2025, 1, 3, 10, 0, 0)))
        .addExDate(new ExDate(DateTime.utc(2025, 1, 5, 10, 0, 0)));

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-04T10:00:00.000Z',
        '2025-01-06T10:00:00.000Z',
        '2025-01-07T10:00:00.000Z',
        '2025-01-08T10:00:00.000Z',
        '2025-01-09T10:00:00.000Z',
        '2025-01-10T10:00:00.000Z',
      ]);
    });

    it('should accept several dates in one ExDate', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(5))
        .addExDate(
          new ExDate([
            DateTime.utc(2025, 1, 2, 10, 0, 0),
            DateTime.utc(2025, 1, 4, 10, 0, 0),
          ]),
        );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
        '2025-01-05T10:00:00.000Z',
      ]);
    });

    it('should have no effect when empty', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(3))
        .setExDates([]);

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
      ]);
    });

    it('should have no effect when it matches nothing', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(3))
        .addExDate(new ExDate(DateTime.utc(2025, 2, 1, 10, 0, 0)));

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
      ]);
    });

    it('should not exclude a date that differs only by time', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(3))
        .addExDate(new ExDate(DateTime.utc(2025, 1, 2, 11, 0, 0)));

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
      ]);
    });

    it('should apply to between()', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily))
        .addExDate(new ExDate(DateTime.utc(2025, 1, 3, 10, 0, 0)))
        .addExDate(new ExDate(DateTime.utc(2025, 1, 7, 10, 0, 0)));

      const dates = set.between(
        DateTime.utc(2025, 1, 1, 0, 0, 0),
        DateTime.utc(2025, 1, 10, 0, 0, 0),
        true,
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-04T10:00:00.000Z',
        '2025-01-05T10:00:00.000Z',
        '2025-01-06T10:00:00.000Z',
        '2025-01-08T10:00:00.000Z',
        '2025-01-09T10:00:00.000Z',
      ]);
    });
  });

  describe('rdate semantics', () => {
    it('should add dates that do not match the rule', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(2))
        .addRDate(new RDate(DateTime.utc(2025, 1, 20, 10, 0, 0)));

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-20T10:00:00.000Z',
      ]);
    });

    it('should sort unsorted RDATE values among the occurrences', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(2))
        .addRDate(
          new RDate([
            DateTime.utc(2025, 1, 20, 10, 0, 0),
            DateTime.utc(2025, 1, 1, 5, 0, 0),
            DateTime.utc(2025, 1, 10, 10, 0, 0),
          ]),
        );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T05:00:00.000Z',
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-10T10:00:00.000Z',
        '2025-01-20T10:00:00.000Z',
      ]);
    });

    it('should include an RDATE that precedes DTSTART', () => {
      const set = new RRuleSet(new DtStart(DateTime.utc(2026, 4, 1, 0, 0, 0)))
        .addRRule(new RRule(Frequency.Daily).setCount(3))
        .addRDate(new RDate(DateTime.utc(2026, 3, 30, 0, 0, 0)))
        .addExDate(new ExDate(DateTime.utc(2026, 4, 2, 0, 0, 0)));

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2026-03-30T00:00:00.000Z',
        '2026-04-01T00:00:00.000Z',
        '2026-04-03T00:00:00.000Z',
      ]);
    });
  });

  describe('exdate and rdate semantics', () => {
    it('should apply COUNT before RDATE and EXDATE', () => {
      const set = RRuleSet.fromString(
        [
          'DTSTART;VALUE=DATE:20260401',
          'RRULE:FREQ=DAILY;COUNT=3',
          'RDATE;VALUE=DATE:20260405',
          'EXDATE;VALUE=DATE:20260402',
        ].join('\n'),
      );

      // Excluding 04-02 does not pull 04-04 in to make up the count.
      expect(set.all().map((d) => d.toString())).toEqual([
        '20260401',
        '20260403',
        '20260405',
      ]);
    });

    it('should apply UNTIL only to the rule', () => {
      const set = RRuleSet.fromString(
        [
          'DTSTART;VALUE=DATE:20260401',
          'RRULE:FREQ=DAILY;UNTIL=20260403',
          'RDATE;VALUE=DATE:20260405',
          'EXDATE;VALUE=DATE:20260402',
        ].join('\n'),
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20260401',
        '20260403',
        '20260405',
      ]);
    });
  });

  describe('all', () => {
    it('should return cached data', () => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.date(1997, 9, 2),
          tzid: 'US/Eastern',
        }),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates1 = set.all();
      const dates2 = set.all();

      expect(dates1).toEqualPlain([
        DateTime.date(1997, 9, 2),
        DateTime.date(1997, 9, 3),
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 5),
        DateTime.date(1997, 9, 6),
        DateTime.date(1997, 9, 7),
        DateTime.date(1997, 9, 8),
        DateTime.date(1997, 9, 9),
        DateTime.date(1997, 9, 10),
        DateTime.date(1997, 9, 11),
      ]);
      expect(dates1).toBe(dates2);
    });

    it.each([
      [-1, 0],
      [100_000_000, 3],
      [2_147_483_647, 3],
    ])('should accept a limit of %i', (limit, length) => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.date(1997, 9, 2),
          tzid: 'US/Eastern',
        }),
      ).addRRule(new RRule(Frequency.Daily).setCount(3));

      expect(set.all(limit)).toHaveLength(length);
    });

    it('should stop at the limit', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily));

      expect(set.all(3).map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
      ]);
    });

    it('should return only the DTSTART occurrence for COUNT=1', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(1));

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
      ]);
    });
  });

  describe('between', () => {
    it('should compare an rdate from another timezone by its instant', () => {
      // 20240102T200000 in Tokyo is 11:00 UTC
      const set = RRuleSet.fromString(
        'DTSTART:20240101T120000Z\n' +
          'RRULE:FREQ=DAILY;COUNT=3\n' +
          'RDATE;TZID=Asia/Tokyo:20240102T200000',
      );

      const dates = set.between(
        DateTime.utc(2024, 1, 2, 0, 0, 0),
        DateTime.utc(2024, 1, 2, 13, 0, 0),
      );

      expect(dates.map(String)).toEqual([
        '20240102T200000',
        '20240102T120000Z',
      ]);
    });

    it('should not take the local time of an rdate as time in dtstart zone', () => {
      const set = RRuleSet.fromString(
        'DTSTART:20240101T120000Z\n' +
          'RRULE:FREQ=DAILY;COUNT=1\n' +
          'RDATE;TZID=Asia/Tokyo:20240102T200000',
      );

      const dates = set.between(
        DateTime.utc(2024, 1, 2, 19, 0, 0),
        DateTime.utc(2024, 1, 2, 21, 0, 0),
      );

      expect(dates).toEqual([]);
    });

    it('should return cached data', () => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.date(1997, 9, 2),
          tzid: 'US/Eastern',
        }),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates1 = set.between(
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 7),
        true,
      );
      const dates2 = set.between(
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 7),
        true,
      );

      expect(dates1).toEqualPlain([
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 5),
        DateTime.date(1997, 9, 6),
        DateTime.date(1997, 9, 7),
      ]);
      expect(dates1).toBe(dates2);
    });

    it('should include the boundaries when inclusive', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates = set.between(
        DateTime.utc(2025, 1, 3, 10, 0, 0),
        DateTime.utc(2025, 1, 5, 10, 0, 0),
        true,
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-03T10:00:00.000Z',
        '2025-01-04T10:00:00.000Z',
        '2025-01-05T10:00:00.000Z',
      ]);
    });

    it('should leave out the boundaries when exclusive', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates = set.between(
        DateTime.utc(2025, 1, 3, 10, 0, 0),
        DateTime.utc(2025, 1, 5, 10, 0, 0),
        false,
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-04T10:00:00.000Z',
      ]);
    });

    it('should exclude the boundaries by default', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates = set.between(
        DateTime.utc(2025, 1, 3, 10, 0, 0),
        DateTime.utc(2025, 1, 5, 10, 0, 0),
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-04T10:00:00.000Z',
      ]);
    });

    it('should not return occurrences before DTSTART', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates = set.between(
        DateTime.utc(2024, 12, 1, 0, 0, 0),
        DateTime.utc(2025, 1, 3, 10, 0, 0),
        true,
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
      ]);
    });

    it('should not exceed COUNT', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(3));

      const dates = set.between(
        DateTime.utc(2025, 1, 1, 0, 0, 0),
        DateTime.utc(2025, 1, 30, 10, 0, 0),
        true,
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2025-01-01T10:00:00.000Z',
        '2025-01-02T10:00:00.000Z',
        '2025-01-03T10:00:00.000Z',
      ]);
    });

    it('should return nothing after the last occurrence', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily).setCount(3));

      const dates = set.between(
        DateTime.utc(2025, 1, 10, 10, 0, 0),
        DateTime.utc(2025, 1, 30, 10, 0, 0),
        true,
      );

      expect(dates).toEqual([]);
    });

    it('should return nothing for a window without occurrences', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily));

      const dates = set.between(
        DateTime.utc(2025, 1, 3, 11, 0, 0),
        DateTime.utc(2025, 1, 3, 12, 0, 0),
        true,
      );

      expect(dates).toEqual([]);
    });

    it('should find a window far after DTSTART on an unbounded rule', () => {
      const set = new RRuleSet(
        new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)),
      ).addRRule(new RRule(Frequency.Daily));

      const dates = set.between(
        DateTime.utc(2030, 6, 1, 0, 0, 0),
        DateTime.utc(2030, 6, 3, 23, 0, 0),
        true,
      );

      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2030-06-01T10:00:00.000Z',
        '2030-06-02T10:00:00.000Z',
        '2030-06-03T10:00:00.000Z',
      ]);
    });
  });

  describe('iter', () => {
    it('should not repeat dates when iterators are interleaved', () => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.date(1997, 9, 2),
          tzid: 'US/Eastern',
        }),
      ).addRRule(new RRule(Frequency.Daily).setCount(4));

      const first = set[Symbol.iterator]();
      const second = set[Symbol.iterator]();
      first.next();
      second.next();
      second.next();
      first.next();

      expect([first.next().value, first.next().value]).toEqualPlain([
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 5),
      ]);
      expect([...set]).toEqualPlain([
        DateTime.date(1997, 9, 2),
        DateTime.date(1997, 9, 3),
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 5),
      ]);
    });

    it('should return cached data', () => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.date(1997, 9, 2),
          tzid: 'US/Eastern',
        }),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates1 = [...set];
      const dates2 = [...set];

      expect(dates1).toEqualPlain([
        DateTime.date(1997, 9, 2),
        DateTime.date(1997, 9, 3),
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 5),
        DateTime.date(1997, 9, 6),
        DateTime.date(1997, 9, 7),
        DateTime.date(1997, 9, 8),
        DateTime.date(1997, 9, 9),
        DateTime.date(1997, 9, 10),
        DateTime.date(1997, 9, 11),
      ]);
      expect(dates1).toEqualPlain(dates2);
    });

    it('should reuse cached data if interrupted', () => {
      const set = new RRuleSet(
        new DtStart({
          value: DateTime.date(1997, 9, 2),
          tzid: 'US/Eastern',
        }),
      ).addRRule(new RRule(Frequency.Daily).setCount(10));

      const dates1: DateTime<undefined>[] = [];

      for (const date of set) {
        dates1.push(date);

        // interrupt
        if (dates1.length >= 2) {
          break;
        }
      }

      const dates2 = [...set];

      expect(dates2).toEqualPlain([
        DateTime.date(1997, 9, 2),
        DateTime.date(1997, 9, 3),
        DateTime.date(1997, 9, 4),
        DateTime.date(1997, 9, 5),
        DateTime.date(1997, 9, 6),
        DateTime.date(1997, 9, 7),
        DateTime.date(1997, 9, 8),
        DateTime.date(1997, 9, 9),
        DateTime.date(1997, 9, 10),
        DateTime.date(1997, 9, 11),
      ]);
      expect(dates1[0]).toBe(dates2[0]);
      expect(dates1[1]).toBe(dates2[1]);
    });
  });
});

// An RDATE equal to an RRULE occurrence is yielded twice instead of once
// (RFC 5545 3.8.5.2: the recurrence set is a union).
describe('known bugs', () => {
  it.fails('should not repeat a date that is already an occurrence', () => {
    const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
      .addRRule(new RRule(Frequency.Daily).setCount(3))
      .addRDate(new RDate(DateTime.utc(2025, 1, 2, 10, 0, 0)));

    expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
      '2025-01-01T10:00:00.000Z',
      '2025-01-02T10:00:00.000Z',
      '2025-01-03T10:00:00.000Z',
    ]);
  });

  it.fails('should exclude from both the rule and the RDATE values', () => {
    const set = new RRuleSet(new DtStart(DateTime.utc(2025, 1, 1, 10, 0, 0)))
      .addRRule(new RRule(Frequency.Daily).setCount(10))
      .addRDate(
        new RDate([
          DateTime.utc(2025, 1, 10, 10, 0, 0),
          DateTime.utc(2025, 1, 15, 10, 0, 0),
        ]),
      )
      .addExDate(
        new ExDate([
          DateTime.utc(2025, 1, 2, 10, 0, 0),
          DateTime.utc(2025, 1, 15, 10, 0, 0),
        ]),
      );

    // COUNT bounds the RRULE to Jan 1-10. Jan 10 duplicates an RDATE and
    // Jan 15 is added then excluded.
    expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
      '2025-01-01T10:00:00.000Z',
      '2025-01-03T10:00:00.000Z',
      '2025-01-04T10:00:00.000Z',
      '2025-01-05T10:00:00.000Z',
      '2025-01-06T10:00:00.000Z',
      '2025-01-07T10:00:00.000Z',
      '2025-01-08T10:00:00.000Z',
      '2025-01-09T10:00:00.000Z',
      '2025-01-10T10:00:00.000Z',
    ]);
  });
});
