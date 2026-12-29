use laravel::prelude::*;

use crate::http::handlers::boards;

pub fn routes(route: &mut Router) {
    route.get("/", boards::index);
}
