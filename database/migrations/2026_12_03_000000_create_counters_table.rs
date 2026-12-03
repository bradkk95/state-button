use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("counters", |table| {
            table.id();
            table.string("name").length(64).unique();
            table.big_integer("total").default(0);
            table.timestamps();
        })
        .await?;

    let now = laravel::now().timestamp();

    db::query!("INSERT INTO counters (name, total, created_at, updated_at) VALUES ('state', 0, {now}, {now})")
        .insert()
        .await?;

    Ok(())
}
