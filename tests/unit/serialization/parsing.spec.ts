import { describe, it, expect } from 'vitest';
import { DateTime, DtStart, Frequency, RRule, RRuleSet } from '../../../src';

describe('RRuleSet.fromString', () => {
  describe('basic strings', () => {
    it('should parse UTC DTSTART with a yearly rule', () => {
      const set = RRuleSet.fromString(
        'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;COUNT=3',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902T090000Z',
        '19980902T090000Z',
        '19990902T090000Z',
      ]);
    });

    it('should throw on a floating DTSTART', () => {
      expect(() =>
        RRuleSet.fromString(
          'DTSTART:19970902T090000\nRRULE:FREQ=YEARLY;COUNT=3',
        ),
      ).toThrow('TZID is requred for non-UTC DTSTART');
    });

    it('should parse DTSTART with TZID', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=America/New_York:19970902T090000\nRRULE:FREQ=YEARLY;COUNT=3',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902T090000',
        '19980902T090000',
        '19990902T090000',
      ]);
      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-09-02T13:00:00.000Z',
        '1998-09-02T13:00:00.000Z',
        '1999-09-02T13:00:00.000Z',
      ]);
    });

    it('should parse keys and values case-insensitively', () => {
      const set = RRuleSet.fromString(
        'dtstart:19970902T090000Z\nrrule:freq=yearly;count=3',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902T090000Z',
        '19980902T090000Z',
        '19990902T090000Z',
      ]);
    });

    it('should ignore blank lines and surrounding whitespace', () => {
      const set = RRuleSet.fromString(
        ' DTSTART:19970902T090000Z \n \n RRULE:FREQ=YEARLY;COUNT=3 \n',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902T090000Z',
        '19980902T090000Z',
        '19990902T090000Z',
      ]);
    });

    it('should parse DTSTART with VALUE=DATE-TIME', () => {
      const set = RRuleSet.fromString(
        'DTSTART;VALUE=DATE-TIME:19970902T090000Z\nRRULE:FREQ=YEARLY;COUNT=2',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902T090000Z',
        '19980902T090000Z',
      ]);
    });

    it('should parse DTSTART with VALUE=DATE', () => {
      const set = RRuleSet.fromString(
        'DTSTART;VALUE=DATE:19970902\nRRULE:FREQ=YEARLY;COUNT=2',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902',
        '19980902',
      ]);
    });
  });

  describe('BYDAY', () => {
    it('should parse nth weekdays', () => {
      const set = RRuleSet.fromString(
        'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;COUNT=3;BYDAY=1TU,-1TH',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19971225T090000Z',
        '19980106T090000Z',
        '19981231T090000Z',
      ]);
    });

    it('should throw on an empty BYDAY', () => {
      expect(() =>
        RRuleSet.fromString(
          'DTSTART:19970902T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=;WKST=SU',
        ).all(),
      ).toThrow('Invalid BYDAY value: ');
    });

    it('should throw on an invalid BYDAY', () => {
      expect(() =>
        RRuleSet.fromString(
          'DTSTART:19970902T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=-1XX;WKST=SU',
        ).all(),
      ).toThrow('Invalid BYDAY value: -1XX');
    });
  });

  describe('UNTIL', () => {
    it('should stop at a UTC UNTIL', () => {
      const set = RRuleSet.fromString(
        'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;UNTIL=19990101T000000Z;BYDAY=1TU,-1TH',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19971225T090000Z',
        '19980106T090000Z',
        '19981231T090000Z',
      ]);
    });

    it('should include an occurrence on a DATE UNTIL', () => {
      const set = RRuleSet.fromString(
        'DTSTART;VALUE=DATE:19970902\nRRULE:FREQ=DAILY;UNTIL=19970904',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902',
        '19970903',
        '19970904',
      ]);
    });

    it('should accept a UTC UNTIL with a TZID DTSTART', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=America/New_York:19970101T000000\nRRULE:FREQ=YEARLY;UNTIL=19990101T000000Z',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-01-01T05:00:00.000Z',
        '1998-01-01T05:00:00.000Z',
      ]);
    });

    it('should throw on an unparsable UNTIL', () => {
      expect(() =>
        RRuleSet.fromString(
          'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;UNTIL=not-a-date;BYDAY=1TU,-1TH',
        ).all(),
      ).toThrow('Invalid UNTIL value: not-a-date');
    });
  });

  describe('DTSTART', () => {
    it('should throw on several comma-separated DTSTART values', () => {
      expect(() =>
        RRuleSet.fromString(
          'DTSTART:19970101T000000Z,19970202T000000Z\nRRULE:FREQ=YEARLY;COUNT=1',
        ).all(),
      ).toThrow('Invalid datetime string: 19970101T000000Z,19970202T000000Z');
    });
  });

  describe('EXDATE', () => {
    it('should exclude several dates from one EXDATE line', () => {
      const set = RRuleSet.fromString(
        'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;COUNT=6;BYDAY=TU,TH\nEXDATE:19970904T090000Z,19970911T090000Z,19970918T090000Z',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970902T090000Z',
        '19970909T090000Z',
        '19970916T090000Z',
      ]);
    });

    it('should exclude dates from several EXDATE lines with TZID', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=Europe/Brussels:19970902T090000\nRRULE:FREQ=YEARLY;COUNT=6;BYDAY=TU,TH\n' +
          'EXDATE;TZID=Europe/Brussels:19970904T090000\n' +
          'EXDATE;TZID=Europe/Brussels:19970911T090000\n' +
          'EXDATE;TZID=Europe/Brussels:19970918T090000',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-09-02T07:00:00.000Z',
        '1997-09-09T07:00:00.000Z',
        '1997-09-16T07:00:00.000Z',
      ]);
    });

    it('should accept VALUE=DATE-TIME on EXDATE without TZID', () => {
      const set = RRuleSet.fromString(
        'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;COUNT=4;BYDAY=TU,TH\n' +
          'EXDATE;VALUE=DATE-TIME:19970902T090000Z\nEXDATE;VALUE=DATE-TIME:19970909T090000Z',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970904T090000Z',
        '19970911T090000Z',
      ]);
    });

    it('should accept EXDATE lines with and without VALUE=DATE-TIME', () => {
      const set = RRuleSet.fromString(
        'DTSTART:19970902T090000Z\nRRULE:FREQ=YEARLY;COUNT=4;BYDAY=TU,TH\n' +
          'EXDATE;VALUE=DATE-TIME:19970902T090000Z\nEXDATE:19970909T090000Z',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970904T090000Z',
        '19970911T090000Z',
      ]);
    });

    it('should accept VALUE=DATE-TIME and TZID together on EXDATE', () => {
      const set = RRuleSet.fromString(
        'DTSTART;VALUE=DATE-TIME;TZID=Europe/Brussels:19970902T090000\nRRULE:FREQ=YEARLY;COUNT=4;BYDAY=TU,TH\n' +
          'EXDATE;VALUE=DATE-TIME;TZID=Europe/Brussels:19970902T090000\n' +
          'EXDATE;VALUE=DATE-TIME;TZID=Europe/Brussels:19970909T090000',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '1997-09-04T07:00:00.000Z',
        '1997-09-11T07:00:00.000Z',
      ]);
    });

    it('should accept VALUE=DATE on EXDATE', () => {
      const set = RRuleSet.fromString(
        'DTSTART;VALUE=DATE:19970902\nRRULE:FREQ=YEARLY;COUNT=4;BYDAY=TU,TH\n' +
          'EXDATE;VALUE=DATE:19970902\nEXDATE;VALUE=DATE:19970909',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '19970904',
        '19970911',
      ]);
    });
  });

  describe('RDATE', () => {
    it('should add RDATE values to the occurrences', () => {
      const set = RRuleSet.fromString(
        'DTSTART:20260307T140000Z\nRRULE:FREQ=DAILY;COUNT=1\n' +
          'RDATE;TZID=America/New_York:20260308T090000,20260309T090000',
      );

      expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
        '2026-03-07T14:00:00.000Z',
        '2026-03-08T13:00:00.000Z',
        '2026-03-09T13:00:00.000Z',
      ]);
    });
  });
});

