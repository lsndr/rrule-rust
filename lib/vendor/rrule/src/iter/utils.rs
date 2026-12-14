use std::ops;

use crate::core::calendar::{civil_from_days, DAY_SECS};
use crate::core::datetime::seconds_of_day;
use crate::core::timezone::LocalWindow;
use crate::{DateTime, Tz};
use jiff::civil::{Date, Time};

/// Converts number of days since unix epoch to a date, if `jiff` can represent it.
pub(crate) fn date_from_ordinal(ordinal: i64) -> Option<Date> {
    let (year, month, day) = civil_from_days(ordinal);

    Date::new(
        year.try_into().ok()?,
        month.try_into().ok()?,
        day.try_into().ok()?,
    )
    .ok()
}

/// Returns true if given year is a leap year
pub(crate) fn is_leap_year(year: i32) -> bool {
    // Every 4 years, and every 100 years,
    // but not if dividable by 400.
    year.trailing_zeros() >= 2 && (year % 25 != 0 || year.trailing_zeros() >= 4)
}

/// Returns number of days in year,
/// So 365 or 366 depending on the year
pub(crate) fn get_year_len(year: i32) -> u16 {
    if is_leap_year(year) {
        366
    } else {
        365
    }
}

pub(crate) trait DifferentSigns {
    fn different_sign(a: Self, b: Self) -> bool;
}

macro_rules! impl_different_signs {
    ($($ty:ty),*) => {
        $(
        impl DifferentSigns for $ty {
            fn different_sign(a: Self, b: Self) -> bool {
                a > 0 && b < 0 || a < 0 && b > 0
            }
        })*
    };
    (@unsigned, $($ty:ty),*) => {
        $(
        impl DifferentSigns for $ty {
            fn different_sign(_: Self, _: Self) -> bool {
                false
            }
        })*
    };
}
impl_different_signs!(isize, i32, i16);
impl_different_signs!(@unsigned, usize, u32, u16, u8);

pub(crate) fn pymod<T>(a: T, b: T) -> T
where
    T: DifferentSigns + Copy + ops::Rem<Output = T> + ops::Add<Output = T>,
{
    let r = a % b;
    // If r and b differ in sign, add b to wrap the result to the correct sign.
    if T::different_sign(r, b) {
        r + b
    } else {
        r
    }
}

/// [`add_time_to_date`] that remembers the offset window of the previous call,
/// so that nearby times do not search the timezone transitions again.
///
/// `ordinal` is the number of days between the unix epoch and `date`.
#[inline]
pub(crate) fn add_time_to_date_cached(
    tz: Tz,
    ordinal: i64,
    date: Date,
    time: Time,
    window: &mut Option<LocalWindow>,
) -> Option<DateTime> {
    let local = date.to_datetime(time);
    let seconds = ordinal * DAY_SECS + i64::from(seconds_of_day(time));
    let mut offset = window.as_ref().and_then(|w| w.offset_for(seconds));

    if offset.is_none() {
        if let Some(found) = tz.local_window(local, seconds) {
            offset = found.offset_for(seconds);
            *window = Some(found);
        }
    }

    match offset {
        Some(offset) => Some(DateTime::new(local, seconds, offset, tz)),
        // Gaps and folds.
        None => add_time_to_date(tz, date, time),
    }
}

pub(crate) fn add_time_to_date(tz: Tz, date: Date, time: Time) -> Option<DateTime> {
    if let Some(dt) = tz.from_local(date.to_datetime(time)).single() {
        return Some(dt);
    }
    // If the day is a daylight saving time, the above code might not work, and we
    // can try to get a valid datetime by adding the `time` as a duration instead.
    let midnight = tz.from_local(date.to_datetime(Time::midnight())).single()?;
    tz.at_timestamp(midnight.timestamp() + i64::from(seconds_of_day(time)))
}

#[cfg(test)]
mod test {


    use super::*;

    fn date(year: i16, month: i8, day: i8) -> Date {
        Date::new(year, month, day).unwrap()
    }

    #[test]
    fn naive_date_from_ordinal() {
        let tests = [
            (-1, date(1969, 12, 31)),
            (0, date(1970, 1, 1)),
            (1, date(1970, 1, 2)),
            (10, date(1970, 1, 11)),
            (365, date(1971, 1, 1)),
            (19877, date(2024, 6, 3)),
        ];

        for (days, expected) in tests {
            assert_eq!(date_from_ordinal(days), Some(expected), "seconds: {}", days);
        }
    }

    #[test]
    fn python_mod() {
        assert_eq!(pymod(2, -3), -1);
        assert_eq!(pymod(-2, 3), 1);
        assert_eq!(pymod(-2, -3), -2);
        assert_eq!(pymod(-3, -3), 0);
        assert_eq!(pymod(0, 3), 0);
        assert_eq!(pymod(1, 3), 1);
        assert_eq!(pymod(2, 3), 2);
        assert_eq!(pymod(3, 3), 0);
        assert_eq!(pymod(4, 3), 1);
        assert_eq!(pymod(6, 3), 0);
        assert_eq!(pymod(-6, 3), 0);
        assert_eq!(pymod(-6, -3), 0);
        assert_eq!(pymod(6, -3), 0);
    }

    #[test]
    fn leap_year() {
        let tests = [
            (2015, false),
            (2016, true),
            (2017, false),
            (2018, false),
            (2019, false),
            (2020, true),
            (2021, false),
        ];

        for (year, expected_output) in tests {
            let res = is_leap_year(year);
            assert_eq!(res, expected_output);
        }
    }

    #[test]
    fn year_length() {
        let tests = [(2015, 365), (2016, 366)];

        for (year, expected_output) in tests {
            let res = get_year_len(year);
            assert_eq!(res, expected_output);
        }
    }

    #[test]
    fn adds_time_to_date() {
        let vancouver = Tz::get("America/Vancouver").unwrap();
        let new_york = Tz::get("America/New_York").unwrap();
        let tests = [
            (
                Tz::UTC,
                date(2017, 1, 1),
                Time::new(1, 15, 30, 0).unwrap(),
                Some(Tz::UTC.with_ymd_and_hms(2017, 1, 1, 1, 15, 30).unwrap()),
            ),
            (
                // Skipped by the DST transition, counted from midnight instead.
                vancouver,
                date(2021, 3, 14),
                Time::new(2, 22, 10, 0).unwrap(),
                Some(vancouver.with_ymd_and_hms(2021, 3, 14, 3, 22, 10).unwrap()),
            ),
            (
                new_york,
                date(1997, 10, 26),
                Time::new(9, 0, 0, 0).unwrap(),
                Some(new_york.with_ymd_and_hms(1997, 10, 26, 9, 0, 0).unwrap()),
            ),
        ];

        for (tz, date, time, expected_output) in tests {
            let res = add_time_to_date(tz, date, time);
            assert_eq!(res, expected_output);
        }
    }
}
