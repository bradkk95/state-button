use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::config::services::Reverb;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, _request: &Request) -> laravel::Result<Props> {
        let reverb = laravel::config().section::<Reverb>().clone();

        Ok(props! {
            name => laravel::config().app.name.clone(),
            reverb => json!({
                "key": reverb.key,
                "host": reverb.host,
                "port": reverb.port,
                "scheme": reverb.scheme,
            }),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
