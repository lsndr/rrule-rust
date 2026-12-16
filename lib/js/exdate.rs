use crate::rrule::{
  datetime::{self},
  exdate,
};
use napi::bindgen_prelude::Int32ArraySlice;
use napi::Env;
use napi_derive::napi;

#[napi(js_name = "ExDate")]
pub struct ExDate {
  exdate: exdate::ExDate,
}

#[napi]
impl ExDate {
  #[napi(constructor)]
  pub fn new(dates: Int32ArraySlice<'_>, tzid: Option<String>) -> napi::Result<Self> {
    let tzid: Option<::rrule::Tz> = match tzid {
      Some(tzid) => Some(
        tzid
          .parse::<::rrule::Tz>()
          .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e.to_string()))?,
      ),
      None => None,
    };

    let datetimes = dates
      .chunks(datetime::DateTime::INTS)
      .map(datetime::DateTime::from)
      .collect();

    let exdate = exdate::ExDate::new(datetimes, tzid, None)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

    Ok(Self { exdate })
  }

  #[napi(getter)]
  pub fn values<'env>(&self, env: &'env Env) -> napi::Result<Int32ArraySlice<'env>> {
    let values = self.exdate.values();
    let mut arr = Vec::with_capacity(values.len() * datetime::DateTime::INTS);

    for datetime in values.iter() {
      datetime.push_ints(&mut arr);
    }

    Int32ArraySlice::copy_from(env, arr)
  }

  #[napi(getter)]
  pub fn tzid(&self) -> napi::Result<Option<String>> {
    Ok(self.exdate.tzid().and_then(|tzid| Some(tzid.to_string())))
  }
}

impl From<&ExDate> for exdate::ExDate {
  fn from(val: &ExDate) -> Self {
    val.exdate.clone()
  }
}

impl From<exdate::ExDate> for ExDate {
  fn from(exdate: exdate::ExDate) -> Self {
    Self { exdate }
  }
}
