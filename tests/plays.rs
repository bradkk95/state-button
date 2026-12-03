use laravel::testing::prelude::*;

#[laravel::test]
async fn the_page_loads(app: Application) {
    app.get("/").await.assert_ok();
}

#[laravel::test]
async fn playing_adds_one_to_the_count(app: Application) {
    app.post("/plays").await.assert_ok().assert_json(json!({ "plays": 1 }));
}

#[laravel::test]
async fn replaying_before_the_clip_ends_is_refused(app: Application) {
    app.freeze_time();
    let now = laravel::now().timestamp().as_millisecond();

    app.post("/plays")
        .with_session(json!({ "state": { "last_played_at": now - 2_000 } }))
        .await
        .assert_status(429);

    app.post("/plays")
        .with_session(json!({ "state": { "last_played_at": now - 6_000 } }))
        .await
        .assert_ok()
        .assert_json(json!({ "plays": 1 }));
}
