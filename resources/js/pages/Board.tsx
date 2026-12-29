import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, CheckCheck, Diamond, Eraser, Grid2x2, Grid3x3, Layers, RotateCcw, Waves, Zap } from 'lucide-react';
import { Board, columnsForScreen, loadBoard } from '../board';
import type { Mode, Pattern } from '../board';
import { Grid } from '../components/Grid';
import type { GridHandle } from '../components/Grid';
import { Jump } from '../components/Jump';

interface Props {
    runtime: 'Go' | 'Rust';
    total: number;
}

interface Run {
    board: Board;
    pattern: Pattern | null;
    serverMs: number | null;
    requestMs: number | null;
    started: number;
}

const patterns = [
    { name: 'waves', label: 'Waves', icon: Waves },
    { name: 'tiles', label: 'Tiles', icon: Grid2x2 },
    { name: 'diamonds', label: 'Diamonds', icon: Diamond },
] as const;

const number = new Intl.NumberFormat('en-GB');

function duration(ms: number | null) {
    if (ms === null) return '—';
    if (ms >= 1000) return (ms / 1000).toFixed(2) + ' s';
    return ms.toFixed(ms < 1 ? 3 : 1) + ' ms';
}

function watchWidth(update: () => void) {
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
}

export default function BoardPage({ runtime, total }: Props) {
    const columns = useSyncExternalStore(watchWidth, columnsForScreen);
    const [mode, setMode] = useState<Mode>('windowed');
    const [run, setRun] = useState<Run | null>(null);
    const [checked, setChecked] = useState(0);
    const [mounted, setMounted] = useState(0);
    const [renderMs, setRenderMs] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const request = useRef<AbortController | null>(null);
    const grid = useRef<GridHandle>(null);
    const building = mode === 'full' && mounted < total;
    const busy = loading || building;

    const display = useCallback((result: Omit<Run, 'started'>) => {
        setChecked(result.board.checked);
        setMounted(0);
        setRenderMs(null);
        setRun({ ...result, started: performance.now() });
        setError(null);
    }, []);

    const generate = useCallback(
        async (pattern: Pattern) => {
            request.current?.abort();
            const controller = new AbortController();
            request.current = controller;
            setLoading(true);
            try {
                const data = await loadBoard(pattern, columnsForScreen(), total, controller.signal);
                if (!controller.signal.aborted) display({ ...data, pattern });
            } catch {
                if (!controller.signal.aborted) setError('Could not load the board. Try again.');
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        },
        [display, total],
    );

    useEffect(() => {
        void generate('waves');
        return () => request.current?.abort();
    }, [generate]);

    const report = useCallback(
        (count: number) => {
            setMounted(count);
            if (run && (mode === 'windowed' || count === total)) {
                const elapsed = performance.now() - run.started;
                setRenderMs((previous) => previous ?? elapsed);
            }
        },
        [mode, run, total],
    );

    function switchMode(next: Mode) {
        if (!run || mode === next) return;
        setMode(next);
        display(run);
    }

    function fill(checked: boolean) {
        display({
            board: new Board(new Uint8Array(total / 8).fill(checked ? 255 : 0)),
            serverMs: null,
            requestMs: null,
            pattern: null,
        });
    }

    return (
        <main className={'app ' + runtime.toLowerCase()}>
            <header>
                <div className="identity">
                    <span className="logo">
                        <Check strokeWidth={3.3} />
                    </span>
                    <h1>1,000,000 checkboxes</h1>
                    <span className="runtime">Laravel {runtime}</span>
                </div>
                <div className="mode" role="group" aria-label="Rendering mode">
                    <button
                        aria-pressed={mode === 'windowed'}
                        disabled={!run}
                        onClick={() => switchMode('windowed')}
                        title="Render the visible rows and a few extra"
                    >
                        <Zap />
                        Optimised
                    </button>
                    <button
                        aria-pressed={mode === 'full'}
                        disabled={!run}
                        onClick={() => switchMode('full')}
                        title="Mount every checkbox. Uses significantly more browser memory."
                    >
                        <Grid3x3 />
                        All 1M
                    </button>
                </div>
            </header>
            <section aria-label="Performance" className="summary">
                <div className="counter">
                    <strong>
                        {number.format(checked)} <span>checked</span>
                    </strong>
                    <div className="track">
                        <div style={{ width: (checked / total) * 100 + '%' }} />
                    </div>
                </div>
                <dl>
                    <div title="Time to generate the packed board on the server">
                        <dt>Server</dt>
                        <dd>{duration(run?.serverMs ?? null)}</dd>
                    </div>
                    <div title="Fetch start to the last byte, including server time">
                        <dt>Request</dt>
                        <dd>{duration(run?.requestMs ?? null)}</dd>
                    </div>
                    <div title="Time until React commits the initial grid to the DOM">
                        <dt>React mount</dt>
                        <dd>{building ? 'Building…' : duration(renderMs)}</dd>
                    </div>
                    <div title="Number of checkbox inputs currently in the DOM">
                        <dt>In DOM</dt>
                        <dd>{number.format(mounted)}</dd>
                    </div>
                </dl>
            </section>
            <div className="toolbar">
                <div className="presets" role="group" aria-label="Generate a pattern">
                    {patterns.map(({ name, label, icon: Icon }) => (
                        <button
                            key={name}
                            onClick={() => void generate(name)}
                            disabled={busy}
                            aria-pressed={run?.pattern === name}
                        >
                            <Icon />
                            {label}
                        </button>
                    ))}
                </div>
                <div className="bulk">
                    <button onClick={() => fill(true)} disabled={busy || checked === total}>
                        <CheckCheck />
                        Check all
                    </button>
                    <button onClick={() => fill(false)} disabled={busy || checked === 0}>
                        <Eraser />
                        Clear
                    </button>
                </div>
                <Jump total={total} onJump={(index) => grid.current?.jump(index)} disabled={busy || !run} />
            </div>
            {error && (
                <div className="error" role="alert">
                    {error}
                    <button onClick={() => void generate(run?.pattern ?? 'waves')}>
                        <RotateCcw />
                        Retry
                    </button>
                </div>
            )}
            {run && (
                <Grid
                    key={run.started}
                    ref={grid}
                    board={run.board}
                    columns={columns}
                    mode={mode}
                    onMount={report}
                    onCheck={setChecked}
                />
            )}
            {loading && !run && <p role="status">Loading checkboxes…</p>}
            <footer>
                <span>
                    <Layers />
                    {building ? 'Mounting all 1,000,000 inputs' : '1 bit per box · 125 kB'}
                </span>
                <span>Changes stay in this tab.</span>
            </footer>
        </main>
    );
}
