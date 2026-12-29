# One million checkboxes

One million interactive checkboxes with Laravel Rust, Inertia and React.

Choose Waves, Tiles or Diamonds, then edit the board, jump to a box, check everything or clear it. Changes stay in the tab.

- **Optimised** mounts the visible rows and a small buffer. All 1,000,000 states fit in 125,000 bytes.
- **All 1M** mounts all 1,000,000 native inputs in React batches. This is a browser stress test and can use several gigabytes of memory. Switch back to Optimised to stop it.

The server timing covers generation of the binary board. Request time includes the server and transfer. React mount measures time to the initial grid commit in the selected mode. In DOM counts the inputs currently mounted.

The API at `/api/boards/waves/40` returns one bit per checkbox, least significant bit first. The patterns are `waves`, `tiles` and `diamonds`. Widths are 10, 20 and 40.

## Run locally

Use Rust 1.99+ and Node.js 22.18+ with npm. No database or queue worker is required.

```sh
cp .env.example .env
npm ci
npm run build
cargo run --locked -- key:generate
cargo run --locked
```

Open [localhost:8000](http://127.0.0.1:8000). The health endpoint is `/up`.

## Laravel Cloud

Choose the [Laravel Rust runtime](https://laravel.com/rust/docs/deployment#deploying-to-laravel-cloud). Include `npm ci && npm run build` in the build commands. Cloud builds the Rust binary. Leave deploy commands empty. Cloud provides the application key and listening port.

## Checks

```sh
npm run types:check
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
```
