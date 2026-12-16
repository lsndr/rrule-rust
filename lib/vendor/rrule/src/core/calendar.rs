//! Proleptic Gregorian calendar arithmetic on plain integers, used by the hot loop.

pub(crate) const DAY_SECS: i64 = 24 * 60 * 60;

/// Days since the unix epoch of `year-month-day`.
///
/// <https://howardhinnant.github.io/date_algorithms.html#days_from_civil>
#[inline]
pub(crate) fn days_from_civil(year: i32, month: u32, day: u32) -> i64 {
    let year = i64::from(year) - i64::from(month <= 2);
    let era = year.div_euclid(400);
    let year_of_era = year.rem_euclid(400);
    let month = i64::from(month);
    let day_of_year =
        (153 * (month + if month > 2 { -3 } else { 9 }) + 2) / 5 + i64::from(day) - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;

    era * 146_097 + day_of_era - 719_468
}

/// The inverse of [`days_from_civil`].
#[inline]
pub(crate) fn civil_from_days(days: i64) -> (i64, u8, u8) {
    let days = days + 719_468;
    let era = days.div_euclid(146_097);
    let day_of_era = days.rem_euclid(146_097);
    let year_of_era =
        (day_of_era - day_of_era / 1460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let shifted_month = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * shifted_month + 2) / 5 + 1;
    let month = if shifted_month < 10 {
        shifted_month + 3
    } else {
        shifted_month - 9
    };
    let year = year_of_era + era * 400 + i64::from(month <= 2);

    // `month` is 1..=12 and `day` is 1..=31.
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    (year, month as u8, day as u8)
}

/// Days from Monday (0..=6) of a day counted from the unix epoch, which was a Thursday.
#[inline]
pub(crate) fn weekday_from_days(days: i64) -> u32 {
    // The result of `rem_euclid(7)` is 0..=6.
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let weekday = (days + 3).rem_euclid(7) as u32;
    weekday
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_jiff_for_every_supported_day() {
        let mut date = jiff::civil::Date::MIN;
        let mut days = days_from_civil(i32::from(date.year()), 1, 1);
        loop {
            let month = u8::try_from(date.month()).unwrap();
            let day = u8::try_from(date.day()).unwrap();
            assert_eq!(civil_from_days(days), (i64::from(date.year()), month, day));
            assert_eq!(
                days_from_civil(i32::from(date.year()), month.into(), day.into()),
                days
            );
            assert_eq!(
                weekday_from_days(days),
                u32::try_from(date.weekday().to_monday_zero_offset()).unwrap()
            );

            let Ok(next) = date.tomorrow() else { break };
            date = next;
            days += 1;
        }
        assert_eq!(days_from_civil(1970, 1, 1), 0);
    }
}
