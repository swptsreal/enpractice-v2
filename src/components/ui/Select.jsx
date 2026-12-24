import { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

const TRIGGER_SIZES = {
    sm: 'min-h-10 rounded-[var(--r-sm)] px-3 text-sm',
    md: 'min-h-11 rounded-[var(--r-control)] px-3.5 text-sm',
    lg: 'min-h-12 rounded-[var(--r-control)] px-4 text-[0.9375rem]',
};

function findNextEnabledIndex(options, start, step) {
    if (!options.length) return -1;
    let idx = start;
    for (let i = 0; i < options.length; i += 1) {
        idx = (idx + step + options.length) % options.length;
        if (!options[idx]?.disabled) return idx;
    }
    return -1;
}

function findBoundaryEnabledIndex(options, fromEnd = false) {
    if (!options.length) return -1;
    if (fromEnd) {
        for (let i = options.length - 1; i >= 0; i -= 1) {
            if (!options[i]?.disabled) return i;
        }
        return -1;
    }
    return options.findIndex((o) => !o?.disabled);
}

/**
 * EN Practice v2 Select — tactile combobox + Level-2 raised listbox popover.
 *
 * Replaces OS-native `<select>` dropdowns so menus match the v2 light/dark
 * palette, radius tokens (`--r-control` / `--r-card` / `--r-sm`), and contrast
 * rules without `backdrop-filter`. Implements WAI-ARIA APG Select-Only Combobox
 * keyboard interaction (`ArrowDown`, `ArrowUp`, `Home`, `End`, `Enter`, `Space`,
 * `Escape`) and always pairs selected state color with a `Check` glyph (SC 1.4.1).
 */
export const Select = forwardRef(function Select(
    {
        options = [],
        value,
        onChange,
        label,
        ariaLabel,
        placeholder = '',
        icon: Icon = null,
        size = 'md',
        align = 'left',
        block = false,
        helper,
        error,
        disabled = false,
        disabledReason,
        id: idProp,
        className,
        triggerClassName,
    },
    forwardedRef
) {
    const generatedId = useId();
    const triggerId = idProp ?? `select-${generatedId}`;
    const labelId = `${triggerId}-label`;
    const listboxId = `${triggerId}-listbox`;
    const helperId = `${triggerId}-helper`;
    const errorId = `${triggerId}-error`;

    const containerRef = useRef(null);
    const triggerRef = useRef(null);
    const optionRefs = useRef([]);

    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const selectedIndex = useMemo(
        () => options.findIndex((opt) => opt.value === value),
        [options, value]
    );
    const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

    function setCombinedRef(node) {
        triggerRef.current = node;
        if (typeof forwardedRef === 'function') {
            forwardedRef(node);
        } else if (forwardedRef) {
            forwardedRef.current = node;
        }
    }

    function openMenu(initialIndex) {
        if (disabled || options.length === 0) return;
        const fallback =
            selectedIndex >= 0 && !options[selectedIndex]?.disabled
                ? selectedIndex
                : findBoundaryEnabledIndex(options, false);
        setActiveIndex(initialIndex ?? fallback);
        setOpen(true);
    }

    function closeMenu({ restoreFocus = false } = {}) {
        setOpen(false);
        setActiveIndex(-1);
        if (restoreFocus) {
            triggerRef.current?.focus();
        }
    }

    function selectIndex(index) {
        const opt = options[index];
        if (!opt || opt.disabled) return;
        onChange?.(opt.value);
        closeMenu({ restoreFocus: true });
    }

    useEffect(() => {
        if (!open) return undefined;
        function handlePointerDown(event) {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
                setActiveIndex(-1);
            }
        }
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('touchstart', handlePointerDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('touchstart', handlePointerDown);
        };
    }, [open]);

    useEffect(() => {
        if (!open || activeIndex < 0) return;
        const el = optionRefs.current[activeIndex];
        if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ block: 'nearest' });
        }
    }, [open, activeIndex]);

    function handleTriggerKeyDown(e) {
        if (disabled) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (!open) {
                    openMenu();
                } else {
                    setActiveIndex((prev) => findNextEnabledIndex(options, prev, 1));
                }
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (!open) {
                    openMenu(
                        selectedIndex >= 0 && !options[selectedIndex]?.disabled
                            ? selectedIndex
                            : findBoundaryEnabledIndex(options, true)
                    );
                } else {
                    setActiveIndex((prev) =>
                        findNextEnabledIndex(options, prev < 0 ? 0 : prev, -1)
                    );
                }
                break;
            case 'Home':
                if (open) {
                    e.preventDefault();
                    setActiveIndex(findBoundaryEnabledIndex(options, false));
                }
                break;
            case 'End':
                if (open) {
                    e.preventDefault();
                    setActiveIndex(findBoundaryEnabledIndex(options, true));
                }
                break;
            case 'Enter':
            case ' ':
                e.preventDefault();
                if (!open) {
                    openMenu();
                } else if (activeIndex >= 0) {
                    selectIndex(activeIndex);
                } else {
                    closeMenu();
                }
                break;
            case 'Escape':
                if (open) {
                    e.preventDefault();
                    closeMenu({ restoreFocus: true });
                }
                break;
            case 'Tab':
                if (open) {
                    closeMenu();
                }
                break;
            default:
                break;
        }
    }

    const describedBy = [
        error ? errorId : null,
        helper || (disabled && disabledReason) ? helperId : null,
    ]
        .filter(Boolean)
        .join(' ');

    const activeOptionId =
        open && activeIndex >= 0 ? `${triggerId}-option-${activeIndex}` : undefined;

    return (
        <div
            ref={containerRef}
            className={cn(
                'relative inline-flex flex-col gap-1.5',
                block && 'w-full',
                className
            )}
        >
            {label ? (
                <label
                    id={labelId}
                    htmlFor={triggerId}
                    className="text-sm font-bold text-[var(--ink)]"
                >
                    {label}
                </label>
            ) : null}

            <button
                ref={setCombinedRef}
                id={triggerId}
                type="button"
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                aria-labelledby={label ? labelId : undefined}
                aria-label={!label ? ariaLabel : undefined}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={describedBy || undefined}
                disabled={disabled}
                title={disabled && disabledReason ? disabledReason : undefined}
                onClick={() => (open ? closeMenu() : openMenu())}
                onKeyDown={handleTriggerKeyDown}
                className={cn(
                    'inline-flex w-full items-center justify-between gap-2.5 border-2 font-bold transition-[border-color,background-color,box-shadow] duration-[160ms] ease-[var(--ease-out)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]',
                    TRIGGER_SIZES[size] ?? TRIGGER_SIZES.md,
                    disabled
                        ? 'cursor-not-allowed border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink-faint)] shadow-none'
                        : error
                          ? 'cursor-pointer border-[var(--wrong)] bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--wrong)] hover:bg-[var(--surface-alt)]'
                          : open
                            ? 'cursor-pointer border-[var(--teal)] bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--teal)]'
                            : 'cursor-pointer border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)] hover:bg-[var(--surface-alt)]',
                    triggerClassName
                )}
            >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                    {Icon ? (
                        <Icon
                            size={16}
                            aria-hidden="true"
                            className={cn(
                                'shrink-0',
                                open ? 'text-[var(--teal)]' : 'text-[var(--ink-muted)]'
                            )}
                        />
                    ) : null}
                    <span
                        className={cn(
                            'truncate',
                            !selectedOption && 'font-semibold text-[var(--ink-muted)]'
                        )}
                    >
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                </span>
                <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={cn(
                        'shrink-0 transition-transform duration-[160ms] ease-[var(--ease-out)] motion-reduce:transition-none',
                        open ? 'rotate-180 text-[var(--teal)]' : 'text-[var(--ink-muted)]'
                    )}
                />
            </button>

            {open ? (
                <div
                    id={listboxId}
                    role="listbox"
                    aria-labelledby={label ? labelId : undefined}
                    aria-label={!label ? ariaLabel : undefined}
                    className={cn(
                        'absolute top-[calc(100%+6px)] z-30 flex max-h-64 min-w-full w-max max-w-[min(320px,calc(100vw-2rem))] flex-col gap-0.5 overflow-y-auto rounded-[var(--r-card)] border-2 border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-[0_6px_0_-2px_var(--border),0_16px_32px_-18px_rgb(20_35_43/0.38)]',
                        align === 'right' ? 'right-0' : 'left-0'
                    )}
                >
                    {options.map((opt, idx) => {
                        const isSelected = opt.value === value;
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={String(opt.value)}
                                ref={(el) => {
                                    optionRefs.current[idx] = el;
                                }}
                                id={`${triggerId}-option-${idx}`}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                aria-disabled={opt.disabled || undefined}
                                disabled={opt.disabled}
                                onMouseEnter={() => {
                                    if (!opt.disabled) setActiveIndex(idx);
                                }}
                                onMouseDown={(e) => {
                                    /* Prevent trigger blur before click registers */
                                    e.preventDefault();
                                }}
                                onClick={() => selectIndex(idx)}
                                className={cn(
                                    'flex min-h-10 w-full items-center justify-between gap-2.5 rounded-[var(--r-sm)] px-3 py-2 text-left text-sm font-bold transition-colors',
                                    opt.disabled
                                        ? 'cursor-not-allowed text-[var(--ink-faint)] opacity-60'
                                        : isSelected
                                          ? 'cursor-pointer bg-[var(--teal-soft)] text-[var(--teal)]'
                                          : isActive
                                            ? 'cursor-pointer bg-[var(--surface-alt)] text-[var(--ink)]'
                                            : 'cursor-pointer text-[var(--ink-soft)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]'
                                )}
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate">{opt.label}</span>
                                    {opt.description ? (
                                        <span className="t-micro muted block font-normal">
                                            {opt.description}
                                        </span>
                                    ) : null}
                                </span>
                                {isSelected ? (
                                    <Check
                                        size={15}
                                        aria-hidden="true"
                                        className="shrink-0 text-[var(--teal)]"
                                    />
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            ) : null}

            {error ? (
                <p id={errorId} role="alert" className="t-micro font-semibold text-[var(--wrong)]">
                    {error}
                </p>
            ) : helper || (disabled && disabledReason) ? (
                <p id={helperId} className="t-micro muted">
                    {disabled && disabledReason ? disabledReason : helper}
                </p>
            ) : null}
        </div>
    );
});
