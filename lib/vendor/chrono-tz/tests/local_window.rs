//! `Tz::local_window` is a shortcut for `offset_from_local_datetime`, so it
//! must agree with it wherever it gives an answer.

use chrono::{Duration, NaiveDate, NaiveDateTime, TimeZone};
use chrono_tz::{Tz, TZ_VARIANTS};

fn at(year: i32) -> NaiveDateTime {
    NaiveDate::from_ymd_opt(year, 1, 1)
        .unwrap()
        .and_hms_opt(0, 0, 0)
        .unwrap()
}

/// Walks local time and keeps reusing a window while it applies, the way a caller would.
fn check(tz: Tz, from: NaiveDateTime, to: NaiveDateTime, step: Duration) {
    let mut cached = None;
    let mut local = from;

    while local < to {
        let expected = tz.offset_from_local_datetime(&local).single();
        let window = tz.local_window(&local);
        let found = window.as_ref().and_then(|w| w.offset_for(&local));
        assert_eq!(found, expected, "fresh window, {tz} {local}");

        if let Some(offset) = cached.as_ref().and_then(|w: &chrono_tz::LocalWindow| w.offset_for(&local)) {
            assert_eq!(Some(offset), expected, "reused window, {tz} {local}");
        }
        if window.is_some() {
            cached = window;
        }

        local += step;
    }
}

#[test]
fn matches_every_zone() {
    for tz in TZ_VARIANTS {
        check(tz, at(1850), at(2110), Duration::minutes(7 * 24 * 60 + 97));
    }
}

#[test]
fn matches_around_gaps_and_folds() {
    for tz in [
        Tz::America__New_York,
        Tz::Europe__Dublin,
        Tz::Australia__Lord_Howe,
        Tz::America__Havana,
        Tz::Africa__Casablanca,
        Tz::UTC,
    ] {
        check(tz, at(2018), at(2022), Duration::minutes(15));
    }
    check(Tz::Pacific__Apia, at(2011), at(2013), Duration::minutes(1));
}
