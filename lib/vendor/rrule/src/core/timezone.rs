use std::collections::HashMap;
use std::fmt;
use std::str::FromStr;
use std::sync::{OnceLock, RwLock};

use jiff::civil;
use jiff::tz::{AmbiguousOffset, Offset, TimeZone};
use jiff::Timestamp;

use super::calendar::DAY_SECS;
use super::datetime::{local_seconds, DateTime};

/// An IANA timezone.
///
/// Zones are loaded once and kept for the lifetime of the program, so that
/// `Tz` is `Copy` and dates can carry it around for free.
///
/// # Usage
///
/// ```
/// use rrule::Tz;
///
/// let utc = Tz::UTC;
/// let berlin: Tz = "Europe/Berlin".parse().unwrap();
/// assert_eq!(berlin.name(), "Europe/Berlin");
/// ```
#[derive(Clone, Copy)]
pub struct Tz(&'static Zone);

struct Zone {
    name: &'static str,
    zone: TimeZone,
}

static UTC: Zone = Zone {
    name: "UTC",
    zone: TimeZone::UTC,
};

/// Zones that have been asked for. Only valid IANA names end up here.
static ZONES: OnceLock<RwLock<HashMap<&'static str, &'static Zone>>> = OnceLock::new();

/// The name is not an IANA timezone.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UnknownTimeZone(pub String);

impl fmt::Display for UnknownTimeZone {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "failed to parse timezone")
    }
}

impl std::error::Error for UnknownTimeZone {}

/// What a wall clock time means in a timezone.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LocalResult {
    /// The time is skipped by a transition.
    None,
    Single(DateTime),
    /// The time happens twice, the earlier one comes first.
    Ambiguous(DateTime, DateTime),
}

impl LocalResult {
    /// The date, if the time means exactly one instant.
    #[must_use]
    pub fn single(self) -> Option<DateTime> {
        match self {
            Self::Single(date) => Some(date),
            _ => None,
        }
    }

    /// Like [`LocalResult::single`], but panics instead.
    ///
    /// # Panics
    ///
    /// Panics if the time does not exist or is ambiguous.
    #[must_use]
    pub fn unwrap(self) -> DateTime {
        self.single()
            .expect("local time is ambiguous or does not exist")
    }
}

/// A range of wall clock times, in seconds, that all have the same UTC offset.
#[derive(Debug, Clone, Copy)]
pub(crate) struct LocalWindow {
    begin: i64,
    end: i64,
    offset: i32,
}

impl LocalWindow {
    /// The offset of `local`, if it falls inside this window.
    #[inline]
    pub(crate) fn offset_for(&self, local: i64) -> Option<i32> {
        (self.begin <= local && local < self.end).then_some(self.offset)
    }
}

impl Tz {
    pub const UTC: Self = Self(&UTC);

    /// Looks a timezone up by its IANA name, which is case sensitive.
    #[must_use]
    pub fn get(name: &str) -> Option<Self> {
        if name == UTC.name {
            return Some(Self::UTC);
        }

        let zones = ZONES.get_or_init(Default::default);
        if let Some(zone) = zones.read().ok()?.get(name) {
            return Some(Self(zone));
        }

        let zone = TimeZone::get(name).ok()?;
        // `jiff` ignores case, the name has to match exactly.
        if zone.iana_name() != Some(name) {
            return None;
        }

        let mut zones = zones.write().ok()?;
        if let Some(zone) = zones.get(name) {
            return Some(Self(zone));
        }
        let name: &'static str = Box::leak(name.into());
        let zone: &'static Zone = Box::leak(Box::new(Zone { name, zone }));
        zones.insert(name, zone);

        Some(Self(zone))
    }

