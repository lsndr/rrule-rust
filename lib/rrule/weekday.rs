use std::str::FromStr;

#[derive(PartialEq, Clone, Default)]
pub enum Weekday {
  #[default]
  Monday,
  Tuesday,
  Wednesday,
  Thursday,
  Friday,
  Saturday,
  Sunday,
}

impl Default for &Weekday {
  fn default() -> Self {
    &Weekday::Monday
  }
}

impl From<rrule::Weekday> for Weekday {
  fn from(weekday: rrule::Weekday) -> Self {
    match weekday {
      rrule::Weekday::Monday => Weekday::Monday,
      rrule::Weekday::Tuesday => Weekday::Tuesday,
      rrule::Weekday::Wednesday => Weekday::Wednesday,
      rrule::Weekday::Thursday => Weekday::Thursday,
      rrule::Weekday::Friday => Weekday::Friday,
      rrule::Weekday::Saturday => Weekday::Saturday,
      rrule::Weekday::Sunday => Weekday::Sunday,
    }
  }
}

impl From<&Weekday> for rrule::Weekday {
  fn from(val: &Weekday) -> Self {
    match val {
      Weekday::Monday => rrule::Weekday::Monday,
      Weekday::Tuesday => rrule::Weekday::Tuesday,
      Weekday::Wednesday => rrule::Weekday::Wednesday,
      Weekday::Thursday => rrule::Weekday::Thursday,
      Weekday::Friday => rrule::Weekday::Friday,
      Weekday::Saturday => rrule::Weekday::Saturday,
      Weekday::Sunday => rrule::Weekday::Sunday,
    }
  }
}

impl From<Weekday> for rrule::Weekday {
  fn from(val: Weekday) -> Self {
    (&val).into()
  }
}

impl From<&Weekday> for String {
  fn from(val: &Weekday) -> Self {
    match val {
      Weekday::Monday => "MO".to_string(),
      Weekday::Tuesday => "TU".to_string(),
      Weekday::Wednesday => "WE".to_string(),
      Weekday::Thursday => "TH".to_string(),
      Weekday::Friday => "FR".to_string(),
      Weekday::Saturday => "SA".to_string(),
      Weekday::Sunday => "SU".to_string(),
    }
  }
}

impl FromStr for Weekday {
  type Err = String;

  fn from_str(str: &str) -> Result<Self, Self::Err> {
    match &*str.to_uppercase() {
      "MO" => Ok(Weekday::Monday),
      "TU" => Ok(Weekday::Tuesday),
      "WE" => Ok(Weekday::Wednesday),
      "TH" => Ok(Weekday::Thursday),
      "FR" => Ok(Weekday::Friday),
      "SA" => Ok(Weekday::Saturday),
      "SU" => Ok(Weekday::Sunday),
      _ => Err(format!("Invalid weekday: {}", str)),
    }
  }
}
