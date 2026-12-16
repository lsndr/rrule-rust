#![cfg(test)]
#![allow(dead_code)]

use crate::{core::Tz, DateTime, RRule, RRuleError, RRuleSet, Unvalidated};
use std::fmt::Debug;

pub fn ymd_hms(
    year: i32,
    month: u32,
    day: u32,
    hour: u32,
    minute: u32,
    second: u32,
) -> DateTime {
    Tz::UTC
        .with_ymd_and_hms(year, month, day, hour, minute, second)
        .unwrap()
}

pub fn test_recurring_rrule(
    rrule: RRule<Unvalidated>,
    limited: bool,
    dt_start: DateTime,
    expected_dates: &[DateTime],
) {
    let rrule_set = rrule
        .build(dt_start)
        .map_err(|e| match e {
            RRuleError::ParserError(e) => e.to_string(),
            RRuleError::ValidationError(e) => e.to_string(),
            RRuleError::IterError(e) => e,
        })
        .unwrap();
    let res = if limited {
        rrule_set.all(u16::MAX).dates
    } else {
        rrule_set.all_unchecked()
    };

    println!("Actual: {:?}", res);
    println!("Expected: {:?}", expected_dates);
    assert_eq!(
        res.len(),
        expected_dates.len(),
        "Expected number of returned dates to be equal to the expected"
    );

    for (actual, expected) in res.iter().zip(expected_dates) {
        assert_eq!(actual, expected);
    }
}

#[allow(clippy::needless_pass_by_value)]
pub fn test_recurring_rrule_set(rrule_set: RRuleSet, expected_dates: &[DateTime]) {
    let res = rrule_set.all(u16::MAX).dates;

    println!("Actual: {:?}", res);
    println!("Expected: {:?}", expected_dates);
    assert_eq!(
        res.len(),
        expected_dates.len(),
        "Expected number of returned dates to be equal to the expected"
    );

    for (actual, expected) in res.iter().zip(expected_dates) {
        assert_eq!(actual, expected);
    }
}

/// Print and compare 2 lists of dates and panic it they are not the same.
pub fn check_occurrences<S: AsRef<str> + Debug>(occurrences: &[DateTime], expected: &[S]) {
    let formatter = |dt: &DateTime| -> String { format!("    \"{}\",\n", dt.to_rfc3339()) };
    println!(
        "Given: [\n{}]\nExpected: {:#?}",
        occurrences.iter().map(formatter).collect::<String>(),
        expected
    );
    assert_eq!(occurrences.len(), expected.len(), "List sizes don't match");
    for (given, expected) in occurrences.iter().zip(expected.iter()) {
        // Compare items and check if in the same offset/timezone
        assert_eq!(
            given.to_rfc3339(),
            // Some expectations spell UTC as `-00:00`.
            expected.as_ref().replace("-00:00", "+00:00"),
            "Dates not in same timezone"
        );
    }
}
