use laravel::inertia::{self, Page, props};

use crate::actions::plays;

pub async fn show() -> laravel::Result<Page> {
    let plays = plays::total().await?;

    Ok(inertia::render("State", props! { plays }))
}
