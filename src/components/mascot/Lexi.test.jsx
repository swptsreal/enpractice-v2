import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookOpen } from 'lucide-react';
import { Lexi } from './Lexi';
import { LEXI_MOODS, LEXI_RANK_TIERS, getLexiRankMood } from './lexiMoods';
import { PassportStamp, SkillIconTile } from '../ui/Primitives';

describe('Lexi & Study Journal primitives', () => {
    it('maps IELTS bands onto the 4 Lexi Band Rank stickers', () => {
        expect(getLexiRankMood(null)).toBe('rankBeginner');
        expect(getLexiRankMood(4.0)).toBe('rankBeginner');
        expect(getLexiRankMood(5.5)).toBe('rankTryhard');
        expect(getLexiRankMood(6.5)).toBe('rankAdvanced');
        expect(getLexiRankMood(8.0)).toBe('rankGraduated');
        expect(LEXI_RANK_TIERS).toHaveLength(4);
        for (const tier of LEXI_RANK_TIERS) {
            expect(LEXI_MOODS[tier.mood]).toBeDefined();
        }
    });

    it('exposes the 10+1 extended Lexi moods and supports interactive tap feedback', async () => {
        const user = userEvent.setup();
        const onTap = vi.fn();
        render(<Lexi mood="studyChill" size="sm" interactive onTap={onTap} tapLabel="Chạm vào Lexi" />);

        const btn = screen.getByRole('button', { name: 'Chạm vào Lexi' });
        const img = btn.querySelector('img');
        expect(img).toHaveAttribute('src', '/lexi/lexi-study-chill.webp');
        expect(img).toHaveAttribute('data-mood', 'studyChill');

        await user.click(btn);
        expect(onTap).toHaveBeenCalledTimes(1);
    });

    it('renders SkillIconTile and PassportStamp cleanly', () => {
        const { container } = render(
            <div>
                <SkillIconTile skill="listening" icon={BookOpen} size="sm" />
                <PassportStamp title="Chặng 1" subtitle="Đã xong" tone="teal" />
            </div>
        );
        expect(container.querySelector('svg')).not.toBeNull();
        expect(screen.getByText('Chặng 1')).toBeInTheDocument();
        expect(screen.getByText('Đã xong')).toBeInTheDocument();
        expect(container.querySelector('img')).toHaveAttribute('src', '/art/stamp-passport.webp');
    });
});
