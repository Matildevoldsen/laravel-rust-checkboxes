import { ArrowDownToLine, ArrowRight, ArrowUpToLine } from 'lucide-react';

interface Props {
    total: number;
    onJump: (index: number) => void;
    disabled: boolean;
}

export function Jump({ total, onJump, disabled }: Props) {
    return (
        <form
            className="jump"
            onSubmit={(event) => {
                event.preventDefault();
                const input = event.currentTarget.elements.namedItem('box');
                if (input instanceof HTMLInputElement) onJump(input.valueAsNumber - 1);
            }}
        >
            <div className="number">
                <input
                    type="number"
                    name="box"
                    min="1"
                    max={total}
                    required
                    disabled={disabled}
                    inputMode="numeric"
                    aria-label="Jump to box number"
                    placeholder="Jump to…"
                />
                <button type="submit" disabled={disabled} aria-label="Go to box">
                    <ArrowRight />
                </button>
            </div>
            <button
                type="button"
                title="First box"
                aria-label="First box"
                disabled={disabled}
                onClick={() => onJump(0)}
            >
                <ArrowUpToLine />
            </button>
            <button
                type="button"
                title="Last box"
                aria-label="Last box"
                disabled={disabled}
                onClick={() => onJump(total - 1)}
            >
                <ArrowDownToLine />
            </button>
        </form>
    );
}