    /// Name of timezone
    #[must_use]
    pub fn name(&self) -> &'static str {
        self.0.name
    }

    #[inline]
    pub(crate) fn is_utc(self) -> bool {
        std::ptr::eq(self.0, &UTC)
    }

    /// The date that shows `year-month-day hour:minute:second` on a clock in this timezone.
    #[must_use]
    pub fn with_ymd_and_hms(
        self,
        year: i32,
        month: u32,
        day: u32,
        hour: u32,
        minute: u32,
        second: u32,
    ) -> LocalResult {
        let local = || {
            civil::DateTime::new(
                year.try_into().ok()?,
                month.try_into().ok()?,
                day.try_into().ok()?,
                hour.try_into().ok()?,
                minute.try_into().ok()?,
                second.try_into().ok()?,
                0,
            )
            .ok()
        };

        local().map_or(LocalResult::None, |local| self.from_local(local))
    }

    /// The instants at which a clock in this timezone shows `local`.
    #[must_use]
    pub fn from_local(self, local: civil::DateTime) -> LocalResult {
        let seconds = local_seconds(local);
        let date = |offset: Offset| DateTime::new(local, seconds, offset.seconds(), self);

        if self.is_utc() {
            return LocalResult::Single(date(Offset::UTC));
        }

        match self.0.zone.to_ambiguous_timestamp(local).offset() {
            AmbiguousOffset::Unambiguous { offset } => LocalResult::Single(date(offset)),
            AmbiguousOffset::Gap { .. } => LocalResult::None,
            AmbiguousOffset::Fold { before, after } => {
                LocalResult::Ambiguous(date(before), date(after))
            }
        }
    }

    /// Like [`Tz::from_local`], but a time that happens twice means the earlier
    /// instant and a skipped time is shifted forward by the length of the gap.
    #[must_use]
    pub fn from_local_compatible(self, local: civil::DateTime) -> Option<DateTime> {
        match self.from_local(local) {
            LocalResult::Single(date) | LocalResult::Ambiguous(date, _) => Some(date),
            LocalResult::None => {
                let AmbiguousOffset::Gap { before, .. } =
                    self.0.zone.to_ambiguous_timestamp(local).offset()
                else {
                    return None;
                };

                self.at_timestamp(local_seconds(local) - i64::from(before.seconds()))
            }
        }
    }

    /// The date of the instant `timestamp` (unix seconds) in this timezone.
    #[must_use]
    pub fn at_timestamp(self, timestamp: i64) -> Option<DateTime> {
        let offset = if self.is_utc() {
            0
        } else {
            let instant = Timestamp::from_second(timestamp).ok()?;
            self.0.zone.to_offset(instant).seconds()
        };
        let local = timestamp + i64::from(offset);
        let days = local.div_euclid(DAY_SECS);
        // `rem_euclid` keeps this within a day.
        let seconds = i32::try_from(local.rem_euclid(DAY_SECS)).ok()?;
        let (year, month, day) = super::calendar::civil_from_days(days);
        let local = civil::DateTime::new(
            year.try_into().ok()?,
            month.try_into().ok()?,
            day.try_into().ok()?,
            (seconds / 3600).try_into().ok()?,
            (seconds / 60 % 60).try_into().ok()?,
            (seconds % 60).try_into().ok()?,
            0,
        )
        .ok()?;

        Some(DateTime::from_parts(local, timestamp, offset, self))
    }

    /// The window around `local`, or `None` if `local` is ambiguous or does not exist.
    pub(crate) fn local_window(self, local: civil::DateTime, seconds: i64) -> Option<LocalWindow> {
        if self.is_utc() {
            return Some(LocalWindow {
                begin: i64::MIN,
                end: i64::MAX,
                offset: 0,
            });
        }

        let zone = &self.0.zone;
        let AmbiguousOffset::Unambiguous { offset } = zone.to_ambiguous_timestamp(local).offset()
        else {
            return None;
        };
        let offset = offset.seconds();
        let instant = seconds - i64::from(offset);

        // The last transition at or before the instant. The window starts once the
        // clock cannot show the time of the previous offset anymore.
        let next_second = Timestamp::from_second(instant + 1).ok()?;
        let begin = match zone.preceding(next_second).next() {
            Some(transition) => {
                let at = transition.timestamp();
                let previous = zone.to_offset(Timestamp::from_second(at.as_second() - 1).ok()?);
                at.as_second() + i64::from(offset.max(previous.seconds()))
            }
            None => i64::MIN,
        };
        let end = match zone.following(Timestamp::from_second(instant).ok()?).next() {
            Some(transition) => {
                transition.timestamp().as_second()
                    + i64::from(offset.min(transition.offset().seconds()))
            }
            None => i64::MAX,
        };

        (begin <= seconds && seconds < end).then_some(LocalWindow { begin, end, offset })
    }
}

impl PartialEq for Tz {
    fn eq(&self, other: &Self) -> bool {
        // Every name is loaded only once.
        std::ptr::eq(self.0, other.0)
    }
}

impl Eq for Tz {}

impl std::hash::Hash for Tz {
    fn hash<H: std::hash::Hasher>(&self, state: &mut H) {
        self.name().hash(state);
    }
}

impl FromStr for Tz {
    type Err = UnknownTimeZone;

    fn from_str(name: &str) -> Result<Self, Self::Err> {
        Self::get(name).ok_or_else(|| UnknownTimeZone(name.into()))
    }
}

impl fmt::Display for Tz {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.name())
    }
}

impl fmt::Debug for Tz {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.name())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_are_case_sensitive() {
        assert_eq!(Tz::get("Europe/Berlin").unwrap().name(), "Europe/Berlin");
        assert_eq!(Tz::get("US/Pacific").unwrap().name(), "US/Pacific");
        assert_eq!(Tz::get("UTC").unwrap(), Tz::UTC);
        assert!(Tz::get("europe/berlin").is_none());
        assert!(Tz::get("utc").is_none());
        assert!(Tz::get("Mars/Olympus_Mons").is_none());
    }

    #[test]
    fn windows_agree_with_searching_every_time() {
        const HALF_HOUR: i64 = 30 * 60;
        for name in [
            "UTC",
            "America/New_York",
            "America/Vancouver",
            "Australia/Lord_Howe",
            "Europe/Dublin",
            "Pacific/Apia",
            "Africa/Casablanca",
        ] {
            let tz = Tz::get(name).unwrap();
            let mut window: Option<LocalWindow> = None;
            // 2008..2040 in wall clock time.
            let mut seconds = 1_199_145_600;
            while seconds < 2_208_988_800 {
                let local = Tz::UTC.at_timestamp(seconds).unwrap().local();
                if window.and_then(|w| w.offset_for(seconds)).is_none() {
                    window = tz.local_window(local, seconds);
                }
                match tz.from_local(local) {
                    LocalResult::Single(date) => assert_eq!(
                        window.and_then(|w| w.offset_for(seconds)),
                        Some(date.offset()),
                        "{name} {local}"
                    ),
                    _ => assert!(
                        window.and_then(|w| w.offset_for(seconds)).is_none(),
                        "{name} {local}"
                    ),
                }
                seconds += HALF_HOUR;
            }
        }
    }
}
