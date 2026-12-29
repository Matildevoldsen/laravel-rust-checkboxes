use serde::Deserialize;

pub const BOX_COUNT: usize = 1_000_000;

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Pattern {
    Waves,
    Tiles,
    Diamonds,
}

// The first checkbox occupies the least significant bit of the first byte.
pub fn generate(pattern: Pattern, columns: usize) -> Vec<u8> {
    const WAVE: [usize; 20] = [3, 2, 1, 1, 0, 0, 0, 1, 1, 2, 3, 4, 5, 5, 6, 6, 6, 5, 5, 4];
    // Repeat two periods so even a 10-column pattern ends on a byte boundary.
    let rows = if matches!(pattern, Pattern::Tiles) {
        12
    } else {
        20
    };
    let mut tile = vec![0u8; rows * columns / 8];

    for row in 0..rows {
        for x in 0..columns {
            let checked = match pattern {
                Pattern::Waves => (row + WAVE[x % WAVE.len()]) % 10 < 3,
                Pattern::Tiles => (x / 3 + row / 3).is_multiple_of(2),
                Pattern::Diamonds => (x % 10).abs_diff(4) + (row % 10).abs_diff(4) <= 3,
            };
            if checked {
                let i = row * columns + x;
                tile[i / 8] |= 1 << (i % 8);
            }
        }
    }

    let bytes = BOX_COUNT / 8;
    let mut board = tile.repeat(bytes.div_ceil(tile.len()));
    board.truncate(bytes);
    board
}
