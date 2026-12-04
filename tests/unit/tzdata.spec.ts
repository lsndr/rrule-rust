import { DateTime, RRuleSet } from '../../src';
import { describe, it, expect } from 'vitest';

/**
 * Guards that recurrence expansion uses current IANA tzdata (see #849).
 * Offsets come from the bundled Rust tzdata, not from Node's ICU data.
 */
describe('IANA tzdata', () => {
  const expand = (dtstart: string, from: string, to: string) =>
    RRuleSet.fromString(`${dtstart}\nRRULE:FREQ=WEEKLY;BYDAY=MO`)
      .between(DateTime.fromString(from), DateTime.fromString(to), true)
      .map((date) => date.toDate().toISOString());

  it('should keep America/Vancouver on permanent UTC-07 after 2026-03-08 (tzdata 2026b)', () => {
    expect(
      expand(
        'DTSTART;TZID=America/Vancouver:20261005T090000',
        '20261101T000000Z',
        '20261110T000000Z',
      ),
    ).toEqual(['2026-11-02T16:00:00.000Z', '2026-11-09T16:00:00.000Z']);
  });

  it('should keep America/Havana on UTC-04 through November 2026 (tzdata 2026f)', () => {
    expect(
      expand(
        'DTSTART;TZID=America/Havana:20261005T090000',
        '20261101T000000Z',
        '20261110T000000Z',
      ),
    ).toEqual(['2026-11-02T13:00:00.000Z', '2026-11-09T13:00:00.000Z']);
  });
});
