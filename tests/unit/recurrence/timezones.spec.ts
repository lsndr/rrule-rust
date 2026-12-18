// An occurrence whose local time falls into a spring-forward gap is shifted
// forward by the length of the gap (see lib/rrule/datetime.rs) instead of
// being omitted.
import { describe, it, expect } from 'vitest';
import { DateTime, RRuleSet } from '../../../src';

describe('time zones', () => {
  describe('spring-forward gaps (time from DTSTART)', () => {
    it('should shift the gap occurrence and keep the wall time afterwards', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260320T023000\nRRULE:FREQ=DAILY;COUNT=13',
      );

      const dates = set.all().map((d) => d.toString());

      expect(dates).toHaveLength(13);
      expect(dates.slice(8)).toEqual([
        '20260328T023000',
        '20260329T033000',
        '20260330T023000',
        '20260331T023000',
        '20260401T023000',
      ]);
    });

    it('should not carry the gap shift into later occurrences', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260320T023000\nRRULE:FREQ=DAILY;COUNT=13',
      );

      const dates = set.all().map((d) => d.toDate().toISOString());

      expect(dates.slice(8)).toEqual([
        '2026-03-28T01:30:00.000Z',
        '2026-03-29T01:30:00.000Z',
        '2026-03-30T00:30:00.000Z',
        '2026-03-31T00:30:00.000Z',
        '2026-04-01T00:30:00.000Z',
      ]);
    });

    it('should give the same occurrences when the time comes from BYHOUR/BYMINUTE', () => {
      const fromDtstart = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260320T023000\nRRULE:FREQ=DAILY;COUNT=13',
      );
      const fromBy = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260320T023000\nRRULE:FREQ=DAILY;COUNT=13;BYHOUR=2;BYMINUTE=30',
      );

      expect(fromBy.all().map((d) => d.toDate().toISOString())).toEqual(
        fromDtstart.all().map((d) => d.toDate().toISOString()),
      );
    });

    it('should not let a filtered-out gap day shift later weekdays', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260327T023000\nRRULE:FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR;COUNT=3',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20260327T023000',
        '20260330T023000',
        '20260331T023000',
      ]);
    });

    it('should shift a gap day that falls on an INTERVAL step', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260326T023000\nRRULE:FREQ=DAILY;INTERVAL=3;COUNT=4',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20260326T023000',
        '20260329T033000',
        '20260401T023000',
        '20260404T023000',
      ]);
    });

    it('should shift a WEEKLY occurrence in the gap', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260322T023000\nRRULE:FREQ=WEEKLY;COUNT=4',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20260322T023000',
        '20260329T033000',
        '20260405T023000',
        '20260412T023000',
      ]);
    });

    it('should shift a YEARLY occurrence in the gap', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20250329T023000\nRRULE:FREQ=YEARLY;COUNT=4',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20250329T023000',
        '20260329T033000',
        '20270329T023000',
        '20280329T023000',
      ]);
    });

    it('should preserve seconds around a gap', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260328T023045\nRRULE:FREQ=DAILY;COUNT=3',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20260328T023045',
        '20260329T033045',
        '20260330T023045',
      ]);
    });

    it.each(['', ';BYHOUR=2'])(
      'should shift by the gap length for a half-hour gap (Lord Howe)%s',
      (by) => {
        // 2026-10-04 02:15 does not exist (02:00 -> 02:30), so it becomes 02:45.
        const set = RRuleSet.fromString(
          `DTSTART;TZID=Australia/Lord_Howe:20261003T021500\nRRULE:FREQ=DAILY;COUNT=3${by}`,
        );

        expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
          '2026-10-02T15:45:00.000Z',
          '2026-10-03T15:45:00.000Z',
          '2026-10-04T15:15:00.000Z',
        ]);
      },
    );

    it('should apply UNTIL, EXDATE and RDATE to the shifted occurrences', () => {
      const set = RRuleSet.fromString(
        [
          'DTSTART;TZID=Europe/Berlin:20260328T023000',
          'RRULE:FREQ=DAILY;UNTIL=20260331T003000Z',
          'EXDATE;TZID=Europe/Berlin:20260329T033000',
          'RDATE;TZID=Europe/Berlin:20260402T120000',
        ].join('\n'),
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20260328T023000',
        '20260330T023000',
        '20260331T023000',
        '20260402T120000',
      ]);
    });
  });

  describe('fall-back overlaps', () => {
    it('should use the earlier instant of a repeated hour', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/London:20241026T013000\nRRULE:FREQ=DAILY;COUNT=3',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2024-10-26T00:30:00.000Z',
        '2024-10-27T00:30:00.000Z',
        '2024-10-28T01:30:00.000Z',
      ]);
    });
  });

  describe('day boundaries in the rule time zone', () => {
    it('should evaluate BYDAY in the rule time zone, not UTC', () => {
      // Monday 08:00 in Sydney is still Sunday in UTC.
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Australia/Sydney:20230102T080000\nRRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=2',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20230102T080000',
        '20230109T080000',
      ]);
      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2023-01-01T21:00:00.000Z',
        '2023-01-08T21:00:00.000Z',
      ]);
    });
  });

  describe('ordinal rules in a time zone', () => {
    it('should handle every 2 months on the last Monday (London)', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/London:20231030T140000\nRRULE:FREQ=MONTHLY;INTERVAL=2;BYDAY=-1MO',
      );

      expect(set.all(3).map((d) => d.toDate().toISOString())).toEqual([
        '2023-10-30T14:00:00.000Z',
        '2023-12-25T14:00:00.000Z',
        '2024-02-26T14:00:00.000Z',
      ]);
    });

    it('should skip months without a 31st (BYMONTHDAY=31)', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=America/New_York:19970902T090000\nRRULE:FREQ=MONTHLY;COUNT=10;BYMONTHDAY=31',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-10-31T14:00:00.000Z',
        '1997-12-31T14:00:00.000Z',
        '1998-01-31T14:00:00.000Z',
        '1998-03-31T14:00:00.000Z',
        '1998-05-31T13:00:00.000Z',
        '1998-07-31T13:00:00.000Z',
        '1998-08-31T13:00:00.000Z',
        '1998-10-31T14:00:00.000Z',
        '1998-12-31T14:00:00.000Z',
        '1999-01-31T14:00:00.000Z',
      ]);
    });

    it('should skip months without 31 days (BYMONTHDAY=-31)', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=America/New_York:19970902T090000\nRRULE:FREQ=MONTHLY;COUNT=10;BYMONTHDAY=-31',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-10-01T13:00:00.000Z',
        '1997-12-01T14:00:00.000Z',
        '1998-01-01T14:00:00.000Z',
        '1998-03-01T14:00:00.000Z',
        '1998-05-01T13:00:00.000Z',
        '1998-07-01T13:00:00.000Z',
        '1998-08-01T13:00:00.000Z',
        '1998-10-01T13:00:00.000Z',
        '1998-12-01T14:00:00.000Z',
        '1999-01-01T14:00:00.000Z',
      ]);
    });
  });
});

