pub(crate) mod calendar;
pub(crate) mod datetime;
mod month;
mod rrule;
mod rruleset;
pub(crate) mod timezone;
pub(crate) mod utils;

pub use self::rrule::{Frequency, NWeekday, RRule};
pub use self::rruleset::{RRuleResult, RRuleSet};
pub use datetime::DateTime;
pub(crate) use datetime::{get_day, get_hour, get_minute, get_month, get_second};
pub use month::Month;
pub use timezone::{LocalResult, Tz, UnknownTimeZone};

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord, Clone, Copy)]
/// An empty struct to keep the validated stage
pub struct Validated;

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord, Clone, Copy)]
/// An empty struct to keep the unvalidated (or not-yet-validated) stage
pub struct Unvalidated;
