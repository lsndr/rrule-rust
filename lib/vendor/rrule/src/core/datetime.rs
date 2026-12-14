use std::cmp::Ordering;
use std::fmt;

use jiff::civil::{self, Weekday};

use super::calendar::{days_from_civil, DAY_SECS};
use super::timezone::Tz;

/// A wall clock time in a timezone, with the offset that applies to it.
///
/// Dates are compared by the instant they stand for.
#[derive(Clone, Copy)]
pub struct DateTime {
    local: civil::DateTime,
    timestamp: i64,
    offset: i32,
    tz: Tz,
}

/// Seconds between the unix epoch and `local`, ignoring timezones.
#[inline]
pub(crate) fn local_seconds(local: civil::DateTime) -> i64 {
    let days = days_from_civil(
        i32::from(local.year()),
        u32::from(local.month().unsigned_abs()),
        u32::from(local.day().unsigned_abs()),
    );

    days * DAY_SECS + i64::from(seconds_of_day(local.time()))
}

#[inline]
pub(crate) fn seconds_of_day(time: civil::Time) -> i32 {
    i32::from(time.hour()) * 3600 + i32::from(time.minute()) * 60 + i32::from(time.second())
}

impl DateTime {
    /// `seconds` must be [`local_seconds`] of `local`.
    #[inline]
    pub(crate) fn new(local: civil::DateTime, seconds: i64, offset: i32, tz: Tz) -> Self {
        Self::from_parts(local, seconds - i64::from(offset), offset, tz)
    }

    #[inline]
    pub(crate) fn from_parts(
        local: civil::DateTime,
        timestamp: i64,
        offset: i32,
        tz: Tz,
    ) -> Self {
        Self {
            local,
            timestamp,
            offset,
            tz,
        }
    }

    /// Wall clock time.
    #[must_use]
    pub fn local(&self) -> civil::DateTime {
        self.local
    }

    /// Unix timestamp in seconds.
    #[must_use]
    pub fn timestamp(&self) -> i64 {
        self.timestamp
    }

    /// Difference between the wall clock time and UTC in seconds.
    #[must_use]
    pub fn offset(&self) -> i32 {
        self.offset
    }

    #[must_use]
    pub fn timezone(&self) -> Tz {
        self.tz
    }

    /// The same instant in another timezone, or `None` if it is out of range.
    #[must_use]
    pub fn with_timezone(&self, tz: &Tz) -> Option<Self> {
        tz.at_timestamp(self.timestamp)
    }

    #[must_use]
    pub fn year(&self) -> i32 {
        i32::from(self.local.year())
    }

    #[must_use]
    pub fn month(&self) -> u32 {
        u32::from(self.local.month().unsigned_abs())
    }

    #[must_use]
    pub fn day(&self) -> u32 {
        u32::from(self.local.day().unsigned_abs())
    }

    #[must_use]
    pub fn hour(&self) -> u32 {
        u32::from(self.local.hour().unsigned_abs())
    }

    #[must_use]
    pub fn minute(&self) -> u32 {
        u32::from(self.local.minute().unsigned_abs())
    }

    #[must_use]
    pub fn second(&self) -> u32 {
        u32::from(self.local.second().unsigned_abs())
    }

    #[must_use]
    pub fn weekday(&self) -> Weekday {
        self.local.weekday()
    }

    /// The wall clock time as `YYYYMMDDTHHMMSS`.
    pub(crate) fn to_ical_local(self) -> String {
        format!(
            "{:04}{:02}{:02}T{:02}{:02}{:02}",
            self.year(),
            self.month(),
            self.day(),
            self.hour(),
            self.minute(),
            self.second()
        )
    }

    /// Like `2024-01-31T09:00:00+01:00`.
    #[must_use]
    pub fn to_rfc3339(&self) -> String {
        let sign = if self.offset < 0 { '-' } else { '+' };
        // RFC 3339 has no seconds in offsets, they are rounded to the closest minute.
        let minutes = (self.offset.unsigned_abs() + 30) / 60;

        format!(
            "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}{}{:02}:{:02}",
            self.year(),
            self.month(),
            self.day(),
            self.hour(),
            self.minute(),
            self.second(),
            sign,
            minutes / 60,
            minutes % 60
        )
    }
}

impl PartialEq for DateTime {
    #[inline]
    fn eq(&self, other: &Self) -> bool {
        self.timestamp == other.timestamp
    }
}

impl Eq for DateTime {}

impl PartialOrd for DateTime {
    #[inline]
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for DateTime {
    #[inline]
    fn cmp(&self, other: &Self) -> Ordering {
        self.timestamp.cmp(&other.timestamp)
    }
}

impl std::hash::Hash for DateTime {
    fn hash<H: std::hash::Hasher>(&self, state: &mut H) {
        self.timestamp.hash(state);
    }
}

impl fmt::Debug for DateTime {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} {}", self.to_rfc3339(), self.tz)
    }
}

pub(crate) fn get_month(dt: &DateTime) -> u8 {
    dt.local.month().unsigned_abs()
}

pub(crate) fn get_day(dt: &DateTime) -> i8 {
    dt.local.day()
}

pub(crate) fn get_hour(dt: &DateTime) -> u8 {
    dt.local.hour().unsigned_abs()
}

pub(crate) fn get_minute(dt: &DateTime) -> u8 {
    dt.local.minute().unsigned_abs()
}

pub(crate) fn get_second(dt: &DateTime) -> u8 {
    dt.local.second().unsigned_abs()
}

/// Generates an iCalendar date-time string format with the prefix symbols.
/// Like: `:19970714T173000Z` or `;TZID=America/New_York:19970714T133000`
/// ref: <https://tools.ietf.org/html/rfc5545#section-3.3.5>
pub(crate) fn datetime_to_ical_format(dt: &DateTime) -> String {
    let local = dt.to_ical_local();

    if dt.tz.is_utc() {
        format!(":{local}Z")
    } else {
        format!(";TZID={}:{local}", dt.tz.name())
    }
}