// Shifting a gap occurrence forward can land on an instant that another
// candidate of the same rule already produced; the set then contains the same
// instant twice (and, for MINUTELY, out of order).
describe('known bugs', () => {
  it.fails(
    'should not yield the same instant twice for HOURLY across a gap',
    () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260329T013000\nRRULE:FREQ=HOURLY;COUNT=4',
      );

      const dates = set.all().map((d) => d.toDate().toISOString());

      expect(new Set(dates).size).toBe(dates.length);
    },
  );

  it.fails(
    'should yield MINUTELY occurrences in ascending order across a gap',
    () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Berlin:20260329T014500\nRRULE:FREQ=MINUTELY;INTERVAL=30;COUNT=4',
      );

      const dates = set.all().map((d) => d.toDate().toISOString());

      expect(dates).toEqual([...dates].sort());
    },
  );

  it.fails(
    'should not yield duplicate instants for BYHOUR across the London gap',
    () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/London:20240330T000000\nRRULE:FREQ=DAILY;BYHOUR=0,1,2,3,4;BYMINUTE=0,30',
      );

      const dates = set.between(
        DateTime.create(2024, 3, 30, 20, 0, 0, false),
        DateTime.create(2024, 3, 31, 5, 0, 0, false),
        true,
      );

      // 01:00-01:59 local does not exist on 2024-03-31; expected to be omitted.
      expect(dates.map((d) => d.toDate().toISOString())).toEqual([
        '2024-03-31T00:00:00.000Z',
        '2024-03-31T00:30:00.000Z',
        '2024-03-31T01:00:00.000Z',
        '2024-03-31T01:30:00.000Z',
        '2024-03-31T02:00:00.000Z',
        '2024-03-31T02:30:00.000Z',
        '2024-03-31T03:00:00.000Z',
        '2024-03-31T03:30:00.000Z',
      ]);
    },
  );
});
