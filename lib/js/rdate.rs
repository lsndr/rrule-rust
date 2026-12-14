use crate::rrule::{
  datetime::{self},
  rdate,
};
use napi::bindgen_prelude::Int32ArraySlice;
use napi::Env;
use napi_derive::napi;

#[napi(js_name = "RDate")]
pub struct RDate {
  rdate: rdate::RDate,
}

#[napi]
impl RDate {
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

    let rdate = rdate::RDate::new(datetimes, tzid, None)
      .map_err(|e| napi::Error::new(napi::Status::GenericFailure, e))?;

    Ok(Self { rdate })
  }

  #[napi(getter)]
  pub fn values<'env>(&self, env: &'env Env) -> napi::Result<Int32ArraySlice<'env>> {
    let values = self.rdate.values();
    let mut arr = Vec::with_capacity(values.len() * datetime::DateTime::INTS);

    for datetime in values.iter() {
      datetime.push_ints(&mut arr);
    }

    Int32ArraySlice::copy_from(env, arr)
  }

  #[napi(getter)]
  pub fn tzid(&self) -> napi::Result<Option<String>> {
    Ok(self.rdate.tzid().and_then(|tzid| Some(tzid.to_string())))
  }
}

impl From<&RDate> for rdate::RDate {
  fn from(val: &RDate) -> Self {
    val.rdate.clone()
  }
}

impl From<rdate::RDate> for RDate {
  fn from(rdate: rdate::RDate) -> Self {
    Self { rdate }
  }
}
