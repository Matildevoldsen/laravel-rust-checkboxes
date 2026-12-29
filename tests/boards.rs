use laravel::testing::prelude::*;

#[laravel::test]
async fn the_board_has_a_million_boxes(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Board")
        .equals("runtime", "Rust")
        .equals("total", 1_000_000);
}

#[laravel::test]
async fn patterns_pack_a_million_boxes(app: Application) {
    for (pattern, expected) in [
        ("waves", 300_000),
        ("tiles", 500_002),
        ("diamonds", 250_000),
    ] {
        for width in [10, 20, 40] {
            let path = format!("/api/boards/{pattern}/{width}");
            let response = app.get(&path).await;
            response
                .assert_ok()
                .assert_header("content-type", "application/octet-stream")
                .assert_header("cache-control", "no-store")
                .assert_header_contains("server-timing", "grid;dur=");

            let bytes = response.bytes();
            assert_eq!(bytes.len(), 125_000, "{path}");
            let checked: u32 = bytes.iter().map(|byte| byte.count_ones()).sum();
            assert_eq!(checked, expected, "{path}");
        }
    }
}

#[laravel::test]
async fn tiles_start_in_the_low_bits_and_alternate_every_three_rows(app: Application) {
    let response = app.get("/api/boards/tiles/40").await;
    response.assert_ok();
    assert_eq!(response.bytes()[0], 0b11000111);
    assert_eq!(response.bytes()[15], 0b00111000);
}

#[laravel::test]
async fn rejects_invalid_boards(app: Application) {
    for path in [
        "other/40",
        "waves/0",
        "tiles/41",
        "diamonds/abc",
        "waves/-1",
    ] {
        app.get(format!("/api/boards/{path}"))
            .await
            .assert_not_found();
    }
}
