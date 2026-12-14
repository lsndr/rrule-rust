use std::{fmt, str::FromStr};

#[derive(Clone)]
pub enum Month {
  January,
  February,
  March,
  April,
  May,
  June,
  July,
  August,
  September,
  October,
  November,
  December,
}

impl FromStr for Month {
  type Err = String;

  fn from_str(month: &str) -> Result<Self, Self::Err> {
    match month {
      "1" => Ok(Month::January),
      "2" => Ok(Month::February),
      "3" => Ok(Month::March),
      "4" => Ok(Month::April),
      "5" => Ok(Month::May),
      "6" => Ok(Month::June),
      "7" => Ok(Month::July),
      "8" => Ok(Month::August),
      "9" => Ok(Month::September),
      "10" => Ok(Month::October),
      "11" => Ok(Month::November),
      "12" => Ok(Month::December),
      _ => Err(format!("Invalid month number: {}", month)),
    }
  }
}

impl From<&Month> for rrule::Month {
  fn from(val: &Month) -> Self {
    match val {
      Month::January => rrule::Month::January,
      Month::February => rrule::Month::February,
      Month::March => rrule::Month::March,
      Month::April => rrule::Month::April,
      Month::May => rrule::Month::May,
      Month::June => rrule::Month::June,
      Month::July => rrule::Month::July,
      Month::August => rrule::Month::August,
      Month::September => rrule::Month::September,
      Month::October => rrule::Month::October,
      Month::November => rrule::Month::November,
      Month::December => rrule::Month::December,
    }
  }
}

impl From<Month> for rrule::Month {
  fn from(val: Month) -> Self {
    (&val).into()
  }
}

impl fmt::Display for Month {
  fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
    let str = match self {
      Month::January => "1",
      Month::February => "2",
      Month::March => "3",
      Month::April => "4",
      Month::May => "5",
      Month::June => "6",
      Month::July => "7",
      Month::August => "8",
      Month::September => "9",
      Month::October => "10",
      Month::November => "11",
      Month::December => "12",
    };

    write!(f, "{}", str)
  }
}
