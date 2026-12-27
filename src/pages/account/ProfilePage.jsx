import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    BarChart3,
    BookOpen,
    Check,
    Clock,
    Flame,
    Headphones,
    Medal,
    Mic,
    PenLine,
    Pencil,
    Sparkles,
    Star,
    Trophy,
} from 'lucide-react';
import { Lexi } from '../../components/mascot/Lexi';
import { LEXI_RANK_TIERS, getLexiRankMood } from '../../components/mascot/lexiMoods';
import { Card, RowBox } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import {
    Band,
    Chip,
    Stat,
    SkeletonCard,
    ProgressBar,
    SkillIconTile,
    PassportStamp,
} from '../../components/ui/Primitives';
import { cn } from '../../lib/cn';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../lib/datetime';
import { useProfile, hasTarget, daysUntil, avatarInitials } from '../../features/profile/useProfile';
import { useAchievements, useEquippedItems } from '../../features/profile/useProfileExtras';
import { membershipTierKey } from '../../features/account/accountMenuModel';
import { useSetPageHeaderAction, useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { formatNumber } from '../../utils/profile';

/**
 * Profile — `/profile` (screen 33), built from `_design/mockup/33-profile.html`.
 *
 * Hero (avatar + frame, name with the membership TAG beside it, email, chips, "Sửa hồ sơ") → four
 * tiles → left: goals, band by skill, Lexi → right: vocabulary, equipped decorations, recent badges,
 * recent activity. "Cài đặt" is published to the shell header, as the frame draws it.
 *
 * THE HONESTY REQUIREMENTS, all verified live against a brand-new account:
 *
 *  - `goals` is entirely null except `dailyGoalMinutes: 30`, so there is no target to measure
 *    against. The goal card ASKS for one rather than drawing a bar toward nothing, and the progress
 *    bar needs BOTH a target band and a measured band.
 *  - `bandProgress` is all zeroes for a new account, and 0 means "chưa đo", not band 0.0 — every
 *    unmeasured skill (and the estimated-band tile) renders "—".
 *  - A mastery RATE needs a denominator: 0 of 0 words is not 0% mastery.
 *  - `/user/profile` carries no account-created date, so there is no "member since" line, and the
 *    Lexi card claims only the streak (omitted at 0) and the XP left to the next level.
 *
 * Level is cosmetic and gates nothing, which is why no lock or "unlock" language appears near it.
 * Badges and equipped items are decoration: if either request fails the card shows its empty state
 * rather than an error over a profile that loaded.
 */
export default function ProfilePage() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { profile, level, band, vocabulary, overallBand, avatarUrl, loading, error, reload } = useProfile();
    const badges = useAchievements();
    const equipped = useEquippedItems(profile?.id ?? null);

    useSetPageHeaderSubtitle(t('profile.headerSubtitle'));
    useSetPageHeaderAction('/settings', t('profile.settingsLink'));

    const overview = profile?.overview ?? {};
    const goals = profile?.goals ?? {};
    const remaining = daysUntil(goals.targetExamDate);
    const goalsSet = hasTarget(goals);
    const streak = overview.currentStreak ?? 0;
    const frameUrl = typeof user?.avatarFrameUrl === 'string' && user.avatarFrameUrl.trim() ? user.avatarFrameUrl : null;
    const displayName = profile?.displayName ?? t('profile.unnamed');

    const targetBand = goals.targetIeltsBand != null ? Number(goals.targetIeltsBand) : null;
    const showGoalProgress = targetBand != null && targetBand > 0 && overallBand != null;
    const goalProgress = showGoalProgress ? Math.min(100, Math.round((overallBand / targetBand) * 100)) : 0;

    const xpLeft = Math.max(0, level.xpNeededForNextLevel - level.xpIntoCurrentLevel);
    const activeRankMood =
        overallBand != null
            ? getLexiRankMood(overallBand)
            : level.currentLevel >= 9
              ? 'rankGraduated'
              : level.currentLevel >= 6
                ? 'rankAdvanced'
                : level.currentLevel >= 3
                  ? 'rankTryhard'
                  : 'rankBeginner';
    const activeRankIdx = Math.max(
        0,
        LEXI_RANK_TIERS.findIndex((tier) => tier.mood === activeRankMood)
    );

    const PROFILE_SKILL_META = {
        listening: { icon: Headphones, tone: 'listening' },
        reading: { icon: BookOpen, tone: 'reading' },
        writing: { icon: PenLine, tone: 'writing' },
        speaking: { icon: Mic, tone: 'speaking' },
    };

    return (
        <div className="flex w-full flex-col gap-4">
            <AsyncBoundary
                loading={loading}
                error={error}
                isEmpty={!loading && !error && !profile}
                onRetry={reload}
                skeleton={
                    <div className="flex flex-col gap-4">
                        <SkeletonCard lines={3} />
                        <SkeletonCard lines={4} />
                    </div>
                }
                emptyTitle={t('profile.emptyTitle')}
                emptyBody={t('profile.emptyBody')}
            >
                {/* --- identity hero ------------------------------------------ */}
                <Card radius="hero" padding="xl" journal className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <span className="relative shrink-0">
                        {/* The image when the account has one, the initials when it does not:
                            `avatarUrl` is null for a new account, and `<img src={null}>` renders a
                            broken-image glyph. */}
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={displayName}
                                className="size-20 rounded-full border-2 border-[var(--border-strong)] object-cover"
                            />
                        ) : (
                            <span
                                aria-hidden="true"
                                className="grid size-20 place-items-center rounded-full bg-[var(--teal)] text-[2rem] font-extrabold text-[var(--on-teal)]"
                            >
                                {avatarInitials(profile?.displayName)}
                            </span>
                        )}
                        {frameUrl ? (
                            <img
                                src={frameUrl}
                                alt=""
                                aria-hidden="true"
                                className="pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] max-w-none object-contain"
                            />
                        ) : null}
                    </span>

                    <div className="min-w-0 flex-1">
                        {/* `h2` on purpose: the shell header's `h1` is this page's title. */}
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="t-h2 break-words">{displayName}</h2>
                            {/* The tier is a TAG beside the name. It reads the account's tier and
                                gates nothing. */}
                            <Chip tone="outline">{t(membershipTierKey(user?.membershipTier))}</Chip>
                        </div>
                        <p className="t-micro muted break-words">{profile?.email}</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {targetBand != null ? (
                                <Chip tone="teal">{t('profile.goalBandChip', { value: targetBand.toFixed(1) })}</Chip>
                            ) : null}
                            <Chip tone="amber" icon={Flame}>
                                {t('profile.streakChip', { count: streak })}
                            </Chip>
                            <Chip icon={Star}>{t('profile.xpTotal', { value: formatNumber(level.totalXp) })}</Chip>
                        </div>
                    </div>

                    <ButtonLink to="/settings?tab=profile" variant="ghost" size="sm" className="self-start sm:self-center">
                        <Pencil size={16} aria-hidden="true" />
                        {t('profile.editProfile')}
                    </ButtonLink>
                </Card>

                {/* --- four stat tiles ---------------------------------------- */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Stat
                        value={overview.totalLessonsCompleted ?? 0}
                        label={t('profile.statLessons')}
                        tone="teal"
                        icon={Check}
                    />
                    <Stat value={vocabulary.totalWords} label={t('profile.statNotebook')} icon={BookOpen} />
                    <Stat
                        value={overallBand != null ? overallBand.toFixed(1) : '—'}
                        label={t('profile.statBand')}
                        tone="amber"
                        icon={BarChart3}
                    />
                    <Stat
                        value={badges.count ?? '—'}
                        label={t('profile.statBadges')}
                        icon={Trophy}
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="flex flex-col gap-4">
                        {/* --- learning goals -------------------------------- */}
                        <Card as="section" padding="xl" className="flex flex-col gap-4">
                            <h2 className="t-h3">{t('profile.goalsTitle')}</h2>

                            {goalsSet ? (
                                <div className="flex flex-col gap-4">
                                    {targetBand != null ? (
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="t-label">{t('profile.targetBand')}</span>
                                            <Band value={targetBand.toFixed(1)} />
                                        </div>
                                    ) : null}
                                    {goals.targetExamDate ? (
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="t-label">{t('profile.examDate')}</span>
                                            <span className="t-body t-mono">
                                                {formatDate(goals.targetExamDate) ?? '—'}
                                            </span>
                                        </div>
                                    ) : null}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    <p className="t-body soft">{t('profile.noGoalBody')}</p>
                                    <ButtonLink to="/settings?tab=learning" size="sm" variant="secondary" className="self-start">
                                        {t('profile.setGoal')}
                                    </ButtonLink>
                                </div>
                            )}

                            {goals.dailyGoalMinutes ? (
                                <div className="flex items-center justify-between gap-3">
                                    <span className="t-label">{t('profile.dailyStudy')}</span>
                                    <span className="t-body t-mono">
                                        {t('profile.dailyMinutes', { count: goals.dailyGoalMinutes })}
                                    </span>
                                </div>
                            ) : null}

                            {/* The bar needs BOTH ends: a target and a measured band. */}
                            {showGoalProgress ? (
                                <div className="flex flex-col gap-1.5">
                                    <span className="t-label">{t('profile.goalProgress')}</span>
                                    <ProgressBar
                                        value={goalProgress}
                                        label={`${t('profile.goalProgress')} ${goalProgress}%`}
                                    />
                                    <span className="t-micro muted">
                                        {remaining != null
                                            ? t('profile.goalProgressHelpDays', {
                                                  current: overallBand.toFixed(1),
                                                  target: targetBand.toFixed(1),
                                                  count: remaining,
                                              })
                                            : t('profile.goalProgressHelp', {
                                                  current: overallBand.toFixed(1),
                                                  target: targetBand.toFixed(1),
                                              })}
                                    </span>
                                </div>
                            ) : null}

                            {goalsSet ? (
                                <ButtonLink to="/settings?tab=learning" variant="ghost" size="sm" block>
                                    {t('profile.changeGoal')}
                                </ButtonLink>
                            ) : null}
                        </Card>

                        {/* --- band by skill --------------------------------- */}
                        <Card as="section" padding="xl" className="flex flex-col gap-3">
                            <h2 className="t-h3">{t('profile.skillsTitle')}</h2>
                            <ul className="grid gap-2 sm:grid-cols-2">
                                {band.rows.map((row) => {
                                    const meta =
                                        PROFILE_SKILL_META[String(row.skill ?? '').toLowerCase()] ??
                                        PROFILE_SKILL_META.reading;
                                    return (
                                        <li key={row.skill}>
                                            <RowBox center className="justify-between px-3 py-2.5">
                                                <span className="flex items-center gap-2.5">
                                                    <SkillIconTile skill={meta.tone} icon={meta.icon} size="sm" />
                                                    <span className="t-label">{t(row.labelKey)}</span>
                                                </span>
                                                {row.measured ? (
                                                    <Band value={row.current.toFixed(1)} />
                                                ) : (
                                                    /* "—" is the whole point: 0 means chưa đo, and the words
                                                       are what a screen reader gets instead of a dash. */
                                                    <span className="t-micro muted">
                                                        <span aria-hidden="true">— </span>
                                                        {t('profile.skillUnmeasured')}
                                                    </span>
                                                )}
                                            </RowBox>
                                        </li>
                                    );
                                })}
                            </ul>
                        </Card>

                        {/* --- Lexi: explained, and cosmetic ------------------ */}
                        <Card as="section" padding="xl" journal className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="t-h3">{t('profile.lexiTitle')}</h2>
                                <Chip tone="teal">{t('profile.levelChip', { level: level.currentLevel })}</Chip>
                            </div>
                            <div className="flex items-start gap-4">
                                <Lexi mood={activeRankMood} size="lg" interactive />
                                <div className="min-w-0 flex-1">
                                    {streak > 0 ? (
                                        <p className="t-body soft">{t('profile.lexiStreak', { count: streak })}</p>
                                    ) : null}
                                    <div className="mt-2 flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="t-micro muted">{t('profile.lexiProgress')}</span>
                                            <span className="t-micro t-mono">{Math.round(level.progressPercentage)}%</span>
                                        </div>
                                        <ProgressBar
                                            value={level.progressPercentage}
                                            tone="amber"
                                            label={t('profile.levelAria', {
                                                into: level.xpIntoCurrentLevel,
                                                needed: level.xpNeededForNextLevel,
                                            })}
                                        />
                                        <span className="t-micro muted">
                                            {t('profile.lexiXpLeft', { left: xpLeft, into: level.xpIntoCurrentLevel })}
                                        </span>
                                        {/* What earns XP, and that the level gates nothing. */}
                                        <span className="t-micro muted">{t('profile.xpExplainer')}</span>
                                        <span className="t-micro muted">{t('profile.levelCosmetic')}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-4 gap-2 pt-1">
                                {LEXI_RANK_TIERS.map((tier, idx) => {
                                    const isCurrent = idx === activeRankIdx;
                                    const isUnlocked = idx <= activeRankIdx;
                                    return (
                                        <RowBox
                                            key={tier.mood}
                                            className={cn(
                                                'flex-col items-center gap-1 px-1.5 py-2 text-center',
                                                isCurrent &&
                                                    'border-2 border-[var(--teal)] bg-[var(--teal-soft)]',
                                                !isUnlocked && 'opacity-55'
                                            )}
                                        >
                                            <Lexi mood={tier.mood} size="sm" />
                                            <span className="t-micro t-mono font-bold">{tier.range}</span>
                                        </RowBox>
                                    );
                                })}
                            </div>
                        </Card>
                    </div>

                    <div className="flex flex-col gap-4">
                        {/* --- vocabulary: one card, the split and the rate --- */}
                        <Card as="section" padding="xl" className="flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="t-h3">{t('profile.vocabTitle')}</h2>
                                <Link className="t-micro" to="/dictionary">
                                    {t('profile.vocabNotebook')}
                                </Link>
                            </div>
                            <ul className="grid gap-2 sm:grid-cols-2">
                                {[
                                    [Check, 'profile.vocabMastered', vocabulary.masteredWords],
                                    [BookOpen, 'profile.vocabLearning', vocabulary.learningWords],
                                    [Clock, 'profile.vocabDue', vocabulary.wordsToReviewToday],
                                    [Star, 'profile.vocabFavorites', vocabulary.favoriteWords],
                                ].map(([Icon, key, value]) => (
                                    <li key={key}>
                                        <RowBox center className="justify-between px-3.5 py-3">
                                            <span className="t-micro soft flex items-center gap-2">
                                                <Icon size={15} aria-hidden="true" className="text-[var(--teal)]" />
                                                {t(key)}
                                            </span>
                                            <strong className="t-label t-mono">{value}</strong>
                                        </RowBox>
                                    </li>
                                ))}
                            </ul>

                            {/* A rate needs a denominator. 0 of 0 words is not 0% mastery. */}
                            {vocabulary.masteryPercentage != null ? (
                                <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="t-micro muted">{t('profile.vocabRate')}</span>
                                        <span className="t-micro t-mono">{vocabulary.masteryPercentage}%</span>
                                    </div>
                                    <ProgressBar
                                        value={vocabulary.masteryPercentage}
                                        label={`${t('profile.vocabRate')} ${vocabulary.masteryPercentage}%`}
                                    />
                                </div>
                            ) : (
                                <p className="t-micro muted">{t('profilePage.consistency.empty')}</p>
                            )}
                        </Card>

                        {/* --- equipped decorations -------------------------- */}
                        <Card as="section" padding="xl" className="flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="t-h3">{t('profile.decorTitle')}</h2>
                                <Link className="t-micro" to="/rewards">
                                    {t('profile.decorChange')}
                                </Link>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    [Medal, 'profile.decorFrame', equipped.frameName],
                                    [Sparkles, 'profile.decorTitleItem', equipped.titleName],
                                ].map(([Icon, key, name]) => (
                                    <RowBox key={key} className="flex-col items-center py-3 text-center">
                                        <Icon size={22} aria-hidden="true" className="text-[var(--teal)]" />
                                        <span className="t-micro muted">{t(key)}</span>
                                        <strong className="t-label break-words">{name ?? t('profile.decorNone')}</strong>
                                    </RowBox>
                                ))}
                            </div>
                        </Card>

                        {/* --- recent badges --------------------------------- */}
                        <Card as="section" padding="xl" className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="t-h3">{t('profile.badgesTitle')}</h2>
                                {badges.count > 0 ? (
                                    <PassportStamp compact title={String(badges.count)} />
                                ) : null}
                            </div>
                            {badges.recent.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {badges.recent.map((badge) => (
                                        <Chip key={badge.code ?? badge.definitionId} tone="amber" icon={Star}>
                                            {badge.title}
                                        </Chip>
                                    ))}
                                </div>
                            ) : (
                                <p className="t-micro muted">{t('profile.badgesEmpty')}</p>
                            )}
                        </Card>

                        {/* --- recent activity ------------------------------- */}
                        <Card as="section" padding="xl" className="flex flex-col gap-3">
                            <h2 className="t-h3">{t('profile.activityTitle')}</h2>
                            {(profile?.recentActivities ?? []).length > 0 ? (
                                <ul className="flex flex-col">
                                    {profile.recentActivities.slice(0, 6).map((item, i) => (
                                        <li
                                            key={item.id ?? i}
                                            className="flex items-center justify-between gap-3 border-b-2 border-[var(--border)] py-2 last:border-b-0"
                                        >
                                            <span className="t-micro soft min-w-0 flex-1 break-words">
                                                {item.description ?? item.title ?? item.type ?? '—'}
                                            </span>
                                            <span className="t-micro muted shrink-0">
                                                {formatDate(item.occurredAt ?? item.createdAt) ?? '—'}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="t-micro muted">{t('profile.activityEmpty')}</p>
                            )}
                        </Card>
                    </div>
                </div>
            </AsyncBoundary>
        </div>
    );
}
