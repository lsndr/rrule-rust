use std::cell::OnceCell;
use std::iter::Skip;

use super::exdate::ExDate;
use super::rdate::RDate;
use super::rrule::RRule;
use crate::rrule::datetime::DateTime;
use crate::rrule::dtstart::DtStart;
use crate::rrule::rrule_set::ToRRuleSet;
use crate::rrule::value_type::ValueType;
use crate::rrule::{exdate, rdate, rrule, rrule_set};
use napi::bindgen_prelude::Int32ArraySlice;
use napi::Env;
use napi_derive::napi;
use replace_with::replace_with_or_abort_and_return;

#[napi(js_name = "RRuleSet")]
pub struct RRuleSet {
  rrule_set: rrule_set::RRuleSet,
  /// `rrule_set` converted and validated for iteration. Built on first use and
  /// must be reset whenever `rrule_set` changes.
  built: OnceCell<Box<::rrule::RRuleSet>>,
}

impl RRuleSet {
  fn from_core(rrule_set: rrule_set::RRuleSet) -> Self {
    Self {
      rrule_set,
      built: OnceCell::new(),
    }
  }

  fn iterate(&self) -> napi::Result<rrule_set::RRuleSetIterator> {
    let built = match self.built.get() {
      Some(built) => built,
      None => {
        let built = self
          .rrule_set
          .to_rrule_set()
          .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

        self.built.get_or_init(|| Box::new(built))
      }
    };

    Ok(self.rrule_set.iterator(built))
  }
}

#[napi]
impl RRuleSet {
  #[napi(constructor)]
  pub fn new(
    dtstart: Int32ArraySlice<'_>,
    tzid: Option<String>,
    dtstart_value: Option<String>,
    #[napi(ts_arg_type = "(readonly RRule[]) | undefined | null")] rrules: Option<Vec<&RRule>>,
    #[napi(ts_arg_type = "(readonly RRule[]) | undefined | null")] exrules: Option<Vec<&RRule>>,
    #[napi(ts_arg_type = "(readonly ExDate[]) | undefined | null")] exdates: Option<Vec<&ExDate>>,
    #[napi(ts_arg_type = "(readonly RDate[]) | undefined | null")] rdates: Option<Vec<&RDate>>,
  ) -> napi::Result<Self> {
    let tzid: Option<::rrule::Tz> = match tzid {
      Some(tzid) => Some(
        tzid
          .parse::<::rrule::Tz>()
          .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e.to_string()))?,
      ),
      None => None,
    };

    let dtstat_value = dtstart_value
      .map(|value| value.parse::<ValueType>())
      .transpose()
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

    let dtstart = DtStart::new(DateTime::from(&*dtstart), tzid, dtstat_value)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

    let rrules: Vec<rrule::RRule> = rrules
      .unwrap_or_default()
      .into_iter()
      .map(|rrule| rrule.into())
      .collect();

    let exrules: Vec<rrule::RRule> = exrules
      .unwrap_or_default()
      .into_iter()
      .map(|rrule| rrule.into())
      .collect();

    let exdates: Vec<exdate::ExDate> = exdates
      .unwrap_or_default()
      .into_iter()
      .map(Into::into)
      .collect();

    let rdates: Vec<rdate::RDate> = rdates
      .unwrap_or_default()
      .into_iter()
      .map(Into::into)
      .collect();

    let rrule_set = rrule_set::RRuleSet::new(dtstart)
      .set_rrules(rrules)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?
      .set_exrules(exrules)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?
      .set_exdates(exdates)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?
      .set_rdates(rdates)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

    Ok(Self::from_core(rrule_set))
  }

  #[napi(getter)]
  pub fn tzid(&self) -> napi::Result<Option<String>> {
    Ok(self.rrule_set.dtstart().tzid().map(|tzid| tzid.to_string()))
  }

  #[napi(getter)]
  pub fn dtstart<'env>(&self, env: &'env Env) -> napi::Result<Int32ArraySlice<'env>> {
    let mut ints = [0; DateTime::INTS];
    self.rrule_set.dtstart().value().write_ints(&mut ints);

    Int32ArraySlice::copy_from(env, ints)
  }

  #[napi(getter, ts_return_type = "RRule[]")]
  pub fn rrules(&self) -> napi::Result<Vec<RRule>> {
    Ok(
      self
        .rrule_set
        .rrules()
        .iter()
        .map(|rrule| rrule.clone().into())
        .collect(),
    )
  }

  #[napi(getter, ts_return_type = "RRule[]")]
  pub fn exrules(&self) -> napi::Result<Vec<RRule>> {
    Ok(
      self
        .rrule_set
        .exrules()
        .iter()
        .map(|rrule| rrule.clone().into())
        .collect(),
    )
  }

  #[napi(getter, ts_return_type = "ExDate[]")]
  pub fn exdates(&self) -> napi::Result<Vec<ExDate>> {
    Ok(
      self
        .rrule_set
        .exdates()
        .iter()
        .map(|exdate| exdate.clone().into())
        .collect(),
    )
  }

  #[napi(getter, ts_return_type = "RDate[]")]
  pub fn rdates(&self) -> napi::Result<Vec<RDate>> {
    Ok(
      self
        .rrule_set
        .rdates()
        .iter()
        .map(|rdate| rdate.clone().into())
        .collect(),
    )
  }

  #[napi(factory, ts_return_type = "RRuleSet")]
  pub fn parse(str: String) -> napi::Result<Self> {
    let rrule_set: rrule_set::RRuleSet = str
      .parse()
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

    Ok(Self::from_core(rrule_set))
  }

  #[napi]
  pub fn all<'env>(
    &self,
    env: &'env Env,
    limit: Option<i32>,
  ) -> napi::Result<Int32ArraySlice<'env>> {
    let capacity = limit.map_or(100, |l| l.clamp(0, 1000) as usize);
    let mut arr = Vec::<i32>::with_capacity(capacity * DateTime::INTS);

    for (index, datetime) in self.iterate()?.enumerate() {
      if let Some(limit) = limit {
        if index as i32 >= limit {
          break;
        }
      }

      datetime.push_ints(&mut arr);
    }

    Int32ArraySlice::copy_from(env, arr)
  }

  fn is_after(&self, timestamp: i64, after_timestamp: i64, inclusive: Option<bool>) -> bool {
    let is_inclusive = inclusive.unwrap_or(false);

    if is_inclusive {
      timestamp >= after_timestamp
    } else {
      timestamp > after_timestamp
    }
  }

  fn is_before(&self, timestamp: i64, before_timestamp: i64, inclusive: Option<bool>) -> bool {
    let is_inclusive = inclusive.unwrap_or(false);

    if is_inclusive {
      timestamp <= before_timestamp
    } else {
      timestamp < before_timestamp
    }
  }

  #[napi]
  pub fn between<'env>(
    &self,
    env: &'env Env,
    after_datetime: Int32ArraySlice<'_>,
    before_datetime: Int32ArraySlice<'_>,
    inclusive: Option<bool>,
  ) -> napi::Result<Int32ArraySlice<'env>> {
    let mut arr = Vec::<i32>::new();

    let timezone = self.rrule_set.dtstart().derive_timezone();
    let after_timestamp = DateTime::from(&*after_datetime)
      .to_datetime(&timezone)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?
      .timestamp();
    let before_timestamp = DateTime::from(&*before_datetime)
      .to_datetime(&timezone)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?
      .timestamp();

    for date in self.iterate()? {
      // An occurrence can be in another timezone than DTSTART, as an RDATE can,
      // so its instant comes from its own offset. A date has none and is read in
      // the DTSTART timezone.
      let date_timestamp = match date.timestamp() {
        Some(timestamp) => timestamp,
        None => date
          .to_datetime(&timezone)
          .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?
          .timestamp(),
      };
      let is_after = self.is_after(date_timestamp, after_timestamp, inclusive);
      let is_before = self.is_before(date_timestamp, before_timestamp, inclusive);

      if is_after && is_before {
        date.push_ints(&mut arr);
      } else if !is_before {
        break;
      }
    }

    Int32ArraySlice::copy_from(env, arr)
  }

  #[napi]
  pub fn set_from_string(&mut self, str: String) -> napi::Result<&Self> {
    replace_with_or_abort_and_return(&mut self.rrule_set, |set| {
      let new_set = set.clone();

      match new_set.set_from_string(&str) {
        Ok(set) => (None, set),
        Err(e) => (Some(e), set),
      }
    });
    self.built = OnceCell::new();

    Ok(self)
  }

  #[napi]
  pub fn to_string(&self) -> napi::Result<String> {
    Ok(self.rrule_set.to_string())
  }

  #[napi]
  pub fn iterator(&self, skip: Option<i32>) -> napi::Result<RRuleSetIterator> {
    let iterator = self.iterate()?.skip(skip.unwrap_or(0) as usize);

    Ok(RRuleSetIterator { iterator })
  }
}

