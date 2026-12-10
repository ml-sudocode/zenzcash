use serde::Deserialize;
use serde_json::Value;
use std::path::Path;

#[derive(Deserialize, PartialEq)]
#[serde(rename_all="lowercase")]
enum Decision { Include, Exclude, Hold }
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Entry { thread:u64, decision:Decision, reason:String, source:String }
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Policy { format:String, default:Decision, threads:Vec<Entry> }
fn valid_text(text:&str)->bool {
    !text.trim().is_empty() && text.encode_utf16().count()<=500 && !text.chars().any(|c|c<='\u{1f}'||c=='\u{7f}')
}
fn parse(text:&str)->Result<Policy,String> {
    let policy:Policy=serde_json::from_str(text).map_err(|_|"Invalid processing policy format")?;
    if policy.format!="zforum-processing-policy-1"||policy.default!=Decision::Include {return Err("Invalid processing policy format".into());}
    let mut previous=0;
    for row in &policy.threads {
        if row.thread<=previous||row.thread>9_007_199_254_740_991||!valid_text(&row.reason)||!valid_text(&row.source) {return Err("Invalid processing policy entry".into());}
        previous=row.thread;
    }
    Ok(policy)
}
fn check_data(policy:&Policy,data:&Value)->Result<(),String> {
    let threads=data["topic"]["threads"].as_array().filter(|rows|!rows.is_empty()).ok_or("Processing policy requires source membership")?;
    for thread in threads {
        let id=thread["id"].as_u64().filter(|id|*id>0&&*id<=9_007_199_254_740_991).ok_or("Processing policy requires positive integer thread IDs")?;
        if let Some(row)=policy.threads.iter().find(|row|row.thread==id) {
            let decision=match row.decision {Decision::Include=>continue,Decision::Exclude=>"exclude",Decision::Hold=>"hold"};
            return Err(format!("Thread {id}: processing policy {decision}"));
        }
    }
    Ok(())
}
pub fn check_file(policy_path:&Path,value:&Value)->Result<(),String> {
    let bytes=std::fs::read(policy_path).map_err(|e|format!("Read processing policy: {e}"))?;
    if bytes.len()>4*1024*1024 {return Err("Processing policy exceeds size limit".into());}
    let text=std::str::from_utf8(&bytes).map_err(|_|"Processing policy is not UTF-8")?;
    check(&parse(text)?,value)
}
fn check(policy:&Policy,value:&Value)->Result<(),String> {
    if value["format"]=="zforum-publication-1" {
        for topic in value["topics"].as_array().ok_or("Processing policy requires publication topics")? {check_data(policy,&topic["data"])?;}
        Ok(())
    } else if value.get("plan").is_some() {check_data(policy,&value["data"])}
    else {check_data(policy,value)}
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test]
    fn blocked_sources_refuse_single_batch_and_merge_publications() {
        for decision in ["exclude","hold"] {
            for id in 1..100 {
                let policy=parse(&json!({"format":"zforum-processing-policy-1","default":"include","threads":[{"thread":id,"decision":decision,"reason":"test","source":"operator"}]}).to_string()).unwrap();
                let data=json!({"topic":{"threads":[{"id":1000},{"id":id}]}});
                for request in [data.clone(),json!({"format":"zforum-publication-1","topics":[{"data":data.clone()}]}),json!({"data":data.clone(),"plan":{}})] {
                    assert_eq!(check(&policy,&request),Err(format!("Thread {id}: processing policy {decision}")));
                }
                assert!(check(&policy,&json!({"topic":{"threads":[{"id":1000}]}})).is_ok());
            }
        }
    }
    #[test]
    fn malformed_and_ambiguous_registry_is_rejected() {
        assert!(parse(r#"{"format":"zforum-processing-policy-1","default":"include","default":"include","threads":[]}"#).is_err());
        for id in [json!(-1),json!(0),json!(1.5),json!("1"),json!(true),json!(9_007_199_254_740_992u64)] {
            assert!(parse(&json!({"format":"zforum-processing-policy-1","default":"include","threads":[{"thread":id,"decision":"hold","reason":"x","source":"x"}]}).to_string()).is_err());
        }
        let policy=parse(r#"{"format":"zforum-processing-policy-1","default":"include","threads":[]}"#).unwrap();
        for id in [json!(0),json!(-1),json!("7"),json!(null)] {assert!(check(&policy,&json!({"topic":{"threads":[{"id":id}]}})).is_err());}
        assert!(check(&policy,&json!({"topic":{"threads":[]}})).is_err());
    }
}
