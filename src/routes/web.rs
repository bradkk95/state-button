use laravel::prelude::*;

use crate::http::handlers::{plays, state};

pub fn routes(route: &mut Router) {
    route.get("/", state::show);
    route.post("/plays", plays::store);

    route.fallback(async || laravel::abort(404));
}
