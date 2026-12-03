use laravel::db::{self, col};

const COUNTER: &str = "state";

pub async fn record() -> laravel::Result<i64> {
    db::table("counters")
        .filter(col("name").eq(COUNTER))
        .increment("total", 1)
        .await?;

    total().await
}

pub async fn total() -> laravel::Result<i64> {
    let total: Option<i64> = db::table("counters")
        .filter(col("name").eq(COUNTER))
        .value("total")
        .await?;

    Ok(total.unwrap_or(0))
}
