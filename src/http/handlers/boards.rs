use std::time::Instant;

use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::actions::board::{self, Pattern};

pub async fn index() -> Page {
    inertia::render(
        "Board",
        props! { runtime => "Rust", total => board::BOX_COUNT },
    )
}

pub async fn show(
    Params((pattern, columns)): Params<(Pattern, usize)>,
) -> laravel::Result<Response> {
    if !matches!(columns, 10 | 20 | 40) {
        return Err(laravel::abort(404));
    }

    let start = Instant::now();
    let body = board::generate(pattern, columns);
    let elapsed = start.elapsed().as_secs_f64() * 1000.0;

    Ok(Response::new(body)
        .with_header("content-type", "application/octet-stream")
        .with_header("cache-control", "no-store")
        .with_header("server-timing", format!("grid;dur={elapsed:.3}")))
}
