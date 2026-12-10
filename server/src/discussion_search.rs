//! A process-local FTS index of the same visibility-protected releases served to readers.
//! The source transaction pins membership, restrictions and text to one snapshot.
use crate::database::{Database, Result};
use rusqlite::{Connection, Transaction, params};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;

const PAGE_SIZE: u32 = 20;
fn failure(error: impl std::fmt::Display) -> String {
    format!("discussion search: {error}")
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SearchRequest {
    q: String,
    page: Option<u32>,
    topic: Option<String>,
}

pub struct Query {
    expression: String,
    offset: i64,
    topic: Option<String>,
}

impl SearchRequest {
    pub fn parse(self) -> Result<Query> {
        let words: Vec<_> = self
            .q
            .split(|ch: char| !ch.is_alphanumeric())
            .filter(|s| !s.is_empty())
            .collect();
        if self.q.chars().count() > 160 || words.is_empty() || words.len() > 20 {
            return Err("Enter 1 to 20 search words, up to 160 characters.".into());
        }
        let page = self.page.unwrap_or(1);
        if page == 0 {
            return Err("Search pages start at 1.".into());
        }
        if let Some(ref topic) = self.topic {
            crate::content::topic_id(topic)?;
        }
        Ok(Query {
            topic: self.topic,
            expression: words
                .iter()
                .map(|w| format!("\"{w}\""))
                .collect::<Vec<_>>()
                .join(" AND "),
            offset: i64::from(page - 1) * i64::from(PAGE_SIZE),
        })
    }
}

#[derive(Serialize)]
pub struct Hit {
    topic: String,
    title: String,
    kind: String,
    date: String,
    sources: Vec<String>,
    snippet: String,
}
#[derive(Serialize)]
pub struct Results {
    total: u64,
    hits: Vec<Hit>,
    page_size: u32,
}

#[derive(PartialEq, Eq)]
struct Version {
    release: String,
    restrictions: String,
}

pub struct Index {
    db: Connection,
    versions: BTreeMap<String, Version>,
}

impl Index {
    pub fn new() -> Result<Self> {
        let db = Connection::open_in_memory().map_err(failure)?;
        db.execute_batch(
            "CREATE VIRTUAL TABLE passages USING fts5(body, topic UNINDEXED,
            title UNINDEXED, kind UNINDEXED, date UNINDEXED, source UNINDEXED)",
        )
        .map_err(failure)?;
        Ok(Self {
            db,
            versions: BTreeMap::new(),
        })
    }

    pub fn search(&mut self, db: &Database, query: Query) -> Result<Results> {
        let snapshot = db.connection.unchecked_transaction().map_err(failure)?;
        let mut versions = snapshot
            .prepare(
                "SELECT p.topic, p.release,
            (SELECT json_group_array(r.post ORDER BY r.post) FROM restrictions r
             JOIN current_posts c ON c.post=r.post WHERE c.topic=p.topic AND c.hidden=0)
            FROM published p",
            )
            .map_err(failure)?;
        let versions = versions
            .query_map([], |r| {
                Ok((
                    r.get(0)?,
                    Version {
                        release: r.get(1)?,
                        restrictions: r.get(2)?,
                    },
                ))
            })
            .map_err(failure)?
            .collect::<rusqlite::Result<BTreeMap<String, Version>>>()
            .map_err(failure)?;
        if self.versions != versions {
            let tx = self.db.transaction().map_err(failure)?;
            for (id, old) in &self.versions {
                if versions.get(id) != Some(old) {
                    tx.execute("DELETE FROM passages WHERE topic=?1", [id])
                        .map_err(failure)?;
                }
            }
            for (id, new) in &versions {
                if self.versions.get(id) != Some(new) {
                    index_topic(&tx, &db.published(id)?)
                        .map_err(|e| format!("indexing {id}: {e}"))?;
                }
            }
            tx.commit().map_err(failure)?;
            self.versions = versions;
        }
        let total = self
            .db
            .query_row(
                "SELECT count(*) FROM passages WHERE passages MATCH ?1 AND (?2 IS NULL OR topic=?2)",
                params![query.expression, query.topic],
                |r| r.get(0),
            )
            .map_err(failure)?;
        let mut matches = self
            .db
            .prepare(
                "SELECT topic,title,kind,date,source,
            snippet(passages,0,'','',' … ',26) FROM passages WHERE passages MATCH ?1
            AND (?2 IS NULL OR topic=?2)
            ORDER BY rank, date DESC, topic, source, rowid LIMIT ?3 OFFSET ?4",
            )
            .map_err(failure)?;
        let hits = matches
            .query_map(
                params![query.expression, query.topic, PAGE_SIZE, query.offset],
                |r| {
                    Ok(Hit {
                        topic: r.get(0)?,
                        title: r.get(1)?,
                        kind: r.get(2)?,
                        date: r.get(3)?,
                        sources: r
                            .get::<_, String>(4)?
                            .split_whitespace()
                            .map(String::from)
                            .collect(),
                        snippet: r.get(5)?,
                    })
                },
            )
            .map_err(failure)?
            .collect::<rusqlite::Result<_>>()
            .map_err(failure)?;
        Ok(Results {
            total,
            hits,
            page_size: PAGE_SIZE,
        })
    }
}

