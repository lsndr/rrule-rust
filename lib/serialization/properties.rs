use std::{borrow::Cow, fmt, str::FromStr};

use super::property::{Error, Property};

pub struct Properties {
  items: Vec<Property>,
}

impl Properties {
  pub fn new() -> Self {
    Properties { items: Vec::new() }
  }

  pub fn push(&mut self, property: Property) {
    self.items.push(property);
  }

  pub fn from_str(str: &str) -> Result<Properties, Error> {
    let mut items = Vec::new();

    let mut lines = str.lines().peekable();
    while let Some(line) = lines.next() {
      if line.trim().is_empty() {
        continue;
      }

      // RFC 5545 §3.1: remove the line break and exactly one space or tab.
      // Keep treating blank lines as separators between properties.
      let mut unfolded = Cow::Borrowed(line);
      while let Some(continuation) =
        lines.next_if(|line| line.starts_with([' ', '\t']) && !line.trim().is_empty())
      {
        unfolded.to_mut().push_str(&continuation[1..]);
      }

      items.push(Property::from_string(&unfolded)?);
    }

    Ok(Properties { items })
  }
}

impl IntoIterator for Properties {
  type Item = Property;
  type IntoIter = std::vec::IntoIter<Self::Item>;

  fn into_iter(self) -> Self::IntoIter {
    self.items.into_iter()
  }
}

impl FromStr for Properties {
  type Err = Error;

  fn from_str(str: &str) -> Result<Self, Self::Err> {
    Properties::from_str(str)
  }
}

impl fmt::Display for Properties {
  fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
    let mut string = String::new();
    let mut iter = self.items.iter();

    if let Some(property) = iter.next() {
      string.push_str(&property.to_string());
    }

    for property in iter {
      string.push('\n');
      string.push_str(&property.to_string());
    }

    write!(f, "{}", string)
  }
}