describe('RRule validation', () => {
  const dtstart = () => new DtStart(DateTime.utc(1997, 9, 2, 9, 0, 0));

  // Validation is deferred until the rule set is evaluated.
  it.each([[[0]], [[-1, 0, 1]]])('should throw on BYSETPOS=%j', (bySetpos) => {
    const set = new RRuleSet(dtstart()).addRRule(
      new RRule({ frequency: Frequency.Monthly, count: 1, bySetpos }),
    );

    expect(() => set.all()).toThrow(
      "`BYSETPOS` can't be `0`, must be larger or smaller then `0`.",
    );
  });
});

describe('known bugs', () => {
  it.fails('should parse a quoted TZID parameter', () => {
    const set = RRuleSet.fromString(
      'DTSTART;VALUE=DATE-TIME;TZID="America/New_York":20260307T090000\nRRULE:FREQ=DAILY;COUNT=3',
    );

    expect(set.all().map((d) => d.toDate().toISOString())).toEqual([
      '2026-03-07T14:00:00.000Z',
      '2026-03-08T13:00:00.000Z',
      '2026-03-09T13:00:00.000Z',
    ]);
  });

  it.fails('should throw on a floating UNTIL with a TZID DTSTART', () => {
    expect(() =>
      RRuleSet.fromString(
        'DTSTART;TZID=America/New_York:19970902T090000\nRRULE:FREQ=YEARLY;UNTIL=19990101T000000;BYDAY=1TU,-1TH',
      ).all(),
    ).toThrow(/UNTIL/);
  });

  describe('line folding (RFC 5545 3.1)', () => {
    const head = 'DTSTART;TZID=America/Chicago:20250320T170000\n';

    for (const [name, fold] of [
      ['LF + space', ';\n COUNT=5'],
      ['CRLF + space', ';\r\n COUNT=5'],
      ['LF + tab', ';\n\tCOUNT=5'],
      ['CRLF + tab', ';\r\n\tCOUNT=5'],
    ] as const) {
      it.fails(`should unfold an RRULE folded with ${name}`, () => {
        const set = RRuleSet.fromString(
          `${head}RRULE:FREQ=DAILY;BYHOUR=17;BYMINUTE=0${fold}`,
        );

        expect(set.all()).toHaveLength(5);
      });
    }

    it.fails('should unfold an RRULE folded several times', () => {
      const set = RRuleSet.fromString(
        `${head}RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;\n BYHOUR=9,12,15;\n BYMINUTE=0;COUNT=10`,
      );

      expect(set.all()).toHaveLength(10);
    });

    it.fails('should unfold a DTSTART folded after the colon', () => {
      const set = RRuleSet.fromString(
        'DTSTART;TZID=America/Chicago:\n 20250320T170000\nRRULE:FREQ=DAILY;COUNT=3',
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20250320T170000',
        '20250321T170000',
        '20250322T170000',
      ]);
    });

    it.fails('should unfold an EXDATE folded after a comma', () => {
      const set = RRuleSet.fromString(
        `${head}RRULE:FREQ=DAILY;COUNT=5\nEXDATE;TZID=America/Chicago:20250321T170000,\n 20250323T170000`,
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20250320T170000',
        '20250322T170000',
        '20250324T170000',
      ]);
    });

    it.fails('should unfold an RDATE folded after a comma', () => {
      const set = RRuleSet.fromString(
        `${head}RRULE:FREQ=DAILY;COUNT=1\nRDATE;TZID=America/Chicago:20250325T170000,\n 20250326T170000`,
      );

      expect(set.all().map((d) => d.toString())).toEqual([
        '20250320T170000',
        '20250325T170000',
        '20250326T170000',
      ]);
    });
  });
});
