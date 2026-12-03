use laravel::prelude::*;
use serde::Serialize;

use crate::actions::plays;
use crate::events::StatePlayed;

// The clip runs ~5.04s; a visitor can't count a new play until the last one could have finished...
const CLIP_MS: i64 = 5_000;
const LAST_PLAYED: &str = "state.last_played_at";

#[derive(Serialize)]
pub struct Plays {
    plays: i64,
}

pub async fn store(session: Session) -> laravel::Result<Json<Plays>> {
    let now = laravel::now().timestamp().as_millisecond();
    let last_played: Option<i64> = session.get(LAST_PLAYED);

    if last_played.is_some_and(|last| now - last < CLIP_MS) {
        return Err(laravel::abort(429).with_header("retry-after", "5"));
    }

    session.put(LAST_PLAYED, now);

    let plays = plays::record().await?;

    if let Err(error) = (StatePlayed { plays }).dispatch().await {
        tracing::warn!(%error, "Couldn't broadcast the play count");
    }

    Ok(Json(Plays { plays }))
}
