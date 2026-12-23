import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './Select';

const OPTIONS = [
    { value: '', label: 'Tất cả Track' },
    { value: 'foundation', label: 'Nền tảng A2–B1' },
    { value: 'ielts-core', label: 'IELTS 5.5–6.5', disabled: true },
    { value: 'ielts-70', label: 'IELTS 7.0+', description: 'B2–C1 học thuật' },
];

function ControlledSelect({ initialValue = '', onChange, ...rest }) {
    const [value, setValue] = useState(initialValue);
    return (
        <Select
            options={OPTIONS}
            {...rest}
            value={value}
            onChange={(next) => {
                setValue(next);
                onChange?.(next);
            }}
        />
    );
}

describe('Select', () => {
    it('opens a listbox, selects an option by click, and closes', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        render(<ControlledSelect ariaLabel="Chọn Track" onChange={onChange} />);

        const trigger = screen.getByRole('combobox', { name: 'Chọn Track' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveTextContent('Tất cả Track');

        await user.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('listbox', { name: 'Chọn Track' })).toBeInTheDocument();

        const selectedOpt = screen.getByRole('option', { name: 'Tất cả Track' });
        expect(selectedOpt).toHaveAttribute('aria-selected', 'true');

        await user.click(screen.getByRole('option', { name: /IELTS 7\.0\+/ }));
        expect(onChange).toHaveBeenCalledWith('ielts-70');
        expect(trigger).toHaveTextContent('IELTS 7.0+');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('supports full keyboard navigation, skips disabled options, and closes on Escape', async () => {
        const onChange = vi.fn();
        const user = userEvent.setup();
        render(<ControlledSelect ariaLabel="Chọn Track" onChange={onChange} />);

        const trigger = screen.getByRole('combobox', { name: 'Chọn Track' });
        trigger.focus();

        await user.keyboard('{ArrowDown}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');

        // From index 0 -> 1 ('foundation') -> skips disabled index 2 -> 3 ('ielts-70')
        await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
        expect(onChange).toHaveBeenCalledWith('ielts-70');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');

        // Open again and Escape closes without changing selection
        await user.keyboard('{Enter}');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await user.keyboard('{Escape}');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('closes when clicking outside', async () => {
        const user = userEvent.setup();
        render(
            <div>
                <ControlledSelect ariaLabel="Chọn Track" />
                <button type="button">Outside</button>
            </div>
        );

        const trigger = screen.getByRole('combobox', { name: 'Chọn Track' });
        await user.click(trigger);
        expect(screen.getByRole('listbox')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Outside' }));
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('renders visible label, error state, and disabled reason', () => {
        const { rerender } = render(
            <Select
                options={OPTIONS}
                value=""
                onChange={() => {}}
                label="Nguồn từ"
                error="Vui lòng chọn một nguồn"
            />
        );

        const trigger = screen.getByRole('combobox', { name: 'Nguồn từ' });
        expect(trigger).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng chọn một nguồn');

        rerender(
            <Select
                options={OPTIONS}
                value=""
                onChange={() => {}}
                label="Nguồn từ"
                disabled
                disabledReason="Đang tải danh sách"
            />
        );
        expect(screen.getByRole('combobox', { name: 'Nguồn từ' })).toBeDisabled();
        expect(screen.getByText('Đang tải danh sách')).toBeInTheDocument();
    });
});
