
use crate::tests::common;
use crate::{Frequency, RRule, Month, RRuleSet, Unvalidated};

#[test]
fn issue_34() {
    let dates = "DTSTART;TZID=America/New_York:19970929T090000
RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-2"
        .parse::<RRuleSet>()
        .unwrap()
        .all(7)
        .dates;
    common::check_occurrences(
        &dates,
        &[
            "1997-09-29T09:00:00-04:00",
            "1997-10-30T09:00:00-05:00",
            "1997-11-27T09:00:00-05:00",
            "1997-12-30T09:00:00-05:00",
            "1998-01-29T09:00:00-05:00",
            "1998-02-26T09:00:00-05:00",
            "1998-03-30T09:00:00-05:00",
        ],
    );
}

#[test]
fn issue_61() {
    let rrule_set = "DTSTART;TZID=Europe/Berlin:18930401T010000\nRRULE:FREQ=DAILY"
        .parse::<RRuleSet>()
        .expect("The RRule is not valid");

    let res = rrule_set.all(10).dates;
    assert_eq!(res.len(), 10);
}

// Frequency should be capitalized
#[test]
fn issue_97() {
    let rrule = RRule::new(Frequency::Yearly)
        .by_month_day((24..=26).collect())
        .by_month(&[Month::December]);

    assert_eq!(
        rrule.to_string(),
        "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24,25,26"
    );
}

#[test]
fn issue_111() {
    let rrule = "RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=TU;WKST=SU".parse::<RRule<Unvalidated>>();

    // Convert to string...
    let rrule_str = format!("{}", rrule.unwrap());
    assert!(rrule_str.contains("WKST=SU"));
}

#[test]
fn issue_878_numeric_byday_ignored_for_daily_and_hourly() {
    for freq in ["DAILY", "HOURLY"] {
        let rrule_set = format!(
            "DTSTART;TZID=America/New_York:19970902T090000\nRRULE:FREQ={freq};COUNT=3;BYDAY=1TU,-1TH"
        )
        .parse::<RRuleSet>()
        .unwrap();
        let dates = rrule_set.clone().all(3).dates;
        let days: Vec<_> = dates.iter().map(|d| d.day()).collect();
        if freq == "DAILY" {
            assert_eq!(days, vec![2, 4, 9]);
        } else {
            assert!(dates.iter().all(|d| matches!(
                d.weekday(),
                jiff::civil::Weekday::Tuesday | jiff::civil::Weekday::Thursday
            )));
        }
        let s = rrule_set.to_string(); assert!(s.contains("-1TH"), "{s}");
    }
}
