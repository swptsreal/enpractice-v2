import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
    ArrowRight,
    Bell,
    BookOpen,
    Check,
    Globe,
    Headphones,
    Lock,
    LogOut,
    Mail,
    Mic,
    Pause,
    PenLine,
    ShieldCheck,
    Sparkles,
    Sun,
    Target,
    Type,
    User,
} from 'lucide-react';
import { Card, RowBox } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Chip, Field, SkeletonCard, inputClass } from '../../components/ui/Primitives';
import { AsyncBoundary } from '../../components/ui/AsyncBoundary';
import { useSetPageHeaderSubtitle } from '../../app/PageHeaderContextCore';
import { cn } from '../../lib/cn';
import { maskEmail } from '../../lib/mask';
import { profileApi } from '../../api';
import { unwrapData } from '../../api/envelope';
import { useAuth } from '../../contexts/AuthContext';
import { avatarInitials, useProfile, useUpdateProfile } from '../../features/profile/useProfile';
import {
    NOTIFICATION_CHANNELS,
    NOTIFICATION_GROUPS,
    NOTIFICATION_KEYS,
    resolveSettingsTab,
    useLocalPreferences,
    useNotificationPreferences,
} from '../../features/settings/useSettings';

/**
 * Settings — `/settings` (screen 35).
 *
 * Matches `_design/mockup/35-settings.html` and `_design/SCREENS-V2.md` §35:
 *   - 5 tabs synced to `?tab=profile|learning|notifications|appearance|security` (with `#hash` fallback).
 *   - 100% backed by real endpoints or real client behaviour (no disabled placeholder cards, no virtual switches).
 */

const TABS = [
    { id: 'profile', labelKey: 'settings.tabProfile', icon: User },
    { id: 'learning', labelKey: 'settings.tabLearning', icon: Target },
    { id: 'notifications', labelKey: 'settings.tabNotifications', icon: Bell },
    { id: 'appearance', labelKey: 'settings.tabAppearance', icon: Sun },
    { id: 'security', labelKey: 'settings.tabSecurity', icon: ShieldCheck },
];

const BAND_CHOICES = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5];
const DAILY_MINUTE_CHOICES = [10, 20, 30, 45, 60];
const SKILL_CHOICES = [
    { value: 'LISTENING', labelKey: 'ielts.skill.listening', icon: Headphones },
    { value: 'READING', labelKey: 'ielts.skill.reading', icon: BookOpen },
    { value: 'WRITING', labelKey: 'ielts.skill.writing', icon: PenLine },
    { value: 'SPEAKING', labelKey: 'ielts.skill.speaking', icon: Mic },
];

