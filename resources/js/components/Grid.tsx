import { useVirtualizer } from '@tanstack/react-virtual';
import { memo, startTransition, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, Ref } from 'react';
import type { Board, Columns, Mode } from '../board';

interface Rows {
    board: Board;
    columns: Columns;
    onMount: (inputs: number) => void;
}

export interface GridHandle {
    jump: (index: number) => void;
}

interface Props extends Rows {
    mode: Mode;
    onCheck: (count: number) => void;
    ref: Ref<GridHandle>;
}

const rowHeight = 30;
const format = new Intl.NumberFormat('en-GB');

const Row = memo(function Row({ board, columns, start }: Omit<Rows, 'onMount'> & { start: number }) {
    return (
        <div className="row" data-first={format.format(start + 1)}>
            {Array.from({ length: columns }, (_, column) => {
                const index = start + column;
                return (
                    <input
                        key={index}
                        type="checkbox"
                        value={index}
                        aria-label={'Box ' + (index + 1)}
                        defaultChecked={board.has(index)}
                    />
                );
            })}
        </div>
    );
});

const batchSize = 4000;

const Batch = memo(function Batch({ board, columns, offset }: Omit<Rows, 'onMount'> & { offset: number }) {
    return (
        <div className="batch" style={{ height: (batchSize / columns) * rowHeight }}>
            {Array.from({ length: batchSize / columns }, (_, row) => (
                <Row key={row} start={offset + row * columns} board={board} columns={columns} />
            ))}
        </div>
    );
});

function Full({ board, columns, onMount }: Rows) {
    const [mounted, setMounted] = useState(batchSize);

    useLayoutEffect(() => {
        onMount(mounted);
    }, [mounted, onMount]);

    useEffect(() => {
        if (mounted >= board.size) return;
        startTransition(() => setMounted(mounted + batchSize));
    }, [mounted, board.size]);

    return Array.from({ length: mounted / batchSize }, (_, index) => (
        <Batch key={index} offset={index * batchSize} board={board} columns={columns} />
    ));
}

export const Grid = memo(function Grid({ board, columns, mode, onMount, onCheck, ref }: Props) {
    const viewport = useRef<HTMLDivElement>(null);
    const pendingFocus = useRef(0);

    useEffect(() => () => cancelAnimationFrame(pendingFocus.current), []);

    const virtualizer = useVirtualizer({
        enabled: mode === 'windowed',
        count: board.size / columns,
        getScrollElement: () => viewport.current,
        estimateSize: () => rowHeight,
        overscan: 6,
    });
    const rows = virtualizer.getVirtualItems();

    useLayoutEffect(() => {
        if (mode === 'windowed' && rows.length) onMount(rows.length * columns);
    }, [rows.length, columns, mode, onMount]);

    useImperativeHandle(
        ref,
        () => ({
            jump(index) {
                const element = viewport.current;
                if (!element) return;
                const top = Math.floor(index / columns) * rowHeight;
                element.scrollTop = top - (element.clientHeight - rowHeight) / 2;
                cancelAnimationFrame(pendingFocus.current);
                pendingFocus.current = requestAnimationFrame(() => {
                    element
                        .querySelector<HTMLInputElement>('input[value="' + index + '"]')
                        ?.focus({ preventScroll: true });
                });
            },
        }),
        [columns],
    );

    return (
        <div
            className="grid"
            role="group"
            aria-label="One million checkboxes"
            ref={viewport}
            style={{ '--columns': columns, '--pitch': rowHeight + 'px' } as CSSProperties}
            onChange={({ target }) => {
                if (target instanceof HTMLInputElement) onCheck(board.set(Number(target.value), target.checked));
            }}
        >
            {mode === 'windowed' ? (
                <div style={{ height: virtualizer.getTotalSize() }}>
                    <div style={{ transform: 'translateY(' + (rows[0]?.start ?? 0) + 'px)' }}>
                        {rows.map(({ index }) => (
                            <Row key={index} start={index * columns} board={board} columns={columns} />
                        ))}
                    </div>
                </div>
            ) : (
                <Full board={board} columns={columns} onMount={onMount} />
            )}
        </div>
    );
});
