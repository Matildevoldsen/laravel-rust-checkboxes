export type Pattern = 'waves' | 'tiles' | 'diamonds';
export type Columns = 10 | 20 | 40;
export type Mode = 'windowed' | 'full';

const weights = Uint8Array.from({ length: 256 }, (_, byte) => {
    let count = 0;
    while (byte) {
        byte &= byte - 1;
        count++;
    }
    return count;
});

export class Board {
    private count: number;

    constructor(private readonly bytes: Uint8Array) {
        this.count = bytes.reduce((sum, byte) => sum + weights[byte], 0);
    }

    get size() {
        return this.bytes.length * 8;
    }

    get checked() {
        return this.count;
    }

    has(index: number) {
        return (this.bytes[index >> 3] & (1 << (index & 7))) !== 0;
    }

    set(index: number, checked: boolean) {
        if (!Number.isInteger(index) || index < 0 || index >= this.size) {
            throw new RangeError('Invalid checkbox index');
        }
        if (this.has(index) !== checked) {
            this.bytes[index >> 3] ^= 1 << (index & 7);
            this.count += checked ? 1 : -1;
        }
        return this.count;
    }
}

export async function loadBoard(pattern: Pattern, columns: Columns, total: number, signal: AbortSignal) {
    const start = performance.now();
    const response = await fetch('/api/boards/' + pattern + '/' + columns, { signal });
    if (!response.ok || response.headers.get('Content-Type') !== 'application/octet-stream') {
        throw new Error('Could not load the board.');
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length * 8 !== total) {
        throw new Error('The board is incomplete.');
    }

    const timing = response.headers.get('Server-Timing')?.match(/grid;dur=([\d.]+)/);
    return {
        requestMs: performance.now() - start,
        serverMs: timing ? Number(timing[1]) : null,
        board: new Board(bytes),
    };
}

export function columnsForScreen(): Columns {
    if (window.matchMedia('(min-width: 1060px)').matches) return 40;
    if (window.matchMedia('(min-width: 610px)').matches) return 20;
    return 10;
}