fn string<'a>(v: &'a Value, field: &str) -> Result<&'a str> {
    v[field]
        .as_str()
        .ok_or_else(|| format!("expected text in {field}"))
}
fn items<'a>(v: &'a Value, field: &str) -> Result<&'a Vec<Value>> {
    v[field]
        .as_array()
        .ok_or_else(|| format!("expected list in {field}"))
}
fn index_topic(tx: &Transaction<'_>, data: &Value) -> Result<()> {
    let topic = &data["topic"];
    let id = string(topic, "id")?;
    let title = string(&topic["card"], "title")?;
    let snapshot = string(data, "snapshot_at")?;
    let mut insert = tx
        .prepare_cached(
            "INSERT INTO passages(body,topic,title,kind,date,source) VALUES(?,?,?,?,?,?)",
        )
        .map_err(failure)?;
    let mut add = |body: &str, kind: &str, date: &str, key: &str| -> Result<()> {
        insert
            .execute(params![body, id, title, kind, date, key])
            .map_err(failure)?;
        Ok(())
    };
    for thread in items(topic, "threads")? {
        for post in items(thread, "posts")? {
            if post["hidden"] == true {
                continue;
            }
            let date = string(post, "created_at")?;
            let key = string(post, "key")?;
            add(string(post, "raw")?, "original", date, key)?;
            if !post["analysis"].is_null() {
                add(
                    string(&post["analysis"], "summary")?,
                    "post-summary",
                    date,
                    key,
                )?;
            }
        }
    }
    let mut statement = |item: &Value, heading: Option<&str>| -> Result<()> {
        let cites = items(item, "cites")?;
        if cites.is_empty() {
            return Err("missing summary citation".into());
        }
        let keys = cites
            .iter()
            .map(|v| v.as_str().ok_or("invalid summary citation"))
            .collect::<std::result::Result<Vec<_>, _>>()?
            .join(" ");
        let body = string(item, "text")?;
        if let Some(heading) = heading {
            add(
                &format!("{heading} — {body}"),
                "topic-summary",
                snapshot,
                &keys,
            )
        } else {
            add(body, "topic-summary", snapshot, &keys)
        }
    };
    for (i, item) in items(topic, "overview")?.iter().enumerate() {
        statement(
            item,
            if i == 0 {
                Some(string(topic, "headline")?)
            } else {
                None
            },
        )?;
    }
    if let Some(recaps) = data.get("recaps") {
        for window in recaps.as_object().ok_or("expected recap windows")?.values() {
            for item in window.as_array().ok_or("expected a recap statement list")? {
                statement(item, None)?;
            }
        }
    }
    for item in items(topic, "points")? {
        statement(item, None)?;
    }
    for issue in items(topic, "issues")? {
        statement(&issue["description"], Some(string(issue, "issue")?))?;
        for field in ["decision_at_stake", "unresolved_status"] {
            statement(&issue[field], None)?;
        }
        for field in [
            "positions_with_post_references",
            "shared_premises_if_actually_shared",
            "disputed_factual_claims",
            "disputed_values_or_authority",
            "evidence_and_its_limits",
            "strongest_material_objections",
            "what_would_resolve_or_clarify",
        ] {
            for item in items(issue, field)? {
                statement(item, item["label"].as_str())?;
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::path::Path;
    fn topic(id: &str, thread: usize, text: &str) -> Value {
        let post = |n, raw| {
            json!({"number":n, "key":format!("{thread}/{n}"), "hidden":false, "raw":raw,
            "created_at":"2026-12-01T00:00:00Z", "author":"reader", "account":{"created_at":null},
            "analysis":{"summary":"An independent synopsis", "neutral_rendition":"Unindexed rewording"}})
        };
        json!({"format":crate::SITE_DATA_FORMAT, "snapshot_at":"2026-12-08T00:00:00.000Z",
            "topic":{"id":id,"card":{"title":"Discussion title","byline":"Brief","interests":[],"keywords":[]},
                "headline":"Headline", "overview":[{"text":"A wider perspective","cites":[format!("{thread}/2"),format!("{thread}/1")]}],
                "points":[], "issues":[], "threads":[{"id":thread, "title":"Thread","posts":[post(1,text),post(2,"Other material")]}]}})
    }
    fn search(index: &mut Index, db: &Database, q: &str, page: u32) -> Results {
        index
            .search(
                db,
                SearchRequest {
                    q: q.into(),
                    page: Some(page),
                    topic: None,
                }
                .parse()
                .unwrap(),
            )
            .unwrap()
    }
    #[test]
    fn sources_dates_and_visibility_follow_publication_restriction_and_rollback() {
        let mut db = Database::open(Path::new(":memory:")).unwrap();
        let release = db
            .publish(topic("one", 11, "An exact remembered argument"))
            .unwrap();
        db.publish(topic("two", 12, "Another remembered phrase"))
            .unwrap();
        let mut index = Index::new().unwrap();
        let result = search(&mut index, &db, "ARGUMENT, remembered", 1);
        assert_eq!(
            serde_json::to_value(&result).unwrap(),
            json!({"total":1,"page_size":20,"hits":[{
            "topic":"one","kind":"original","date":"2026-12-01T00:00:00Z","sources":["11/1"],
            "title":"Discussion title","snippet":"An exact remembered argument"}]})
        );
        assert_eq!(search(&mut index, &db, "synopsis", 1).total, 4);
        let summaries = search(&mut index, &db, "perspective", 1);
        assert_eq!(summaries.total, 2);
        assert_eq!(summaries.hits[0].sources, ["11/2", "11/1"]);
        assert_eq!(summaries.hits[0].date, "2026-12-08T00:00:00.000Z");
        assert_eq!(summaries.hits[0].kind, "topic-summary");
        assert_eq!(search(&mut index, &db, "rewording", 1).total, 0);
        db.publish(topic("one", 11, "Replacement wording")).unwrap();
        assert_eq!(search(&mut index, &db, "remembered", 1).total, 1);
        db.rollback(&release).unwrap();
        assert_eq!(search(&mut index, &db, "remembered", 1).total, 2);
        db.restrict(&["11/1".into()]).unwrap();
        assert_eq!(search(&mut index, &db, "argument", 1).total, 0);
        assert_eq!(search(&mut index, &db, "synopsis", 1).total, 2);
        assert_eq!(search(&mut index, &db, "perspective", 1).total, 1);
        assert_eq!(search(&mut index, &db, "other", 1).total, 2);
        db.restrict(&["11/2".into()]).unwrap();
        assert_eq!(search(&mut index, &db, "other", 1).total, 1);
        db.reset_content().unwrap();
        assert_eq!(search(&mut index, &db, "other", 1).total, 0);
    }
    #[test]
    fn topic_scope_covers_grouped_threads_and_filters_before_pagination() {
        let mut db = Database::open(Path::new(":memory:")).unwrap();
        let grouped = topic("group", 31, "Shared phrase");
        let mut combined = grouped;
        combined["topic"]["threads"]
            .as_array_mut()
            .unwrap()
            .push(topic("source", 32, "Shared phrase")["topic"]["threads"][0].clone());
        db.publish(combined).unwrap();
        for id in 1..=24 {
            db.publish(topic(&format!("other-{id}"), id, "Shared phrase"))
                .unwrap();
        }
        let mut index = Index::new().unwrap();
        let mut scoped = |q: &str, page| {
            let request = SearchRequest {
                q: q.into(),
                topic: Some("group".into()),
                page: Some(page),
            };
            index.search(&db, request.parse().unwrap()).unwrap()
        };
        let hits = scoped("shared", 1);
        assert_eq!(hits.total, 2);
        assert_eq!(
            hits.hits
                .iter()
                .map(|h| (h.topic.as_str(), h.sources[0].as_str()))
                .collect::<Vec<_>>(),
            [("group", "31/1"), ("group", "32/1")]
        );
        assert!(scoped("shared", 2).hits.is_empty());
        assert_eq!(scoped("synopsis", 1).total, 4);
        assert_eq!(scoped("perspective", 1).total, 1);
        assert_eq!(scoped("absent", 1).total, 0);
        assert_eq!(search(&mut index, &db, "shared", 1).total, 26);
    }
    #[test]
    fn queries_are_literal_and_pages_are_disjoint() {
        let mut db = Database::open(Path::new(":memory:")).unwrap();
        for i in 1..=12 {
            db.publish(topic(&format!("topic-{i}"), i, "No sale"))
                .unwrap();
        }
        let mut index = Index::new().unwrap();
        assert_eq!(search(&mut index, &db, "no OR sale", 1).total, 0);
        let first = search(&mut index, &db, "synopsis", 1);
        let second = search(&mut index, &db, "synopsis", 2);
        assert_eq!(
            (first.total, first.hits.len(), second.hits.len()),
            (24, 20, 4)
        );
        let keys: std::collections::BTreeSet<_> = first
            .hits
            .into_iter()
            .chain(second.hits)
            .map(|h| h.sources)
            .collect();
        assert_eq!(keys.len(), 24);
        for q in ["", "*", &"a".repeat(161), &"a ".repeat(21)] {
            assert_eq!(
                SearchRequest {
                    q: q.into(),
                    page: None,
                    topic: None,
                }
                .parse()
                .err()
                .unwrap(),
                "Enter 1 to 20 search words, up to 160 characters."
            );
        }
        assert_eq!(
            SearchRequest {
                q: "a".into(),
                page: Some(0),
                topic: None,
            }
            .parse()
            .err()
            .unwrap(),
            "Search pages start at 1."
        );
    }
}
