use crate::database::Result;
use serde_json::Value;

#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct LatestEdit {
    raw: String,
    observed_at: String,
}

pub(crate) fn check(post: &Value, through: &Value) -> Result<()> {
    let Some(value) = post.get("latest_edit") else { return Ok(()); };
    let key = post["key"].as_str().ok_or("edited post key missing")?;
    let invalid = || format!("invalid latest edit for post {key}");
    let edit: LatestEdit = serde_json::from_value(value.clone()).map_err(|_| invalid())?;
    let observed = chrono::DateTime::parse_from_rfc3339(&edit.observed_at).map_err(|_| invalid())?;
    let created = chrono::DateTime::parse_from_rfc3339(post["created_at"].as_str().ok_or_else(invalid)?).map_err(|_| invalid())?;
    let through = chrono::DateTime::parse_from_rfc3339(through.as_str().ok_or_else(invalid)?).map_err(|_| invalid())?;
    if post["hidden"] != false || post["raw"].as_str().is_none_or(|raw| raw == edit.raw)
        || observed < created || observed > through
        || observed.with_timezone(&chrono::Utc).to_rfc3339_opts(chrono::SecondsFormat::Millis, true) != edit.observed_at {
        return Err(invalid());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test]
    fn edited_versions_require_visible_source_and_bounded_canonical_observation() {
        let through=json!("2026-12-13T00:00:00.000Z");
        let original=json!({"key":"7/1","hidden":false,"raw":"Original","created_at":"2026-12-01T00:00:00.000Z",
            "latest_edit":{"raw":"Latest <script>untrusted</script>","observed_at":"2026-12-12T00:00:00.000Z"}});
        assert!(check(&original,&through).is_ok());
        for field in ["raw","observed_at"] {
            for bad in [Value::Null,json!(1),json!(true),json!({}),json!([])] {
                let mut post=original.clone();post["latest_edit"][field]=bad;
                assert_eq!(check(&post,&through).unwrap_err(),"invalid latest edit for post 7/1");
            }
        }
        for stamp in ["2026-11-30T00:00:00.000Z","2026-12-14T00:00:00.000Z","2026-12-12T00:00:00Z","2026-12-12T00:00:00.000+00:00","invalid"] {
            let mut post=original.clone();post["latest_edit"]["observed_at"]=json!(stamp);assert!(check(&post,&through).is_err());
        }
        let mut hidden=original.clone();hidden["hidden"]=json!(true);assert!(check(&hidden,&through).is_err());
        let mut same=original.clone();same["latest_edit"]["raw"]=same["raw"].clone();assert!(check(&same,&through).is_err());
        let mut extra=original.clone();extra["latest_edit"]["unexpected"]=json!(true);assert!(check(&extra,&through).is_err());
        let mut legacy=original;legacy.as_object_mut().unwrap().remove("latest_edit");assert!(check(&legacy,&Value::Null).is_ok());
    }
}