#[napi]
pub struct RRuleSetIterator {
  iterator: Skip<rrule_set::RRuleSetIterator>,
}

#[napi]
impl RRuleSetIterator {
  /// Fills `store` with as many occurrences as it can hold (7 integers each)
  /// and returns how many were written. Fewer than fit means the set has ended.
  #[napi]
  #[allow(clippy::should_implement_trait)]
  #[cfg(not(target_family = "wasm"))]
  pub fn next(&mut self, mut store: Int32ArraySlice<'_>) -> u32 {
    // SAFETY: `store` is only borrowed for this call and no JS runs meanwhile.
    let data: &mut [i32] = unsafe { store.as_mut() };
    let mut count = 0;

    for ints in data.chunks_exact_mut(DateTime::INTS) {
      let Some(datetime) = self.iterator.next() else {
        break;
      };

      datetime.write_ints(ints);
      count += 1;
    }

    count
  }

  /// Under wasm writes to `store` do not reach JS, so the occurrences are
  /// returned in a new array. `store` only tells how many are wanted.
  #[napi]
  #[allow(clippy::should_implement_trait)]
  #[cfg(target_family = "wasm")]
  pub fn next<'env>(
    &mut self,
    env: &'env Env,
    store: Int32ArraySlice<'_>,
  ) -> napi::Result<Int32ArraySlice<'env>> {
    let wanted = store.len() / DateTime::INTS;
    let mut arr = Vec::with_capacity(wanted * DateTime::INTS);

    for datetime in self.iterator.by_ref().take(wanted) {
      datetime.push_ints(&mut arr);
    }

    Int32ArraySlice::copy_from(env, arr)
  }
}