const THEMES = ['light', 'dark', 'system'];
const TEXT_SIZES = ['medium', 'large', 'xlarge'];
const LANGUAGES = ['vi', 'en'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const CHOICE_BTN =
    'inline-flex min-h-11 items-center gap-1.5 rounded-[var(--r-control)] border-2 px-3.5 text-sm font-bold ' +
    'transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]';

export default function SettingsPage() {
    const { t } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const location = useLocation();

    useSetPageHeaderSubtitle(t('settings.subtitle'));

    const activeTab = resolveSettingsTab(searchParams.toString(), location.hash);

    const profileResource = useProfile();

    function selectTab(tabId) {
        const next = new URLSearchParams(searchParams);
        next.set('tab', tabId);
        setSearchParams(next, { replace: true });
    }

    return (
        <div className="mx-auto w-full max-w-[960px]">
            <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-5">
                {/* Sidebar tablist on desktop (>=1024px), horizontal scroll strip on mobile */}
                <div
                    role="tablist"
                    aria-label={t('settings.sectionsLabel')}
                    className={cn(
                        'no-scrollbar flex flex-row gap-1.5 overflow-x-auto rounded-[var(--r-card)] border-2 border-[var(--border)] bg-[var(--surface)] p-1.5',
                        'shadow-[0_var(--edge)_0_0_var(--border)]',
                        'lg:sticky lg:top-4 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-2'
                    )}
                >
                    {TABS.map(({ id, labelKey, icon: Icon }) => {
                        const selected = activeTab === id;
                        return (
                            <button
                                key={id}
                                id={`tab-settings-${id}`}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                aria-controls={`panel-settings-${id}`}
                                onClick={() => selectTab(id)}
                                className={cn(
                                    'flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[var(--r-control)] border-2 px-3 text-left text-sm font-bold transition-colors lg:w-full',
                                    selected
                                        ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]'
                                        : 'border-transparent bg-transparent text-[var(--ink-soft)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]'
                                )}
                            >
                                <Icon size={18} aria-hidden="true" />
                                <span>{t(labelKey)}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="min-w-0">
                    {activeTab === 'profile' ? (
                        <ProfileTabPanel profileResource={profileResource} />
                    ) : null}
                    {activeTab === 'learning' ? (
                        <LearningTabPanel profileResource={profileResource} />
                    ) : null}
                    {activeTab === 'notifications' ? <NotificationsTabPanel /> : null}
                    {activeTab === 'appearance' ? (
                        <AppearanceTabPanel profileResource={profileResource} />
                    ) : null}
                    {activeTab === 'security' ? <SecurityTabPanel /> : null}
                </div>
            </div>
        </div>
    );
}

/* ============================================================================
   1. HỒ SƠ (?tab=profile)
   ========================================================================== */

function ProfileTabPanel({ profileResource }) {
    const { t } = useTranslation();
    const { user, patchUser } = useAuth();
    const { profile, avatarUrl, loading, error, reload } = profileResource;
    const { save, saving } = useUpdateProfile();
    const fileInputRef = useRef(null);

    const [draftName, setDraftName] = useState(null);
    const [draftBio, setDraftBio] = useState(null);
    const [uploadedAvatar, setUploadedAvatar] = useState(null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [statusMessage, setStatusMessage] = useState(null);
    const [formError, setFormError] = useState(null);

    const displayName = draftName !== null ? draftName : (profile?.displayName ?? user?.displayName ?? '');
    const bio = draftBio !== null ? draftBio : (profile?.bio ?? '');
    const effectiveAvatar = uploadedAvatar ?? avatarUrl ?? user?.avatarUrl ?? null;
    const initials = avatarInitials(displayName || user?.email);

    async function onPickAvatar(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        setFormError(null);
        setStatusMessage(null);

        if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
            setFormError(t('settings.avatarTypeError'));
            return;
        }
        if (file.size > MAX_AVATAR_BYTES) {
            setFormError(t('settings.avatarSizeError'));
            return;
        }

        setUploadingAvatar(true);
        try {
            const uploadRes = await profileApi.uploadAvatar(file);
            const nextUrl = unwrapData(uploadRes)?.avatarUrl;
            if (!nextUrl) throw new Error('Missing avatarUrl');
            await save({ avatarUrl: nextUrl });
            setUploadedAvatar(nextUrl);
            patchUser?.({ avatarUrl: nextUrl });
            setStatusMessage(t('settings.avatarSaved'));
            reload();
        } catch (err) {
            setFormError(err?.message || t('common.error.generic'));
        } finally {
            setUploadingAvatar(false);
        }
    }

    async function onSubmit(event) {
        event.preventDefault();
        setFormError(null);
        setStatusMessage(null);

        const trimmedName = displayName.trim();
        if (!trimmedName) {
            setFormError(t('settings.displayNameRequired'));
            return;
        }

        try {
            const updated = await save({
                displayName: trimmedName,
                bio: bio.trim(),
            });
            patchUser?.({
                displayName: updated?.displayName ?? trimmedName,
                ...(updated?.avatarUrl ? { avatarUrl: updated.avatarUrl } : {}),
            });
            setDraftName(null);
            setDraftBio(null);
            setStatusMessage(t('settings.profileSaved'));
            reload();
        } catch (err) {
            setFormError(err?.message || t('common.error.generic'));
        }
    }

    return (
        <section
            role="tabpanel"
            id="panel-settings-profile"
            aria-labelledby="tab-settings-profile"
        >
            <Card level="edge" padding="xl" className="flex flex-col gap-4">
                <PanelHeader icon={User} title={t('settings.profileTitle')} />

                <AsyncBoundary
                    loading={loading && !profile}
                    error={error && !profile ? error : null}
                    onRetry={reload}
                    skeleton={<SkeletonCard lines={4} />}
                    isEmpty={false}
                >
                    <RowBox center className="flex-wrap gap-3.5 p-3.5">
                        {effectiveAvatar ? (
                            <img
                                src={effectiveAvatar}
                                alt={displayName || t('settings.avatarLabel')}
                                className="size-14 shrink-0 rounded-full border-2 border-[var(--border)] object-cover"
                            />
                        ) : (
                            <span
                                aria-hidden="true"
                                className="grid size-14 shrink-0 place-items-center rounded-full bg-[var(--teal)] text-2xl font-extrabold text-[var(--on-teal)]"
                                style={{ fontFamily: 'var(--font-display)' }}
                            >
                                {initials}
                            </span>
                        )}

                        <div className="min-w-0 flex-1">
                            <strong className="t-label block">{t('settings.avatarLabel')}</strong>
                            <span className="t-micro muted block">{t('settings.avatarHint')}</span>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={onPickAvatar}
                            className="sr-only"
                            aria-label={t('settings.changeAvatar')}
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={uploadingAvatar}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <PenLine size={15} aria-hidden="true" />
                            {uploadingAvatar ? t('common.loading') : t('settings.changeAvatar')}
                        </Button>
                    </RowBox>

                    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
                        <Field id="settings-displayName" label={t('settings.displayNameLabel')}>
                            <input
                                id="settings-displayName"
                                type="text"
                                maxLength={100}
                                className={inputClass}
                                value={displayName}
                                onChange={(e) => {
                                    setDraftName(e.target.value);
                                    setStatusMessage(null);
                                }}
                                required
                            />
                        </Field>

                        <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="settings-bio" className="t-label">
                                    {t('settings.bioLabel')}
                                </label>
                                <span className="t-micro muted t-mono">{bio.length} / 500</span>
                            </div>
                            <textarea
                                id="settings-bio"
                                rows={3}
                                maxLength={500}
                                placeholder={t('settings.bioPlaceholder')}
                                className={cn(inputClass, 'min-h-[88px] resize-y py-2.5 leading-relaxed')}
                                value={bio}
                                onChange={(e) => {
                                    setDraftBio(e.target.value);
                                    setStatusMessage(null);
                                }}
                            />
                        </div>

                        {formError ? (
                            <p className="t-micro text-[var(--wrong)]" role="alert">
                                {formError}
                            </p>
                        ) : null}

                        {statusMessage ? (
                            <p className="t-micro text-[var(--correct)]" role="status">
                                {statusMessage}
                            </p>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-3 border-t-2 border-[var(--border)] pt-4">
                            <Button type="submit" size="sm" disabled={saving || uploadingAvatar}>
                                <Check size={16} aria-hidden="true" />
                                {saving ? t('common.loading') : t('settings.saveProfile')}
                            </Button>
                        </div>
                    </form>
                </AsyncBoundary>
            </Card>
        </section>
    );
}

/* ============================================================================
   2. MỤC TIÊU HỌC (?tab=learning)
   ========================================================================== */

function LearningTabPanel({ profileResource }) {
    const { t } = useTranslation();
    const { profile, loading, error, reload } = profileResource;
    const { save, saving } = useUpdateProfile();

    const goals = profile?.goals ?? {};

    const [draftBand, setDraftBand] = useState(undefined);
    const [draftMinutes, setDraftMinutes] = useState(undefined);
    const [draftSkill, setDraftSkill] = useState(undefined);
    const [draftWeeklyWords, setDraftWeeklyWords] = useState(null);
    const [draftExamDate, setDraftExamDate] = useState(null);
    const [statusMessage, setStatusMessage] = useState(null);
    const [formError, setFormError] = useState(null);

    const band = draftBand !== undefined ? draftBand : (goals.targetIeltsBand ?? null);
    const minutes = draftMinutes !== undefined ? draftMinutes : (goals.dailyGoalMinutes ?? 30);
    const skill = draftSkill !== undefined ? draftSkill : (goals.preferredSkill ?? null);
    const weeklyWords =
        draftWeeklyWords !== null
            ? draftWeeklyWords
            : goals.weeklyWordGoal != null
              ? String(goals.weeklyWordGoal)
              : '';
    const examDate = draftExamDate !== null ? draftExamDate : (goals.targetExamDate ?? '');

    async function onSubmit(event) {
        event.preventDefault();
        setFormError(null);
        setStatusMessage(null);

        const payload = {};
        if (band != null) payload.targetIeltsBand = Number(band);
        if (minutes != null) payload.dailyGoalMinutes = Number(minutes);
        if (skill) payload.preferredSkill = skill;
        if (weeklyWords.trim() !== '') {
            const parsed = Number(weeklyWords);
            if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
                setFormError(t('settings.weeklyWordsInvalid'));
                return;
            }
            payload.weeklyWordGoal = parsed;
        }
        if (examDate) {
            payload.targetExamDate = examDate;
        }

        try {
            await save(payload);
            setDraftBand(undefined);
            setDraftMinutes(undefined);
            setDraftSkill(undefined);
            setDraftWeeklyWords(null);
            setDraftExamDate(null);
            setStatusMessage(t('settings.goalsSaved'));
            reload();
        } catch (err) {
            setFormError(err?.message || t('common.error.generic'));
        }
    }

    return (
        <section
            role="tabpanel"
            id="panel-settings-learning"
            aria-labelledby="tab-settings-learning"
        >
            <Card level="edge" padding="xl" className="flex flex-col gap-4">
                <PanelHeader icon={Target} title={t('settings.learningTitle')} />

                <AsyncBoundary
                    loading={loading && !profile}
                    error={error && !profile ? error : null}
                    onRetry={reload}
                    skeleton={<SkeletonCard lines={5} />}
                    isEmpty={false}
                >
                    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
                        <fieldset className="flex flex-col gap-2">
                            <legend className="t-label mb-2">{t('settings.targetBandLabel')}</legend>
                            <div className="flex flex-wrap gap-2">
                                {BAND_CHOICES.map((value) => {
                                    const active = band != null && Number(band) === value;
                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => {
                                                setDraftBand(value);
                                                setStatusMessage(null);
                                            }}
                                            className={cn(
                                                CHOICE_BTN,
                                                active
                                                    ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)] shadow-[0_2px_0_0_var(--teal)]'
                                                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-soft)] shadow-[0_2px_0_0_var(--border)] hover:bg-[var(--surface-alt)]'
                                            )}
                                        >
                                            {value.toFixed(1)}
                                        </button>
                                    );
                                })}
                            </div>
                        </fieldset>

                        <fieldset className="flex flex-col gap-2">
                            <legend className="t-label mb-2">{t('settings.dailyMinutesLabel')}</legend>
                            <div className="flex flex-wrap gap-2">
                                {DAILY_MINUTE_CHOICES.map((value) => {
                                    const active = Number(minutes) === value;
                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => {
                                                setDraftMinutes(value);
                                                setStatusMessage(null);
                                            }}
                                            className={cn(
                                                CHOICE_BTN,
                                                active
                                                    ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)] shadow-[0_2px_0_0_var(--teal)]'
                                                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-soft)] shadow-[0_2px_0_0_var(--border)] hover:bg-[var(--surface-alt)]'
                                            )}
                                        >
                                            {t('profile.dailyMinutes', { count: value })}
                                        </button>
                                    );
                                })}
                            </div>
                        </fieldset>

                        <fieldset className="flex flex-col gap-2">
                            <legend className="t-label mb-2">{t('settings.preferredSkillLabel')}</legend>
                            <div className="flex flex-wrap gap-2">
                                {SKILL_CHOICES.map(({ value, labelKey, icon: SkillIcon }) => {
                                    const active = skill === value;
                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => {
                                                setDraftSkill(value);
                                                setStatusMessage(null);
                                            }}
                                            className={cn(
                                                CHOICE_BTN,
                                                active
                                                    ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)] shadow-[0_2px_0_0_var(--teal)]'
                                                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-soft)] shadow-[0_2px_0_0_var(--border)] hover:bg-[var(--surface-alt)]'
                                            )}
                                        >
                                            <SkillIcon size={15} aria-hidden="true" />
                                            <span>{t(labelKey)}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </fieldset>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field id="settings-weeklyWordGoal" label={t('settings.weeklyWordsLabel')}>
                                <input
                                    id="settings-weeklyWordGoal"
                                    type="number"
                                    min={1}
                                    max={10000}
                                    placeholder="50"
                                    className={cn(inputClass, 't-mono')}
                                    value={weeklyWords}
                                    onChange={(e) => {
                                        setDraftWeeklyWords(e.target.value);
                                        setStatusMessage(null);
                                    }}
                                />
                            </Field>

                            <Field id="settings-targetExamDate" label={t('settings.examDateLabel')}>
                                <input
                                    id="settings-targetExamDate"
                                    type="date"
                                    className={inputClass}
                                    value={examDate}
                                    onChange={(e) => {
                                        setDraftExamDate(e.target.value);
                                        setStatusMessage(null);
                                    }}
                                />
                            </Field>
                        </div>

                        {formError ? (
                            <p className="t-micro text-[var(--wrong)]" role="alert">
                                {formError}
                            </p>
                        ) : null}

                        {statusMessage ? (
                            <p className="t-micro text-[var(--correct)]" role="status">
                                {statusMessage}
                            </p>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-3 border-t-2 border-[var(--border)] pt-4">
                            <Button type="submit" size="sm" disabled={saving}>
                                <Check size={16} aria-hidden="true" />
                                {saving ? t('common.loading') : t('settings.saveGoals')}
                            </Button>
                        </div>
                    </form>

                    <RowBox center className="flex-wrap justify-between gap-3 p-3.5">
                        <span className="flex min-w-0 items-center gap-3">
                            <span
                                aria-hidden="true"
                                className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--surface)] text-[var(--teal)]"
                            >
                                <Sparkles size={17} />
                            </span>
                            <span className="min-w-0">
                                <strong className="t-label block">{t('settings.onboardingTitle')}</strong>
                                <span className="t-micro muted block">{t('settings.onboardingHelp')}</span>
                            </span>
                        </span>
                        <ButtonLink to="/onboarding" variant="ghost" size="sm">
                            {t('settings.onboardingAction')}
                            <ArrowRight size={15} aria-hidden="true" />
                        </ButtonLink>
                    </RowBox>
                </AsyncBoundary>
            </Card>
        </section>
    );
}

