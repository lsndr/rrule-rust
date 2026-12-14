use std::str::FromStr;

use super::{regex::ParsedDateString, ParseError};
use crate::{DateTime, LocalResult, NWeekday, Tz, Weekday};
use jiff::civil;

/// Attempts to convert a `str` to a [`Tz`].
pub(crate) fn parse_timezone(tz: &str) -> Result<Tz, ParseError> {
    Tz::from_str(tz).map_err(|_| ParseError::InvalidTimezone(tz.into()))
}

/// Convert a datetime string and a timezone to a [`DateTime`].
/// If the string specifies a zulu timezone with `Z`, then the timezone
/// argument will be ignored.
pub(crate) fn datestring_to_date(
    dt: &str,
    tz: Option<Tz>,
    property: &str,
) -> Result<DateTime, ParseError> {
    let ParsedDateString {
        year,
        month,
        day,
        time,
        flags,
    } = ParsedDateString::from_ical_datetime(dt).map_err(|_| ParseError::InvalidDateTime {
        value: dt.into(),
        property: property.into(),
    })?;

    let invalid = || ParseError::InvalidDateTime {
        value: dt.into(),
        property: property.into(),
    };

    // Spec defines this is a date-time OR date
    // So the time can will be set to 0:0:0 if only a date is given.
    // https://icalendar.org/iCalendar-RFC-5545/3-8-2-4-date-time-start.html
    let (hour, min, sec) = if let Some(time) = time {
        (time.hour, time.min, time.sec)
    } else {
        (0, 0, 0)
    };
    let datetime = || {
        civil::DateTime::new(
            year.try_into().ok()?,
            month.try_into().ok()?,
            day.try_into().ok()?,
            hour.try_into().ok()?,
            min.try_into().ok()?,
            sec.try_into().ok()?,
            0,
        )
        .ok()
    };
    let datetime = datetime().ok_or_else(invalid)?;

    // For more info https://icalendar.org/iCalendar-RFC-5545/3-3-5-date-time.html
    let tz = if flags.zulu_timezone_set {
        // If a `Z` is present, UTC should be used.
        Some(Tz::UTC)
    } else {
        tz
    };

    // Floating times, without `Z` and without a timezone, are not supported.
    let Some(tz) = tz else {
        return Err(ParseError::InvalidDateTimeInLocalTimezone {
            value: dt.into(),
            property: property.into(),
        });
    };

    match tz.from_local(datetime) {
        LocalResult::None => Err(ParseError::InvalidDateTimeInLocalTimezone {
            value: dt.into(),
            property: property.into(),
        }),
        LocalResult::Single(date) => Ok(date),
        LocalResult::Ambiguous(date1, date2) => {
            Err(ParseError::DateTimeInLocalTimezoneIsAmbiguous {
                value: dt.into(),
                property: property.into(),
                date1: date1.to_rfc3339(),
                date2: date2.to_rfc3339(),
            })
        }
    }
}

/// Attempts to convert a `str` to a `Weekday`.
pub(crate) fn str_to_weekday(d: &str) -> Result<Weekday, ParseError> {
    let day = match &d.to_uppercase()[..] {
        "MO" => Weekday::Monday,
        "TU" => Weekday::Tuesday,
        "WE" => Weekday::Wednesday,
        "TH" => Weekday::Thursday,
        "FR" => Weekday::Friday,
        "SA" => Weekday::Saturday,
        "SU" => Weekday::Sunday,
        _ => return Err(ParseError::InvalidWeekday(d.to_string())),
    };
    Ok(day)
}

/// Parse the "BYWEEKDAY" and "BYDAY" values
/// Example: `SU,MO,TU,WE,TH,FR` or `4MO` or `-1WE`
/// > For example, within a MONTHLY rule, +1MO (or simply 1MO) represents the first Monday
/// > within the month, whereas -1MO represents the last Monday of the month.
pub(crate) fn parse_weekdays(val: &str) -> Result<Vec<NWeekday>, ParseError> {
    let mut wdays = vec![];
    // Separate all days
    for day in val.split(',') {
        let wday = day.parse::<NWeekday>()?;
        wdays.push(wday);
    }
    Ok(wdays)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn us_pacific() -> Tz {
        Tz::get("US/Pacific").unwrap()
    }

    #[test]
    fn parses_valid_nweekdays() {
        let tests = [
            ("SU", vec![NWeekday::Every(Weekday::Sunday)]),
            ("-12TU", vec![NWeekday::Nth(-12, Weekday::Tuesday)]),
            (
                "MO,WE",
                vec![NWeekday::Every(Weekday::Monday), NWeekday::Every(Weekday::Wednesday)],
            ),
            (
                "MO,WE,3TU,-4SA",
                vec![
                    NWeekday::Every(Weekday::Monday),
                    NWeekday::Every(Weekday::Wednesday),
                    NWeekday::Nth(3, Weekday::Tuesday),
                    NWeekday::Nth(-4, Weekday::Saturday),
                ],
            ),
        ];

        for (input, expected_output) in tests {
            let output = parse_weekdays(input);
            assert_eq!(output, Ok(expected_output));
        }
    }

    #[test]
    fn rejects_invalid_nweekdays() {
        let tests = ["", "    ", "fjoasfjapsjop", "MONDAY", "MONDAY, TUESDAY"];

        for input in tests {
            let res = parse_weekdays(input);
            assert!(res.is_err());
        }
    }

    #[test]
    fn parses_valid_weekdays() {
        let tests = [
            ("MO", Weekday::Monday),
            ("TU", Weekday::Tuesday),
            ("WE", Weekday::Wednesday),
            ("TH", Weekday::Thursday),
            ("FR", Weekday::Friday),
            ("SA", Weekday::Saturday),
            ("SU", Weekday::Sunday),
        ];

        for (input, expected_output) in tests {
            let output = str_to_weekday(input);
            assert_eq!(output, Ok(expected_output));
        }
    }

    #[test]
    fn rejects_invalid_weekdays() {
        let tests = ["", "    ", "fjoasfjapsjop", "MONDAY", "MONDAY, TUESDAY"];

        for input in tests {
            let res = str_to_weekday(input);
            assert!(res.is_err());
        }
    }

    #[test]
    fn parses_valid_datestime_str() {
        let tests = [
            (
                "19970902T090000Z",
                None,
                Tz::UTC.with_ymd_and_hms(1997, 9, 2, 9, 0, 0).unwrap(),
            ),
            (
                "19970902T090000",
                Some(Tz::UTC),
                Tz::UTC.with_ymd_and_hms(1997, 9, 2, 9, 0, 0).unwrap(),
            ),
            (
                "19970902T090000",
                Some(us_pacific()),
                us_pacific().with_ymd_and_hms(1997, 9, 2, 9, 0, 0).unwrap(),
            ),
            (
                "19970902T090000Z",
                Some(us_pacific()),
                // Timezone is overwritten by the zulu specified in the datetime string
                Tz::UTC.with_ymd_and_hms(1997, 9, 2, 9, 0, 0).unwrap(),
            ),
        ];

        for (datetime_str, timezone, expected_output) in tests {
            let output = datestring_to_date(datetime_str, timezone, "DTSTART");
            assert_eq!(output, Ok(expected_output));
        }
    }

    #[test]
    fn rejects_invalid_datetime_str() {
        let tests = [
            ("", None),
            ("TZID=America/New_York:19970902T090000", None),
            ("19970902T09", None),
            ("19970902T09", Some(us_pacific())),
        ];

        for (datetime_str, timezone) in tests {
            let res = datestring_to_date(datetime_str, timezone, "DTSTART");
            assert!(res.is_err());
        }
    }
}