/* ============================================================================
   3. THÔNG BÁO (?tab=notifications)
   ========================================================================== */

function NotificationsTabPanel() {
    const { t } = useTranslation();
    const { prefs, update } = useLocalPreferences();
    const { values, loading, error, savingKey, saveError, setField, pauseAll, restoreAll, reload } =
        useNotificationPreferences();

    const anyReminderOn = values ? NOTIFICATION_KEYS.some((key) => values[key] === true) : false;
    const isPaused = Boolean(prefs.remindersPaused || (values && !anyReminderOn));

    async function onTogglePause() {
        if (isPaused) {
            const ok = await restoreAll(prefs.pausedSnapshot);
            if (ok) update({ remindersPaused: false, pausedSnapshot: null });
            return;
        }
        const snapshot = {};
        for (const key of NOTIFICATION_KEYS) snapshot[key] = values?.[key] ?? false;
        const ok = await pauseAll();
        if (ok) update({ remindersPaused: true, pausedSnapshot: snapshot });
    }

    async function onToggleSingle(key, next) {
        const ok = await setField(key, next);
        if (ok && next && prefs.remindersPaused) {
            update({ remindersPaused: false, pausedSnapshot: null });
        }
    }

    return (
        <section
            role="tabpanel"
            id="panel-settings-notifications"
            aria-labelledby="tab-settings-notifications"
        >
            <Card level="edge" padding="xl" className="flex flex-col gap-4">
                <PanelHeader icon={Bell} title={t('settings.tabNotifications')} />

                <AsyncBoundary
                    loading={loading && !values}
                    error={error && !values ? error : null}
                    onRetry={reload}
                    skeleton={<SkeletonCard lines={5} />}
                    isEmpty={false}
                >
                    {/* Tạm dừng tất cả */}
                    <RowBox center className="justify-between gap-3 p-3.5">
                        <span className="flex min-w-0 flex-1 items-center gap-3">
                            <span
                                aria-hidden="true"
                                className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--amber-soft)] text-[var(--attention)]"
                            >
                                <Pause size={17} />
                            </span>
                            <span className="min-w-0">
                                <strong className="t-label block">{t('settings.pauseAll')}</strong>
                                <span className="t-micro muted block">{t('settings.pauseAllHelp')}</span>
                            </span>
                        </span>
                        <SwitchControl
                            label={t('settings.pauseAll')}
                            checked={isPaused}
                            busy={savingKey === '__all__'}
                            onChange={onTogglePause}
                        />
                    </RowBox>

                    {/* 2 kênh nhận thật từ BE: allowPush, allowEmail */}
                    <div className="flex flex-col gap-2.5 border-t-2 border-[var(--border)] pt-4">
                        <span className="text-xs font-extrabold uppercase tracking-[0.04em] text-[var(--ink-muted)]">
                            {t('settings.notifyChannelsTitle')}
                        </span>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                            {NOTIFICATION_CHANNELS.map((key) => {
                                const ChannelIcon = key === 'allowPush' ? Bell : Mail;
                                const label = t(`settings.notify.${key}`);
                                return (
                                    <RowBox key={key} center className="justify-between gap-3 px-3.5 py-2.5">
                                        <span className="flex min-w-0 items-center gap-2">
                                            <ChannelIcon
                                                size={16}
                                                className="shrink-0 text-[var(--teal)]"
                                                aria-hidden="true"
                                            />
                                            <strong className="t-label truncate">{label}</strong>
                                        </span>
                                        <SwitchControl
                                            label={label}
                                            checked={Boolean(values?.[key])}
                                            busy={savingKey === key || savingKey === '__all__'}
                                            onChange={(next) => onToggleSingle(key, next)}
                                        />
                                    </RowBox>
                                );
                            })}
                        </div>
                    </div>

                    {/* 11 loại thông báo chia 3 nhóm mở sẵn, 2 cột trên desktop */}
                    {NOTIFICATION_GROUPS.map((group) => (
                        <div
                            key={group.id}
                            className="flex flex-col gap-2.5 border-t-2 border-[var(--border)] pt-4"
                        >
                            <span className="text-xs font-extrabold uppercase tracking-[0.04em] text-[var(--ink-muted)]">
                                {t(group.labelKey)}
                            </span>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {group.keys.map((key) => {
                                    const label = t(`settings.notify.${key}`);
                                    return (
                                        <RowBox key={key} center className="justify-between gap-3 px-3 py-2">
                                            <span className="t-body min-w-0 flex-1">{label}</span>
                                            <SwitchControl
                                                label={label}
                                                checked={Boolean(values?.[key])}
                                                busy={savingKey === key || savingKey === '__all__'}
                                                onChange={(next) => onToggleSingle(key, next)}
                                            />
                                        </RowBox>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {saveError ? (
                        <p className="t-micro text-[var(--wrong)]" role="alert">
                            {saveError?.message || t('common.error.generic')}
                        </p>
                    ) : null}
                </AsyncBoundary>
            </Card>
        </section>
    );
}

/* ============================================================================
   4. GIAO DIỆN & NGÔN NGỮ (?tab=appearance)
   ========================================================================== */

function AppearanceTabPanel({ profileResource }) {
    const { t, i18n } = useTranslation();
    const { patchUser } = useAuth();
    const { prefs, update } = useLocalPreferences();
    const { save } = useUpdateProfile();
    const [langError, setLangError] = useState(null);

    const activeLang = (i18n.resolvedLanguage || i18n.language || 'vi').startsWith('en') ? 'en' : 'vi';

    async function onChangeLanguage(lang) {
        if (lang === activeLang) return;
        setLangError(null);
        await i18n.changeLanguage(lang);
        try {
            await save({ preferredLanguage: lang });
            patchUser?.({ preferredLanguage: lang });
            profileResource?.reload?.();
        } catch (err) {
            setLangError(err?.message || t('common.error.generic'));
        }
    }

    return (
        <section
            role="tabpanel"
            id="panel-settings-appearance"
            aria-labelledby="tab-settings-appearance"
        >
            <Card level="edge" padding="xl" className="flex flex-col gap-1">
                <PanelHeader icon={Sun} title={t('settings.appearanceTitle')} />

                {/* Ngôn ngữ — sync BE */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border)] py-3.5">
                    <span className="flex items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--teal-soft)] text-[var(--teal)]"
                        >
                            <Globe size={17} />
                        </span>
                        <span>
                            <strong className="t-label block">{t('settings.languageLabel')}</strong>
                            <span className="t-micro muted block">{t('settings.syncedShort')}</span>
                        </span>
                    </span>
                    <SegmentedControl
                        label={t('settings.languageLabel')}
                        value={activeLang}
                        options={LANGUAGES.map((code) => ({
                            value: code,
                            label: t(`settings.languageOption.${code}`),
                        }))}
                        onChange={onChangeLanguage}
                    />
                </div>

                {/* Chế độ màu — local */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border)] py-3.5">
                    <span className="flex items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--teal-soft)] text-[var(--teal)]"
                        >
                            <Sun size={17} />
                        </span>
                        <span>
                            <strong className="t-label block">{t('settings.theme')}</strong>
                            <span className="t-micro muted block">{t('settings.localDeviceNote')}</span>
                        </span>
                    </span>
                    <SegmentedControl
                        label={t('settings.theme')}
                        value={prefs.theme}
                        options={THEMES.map((theme) => ({
                            value: theme,
                            label: t(`settings.themeOption.${theme}`),
                        }))}
                        onChange={(theme) => update({ theme })}
                    />
                </div>

                {/* Cỡ chữ — local + CSS thật */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5">
                    <span className="flex items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--teal-soft)] text-[var(--teal)]"
                        >
                            <Type size={17} />
                        </span>
                        <span>
                            <strong className="t-label block">{t('settings.textSize')}</strong>
                            <span className="t-micro muted block">{t('settings.textSizeShortHelp')}</span>
                        </span>
                    </span>
                    <SegmentedControl
                        label={t('settings.textSize')}
                        value={prefs.textSize}
                        options={TEXT_SIZES.map((size) => ({
                            value: size,
                            label: t(`settings.textSizeOption.${size}`),
                        }))}
                        onChange={(textSize) => update({ textSize })}
                    />
                </div>

                {langError ? (
                    <p className="t-micro mt-3 text-[var(--wrong)]" role="alert">
                        {langError}
                    </p>
                ) : null}
            </Card>
        </section>
    );
}

/* ============================================================================
   5. BẢO MẬT (?tab=security)
   ========================================================================== */

function SecurityTabPanel() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user, changePassword, logoutAll } = useAuth();

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState(null);

    const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
    const [loggingOutAll, setLoggingOutAll] = useState(false);
    const [logoutAllError, setLogoutAllError] = useState(null);

    useEffect(() => {
        if (!confirmLogoutAll) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setConfirmLogoutAll(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [confirmLogoutAll]);

    const tooShort = newPassword.length > 0 && newPassword.length < 8;
    const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
    const canSubmit = !busy && currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

    async function onSubmit(event) {
        event.preventDefault();
        setError(null);
        setDone(false);
        setBusy(true);
        try {
            await changePassword(currentPassword, newPassword);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setDone(true);
        } catch (err) {
            const status = err?.status ?? err?.response?.status;
            if (err?.code === 'INVALID_CURRENT_PASSWORD') setError(t('security.change.wrongCurrent'));
            else if (err?.code === 'PASSWORD_REUSED') setError(t('security.change.reused'));
            else if (status === 400) setError(err?.message ?? t('common.error.generic'));
            else if (!status) setError(t('common.error.network'));
            else setError(t('common.error.generic'));
        } finally {
            setBusy(false);
        }
    }

    async function onConfirmLogoutAll() {
        setLogoutAllError(null);
        setLoggingOutAll(true);
        try {
            await logoutAll();
            navigate('/login', { replace: true });
        } catch (err) {
            setLogoutAllError(err?.message || t('common.error.generic'));
        } finally {
            setLoggingOutAll(false);
        }
    }

    const verified = Boolean(user?.emailVerified);

    return (
        <section
            role="tabpanel"
            id="panel-settings-security"
            aria-labelledby="tab-settings-security"
        >
            <Card level="edge" padding="xl" className="flex flex-col gap-5">
                <PanelHeader icon={ShieldCheck} title={t('settings.tabSecurity')} />

                <RowBox center className="flex-wrap justify-between gap-3 p-3.5">
                    <span className="flex min-w-0 items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--surface)] text-[var(--teal)]"
                        >
                            <Mail size={17} />
                        </span>
                        <span className="min-w-0">
                            <strong className="t-label block">{t('security.email.label')}</strong>
                            <span className="t-micro muted block">{maskEmail(user?.email)}</span>
                        </span>
                    </span>
                    {verified ? (
                        <Chip tone="correct" icon={Check}>
                            {t('security.email.verified')}
                        </Chip>
                    ) : (
                        <Link
                            to="/verify-email"
                            className="t-micro font-bold text-[var(--teal)] underline underline-offset-4"
                        >
                            {t('security.email.resend')}
                        </Link>
                    )}
                </RowBox>

                <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
                    <strong className="t-label">{t('security.change.submit')}</strong>

                    <Field id="currentPassword" label={t('security.change.current')}>
                        <input
                            id="currentPassword"
                            type="password"
                            className={inputClass}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </Field>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            id="newPassword"
                            label={t('security.change.next')}
                            help={t('login.passwordHint')}
                            error={tooShort ? t('security.reset.tooShort') : null}
                        >
                            <input
                                id="newPassword"
                                type="password"
                                className={inputClass}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </Field>

                        <Field
                            id="confirmPassword"
                            label={t('security.change.confirm')}
                            error={mismatch ? t('security.reset.mismatch') : null}
                        >
                            <input
                                id="confirmPassword"
                                type="password"
                                className={inputClass}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </Field>
                    </div>

                    {error ? (
                        <p className="t-micro text-[var(--wrong)]" role="alert">
                            {error}
                        </p>
                    ) : null}

                    {done ? (
                        <p className="t-micro text-[var(--correct)]" role="status">
                            {t('security.change.success')}
                        </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={!canSubmit}
                            title={!canSubmit ? t('settings.changePasswordDisabledHint') : undefined}
                        >
                            <Lock size={15} aria-hidden="true" />
                            {busy ? t('common.loading') : t('security.change.submit')}
                        </Button>
                        <span className="t-micro muted">{t('security.change.signOutNote')}</span>
                    </div>
                </form>

                {/* Đăng xuất khỏi tất cả thiết bị */}
                <div className="flex flex-col gap-3 border-t-2 border-[var(--border)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="flex min-w-0 flex-1 items-center gap-3">
                            <span
                                aria-hidden="true"
                                className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--wrong-soft)] text-[var(--wrong)]"
                            >
                                <LogOut size={17} />
                            </span>
                            <span className="min-w-0">
                                <strong className="t-label block">{t('settings.logoutAllTitle')}</strong>
                                <span className="t-micro muted block">{t('settings.logoutAllHelp')}</span>
                            </span>
                        </span>
                        <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={loggingOutAll}
                            onClick={() => {
                                setLogoutAllError(null);
                                setConfirmLogoutAll(true);
                            }}
                        >
                            <LogOut size={15} aria-hidden="true" />
                            {t('settings.logoutAllAction')}
                        </Button>
                    </div>

                    {confirmLogoutAll ? (
                        <RowBox center className="flex-wrap justify-between gap-3 p-3.5">
                            <span className="t-micro soft">{t('settings.logoutAllConfirmText')}</span>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={loggingOutAll}
                                    onClick={() => setConfirmLogoutAll(false)}
                                >
                                    {t('common.cancel')}
                                </Button>
                                <Button
                                    type="button"
                                    variant="danger"
                                    size="sm"
                                    disabled={loggingOutAll}
                                    onClick={onConfirmLogoutAll}
                                >
                                    {loggingOutAll ? t('common.loading') : t('settings.logoutAllConfirmAction')}
                                </Button>
                            </div>
                        </RowBox>
                    ) : null}

                    {logoutAllError ? (
                        <p className="t-micro text-[var(--wrong)]" role="alert">
                            {logoutAllError}
                        </p>
                    ) : null}
                </div>
            </Card>
        </section>
    );
}

/* ============================================================================
   Shared sub-components
   ========================================================================== */

function PanelHeader({ icon: Icon, title }) {
    return (
        <div className="flex items-center gap-2.5 pb-1">
            <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-[var(--teal-soft)] text-[var(--teal)]"
            >
                <Icon size={19} />
            </span>
            <h2 className="t-h3">{title}</h2>
        </div>
    );
}

function SegmentedControl({ label, value, options, onChange }) {
    return (
        <div
            role="group"
            aria-label={label}
            className="inline-flex flex-wrap gap-1 rounded-[var(--r-chip)] bg-[var(--surface-alt)] p-1"
        >
            {options.map((opt) => {
                const pressed = opt.value === value;
                return (
                    <button
                        key={opt.value}
                        type="button"
                        aria-pressed={pressed}
                        onClick={() => onChange(opt.value)}
                        className={cn(
                            'min-h-11 rounded-[var(--r-chip)] px-3.5 text-sm font-bold transition-colors',
                            pressed
                                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_2px_0_0_var(--border)]'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        )}
                    >
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
}

function SwitchControl({ label, checked, onChange, busy = false }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={busy}
            onClick={() => onChange(!checked)}
            className={cn(
                'relative h-7 w-12 shrink-0 rounded-full border-2 transition-colors',
                checked
                    ? 'border-[var(--teal)] bg-[var(--teal)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface-alt)]',
                busy && 'opacity-60'
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'absolute top-[3px] size-4 rounded-full bg-[var(--surface)] transition-[left]',
                    checked ? 'left-[26px]' : 'left-[3px]'
                )}
            />
        </button>
    );
}
