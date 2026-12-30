# EN Practice v2 — Screen Specification

Companion to [PROPOSAL.md](PROPOSAL.md) (why) and [DESIGN-V2.md](DESIGN-V2.md) (the system).
Every screen below has a working mockup in `mockup/` — open `mockup/index.html`.

## How to read this
**Coverage.** The 53 v1 routes in `../en-practice/src/AppShell.jsx` map to **36 screen numbers**; several routes share a page component (e.g. `/speaking/conversation/:topicId` and `/speaking/conversation/resume/:conversationId` both render `SpeakingConversationPage`). Three routes are pure redirects (`/`, `/speaking/conversation/history`, `/vocabulary/test/:testId`) and get no frame of their own.

**Three screens were added to the speaking module.** `24b` (`/speaking/conversation/:topicId` and its
resume route), `24c` (`/speaking/conversation/result/:conversationId`) and `24d`
(`/speaking/attempts`) are the topic conversation and its history — v1 shipped them and v2 had ported
only as far as `speakingApi`, `useConversationStomp` and the `speaking.conversation.*` locale keys,
i.e. endpoints and a hook with no screen. They are numbered under the screen they branch from, exactly
like 15b and 15c, and screen **24 was rewritten in the same pass** because the mode it drew was not the
mode the backend offers.

**Nineteen frames are variants or sub-screens of a numbered screen, so the 36 numbers draw 55
frames.** `02b`–`02d` are account recovery and email verification; `06b`–`06d` are the Vocabulary
Path inside Multi-Path, its micro-loop lesson and its SRS-synced result; `07b-vocabulary-check-guest.html`
is the guest chrome of 07 (same screen, different shell); `08b`–`08c` are the open Vocabulary Topics
library and topic detail; `15b`/`15c` are the two steps of the review flow; `24b`–`24d` are the topic
conversation, its result and history; `27c`–`27e` are custom speaking's chat, history and result; `33b`
and `36b` are the account menu and the Lexi panel. A variant keeps its parent's number because it
is the same screen reached another way, and every variant is inside the structural gates. `07b`
exists because `/vocabulary/check` is reachable both signed in and signed out, and those two
states must not show the same page furniture.

**Custom speaking grew from one frame to four.** v1 shipped `/custom-speaking` (set-up and chat in
one component), `/custom-speaking/conversation/:id`, `/custom-speaking/history` and
`/custom-speaking/result/:id`; v2 had ported only the first, drawing the chat inline with the
six-field form above it and pointing "Các lượt đã làm" at `/speaking` — the topic list, not a
history. `27` is now the form with the template list beside it (`/custom-speaking`), `27c` the
chat (`/custom-speaking/conversation/:conversationId`), `27d` the history
(`/custom-speaking/history`) and `27e` the result (`/custom-speaking/:conversationId`, kept at its
old path so existing links still land). A template does not replace the form; it fills it. The
chat moved to a route of its own for the same reason 24b did: a reload has to rebuild from the
server rather than discard the conversation.

**The rail's section tabs & mobile tab bar.**
- **Desktop (≥1024px):** Thanh rail mang 5 section chính (**Trang chủ**, **AI Coach**, **Luyện tập**, **Tiến độ**, **Cá nhân**) và nhóm "Khác" chứa các chức năng còn lại (bao gồm **Từ vựng**).
- **Mobile (<1024px):** Bottom nav hiển thị 5 mục ngón tay dễ chạm: **Trang chủ**, **AI Coach**, **Luyện tập**, **Tiến độ**, và **Thêm** (thay thế vị trí Cá nhân). Tab **Thêm** mở drawer/sheet gom toàn bộ các chức năng còn lại trên sidebar (Hồ sơ cá nhân, Từ vựng, Lộ trình, Sổ tay, Tra từ & hỏi AI, Ôn tập từ vựng, Writing, Speaking, Hội thoại tự chọn, Bảng xếp hạng, Phần thưởng, Ví credit, Thông báo, Cài đặt, Đăng xuất).
- **Header chính (Shell Header):** Chứa Lexi (mobile), tiêu đề trang, **Badge credit** (`.chip--teal` hiển thị số dư credit và link đến `/credits`, chỉ hiển thị trên mobile `<1024px` vì desktop đã có ở chân sidebar rail), nút **Thông báo** (`NotificationBell`), và avatar tài khoản.

The vocabulary module is the case that got this wrong:

| Primary tab | Landing | The section also contains |
|---|---|---|
| **Từ vựng** | `08-vocabulary-list.html` → `/vocabulary` | 07 Tra từ & hỏi AI, 09/10/11 test take · result · history, 12 notebook, 13 flashcard review, 14 evaluation, **15 Ôn tập từ vựng** |

The tab is **named after the section**, not after a screen or the activity: the section is the
vocabulary module — where you test words (08) and where you review them (15) — so "Học" was wrong for
the same reason its `href` was. Because a tab can only open one screen, the section's other
destinations are rail entries of their own; `/review` (15) is one of them, and the app now lists it.

The tab stays **current** for the whole module (it is set on 07–12 in the frames, and
`src/app/navigation.js` → `activePrimaryId` does the same), which is what a section tab is for. Two
traps this rule avoids, both of which shipped:

- **The `href` was a copy-paste artefact.** Every hand-rolled rail in 07–12 wrote
  `href="07-vocabulary-check.html"` on the tab while ALSO marking it `aria-current="page"` — the
  current-state was right (the module belongs to the section) and the landing was wrong. The app had
  copied the href, so the sidebar's tab opened a dictionary lookup.
- **One screen must not be listed twice.** Because the tab pointed at 07 and the group's own "Tra từ &
  hỏi AI" item also points at 07, the rail listed one screen under two labels. With the landing fixed
  to 08 the same trap moved to 08, so **08 is no longer repeated inside the "Từ vựng" group**: the
  primary tab already goes there, and the group lists the section's *other* destinations. The label
  "Test từ vựng" still names the screen — `src/app/pageTitles.js` maps `/vocabulary` to
  `nav.vocabTest` for its header.

**Why `activePrimaryId` and not `NavLink`'s own `to`.** Section membership is not a URL prefix: no
path in the vocabulary section *starts with* `/vocabulary` except `/vocabulary/check`, yet `/review`,
`/dictionary` and `/evaluation` all belong to it. `NavLink` decides its own `aria-current` from a
prefix match on `to` and discards any value passed in, so a section tab built on it renders
**highlighted but not announced** on every route of the section except the landing. `src/app/Shell.jsx`
therefore computes both the colour and the attribute from `activePrimaryId` and renders a plain
`Link`.

Every rail destination is asserted to have a real `<Route path>` in `src/App.jsx` and to be unique,
by `src/app/navigation.test.js`.

**Evidence markers.** The proposal's §2.1 explains these; they are repeated on every screen because the confidence is not uniform:

- **`[code-verified]`** — I read v1's implementation of this screen. Its v2 spec preserves actual behaviour and data.
- **`[route-inferred]`** — specified from the route, the module's API names, and the cross-cutting patterns, **without reading v1's page**. Treat the spec as a well-founded draft: a 10-minute read of the v1 file should confirm or correct it before implementation.

**Mobile-first.** Every mockup is authored for a 390px column and widens. In `mockup/index.html`, review at **Phone** width first; the desktop layout is the additive case.

**The five layouts.** Rather than 36 bespoke arrangements, v2 uses five, and every screen picks one:

| Layout | Shape | Used by |
|---|---|---|
| **List** | Header + filter toolbar + grid/list of items | test lists, IELTS list, Writing list, Speaking list, rewards, history |
| **Focus** | Header + one narrow column, max 820px | detail pages, dictionary, evaluation, review config, settings-adjacent |
| **Take** | Sticky top bar + one task + sticky bottom action | all assessment screens |
| **Split** | Two panes, side by side ≥1024px, tabbed below | IELTS take, Writing take |
| **Chat** | Scrolling log + composer | AI coach, custom speaking |

Any screen that does not obviously fit one of these five is a signal that it is doing two jobs.

---

## Marketing & Auth

### 01 · Landing — `/` `[code-verified]`
- **Mode:** Persuade. The only surface in the product with a high variance budget (`DESIGN_VARIANCE 8` here versus 6 in-app).
- **Layout:** sticky nav (68px) → asymmetric hero → skills → vocabulary band → how-it-works → free boundary → FAQ → CTA → footer.
- **Hero:** 2 columns at ≥1024px (copy 1.05fr / product mock .95fr), single column below. Headline is 2 lines, subtext under 20 words, both CTAs above the fold, `padding-top` 56px — deliberately under the `pt-24` cap so nothing floats.
- **The product mock is labelled.** A fake browser chrome with `enpractice.site/writing/submission` and a caption reading *"Minh hoạ sản phẩm, không phải bài làm của người dùng thật."* `PRODUCT.md` is explicit that no user numbers, testimonials, band-improvement claims or pricing may appear, and the fake chrome is the established device that marks an illustration as an illustration. This carries over from v1 unchanged.
- **FAQ** uses native `<details>`, first item open. Four real questions, including the "is the core learning really free" one, answered at the same honesty level `PRODUCT.md` already commits to.
- **No fabricated proof.** No logo wall, no avatar row, no counters.
- **Illustrated Study Journal polish (2026-12):** Hero wash carries `.journal-paper` dot-grid texture; Writing mock uses `.skill-ic--writing` + `lexi-think`; 4 skill cards use unified `lucide-react` icons inside 5-color WCAG skill pads (`.skill-ic--listening|reading|writing|speaking`) + matching skill chips and `scene-journal` vignette; Vocabulary band pairs with `lexi-reading`; Final CTA band pairs `.journal-paper` + `lexi-congrats` + tilted IELTS Passport Stamp (`stamp-passport`).

### 02 · Login / Signup — `/login` `[code-verified]`
- **Layout:** Split. Left panel is Lexi (`hi`) + three value statements on the dot-grid `.journal-paper` hero wash; right is a 460px card.
- **Below 1024px the left panel is removed entirely** rather than stacked — a marketing panel above a login form pushes the form below the fold on a phone, which is the one thing a login screen must not do.
- **Guest trial is a peer action, not a footnote:** "Học thử không cần tài khoản" sits at the same weight as the Google button, with the daily-limit caveat stated in one line underneath.
- **States:** default, field error (below the field, `--wrong`), submitting (button label swaps, no spinner-only), expired-session banner (assertive live region — the one place assertive is allowed).
- **"Quên mật khẩu?"** sits on the password row and goes to `/forgot-password` (02b). It is the only account-recovery path in the product, so it is a plain link at micro size — visible, not competing with the submit.
- **Register does not sign the learner in.** The backend answers `201` with no session and mails a confirmation link, so the form switches to the "check your inbox" state (02d) and shows the account-recovery reason in one line: an unverified address cannot reset a password.

### 02b · Forgot password — `/forgot-password` `[new]`
- **Layout:** same split as 02, same 460px card, left panel removed below 1024px. Recovery is a single-field task, so the card carries one input and one button.
- **One field, one action:** email → "Gửi liên kết". The back link to `/login` is micro-sized at the top, because leaving is the second-most-likely intent.
- **The sent state keeps the SAME answer for every address** ("Nếu email tồn tại…"). An answer that differs for a known address turns this endpoint into an account-existence oracle; the mockup's info band exists to make that rule visible to whoever edits the copy.
- **States:** default, submitting, sent, rate-limited (429 — say how long to wait), network error.
- **Link lifetime is stated on the screen** (30 phút, dùng một lần) because the failure it prevents — a user returning next morning — is invisible otherwise.

### 02c · Reset password — `/reset-password?token=…` `[new]`
- **Layout:** same split as 02. Two password fields, no email field: the token in the URL already identifies the account, and asking for it again adds a step nobody can complete.
- **The consequence is on the button's row, not in a toast afterwards:** saving signs out every other device and burns the link.
- **States:** default, password shorter than 8, mismatch, submitting, token missing/invalid/expired/used (with a link to `/forgot-password`), success → `/login?reset=1`.
- **The token is never re-sent to analytics or a referrer**; the page reads it once and the request body is the only place it appears.

### 02d · Verify email — `/verify-email?token=…` `[new]`
- **Layout:** same split as 02, but the card is centred text with one action — after signing up there is exactly one thing to do.
- **The address is masked** (`mi***@example.com`). The screen has to prove which inbox to open without printing an address onto a laptop someone else can see.
- **Without a token this is the "check your inbox" state** (after register, and after a blocked login): masked address, "Gửi lại email" with a 60-second cooldown stated in the line below it.
- **With a token** the button becomes "Xác nhận email" and the POST happens on the press, never on page load: mail scanners prefetch links, and a GET that consumes the token would verify — and sign in — a robot.
- **States:** no token (check inbox), confirming, success (redirects into the app), expired/used (resend), rate-limited.

### 03 · Onboarding — new `[route-inferred]`
- **New surface.** v1 has no onboarding; a first-run user lands on `/vocabulary` when logged out. v2 adds a 4-step flow because the product's activation event is "finish one piece of work", and a band goal is what makes the generated practice the right difficulty.
- **Steps:** band goal → self-assessment per skill → time-per-day → confirm, with Lexi narrating (`hi` / matching Band Rank → `think` → `studyChill` → `congrats`) on a warm `.journal-paper` canvas.
- **No nav.** One decision per screen, progress bar at 25/50/75/100, "Bỏ qua" always available. Skipping sets the goal to "chưa xác định" and Lexi infers it after the first scored attempt.
- **The band choices are buttons with `aria-pressed`**, not a radio group with hidden inputs, so the whole row is a 76px tap target.

**Built as `/onboarding`** (`src/pages/onboarding/OnboardingPage.jsx`, state in
`user_profiles`, `PUT /api/user/profile/onboarding`) — outside the app shell, behind
RequireAuth, auto-opened once per page load when the server reports `onboarding.required`,
and reopenable from Settings. Two deviations from the spec above, both to avoid inventing
data:

- **Band options are exact half-bands (5.0, 5.5, 6.0, 6.5, 7.0, 7.5, "Chưa xác định"), not
  the mockup's ranges.** `target_ielts_band` is a single number, so "6.0 – 6.5" would force
  the client to pick a midpoint the user never chose and then show it back on the profile.
- **Step 2 asks ONE hardest skill, not four self-ratings.** `user_profiles.preferred_skill`
  is one string and there is no column for a four-value self-assessment; asking for four and
  keeping one derived value would be collecting data to throw away — and a tie would make the
  derivation wrong. Adding a column for the rating vector is a backend decision, not a client
  one.

---

## Daily learning

### 04 · Home — `/home` `[code-verified]`
- **This is the biggest structural change in v2.** v1 is a 12-column bento of six widgets (`TodayLearningPanel`, `ProgressOverview`, `QuickPracticePanel`, `RecentActivityPanel`, `LeaderboardWidget`, `WeakSkillsWidget`, `StreakHeatmap`, `DailyTasksPanel`, `RecommendedPracticeWidget`, `SmartReminderBanner`) — a dashboard that asks the user to choose. v2 asks one question and answers it.
- **Primary CTA synced from active IELTS Path ([IELTS-PATH-PRD.md](IELTS-PATH-PRD.md)):** The top Lexi hero card pulls the active Track's **"Gợi ý tiếp theo"** step (`Track chip` · `Chặng N/M` · `Miễn phí`/credit chip · step title + duration + XP) with two direct buttons: **Học tiếp ngay** (deep-links straight into the next Strategy Lesson / Drill / Task) and **Xem toàn bộ lộ trình** (`/path`).
- **Anatomy, in order:** (1) Lexi hero synced to the next IELTS Path step (`.journal-paper` dot-grid, interactive tap-to-hop `lexi-hi` greeting, and tilted IELTS Passport Stamp when a stage is completed), (2) four stat tiles, (3) today's plan with progress (unified `lucide-react` icons in WCAG skill-tinted pads `.skill-ic--vocab|listening|writing|speaking`), (4) weak skills (with `lexi-think`), (5) study heatmap (with glowing `badge-lantern` emblem), (6) recommendations (with skill-tinted icon tiles).
- **Below 1024px:** single column, stats collapse to 2x2, the bottom tab bar appears.

### 05 · Daily plan sheet — global `[code-verified]`
- **Layout:** bottom sheet, 28px top radius, max 88vh, drag handle on mobile; centred modal on desktop.
- **Content:** 4 tasks with step number, icon, estimated duration, XP remaining, and a done/CTA state per row. Progress bar in the header.
- **"Để mai làm" is a first-class action**, equal in size to the primary — the easy way out from DESIGN-V2.md §9, at the exact moment a user feels behind.
- **The background behind the sheet is shown dimmed and skeletonised** so the sheet is judged in its real context, not in isolation.

### 06 · Learning path — `/path` (Multi-Path · Hybrid IELTS Path — 2-Panel Icon-First) `[code-verified]`
- **Multi-Path hub (IELTS 2-panel only; Vocabulary tab `06b` unchanged for now).** Slim top bar hosts the Multi-Path switcher (`.pills`) on the left and the collapsible 3-column Track Picker (`IELTS Core 5.5–6.5 ▾`) on the right grouping **Tổng hợp 4 kỹ năng**, **Chuyên sâu kỹ năng**, and **Chặng dài hạn · Marathon** with concise icon/chip rows (no multi-line prose subtitles). Full PRD & data contract in [IELTS-PATH-PRD.md](IELTS-PATH-PRD.md).
- **2-Panel Desktop Split (`≥1024px`, `wide` container, `minmax(0, 1fr) 340px`, icon-first):**
  - **Left Panel (Path — primary work surface):** Horizontal Stage bar at the top (4-column grid when ≤4 stages, smooth horizontal scroll `.istages--long` for 8–10 Marathon stages) → 1-line compact Stage header (title + count chip; locked stages show `≥75% + Checkpoint` chip + back-to-active button, no paragraph explanation) → alternating vertical Path nodes with ultra-compact icon/mono metadata (`3p`, `20p · [coin] 1`, `✓` — credit coin icon appears **only when paid** and is hidden completely when free; buttons never display credit cost) and the **inline Action Card directly beneath the tapped node**.
  - **Right Panel (`340px` sticky aside, `top: 84px`, max 3 compact sibling cards, zero nested cards):**
    1. **Tổng quan & Nhịp học:** Band chip + XP chip, Track name + progress readout (`7/24 · 29%`) + bar, 2 icon-first pacing `.rowbox` tiles (`30p/ngày · ~4 tuần`, `18 ngày · tới kỳ thi`), integrated **Chế độ Nước rút** `.rowbox` toggle (when `daysUntilExam <= 21`, replacing the separate top banner), and 2 quick icon buttons (`Độ sẵn sàng` → `06j`, `Mục tiêu` → `35`).
    2. **Ưu tiên sửa lỗi (conditional):** Compact `.rowbox` items (`Reading · TFNG · 42% · 6p` + icon arrow action) + compact skill-icon weak criteria chips (`[Pen] TR 5.0/6.5`, `[Mic] GRA 4.5/6.5` so two chips sit comfortably side-by-side in 340px).
    3. **1 single contextual slot:** Either Quick Diagnostic (`Đo đầu vào · ~10p · Đo ngay →`) when not taken yet, OR Track-Completed Progression (`Chuyển sang Marathon →`) when 100% done — never stacking multiple banners.
- **Mobile / Tablet (`<1024px`):** The Right Panel collapses behind a **1-line top summary bar** (`5.5→6.5 · 29% · 🚩 18d` + button `Tổng quan & Củng cố` opening the Right Panel sheet), keeping the Stage bar and first lesson node immediately visible above the fold.
- **Flexible within active Stage, gated across Stages & Vocab Bridge:** Every node inside the active Stage is pressable; next Stage unlocks at `≥ 75%` (or `≥ 70%` for Marathon) + Checkpoint; Vocabulary nodes auto-sync `DONE` two-way with `06b`/`06c`.
- **Illustrated Study Journal polish (2026-12):** Dashed Flight Trail connectors between nodes (`.path__seg--flight`, turning teal when completed), interactive `lexi-study-chill` (headphones + iced coffee) beside the current active node, Passport Stamp (`stamp-passport`) on completed stages & Capstone node, `.journal-paper` + matching Lexi Band Rank sticker (`rankBeginner|rankTryhard|rankAdvanced|rankGraduated`) in the Right Panel Track Overview card, `lexi-think` + skill-tinted chips (`chip--writing`, `chip--speaking`) in Priority Fix, and `lexi-reading` in Quick Diagnostic.

### 06g · IELTS Strategy Micro-Lesson — `/path/ielts/lesson/:lessonId` `[code-verified]`
- **Layout:** Take — full-bleed inside `ProviderLayout` (no shell chrome), sticky top progress bar (`0 credit`) + sticky bottom action footer.
- **3-step interactive sequence (2–3 minutes, zero walls of text):** (1) **Quy tắc cốt lõi** (3 numbered `.rowbox` rules) → (2) **Ví dụ & Bẫy thường gặp** (short passage excerpt + statement + side-by-side wrong trap vs right reasoning) → (3) **Kiểm tra hiểu nhanh** (1–2 quick-check items with immediate Verdict bar + Lexi `approve`). Completing awards XP idempotently and links straight to the next Drill node in the Stage.

### 06h · IELTS Quick Diagnostic — `/path/ielts/diagnostic` `[code-verified]`
- **Layout:** Take — full-bleed inside `ProviderLayout` (no shell chrome), `0 credit`.
- **2-tier flow (~10 minutes):** Core **Mini Reading (5 questions)** + **Mini Listening (5 questions)** (instant auto-scoring, zero AI cost), followed by an explicitly optional **Step 3 (Writing / Speaking)** with a first-class **"Bỏ qua & xem kết quả ngay"** CTA so learners in quiet/noisy environments are never blocked.

### 06i · IELTS Diagnostic Result — `/path/ielts/diagnostic/result/:attemptId` `[code-verified]`
- **Layout:** Focus, inside the app shell (`back` → `/path`).
- **Anatomy:** `.journal-paper` Lexi `congrats` hero with honest starting band range derived strictly from completed sections (never fabricated), tilted IELTS Passport Stamp, and Reading/Listening skill-tinted chips (`chip--reading` / `chip--listening`) → **Phân tích theo dạng câu hỏi** (`.rowbox` accuracy bars with strong/priority chips) → **Recommended Track card** (`IELTS Core 5.5 → 6.5`, etc.) with primary **"Bắt đầu Track gợi ý"** CTA and secondary **"Xem các Track khác"**.

### 06j · IELTS Exam Readiness & Progress — `/path/ielts/readiness` `[code-verified]`
- **Layout:** Focus, inside the app shell (`back` → `/path`).
- **Anatomy:**
  1. **Hero card:** `.journal-paper` dot-grid, matching Lexi Band Rank sticker (`lg`), target band chip, conditional exam countdown chip, Track completion headline (`N% hoàn thành Track`), 3 concise chips (`completed / total bài`, `checkpointsPassed / totalCheckpoints`, `dailyGoalMinutes`), and tilted IELTS Passport Stamp (`X / Y tem`).
  2. **Hồ sơ 4 kỹ năng (đo thực tế):** 2×2 `.rowbox` grid (Reading, Listening, Writing, Speaking) with unified `lucide-react` icons inside 4 WCAG skill-tinted pads (`.skill-ic--sm`). Honest measurements only: skills with graded attempts display their real measured band (`Band X.X`) and status chip (`Đạt mục tiêu` / `Gần đạt mục tiêu` / `Cần cải thiện`); skills with no graded attempt display `"Chưa đo"` and `"Chưa có bài chấm"` (never fabricated `0.0`) with a direct link to practise that skill.
  3. **So sánh Trước / Sau theo dạng bài:** `.rowbox` rows comparing initial Diagnostic accuracy (baseline) against live current accuracy per question type with a progress bar and signed delta chip (`+32%`, `-5%`, or `Mới đo`). When no Diagnostic baseline or practice data exists yet, displays a calm honest empty state with a `0 credit` CTA to Quick Diagnostic (`06h`).
  4. **Mốc Capstone & Thi thử trong Track:** `.rowbox` checklist of every Stage Checkpoint, Capstone Assignment, and Full Mock milestone in the active Track with status chip (`Đã đạt` / `Sẵn sàng` / `Khoá`), credit/score meta, and direct CTA.

### 06b · Vocabulary path — `/path?tab=vocabulary` `[new]`
- **Layout:** Focus, inside the app shell. Shares the Multi-Path switcher and alternating 2-sided node style (`.path`, `.path__row` / `.path__row--right`, `.path__node--*`) with `06`. Full data contract in [VOCABULARY-SYSTEM.md](VOCABULARY-SYSTEM.md).
- **Continuous multi-topic stream (no single-topic cut-off):** Compact top bar (Multi-Path pills + `IELTS 5.5–6.5 ▾` collapsible 5-track picker + `Chủ đề` shortcut) → **one continuous vertical alternating node stream** spanning ALL lessons across ALL topics in the active Track (removing the bulky single-topic hero card and dead-end next-topic footer card).
- **Incremental batch loading (5 lessons per batch):** Loads 5 lessons initially and automatically loads +5 more as the learner scrolls down (`IntersectionObserver`), accompanied by a visible `"Đang hiển thị N / M bài · Kéo xuống để tải thêm"` counter and a `"Tải thêm 5 bài"` fallback button until all lessons in the Track are shown.
- **Horizontal topic dividers (`.vfinish`) & dashed Flight Trail:** Lessons within the same topic connect with the Study Journal dashed vertical trail (`.flight-trail` / `.flight-trail--done`, matching `06`), with interactive Lexi `studyChill` beside the current lesson. At the start of each topic (and between one topic's Checkpoint and the next topic's Lesson 1), a clean 2px horizontal line (`var(--border-strong)`) spans across the column with the clickable topic tag (`Environment · B2` → `08c`) sitting right beside it.
- **Tactile node interaction (no text walls):** Tapping any node (Done / Current / Locked / Checkpoint) opens/swaps the inline **Action Popover Card** right under that node to show only its title, 1-line meta (`Environment · 6 từ · 4 phút · +25 XP`), and direct action (`Bắt đầu học`, `Ôn lại bài này`, or 1-line lock reason + jump to current lesson / `08c`).
- **Strict sequential progression, no skipping inside a track.** Completing Lesson `N` unlocks Lesson `N+1`; passing the Topic Checkpoint (≥80%, unlimited free retries) unlocks the next Topic. Locked nodes stay focusable and tappable so the reason is explained without cluttering the canvas.
- **Multi-track switching is lossless.** Each Track stores progress independently; one Track is marked active for Home/Daily Plan; shared words across tracks automatically sync mastery via `canonical_word_id`.
- **Placement Test entry (`06e` / `06f`):** When the learner has never completed a placement test, a compact 1-row banner sits above the lesson chain (*"Chưa rõ bắt đầu từ lộ trình nào? Đo nhanh trình độ từ vựng A2–C1 · 16 câu · miễn phí 0 credit"*) with a direct CTA into `06e`. The Track picker popover also carries a quiet **"Kiểm tra lại trình độ từ vựng"** link at the bottom so learners can reassess anytime.

### 06c · Vocabulary lesson (micro-loop) — `/vocabulary/lessons/:lessonId` `[new]`
- **Layout:** Take — full-bleed inside `ProviderLayout` (no sidebar, no tab bar, no floating Lexi FAB). Sticky top progress bar + sticky bottom action footer.
- **Micro-loop structure (5–8 words split into groups of 3–4):**
  1. **Word Card Intro:** 1 word per screen with part of speech, CEFR chip, IPA, normal + slow (0.75x) audio, Vietnamese meaning, highlighted example sentence + translation, 2–3 collocations (`.rowbox`, zero nested cards), and an optional **"Hỏi AI giải thích sâu"** button that opens a **right-side slide-over popup drawer** (`width: min(440px, 100vw)`, full-width on `<640px`) directly over the lesson instead of navigating away to `/vocabulary/check`. Inside the drawer, the credit cost (`−1 credit` + current balance) is stated upfront before starting the live streaming explanation, and closing the drawer returns to the exact lesson step with zero lost progress.
  2. **Interactive Drills (1 question per screen):** MCQ (En↔Vi), Context Cloze, Audio Recognition / Spelling, plus Phase B drills: **Ghép Collocation (`COLLOCATION_MATCH`)** (2-column pairing), **Sắp xếp câu (`SENTENCE_ORDER`)** (tappable word tray + bank), and **Word Family (`WORD_FAMILY`)** (choosing the right part-of-speech form in context). Every check renders the shared **Verdict bar** (colour + glyph + explanation + 32px Lexi) and stays until the learner advances.
  3. **Retry queue & audio fallback:** Missed items automatically re-enter at the end of the lesson so the learner finishes with recall verified. Audio drills include a first-class **"Tạm bỏ qua bài nghe"** action that swaps in an equivalent reading/cloze item without blocking progress.
- **Zero credit for core learning:** Lessons, Checkpoints, and Quick Practice cost `0 credit`.

### 06d · Vocabulary lesson result — `/vocabulary/lessons/:lessonId/result` `[new]`
- **Layout:** Focus, inside the app shell (exits are navigation once the lesson ends).
- **Anatomy:** Lexi `celebrate` hero with unlocked-next-lesson chip and XP → 4 stat tiles (words learned, accuracy, duration, XP) → **"Đã đồng bộ vào Sổ tay & Lịch ôn SRS"** list (`.rowbox` rows showing each word's real initial SRS schedule: `level 1 / 1 ngày` for clean recalls, `level 0 / 4 giờ` for missed words, or preserved higher level if the word already existed in the notebook) → primary CTA to the next lesson + secondary links to `06b` and `12`.

### 06e · Vocabulary placement test — `/vocabulary/placement` `[new]`
- **Layout:** Take — full-bleed inside `ProviderLayout` (no shell chrome). Sticky progress bar (`5 / 16`) + sticky bottom footer (`Câu trước` / `Câu tiếp theo` / `Nộp bài`).
- **Structure:** 16 questions drawn from `vocab_words` (**4 CEFR tiers A2/B1/B2/C1 × 4 questions**, alternating `MEANING_MCQ` and `CLOZE_MCQ`), `0 credit`, zero AI calls, keyboard shortcuts `1–4`, no mid-test verdict so measurement stays objective.

### 06f · Vocabulary placement result — `/vocabulary/placement/result/:attemptId` `[new]`
- **Layout:** Focus, inside the app shell.
- **Anatomy:** Lexi `celebrate` hero with estimated CEFR badge (`A2`–`C1`), total accuracy & duration → 4-tier CEFR breakdown card (`A2`/`B1`/`B2`/`C1` proportion bars + pass/reach chips) → Recommended Track card (`IELTS 5.5–6.5`, etc.) with primary **"Bắt đầu lộ trình gợi ý"** (activates the recommended Track from lesson 1 without skipping lessons) and ghost **"Làm lại"**.

---

## Vocabulary

### 07 · Dictionary lookup + AI explain — `/vocabulary/check` `[code-verified]`
- **Layout:** Focus.
- **Anatomy:** word input with a TTS button → optional context textarea → cost-labelled explain button → streaming answer card → recent words.
- **The cost is on the button** ("Giải thích · −1 credit") before it is pressed, never after. This is the `PRODUCT.md` commitment about being truthful on the free/paid boundary, applied at the point of decision.
- **The streaming state is designed:** the answer renders progressively with two skeleton lines at the bottom. There is no bare spinner.
- **The answer explains the user's own sentence** ("Vì sao hợp với câu của bạn") rather than printing a dictionary definition, and it shows common confusions with a wrong/near-synonym split.

**TWO CHROMES, ONE SCREEN — `mockup/07-vocabulary-check.html` and `mockup/07b-vocabulary-check-guest.html`.**
This is the one screen in the product that a visitor and a learner reach by the same URL, and they
must not see the same page furniture:

| | Frame | Who | Why |
|---|---|---|---|
| **07** | inside the shell (rail + header + tab bar) | signed-in | A learner needs the way back into the product |
| **07b** | full-bleed, slim bar (brand + "Đăng nhập") | no session | The no-account trial the landing page and the login card both promise ("Học thử không cần tài khoản") — rail, tab bar and bell belong to an account the visitor does not have |

**The rail's "Từ vựng" tab does NOT land here.** It lands on **08** (`/vocabulary`, the vocabulary
test list) — see "The rail's section tabs" below. This screen is the section's own item, **"Tra từ &
hỏi AI"**, and it is still the "Từ vựng" section for highlight purposes (the tab stays current on 07).

The split is decided from the session by `src/app/VocabularyCheckLayout.jsx`, not by two pages, so
the screen itself is identical in both frames. The guest frame is also the one that states the
caveat in words ("Học thử không cần tài khoản… tiến độ không được lưu"), because a chrome-free
surface with no explanation reads as a broken page.

**07b is deliberately a smaller page than 07.** A visitor has no recent lookups and no saved words,
so the "Gần đây" strip has nothing truthful to render; drawing it would be a mockup of data the
viewer cannot have.

**This was a real defect, found in review:** the guest chrome was applied to everyone, so a
signed-in learner saw the visitor's bar — including a "Đăng nhập" button — with no sidebar and no
way back into the app. The fix is the split above.


### 08 · Vocabulary hub — `/vocabulary?tab=topics|review|test` `[code-verified]`
- **Layout:** Shell hub with **3 top pill tabs** on the left (**Theo chủ đề** `?tab=topics` default — embeds `08b`, **Ôn tập** `?tab=review` — embeds `15` review setup, and **Kiểm tra** `?tab=test` — unified assessment list combining Vocabulary MCQ Tests and AI Reading Passages) and the **Lộ trình Từ vựng** (`/path?tab=vocabulary`) quick-jump button on the right of the tab bar. Legacy routes `/vocabulary/topics`, `/review`, and `/vocabulary?tab=reading` redirect cleanly to `/vocabulary?tab=topics`, `/vocabulary?tab=review`, and `/vocabulary?tab=test&type=reading`.
- **Sidebar:** Promoted to primary navigation as **Từ vựng** (`/vocabulary`); individual secondary entries (`Chủ đề từ vựng`, `Ôn tập từ vựng`, `Luyện Writing`, `Luyện Speaking`, `Thông báo`, `Cài đặt`) are removed from the rail.
- **Kiểm tra tab (`08-vocabulary-list.html` — gộp Trắc nghiệm & Đọc hiểu, đồng bộ 2 chiều):**
  - **Unified Generator Card:** Top row pairs Lexi + title on the left with a 2-option segmented switch (**Trắc nghiệm** default | **Đọc hiểu**) on the right. Switching `Trắc nghiệm` / `Đọc hiểu` on the generator bar automatically switches the list filter below (and vice versa) — no `"Tất cả"` filter and no `"AI"` suffix in visible labels. The inline filter-and-action row adapts per mode — question count (`5 câu | 10 câu | 20 câu`) + right-aligned **"Tạo bài test"** for `Trắc nghiệm`; source (`Từ vừa học gần đây | Theo chủ đề (+ <Select>) | Từ hay quên`) + length (`Ngắn · ~150 từ | Vừa · ~250 từ`) + right-aligned **"Tạo bài đọc"** for `Đọc hiểu`. The generate button shows an inline coin icon + cost ONLY when paid (omitting any credit badge or `"Bạn còn X credit"` text when free). Both modes enqueue asynchronously (`HTTP 202`, `status: PENDING`), keep the learner on the list, show a queued notice, and update live via STOMP push (`VOCABULARY_TEST_READY` / `VOCABULARY_READING_READY`) + bounded 3-second polling fallback.
  - **Synced Saved List (`Bài kiểm tra của bạn`):** Header pairs title on the left with the synced 2-option filter (`Trắc nghiệm` default | `Đọc hiểu`) on the right. Each mode renders its own 3-column grid using the unified card anatomy (omitting failed generations and redundant "Sẵn sàng" chips; fixed 2-line title, `.rowbox` icon metrics + compact `%` tag, full-width primary CTA into `/vocabulary/test` or `/vocabulary/reading/:readingId`; `Đang tạo` cards use ghost `Làm mới`).

### 08b · Vocabulary topics — `/vocabulary/topics` `[new]`
- **Layout:** List, inside the app shell. The open-access counterpart to the strict sequential path (`06b`).
- **Anatomy:** Search input + Track dropdown (`<select>`: `Tất cả Track` / `Nền tảng A2–B1` / `IELTS 5.5–6.5` / `IELTS 7.0+`) right beside the search input + CEFR segmented filter (`A2`/`B1`/`B2`/`C1`) + status filter → responsive 3-column grid of Topic cards.
- **Unified card anatomy (shared with Vocabulary Test & IELTS):** CEFR chip + active status chip (`Đang học` / `Đã xong`, omitting redundant `Chưa học`) and Track label on top → 1-line title + 2-line fixed-height subtitle (`line-clamp-2`, `min-h-[2.7em]`) → inset `.rowbox` metric strip with icons for learned/total words (`BookOpen`), lesson count (`Layers`), and compact `%` mastery tag on the right when started (no progress bar) → full-width primary CTA into `08c`. Every topic is inspectable and reviewable regardless of current path position.

### 08c · Vocabulary topic detail — `/vocabulary/topics/:topicSlug` `[new]`
- **Layout:** Focus, inside the app shell, back link to `08b`. Uses the same compact header rhythm as `06b`.
- **Anatomy:** Compact Topic hero card (`pad-l`, CEFR + Track chips, title, inline `18/32 từ` progress bar with 1-line mastery breakdown `6 thuộc · 12 đang nhớ · 14 mới`) → **3 concise actions** (`Ôn nhanh · 10 câu`, `Flashcard SRS (12)`, `Tạo bài Test`) + 1 calm micro line stating free `0 credit` review and that it does not bypass sequential path locks → compact **2-column word grid** (`grid-cols-1 sm:grid-cols-2`, `.rowbox` cells with word + IPA + mastery chip on the top row and 2-line meaning + audio & save icon buttons on the bottom row; no nested cards, no horizontal-scroll table).

### 08e · Vocabulary AI reading detail — `/vocabulary/reading/:readingId` `[new]`
- **Layout:** Focused Take/Split mode **outside the app shell** (no sidebar, no bottom tab bar, no floating Lexi; sticky top take bar with exit, title, CEFR/source meta, and progress chip + sticky bottom submit/retry footer; Desktop 2 columns `1.2fr 0.8fr`, Mobile 2-tab switch `Bài đọc` / `Câu hỏi`).
- **Anatomy:** Sticky left passage pane on desktop (`68ch` measure, plain text with any inline Markdown emphasis stripped) highlights every target vocabulary word as a tappable button that opens an inline word detail strip showing IPA, Vietnamese meaning, and TTS pronunciation (`/api/tts/synthesize-vocabulary`); right pane displays 3–4 comprehension questions with server-graded score and Vietnamese explanations.

### 09 · Vocabulary test taking — `/vocabulary/take/:attemptId` `[code-verified]`
- **Layout:** Take. **One question per screen**, which is the change from v1's batched form.
- **Why one at a time:** the product promise is feedback you can feel. Per-question feedback at the moment of answering is only possible if the question owns the screen.
- **Verdict bar** shows up to three signals at once: colour (`--correct` / `--wrong`), a glyph (check / cross), and the explanation text — never colour alone (SC 1.4.1).
- **Lexi appears in the verdict at 32px** (`happy` / `sad`) so the mascot carries the emotional beat without occupying the question.
- **Sticky bottom action bar** with a 56px primary button, safe-area aware. "Câu trước" is hidden under 480px where it would push the primary button off-centre.

### 10 · Vocabulary test result — `/vocabulary/result/:attemptId` `[code-verified]`
- **Layout:** Focus with a two-column body at ≥1024px.
- **Hero:** score as a `mono` display numeral, percent band, delta versus last attempt, XP, streak chip, Lexi `celebrate` at 120px.
- **Actionable section is the point of the screen:** "Từ cần ôn lại" lists each wrong word with the correct meaning *and* what the user actually chose, plus a "Lưu" button per word and one primary "Ôn 2 từ này ngay" that leads into SRS. A result screen that only reports a number is a dead end.
- **The 10-question breakdown** is a compact list with per-question correct/wrong glyphs.

### 11 · Vocabulary test history — `/vocabulary/history` `[code-verified]`
- **Layout:** List with four stat tiles above.
- **The table does not scroll horizontally on mobile** — this is the direct fix for v1's 11 `<Table scroll={{x}}>` instances. Above 768px it is a real table; below, each row becomes a card with the same fields. Both are rendered in the mockup so the collapse is reviewable, not described.
- Pagination is a "Tải thêm" button rather than a pager, because a pager on a phone is a precision tap target.

### 12 · Vocabulary notebook — `/dictionary` `[code-verified]`
- **Layout:** List + detail aside at ≥1024px; the aside becomes a separate full screen below.
- **Anatomy:** 4 stat tiles → debounced search (matches English word, Vietnamese meaning, and note) + memory filter paired with **source dropdown (`<select>`: `Mọi nguồn` · `Từ lộ trình` · `Tự tra cứu`)** on the right → **2-column word grid** (`grid-cols-1 sm:grid-cols-2`, `.rowbox` cells with mastery ring, word, IPA, meaning, compact CEFR/source tags, and compact icon-only favorite & delete buttons) → sticky detail panel with a **speaker pronunciation button** next to the word.
- **Zero duplication on curriculum sync:** Words learned from `06c` upsert into `/dictionary` by `(user_id, normalized_word)` — keeping any existing higher `proficiencyLevel` and personal notes intact.
- **The mastery ring** is an SVG `stroke-dasharray` arc with the percentage in `mono` at the centre, tinted by memory tier (`--wrong` under 50, `--amber` 50–75, `--teal` above). A ring is used instead of a bar because the value is a per-item state, not progress through a sequence.
- **Memory is the organising idea, not alphabetisation:** the "Hay quên" filter and the tier colour are the primary sort affordances.

### 13 · Flashcard SRS review — `/dictionary/review` `[code-verified]`
- **This is NOT step 2 of the review flow in §15.** The two are different features that both say "review": this one shows a card, the learner rates their own recall 0/2/4/5, and the rating moves that word's `nextReviewAt`. §15's step 2 asks for a typed answer, grades it against the word's accepted meanings, and explicitly does **not** touch the schedule. This frame is unchanged by the §15 rebuild.
- **Layout:** Take, single card.
- **Anatomy:** card with tag + TTS → word as the prompt → the user's own example sentence with the target word marked → "Hiện nghĩa" → revealed meaning and note → **four recall buttons**.
- **The four recall buttons are the design:** Quên / Khó / Được / Dễ, each at least 56px tall, each showing the resulting interval (`<1 ngày`, `2 ngày`, `5 ngày`, `12 ngày`), and each distinguished by border colour *and* a text label. Showing the consequence of each choice is what makes spaced repetition legible to a user who has never heard the term.
- Below 480px the four buttons become a 2x2 grid so none is narrower than a comfortable thumb target.

### 14 · Ability evaluation — `/evaluation` `[code-verified]`
- **Layout:** Focus with a `.journal-paper` hero (matching Lexi Band Rank sticker) and a 4-tile skill grid using unified `lucide-react` icons inside 4 WCAG skill-tinted pads (`.skill-ic--sm`).
- **The honesty requirement is structural, not copy:** the estimated band is labelled "Band ước tính từ dữ liệu luyện tập", followed by an explicit line that it is not an official test result and that ±0.5 is normal. `PRODUCT.md` forbids band-improvement claims, so the trend chip reports a measured delta ("+0.5 trong 30 ngày") and never a promise.
- Two columns split strengths from weaknesses by question type, and the weakness column ends in "Đưa vào lộ trình" — the bridge from diagnosis to the path.

### 15 · Review setup — `/review` `[code-verified]`
- **Frames:** `15-review.html` (step 1), `15b-review-practice.html` (step 2), `15c-review-result.html` (step 3).
  All three are held to their decisions by `python _design/mockup/_src/check_review_frames.py`.
- **Layout:** Focus. A Lexi summary card, then four control groups. **No stepper and no back button.**
  `/review` is an ENTRY point — the rail opens it, and so does the phone's tab bar — so a back button
  there has nowhere honest to go: the first build pointed it at `/evaluation`, a hub the learner had
  never visited, which read as "back" and landed somewhere else. The "1 of 3" strip spent the top of
  the screen asking for attention before anything had been chosen, and the start button already names
  the session it will open; the stepping is worth showing *during* the flow, which is why `15c` keeps
  its own stepper. Both removals are pinned by `check_review_frames.py`.
- **Changing the window never blanks the screen.** Every preset refetches the counts, and the refetch
  used to swap the whole body for a skeleton: the scrollport became shorter than the current scroll
  offset, the browser clamped it, and the page snapped to the top the moment a preset was tapped. The
  previous numbers now stay mounted and the region is marked `aria-busy` instead.
- **This screen is the rail's "Từ vựng" section's second destination**, beside `08` (`/vocabulary`): the section is where you test words and where you review them. Its rail label and its page title are the same string (`nav.review`), so the two cannot drift.
- **The screen's job is to remove the two reasons people skip review:** not knowing what will be reviewed, and not knowing how long it takes. The headline states both ("Bạn có 26 từ để ôn. Ôn hết sẽ mất khoảng 5 phút.") and the primary button repeats them.
- **The four groups are the endpoints' own parameters, not a design invention.** `GET /records/review-words` accepts `rangeMode` ∈ {all, range, week, month}, `group` ∈ {unreviewed, wrong, all}, `direction` and `limit`; `GET /records/review-counts` answers all three group counts for the chosen window. So the controls are: a time window (6 presets + custom dates), a word group carrying its OWN count, a direction, and a count.
- **There are exactly TWO directions.** The server keeps one `direction` string verbatim and has no per-word direction, so the earlier "Trộn" (Mixed) option was a label that could not be honoured. It is gone.
- **The count is ONE control, a slider whose maximum is the selected group's own count.** A slider AND quick-pick chips are two controls claiming one number and both render as selected; and asking for 50 words when 8 are due is a promise the screen cannot keep. The maximum IS "how many have I got".
- **The start button refuses a half-set window.** A custom `from` with no `to` reaches the server as "the last 7 days", which is not the window on screen, so the button stays disabled instead of sending it.
- Face, not chrome: the direction is a stored device preference, and the screen says a session here does **not** move the review schedule — `13` is the mode that reschedules.

### 15b · Review practice — `/review/session` `[code-verified]`
- **Layout:** Take — full-bleed, no rail, action in a sticky footer. One question per screen.
- **The learner TYPES the answer.** v1 graded typed answers; v2 had replaced this step with `13`'s self-rating, which is a different feature. This frame restores the typed-answer session.
- Both directions are supported: `Anh → Việt` prompts with the English word and asks for the meaning, `Việt → Anh` prompts with the meaning and asks for the word. A speaker button reads the English word aloud in the first.
- **The verdict stays on screen until the learner moves on.** Auto-advancing on a correct answer would skip the example sentence — the part that turns a correct guess into knowledge — and on a wrong answer it would skip the correction, which is the only reason to show a wrong answer at all.
- The verdict carries a glyph, a colour AND words ("Trả lời chính xác" / "Chưa đúng hoàn toàn"), so it survives grayscale and colour blindness. On a miss it shows the correct answer, any accepted alternatives, the explanation and the examples — all inset rows, never nested cards.
- **"Giải thích rõ hơn" is MARKDOWN, not a string.** The field is model-written and uses bold, italic and lists to separate the rule from the collocations it applies to; rendered as plain text, the asterisks and dashes appeared on screen. It goes through the shared `Markdown` renderer — markdown only, no `rehype-raw`, because the source is untrusted model output.
- **The frame draws ONE verdict, so the MISSING one is specified here.** A frame is a picture of a moment and a session has more than one. Answering wrong renders the same card with exactly these differences:
  - glyph and border take `--wrong` instead of `--correct`;
  - title "Chưa đúng hoàn toàn" (not "Trả lời chính xác");
  - body "Không sao cả. Xem lại đáp án đúng một lần nữa sẽ giúp bạn nhớ lâu hơn.";
  - the answer row's label is "Từ tiếng Anh đúng" and the row shows the English word when the direction is `Việt → Anh`, so it always names the half the learner did **not** supply;
  - "Các nghĩa khác có thể chấp nhận" appears whenever the word HAS alternatives — **on a correct answer too**, which is why the frame draws those chips in its correct state. Hiding them on a hit withholds the one thing that turns a lucky match into a known word;
  - the explanation and the examples render exactly as they do in the frame.
  The alternative rows stay absent when the word has none, in either direction.
- **The frame may not promise data the API cannot return.** It used to draw a topic chip ("Environment") and an IPA line (`/ˈmɪtɪɡeɪt/`). `ReviewWordDto` carries `englishWord`, `normalizedWord`, `correctMeaning`, `alternatives`, `acceptedMeaningsVi`, `meaningExplanation` and `exampleSentences` — there is no topic, deck or part-of-speech field, and no IPA. Both were removed, and `check_review_frames.py` keeps them out.

### 15c · Review result — `/review/result` `[code-verified]`
- **Layout:** Focus, step 3 of 3. **Inside the app shell**, unlike 15b: the session is over and its exits are navigation rather than a decision to make under time.
- A verdict at v1's four thresholds (≥90 Xuất sắc, ≥70 Rất tốt, ≥50 Đang tiến bộ, else Cần ôn thêm) with the count, the direction and the duration, then four tiles (Tổng / Đúng / Sai / Độ chính xác).
- **"so với phiên trước" is a real comparison**, read from `GET /reviews/last` BEFORE this session is stored — that endpoint answers with the *second* latest row, so reading it afterwards would compare against the wrong one.
- The per-word detail is a table on a wide screen and a list on a phone: five columns at 390px scroll sideways and hide the column that matters, which is the answer.
- Three exits: "Ôn lại N từ khó" (the misses, by name, via the endpoint's `words` filter), "Ôn lại" (back to step 1) and "Sổ tay từ vựng" (`12`).
- **The verdict glyph is an EMOJI at `t-display-xl`, not a line icon.** The frame heads the result with 🌟 and puts the verdict in a separate `h2` under it, with the sentence about the session under that — three sizes on one line of sight, so the reader gets "how did it go" before "17 on 20 before 5 minutes 12 seconds". Only the "Rất tốt" case is drawn, so the other three take a glyph from the same family and this list IS the design: `excellent → 🌟`, `good → ✨`, `improving → 📈`, `needsReview → 📚`. The glyph carries `aria-hidden`, because the `h2` under it already says the verdict in words and a screen reader announcing a star is noise.
- **The first-session state, specified here because the frame draws a learner who has been here before.** With no previous session there is nothing to compare against, so the accuracy card keeps its title and drops the comparison **sentence**: it does not print "0% so với phiên trước", which reads as a collapse rather than as a first attempt. The chip is replaced by "Phiên đầu tiên — chưa có gì để so sánh.", and the accuracy bar still renders, because a first number is worth as much as a delta.
- The accuracy card is a `between` row — title plus the "So với phiên trước" caption on the left, the delta as a `chip--correct` with an arrow on the right — over a bar at the accuracy percentage. The delta is a chip, not a sentence: a signed number is a token to be scanned, not read.

**One flow, three routes, and the split was v1's too:** v1 had all three phases in ONE route (`pages/Review.jsx`, phases `config · practice · result`, namespace `vocabularyReview.*`); v2 splits them across `/review`, `/review/session` and `/review/result` so each step has a URL, a reload and a shareable state. `13` (`/dictionary/review`) remains the separate flashcard/SRS mode, and it is still the only one that reschedules a word.


---

## IELTS

### 16 · IELTS — `/ielts?skill=LISTENING|READING|WRITING|SPEAKING` `[code-verified]`
- **Layout:** List/hub inside the app shell. Primary rail label is **IELTS** (renamed from "Luyện tập"). Four skill pills across the top — **Listening** (`?skill=LISTENING`, default), **Reading** (`?skill=READING`), **Writing** (`?skill=WRITING`), **Speaking** (`?skill=SPEAKING`) — with the old "Tất cả" tab removed. Listening and Reading render the IELTS test library filtered by skill; Writing and Speaking render the Writing task list (`21`) and Speaking topic list (`24`) directly inside the IELTS hub. Legacy routes `/writing` and `/speaking` redirect to `/ielts?skill=WRITING` and `/ielts?skill=SPEAKING`.
- **Unified card anatomy (shared with Vocabulary Test & Writing):** Skill + difficulty chips on top (with `Band` badge on the right when attempted), a 2-line fixed-height title (`line-clamp-2`, `min-h-[2.75em]`), an inset `.rowbox` metric strip with icons for question count (`ListChecks`), duration (`Clock`), and a compact `%` best-accuracy tag on the right inside the same strip when measured (no progress bar), and bottom actions pinned to the card foot: untouched cards render full-width primary "Bắt đầu" (with `ArrowRight`), while attempted cards render primary "Làm lại" (with `RotateCcw`) on the left paired with ghost "Xem kết quả" (`/ielts/result?attemptId=...`) on the right when an `attemptId` exists.
- **The accuracy tag reflects the BEST attempt ("Cao nhất N%"), not the latest.** `POST /ielts/tests/highest-scores` returns the **best** attempt per test — `IeltsTestServiceImpl` groups by test and keeps the higher band, a tie going to the more recent attempt. Both the band badge and the compact `%` tag come from that one attempt (`aria-label`/`title` uses `ielts.bestAccuracy`).
- **"Bắt đầu" opens the DETAIL screen, not the exam.** Every card links to `17`, where the attempt mode (full test vs one section), the scope, the credit cost and the exam condition are decided. Starting a timed paper from a browse surface would skip that decision and spend a credit before the learner has seen what they are buying.
- **One ceiling, deliberate:** the endpoint counts `COMPLETED` + `ATTEMPT_MODE.FULL` attempts only, so a learner who practised a single reading passage still sees an untouched card. A band derived from one passage would be meaningless, so this is correct — but it is a limit of the card, not of the word "attempted".
- The library sends **two** requests, and they live in ONE resource so the cards are never painted in a state that has to be corrected: as two resources the list would render while the scores were in flight, and a returning learner would watch "Bắt đầu" turn into "Làm lại" under the thumb about to press it. A failed scores request is swallowed — the library is already loaded and must not disappear because a badge failed — at the cost of every card falling back to "Bắt đầu"; both buttons lead to the same detail screen, which states the true state.

> **GAP — mockup has this, the code does not (recorded 2026-10, screen 16).** The frame's chip row
> opens with the **type** ("Full" / "Section") and the card's meta line is the **skills it covers**
> plus the total time ("Listening + Reading · 80 phút"), which is exactly what the bullets above
> describe. The code renders a **skill** chip and a **difficulty** chip instead, and its meta is
> "N câu · M phút". `GET /ielts/tests` returns one `skill` and no `type`, no `skills` array and no
> per-section durations, so the frame's line cannot be produced from that response as it stands —
> this is a backend gap before it is a front-end one, and the fix needs the list DTO to carry the
> attempt type, not a reworded card. `ielts.fullTest` and `ielts.section` already exist and have no
> call site. The pills also differ: the frame marks "Tất cả" as `aria-current="page"` and wraps the
> group in `role="tablist"`, while the code marks only the two filtering pills current.

### 17 · Test detail — `/ielts/test/:testId` `[code-verified]`
- **Layout:** Focus.
- **Anatomy:** hero with title and cost → per-section breakdown with item counts and durations → transcript-policy notice → primary CTA.
- **Two trust details are preserved from v1's behaviour:** the credit cost with the user's balance is visible before starting, and the Listening transcript policy is stated up front ("chỉ hiện sau khi nộp bài, để giữ trải nghiệm giống thi thật") — in v1 that rule exists in the code but is not surfaced until after submission.

> **GAP — mockup has this, the code does not (recorded 2026-10, screen 17).**
> - **The cost lives in the hero** as a labelled block — `t-micro` "Chi phí", a coin chip reading
>   "1 credit", and "Bạn còn 240 credit" under it. The code moves the cost into a separate card
>   *below* the transcript notice, labels it "Bắt đầu làm bài · -1 credit" (a negative number and a
>   repeated CTA verb), and prints the balance as "Còn 240 credit". `creditPolicy.js` formats the
>   amount with a leading `-`, so the minus reaches the screen.
> - **The hero body line** is the structural summary "4 phần Listening · 3 passage Reading · 40 + 40
>   câu". The code has no hero body (the invented prose that used to sit there was removed).
> - **Each section row ends with its duration** in mono ("10 phút") and its meta carries the task
>   format ("10 câu · hội thoại đời thường", "13 câu · Matching Headings"). The code renders the
>   count only; the paper response does not carry a per-section duration, so this needs the detail
>   DTO before it needs markup.
> - **A "Để sau" ghost button beside the CTA** (frame 17's CTA row is `grow` primary + ghost large).
>   The code renders the primary alone. `common.later` = "Để sau" exists and is unused here.
> - **Extra UI the frame does not have:** a Lexi `explain` in the hero, the three-tile `Stat` grid,
>   a numbered square badge at the head of each section row (the frame uses a skill icon), a "Ví
>   credit" ghost link, and a footer row of "Lịch sử" / "Thử lại". Recorded rather than removed
>   because removal is a layout change and needs its own decision.

### 18 · Test taking — `/ielts/take/:attemptId` `[code-verified]`
- **Layout:** Split — and this is the screen where v2 changes the most.
- **Desktop (≥1024px):** passage pane (left, `68ch` measure, `--surface`) and questions pane (right) scroll independently, both always visible. Sticky top bar with the timer.
- **Mobile (<1024px):** a **two-tab switch between "Bài đọc" and "Câu hỏi (3/13)"**. This is a deliberate fix. v1 stacks the passage above the questions with `min-height: 40vh` on the passage, so in the one module where a reader must see the passage and the question together, they never are. Tabs make that a single tap instead of a scroll of unknown length, and the tab label carries the answered count so progress is never hidden.
- **Question navigator** is a 40x40 grid, pinned to the bottom of the questions pane on mobile, with three visible states: current (teal fill), answered (correct-soft), idle. It is the one place a dense grid is right.
- **Timer turns `--wrong` under five minutes** and is `aria-live="off"` — a timer that announces every second is hostile to a screen-reader user.
- The passage highlight (`<mark>`) uses the amber token at 46% so highlighted text keeps its own contrast.

> **GAP — mockup has this, the code does not (recorded 2026-10, screen 18).**
> - **The passage header meta** — a `t-micro muted` line "Reading Passage 1 · khoảng 900 từ" under the
>   passage `h2`. The code renders the title only.
> - **The question-range header** — a `t-label` "Questions 1–5" plus a `t-micro muted` task hint
>   ("Chọn tiêu đề đúng cho mỗi đoạn"). The code renders no range label and no task hint; its header
>   subtitle is `ielts.questionProgress` → "Đã trả lời N / M", which no frame draws.
> - **The legend label is the paragraph, not the question number** — frame renders `[1] Đoạn A`. The
>   code renders `[1] Câu 1 / 13`, so the paragraph label has no counterpart.
> - **One comment contradicts its own code.** `IeltsTakePage.jsx` says the timer "counts UP from the
>   session start" and "must not invent a countdown the server does not enforce", but the expression
>   beneath it is `limit > 0 ? Math.max(0, limit - elapsed) : elapsed` — a countdown whenever
>   `estimatedMinutes` is set, which is what the frame draws. The behaviour is right and the comment
>   is wrong; the comment is the thing to fix.
> - **Extra UI the frame does not have:** a typed-answer `<input>` for questions with no options, a
>   "Câu trước / Câu sau" button bar, a `<audio controls>` element in the passage pane, and the
>   `AsyncBoundary` empty state for a paper with no questions. The audio element is load-bearing
>   (Listening needs it), so it is a frame gap rather than a code defect.

### 19 · Test result — `/ielts/result/:attemptId` `[code-verified]`
- **Layout:** Focus with a two-column review body.
- **Hero:** `.journal-paper` dot-grid, overall band in `mono`, delta chip, per-skill bands (unified `lucide-react` icons in skill-tinted `.skill-ic--listening|reading` pads), time spent, XP, Lexi `congrats`, and tilted IELTS Passport Stamp (`stamp-passport`).
- **Lexi's diagnosis** uses `lexi-think` when rendering feedback.
- **Answer review** lists wrong answers with the correct answer *and* the user's choice, plus two per-question actions ("Đọc lại đoạn B", "Hỏi Lexi"). The question number badge reuses the take-screen token so the two screens are visibly the same object.
- **Lexi's diagnosis is specific** ("Bạn mất nhiều thời gian ở đoạn A và chọn tiêu đề theo từ khoá trùng lặp") and ends in a practice action.
- **Transcript is locked until submission** and this screen is where it unlocks, matching the policy stated on the detail screen.
- The band is labelled as an estimate here too.

> **GAP — mockup has this, the code does not (recorded 2026-10, screen 19).** Frame 19 is the
> richest frame in the set and the code renders a working but thinner screen. Nothing here is a
> mockup defect; it is unimplemented work, listed so a later pass does not have to re-derive it.
> Each line names the frame element and what the code has instead.
>
> - **Two-column review body** (`result-cols2`, `1.2fr .8fr` at ≥1024px). Code renders one
>   full-width column for every section, so the transcript card sits at the bottom instead of beside
>   the review.
> - **Per-skill band cards** — skill label, band value, `/ 9.0`, a proportion bar, and "Đúng 33/40
>   câu". Code has none; `SCREENS-V2.md`'s own "per-skill bands" bullet is unmet.
> - **Delta chip in the hero** — "+0.5 so với lần trước". Code renders an accuracy chip
>   ("Đúng 82%") in that slot, which measures a different thing (today's paper) from the frame's
>   (progress since the last attempt).
> - **`XP nhận được` stat.** Code renders four tiles: correct, wrong, minutes, and the raw `skill`
>   enum — the last of which is a backend value printed where a designed tile belongs. The key
>   `ielts.xpEarned` exists and has no call site.
> - **The segmented filter "Sai (7)" / "Tất cả (40)"** above the review list. Code renders a
>   non-interactive `7 câu sai` chip and can only ever show wrong answers.
> - **Two per-question actions, "Đọc lại đoạn B" and "Hỏi Lexi"** (a written requirement of this
>   section, not a nice-to-have). Code renders neither.
> - **The "Lexi nhận xét" card** with a specific diagnosis and the "Luyện dạng này" action. Code
>   labels the mascot (`ielts.lexiResult`) but renders no diagnosis card.
> - **The transcript card unlocks here** — frame 19 reads "Đã mở khoá vì bạn đã nộp bài" and lists
>   timestamped lines with "Xem toàn bộ transcript". Code renders `ielts.transcriptLocked`, which
>   says the transcript *appears only after you submit* — on the screen reached *by* submitting.
>   This one is not merely missing: it is a false statement on screen, and it should be fixed before
>   the rest of this list.
> - **Header meta** — `h1` "Kết quả · Cambridge 19 Test 1" and "Nộp lúc 15:04 · 76 phút". The code
>   renders no page title and no submission time.
> - **"Chia sẻ"** ghost button. Absent.

### 20 · IELTS history — `/ielts/history` `[code-verified]`
- **Layout:** List. A CSS bar chart of band-by-week above the list, with a text `aria-label` describing the series (a chart with no accessible name is not usable).
- Bars use teal for Listening and amber for Reading with a legend, and the axis labels are week numbers — no fabricated dates. Empty weeks are simply absent rather than faked.

> **GAP — mockup has this, the code does not (recorded 2026-10, screen 20).** Frame 20's note reads
> "Chart + danh sách, không dùng bảng cuộn ngang" — no horizontally scrolling table. The code's
> chart wrapper is `overflow-x-auto`, so past ~8 weeks it scrolls: the one thing the note rules out.
> Also unimplemented: the header `h1` "Lịch sử thi" with its "8 bài · band trung bình 5.9" meta, the
> chart card's "8 tuần gần nhất" caption, the `h2` "Các bài đã làm" heading, the `band` badge token
> per row (code prints plain mono text), and a per-bar `title` attribute.
> - **Extra UI the frame does not have**, recorded rather than removed because removing it is a
>   layout change and needs its own decision: a three-tile `Stat` row above the chart, the two
>   legend chips on the chart header (frame puts the legend below the bars as dots), the `Clock`
>   icon inside each row's meta, and each row's `skill · correct/total` fragments (frame's row meta
>   is `date · +XP`).

### 21 · Writing list — `/ielts?skill=WRITING` (`/writing` redirects here) `[code-verified]`
- **Layout:** List with a Task 1 / Task 2 segmented filter, sharing the unified card anatomy with IELTS Listening/Reading and Vocabulary Test.
- Each card shows Task type + difficulty + async grading status chips (`Đang chấm` / `Chấm lỗi`), a 2-line fixed-height title (`line-clamp-2`, `min-h-[2.75em]`), an inset `.rowbox` metric strip with icons for word target (`FileText`), time limit (`Clock`), and compact highest-band tag on the right when graded, plus uniform full-width actions (`Viết bài` / `Viết lại` / `Xem trạng thái` + optional ghost `Xem kết quả`). **The "Đang chấm" state is a designed state**, because v1's AI grading is asynchronous: the card shows an amber chip and its action becomes "Xem trạng thái" rather than pretending a result is ready.

### 22 · Writing task — `/writing/task/:taskId/take` `[code-verified]`
- **Layout:** Split — tương tự màn 18 (`ielts/take`).
  - **Desktop (≥1024px):** 2 pane song song độc lập (Prompt pane 380px bên trái và Editor pane bên phải), mỗi pane cuộn riêng biệt.
  - **Mobile (<1024px):** Chuyển đổi 2 tab ("Đề bài" và "Làm bài") giúp tập trung gõ bài và dễ dàng chuyển qua xem lại đề mà không bị cuộn chồng chéo làm vỡ giao diện. Tab "Làm bài" hiển thị kèm số từ đã viết.
- **Anatomy:** Header với nút thoát và timer → (Mobile) 2 tab switch → Prompt pane (đề bài, type chip, tiêu chí chấm, gợi ý **"Thử dùng từ vừa học"** tự động đánh dấu xanh khi từ xuất hiện trong bài viết, mẹo Lexi) và Editor pane (textarea, đếm từ, cảnh báo min/max từ, nút nộp bài).
- **Word count is a live chip** against the target ("142 / 250 từ"), not a hard block: the user may submit under length, and the count is information, not a gate.
- **The cost is on the submit button** ("Nộp bài · 1 credit") and repeated in the footer with the expected wait ("30–60 giây để chấm").

### 23 · Writing result — `/writing/submission/:submissionId` `[code-verified]`
- **Layout:** Focus with a two-column body.
- **Hero:** `.journal-paper` card with `writing` skill chip, band, delta, one-sentence diagnosis, tilted IELTS Passport Stamp, and Lexi (`congrats` / `think`).
- **Four criteria as four cards** with band and a proportion bar each.
- **The annotated essay is the substance of the screen:** the user's own text with per-span marks — a green "Câu chủ đề rõ" tag, amber highlights for lexical notes, red highlights for structural problems — each carrying a `title`/note. Feedback that is not anchored to a specific span is not feedback.
- **A "Sửa lỗi cụ thể" column** converts each mark into an instruction with a before/after ("Câu 3 dài 38 từ → tách thành 2 câu"), and the primary action is "Viết lại bài này".

### 24 · Speaking topics — `/speaking` `[code-verified]`
- **Layout:** List with a part filter (`Tất cả / Part 1 / Part 2 / Part 3`, which maps to
  `GET /speaking/topics?part=`) and a notice above the list that carries both things a learner must know
  before the first press: the microphone needs HTTPS, and when credit is taken in each mode.
- **The notice sits above the list, not in a modal at the moment of recording.** v1 told the learner about
  the permission dialog only after they pressed record, by which point they were staring at a browser
  prompt with no context and often on plain HTTP where `getUserMedia` does not exist at all.
- **Each card offers the modes that exist, and Part 2 offers one.** "Bắt đầu nói" records a single answer;
  "Hội thoại" starts the AI-led dialogue from that topic. A cue-card topic has no follow-up questions, so
  `totalExpectedQuestions` is 1, v1's own list gates the button on `topic.part !== 'PART_2'`, and the frame
  draws the missing button rather than hiding the rule.
- **The mode pills are gone.** v1's row read "Theo chủ đề / Hội thoại AI / Đề ngẫu nhiên" and two of its
  three pills could not exist in v2: there is no random-topic endpoint, and "Hội thoại AI" opened
  `/custom-speaking`, which is free-form conversation *without* a topic (screen 27). Conversation over a
  topic starts from the topic (`POST /speaking/conversations/start?topicId=`), so the mode is a property of
  the card it starts from, not of the page.
- **The credit claim sits where the charge happens.** Conversation charges at conversation start, so that
  button carries the cost; practice charges at submit — a control on screen 25 — so the practice button
  claims nothing it is not about to take. The charge is idempotent per `userId + mode + topicId`, so a
  topic that has already paid for a conversation shows conversation with no cost chip, and a conversation
  still in progress offers "Tiếp tục hội thoại" instead of opening a second charge.
- **The card states which mode its band came from** with a source chip ("Hội thoại"), because the same
  6.0 appears on screen 26 for a practice attempt and "Xem kết quả" must not be ambiguous about where it
  leads. The chip carries NO numbers: `POST /speaking/topics/highest-scores` returns the band, the source
  and the date but no turn count and no duration, so the frame does not claim them — those live on 24c,
  which reads the conversation itself.
- **One entry point to history, and it lives in the page's own footer row** (Lexi + "Các lượt đã làm" →
  24d + the typical length of a turn). The app's shell-header context carries exactly one thing — a
  subtitle string — and its own note says expanding that for one screen would be the wrong trade, so the
  link sits where the page can render it. It is drawn once; a second link in the header would be a second
  thing to read, not a second way to get there.
- **Every string on the frame is the locale's own Vietnamese**, so the frame and the app cannot drift:
  `speaking.title`, `speaking.subtitle`, `speaking.filterLabel`, `speaking.start` ("Luyện nói"),
  `speaking.practiceAgain` ("Luyện lại"), `speaking.viewStatus`, `speaking.historyLink`
  ("Các lượt đã làm"), `speaking.actions.conversation` ("Hội thoại").
- **The credit notice is drawn only when a cost is configured.** The backend's cost table can answer
  `mode: DISABLED` with a cost of 0 for every action — which is what this machine's backend currently
  answers — and nothing is charged in that configuration, so a rule line would be a claim about money
  that never moves. The chip on the conversation button is gated the same way.

### 24b · Speaking conversation — `/speaking/conversation/:topicId` and `/speaking/conversation/resume/:conversationId` `[code-verified]`
- **Layout:** Take, SHAPED LIKE A CHAT — full-bleed (no rail, no tab bar, no floating Lexi) and exactly one
  viewport tall. The log takes every pixel between the bar and the answer panel, scrolls **inside itself**,
  and the panel is pinned at the bottom, like screen 27. The page itself never scrolls, so a long
  conversation cannot push the controls off screen, and the log follows the newest turn. It is a focused
  surface for the same reason the practice take is: nothing here should invite the learner to wander off
  mid-answer.
- **Anatomy:** sticky bar (exit, topic and part, question counter, balance) → scrolling log → pinned answer
  panel → cost line for this conversation.
- **The bar carries no "Đã kết nối" chip, and that is a correction rather than an omission.** v1 ran
  this screen over STOMP and could honestly report a socket's state; v2 runs it over the same REST pair
  as `/custom-speaking` (`POST /speaking/conversations/start` and
  `POST /speaking/conversations/{id}/turn`), so there is no socket to report on and a "connected" chip
  would describe something that does not exist. Progress is shown instead as the question counter in
  the bar, and the in-flight state as a waiting bubble in the log with the send control disabled for
  the same window.
- **The screen is exactly one viewport tall and the page itself never scrolls** — the log is a scrollport
  and the answer panel is docked. On a very short viewport with a long transcript the panel scrolls
  *inside its own ceiling* rather than being clipped, because the send control is the one thing on this
  screen that must stay reachable.
- **A turn is a recorded answer, not a typed message.** The learner speaks, speech recognition returns the
  transcript, and the panel shows that text for correction *before* sending, because the transcript is what
  the grader reads. An empty transcript is refused with a warning rather than sent.
- **The question is SPOKEN, not only printed.** This is a listening task as much as a speaking one, so the
  partner's question is read aloud as soon as it appears: the first question when the conversation starts,
  the next one (or a hint) when a turn comes back, and the pending question when a conversation is resumed.
  v1 got its audio from the socket payload; v2 asks the TTS endpoint for the same sentence, which is why the
  replay control makes a request rather than replaying a cached clip. **While it plays, the button reads
  "Đang phát…" and is disabled** — that is the reason for the disabled state, stated on the control itself.
  Pressing record stops the audio first, so the partner's voice is never captured in the learner's answer.
  If a browser blocks playback, the question is still on screen in full and the button is the way to hear it.
- **The measurements are per turn and honest.** Each answer carries its own word count and words per
  minute — the two things the browser can actually measure. v1 also printed a word-confidence badge; v2
  cannot measure confidence at all, so no confidence chip is drawn (`speechAnalytics` in
  `src/features/speaking/useSpeaking.js`).
- **A HINT turn is visibly a hint**, not another question: the backend returns `turnType: HINT` when the
  model decides the learner is struggling, and the frame draws it in `--amber-soft` under a "Gợi ý" label.
- **The recording state is screen 25's treatment unchanged** — red "Đang ghi âm" chip, `mono` clock, 48-bar
  `aria-hidden` waveform — so the product has one recording language. On the last question the API's
  `lastTurn` relabels the control "Trả lời câu cuối".
- **The recording control never claims a cost**, because this conversation was charged when it started; the
  line under the panel says exactly that ("trừ 1 credit ngay khi bắt đầu · còn 12 credit").
- **States specified with the frame rather than drawn into one moment:** "Lexi đang phản hồi…" while a
  turn is in flight, with the send control disabled for the same window; the empty-transcript warning;
  and completion, which posts the message that grading has started and moves to 24c. The live contract
  was exercised end to end: the last answer returns `conversationComplete: true`, the detail endpoint
  then reports `COMPLETED` and, a few seconds later, `GRADED` with a band — so the wait state is a real
  state, not a hypothetical one.

### 24c · Conversation result — `/speaking/conversation/result/:conversationId` `[code-verified]`
- **Layout:** Focus, one column, inside the app shell.
- **Hero:** band, turn count and elapsed time, Lexi. **No delta chip**, because the highest-scores endpoint
  returns one band per topic and "hơn lần trước" is not a claim this screen can support.
- **Four criteria** as on screen 26 — Độ trôi chảy (Fluency), Vốn từ (Lexical Resource), Ngữ pháp
  (Grammar), Phát âm (Pronunciation), the locale's own labels — graded over the whole conversation
  instead of one answer.
- **The AI feedback is drawn as it arrives**, not condensed into a one-line diagnosis.
- **The transcript is a dialogue and it is the substance of the screen:** each turn pairs the question with
  the answer and carries that answer's own word count and WPM. A repeated word is highlighted in the answer
  that repeats it, and the card says speech recognition can err.
- **Grading is asynchronous** (COMPLETED → GRADING → GRADED, ~9 s, the same shape as 23 and 26), so the wait
  is designed: a "Đang chấm" header chip and a skeleton where the band will be, and the criteria, feedback
  and transcript are absent rather than empty. FAILED replaces the hero with the reason and one retry;
  IN_PROGRESS sends the learner back to 24b rather than drawing a result that does not exist.
- **Restarting costs nothing and the frame does not pretend otherwise:** this topic already paid for a
  conversation, so "Hội thoại lại chủ đề này" carries no cost chip.

### 24d · Speaking history — `/speaking/attempts` (and `?tab=conversation`) `[code-verified]`
- **Layout:** Focus, one column, inside the app shell. **Two tabs — Luyện tập / Hội thoại** — because they
  are two lists, not two views of one: `GET /speaking/attempts` returns recorded attempts and
  `GET /speaking/conversations` returns conversations, which carry fields an attempt does not have
  (`totalTurns`, and a status set that includes `IN_PROGRESS`, which an attempt cannot be).
- **The tab is addressable** (`?tab=conversation`), so a finished conversation can link straight into its own
  tab — which is exactly what v1 did with `/speaking/history?tab=conversation`, and the reason
  `/speaking/conversation/history` gets no frame of its own.
- **Cards, not a table**, matching the rest of v2's histories: a table whose columns hide on a phone is still
  a table to a screen reader, and v1's `scroll={{x}}` history had no mobile fallback at all. Each row is one
  target, with the topic, the part and the time spent on the left and the band or the status chip on the right.
- **An unfinished conversation opens the conversation, not its result.** `IN_PROGRESS` has no band, and 24c
  sends the learner back to 24b anyway, so the row's destination is the truth about it and its label says so
  ("Tiếp tục").
- **Three stat tiles per tab** (count · average band · best band), from the two endpoints' own numbers. On a
  phone they stay **one row** rather than the shared grid's single column: the summary is three numbers, not
  three sections, and stacking them pushes the first real row below the fold. The tiles appear once there is
  more than one graded item — a single sample has no average worth stating, and "0.0" would read as a score.
- **Each tab has its own empty and error state.** Practice: "Chưa có lượt luyện nào" + the action back to the
  topic list. Conversation: the same shape with a conversation-specific line, because a learner who has never
  started one must not be told they have no attempts. The retry reloads the tab that failed.
- **The frame draws no load-more control**, although both endpoints are paged — see open question 6. Whoever
  builds the screen either adds it or caps the list out loud; a silently truncated history is the one kind of
  loss a learner cannot notice.

### 25 · Speaking practice — `/speaking/practice/:id` `[code-verified]`
- **Layout:** Take.
- **Anatomy:** cue card with the four bullet prompts, the timing rule (1 minute to prepare, 2 to speak), and a compact **"Thử dùng từ vừa học"** `.rowbox` strip (chips that tick green when matched in the live transcript, hidden when the learner has no learned curriculum words yet) → recording card → controls.
- **Recording state is unambiguous:** a red chip reading "Đang ghi âm", a `mono` clock at 40px, a 48-bar waveform, and a countdown line. A user must never be unsure whether they are being recorded.
- **The waveform animates only under `prefers-reduced-motion: no-preference`**, and the bars are `aria-hidden` since they carry no information a screen reader needs — the clock does.
- Controls are big and separated: pause, stop-and-grade, plus "Ghi lại từ đầu" and "Nghe lại".

### 26 · Speaking result — `/speaking/result/:id` `[code-verified]`
- **Layout:** Focus with a two-column body.
- **Hero:** `.journal-paper` card with `speaking` skill chip, band, delta, one-line diagnosis, tilted IELTS Passport Stamp, and Lexi (`congrats` / `think`).
- **Four criteria** as in Writing, using the Speaking criteria as the locale names them — Độ trôi chảy
  (Fluency), Vốn từ (Lexical Resource), Ngữ pháp (Grammar), Phát âm (Pronunciation). The frame draws the
  app's own strings, so the row cannot read one way in the mockup and another in production.
- **The voice analytics are presented as measurements with context**, not scores: speech rate with its
  natural range ("142 từ/phút — trong khoảng tự nhiên 120–160"), silence ratio with where it occurred, filler
  count, and repeated words with alternatives. Each metric states what it means; none is dressed up as a grade.
- **The transcript card is headed with the locale's own label** ("Nội dung đã chấm") and carries the caveat
  that speech recognition can err, with repeated words highlighted in the transcript itself.

### 27 · Custom speaking — `/custom-speaking` `[code-verified]`
- **Layout:** two columns at ≥1024px - the **form on the left**, the **template list on the right**
  (sticky, its own scrollport). Below 1024px the list comes first, with its height capped at 46vh and
  its own scroll, so the form is one short scroll away and fifteen templates cannot push it off the
  page. The form is: topic → one settings card with four selects, the grading switch beside them,
  and the start button inside the card → "Lưu thành template" → a **Lexi card** at the bottom.
- **The opening info line moved into a Lexi card below the save disclosure.** The screen no longer
  opens with a muted info line above the grid; the same sentence ("Chọn chủ đề, phong cách và người
  đối thoại. Lexi sẽ nhập vai theo đúng những lựa chọn này, và sửa lại câu của bạn trong lúc trò
  chuyện.") now lives in a compact card at the bottom of the form column, directly under "Lưu thành
  template": Lexi (`explain`) on the left, the sentence on the right. It uses the **flat gray
  surface (`surface-alt`, `Card level="flat"`) with no border/shadow — the same treatment as the
  Lexi intro card on `/vocabulary/check`** — instead of the white edge card. It adds no new copy and
  does not push the form/list down from the top of the screen. The shell header still carries the
  page title and the "Chủ đề có sẵn hoặc tự cấu hình" subtitle.
- **A template is a stored configuration, not a topic string.** It carries all six fields the start
  endpoint requires plus a group (`IELTS` / `DAILY` / `BASIC`) and a level (`A2` / `B1` / `B2`).
  System templates are seeded with the app; a learner's own saved configurations are the same table
  with `source = USER`, which is what the "Của tôi" filter selects — it is a source, not a fourth
  shelf.
- **"Dùng" fills the form; it does not start anything.** This is the whole interaction: the six
  fields change, the row says "Đang dùng", and the one paid control is still the form's "Bắt đầu
  hội thoại". A template therefore cannot spend credit by accident. On a phone, applying one
  scrolls the form into view; on a wide screen both are already visible.
- **The list is vertical and each row has one action.** A row is level/group chips (or "Của tôi"),
  title, one-line summary, then **"Dùng"**. An applied row repeats the same control as "Đang dùng"
  (disabled; the label is its reason). An own template carries one extra **icon** (delete) so the
  row's verb stays "Dùng"; deletion is confirmed before it happens.
- **The filter has four entries** — IELTS / Đời sống / Hội thoại đơn giản / Của tôi — and the
  list opens on **IELTS**, with no "Tất cả" view: the curated catalogue is mostly IELTS, and a
  mixed list made the default screen noisier than the shelf the learner needs. The filter is
  client-side over the one list the endpoint returns (`GET /custom-speaking-templates`, system +
  own) and does not change the URL; `?filter=mine` is accepted so "Xem trong Của tôi" can land on
  the learner's shelf.
- **Every enum value the API accepts is drawn**, including the adult-adjacent styles and
  personalities (`FLIRTY`, `UNFILTERED`, `EDGY`, `REBELLIOUS`). They live in four `Select` controls
  (Phong cách nói, Tính cách người đối thoại, Lĩnh vực am hiểu, Giọng đọc); curating the option list
  would silently narrow what a learner can choose while the API still accepts it, so the labels are
  neutral and every option stays available.
- **The grading switch sits beside the selects.** On desktop the four selects form a two-column grid
  on the left of the settings card and the "Chấm điểm hội thoại này" switch is the side column; on
  narrower screens the switch stacks below them with a top divider.
- **The start button lives inside the settings card, below the select/switch row, with a smaller
  auto width (not full panel width) and a top margin**, because
  `POST /custom-speaking-conversations/start` is the request that charges: `SPEAKING_START`, once per
  conversation. It is right-aligned, carries the label "Bắt đầu hội thoại" with the sparkle glyph on
  the left and the small credit cost (icon + numeric amount, `1` for the configured cost) on the
  right. Its `aria-label`/`title` still state "Bắt đầu hội thoại · 1 credit". The separate cost card,
  balance chip and "Mỗi hội thoại trừ…"/"Hội thoại này miễn phí." line are removed — turns submit free,
  and the old screen claimed `AI_CHAT` per turn, which was the wrong action and the wrong moment.
  Insufficient balance disables it and writes the reason above it inside the card; when the cost
  table answers `DISABLED`, the button shows the label without a price.
- **Saving is a second action, collapsed on purpose.** The disclosure asks only for a name, because
  every other field is already on the screen; it creates a `USER` template that appears under
  "Của tôi" (the list reloads). In the open frame the name input stretches to fill the remaining
  width and the **"Lưu" button sits beside it on the right**, bottom-aligned with the input. After
  saving, the controls become "Đã lưu" (disabled — that label is its reason) and "Xem trong Của tôi"
  (selects the filter and scrolls the list into view). A failed save says so in place below the row;
  a missing topic or name is refused with the reason.
- **`?templateId=` still prefills the form**, so old "Chỉnh lại" links and bookmarks land on the same
  screen with that configuration in use. `/custom-speaking/custom` is a redirect to `/custom-speaking`.
- **States:** the list has its own loading skeleton, empty state (different copy for "Của tôi") and
  retry; a failed start shows an alert beside the start button, not a toast.
- **One entry point to history, in the list column's footer** ("Các lượt đã làm" → 27d). This link
  used to point at `/speaking`, which is why "history" opened the topic list.
- **Starting navigates to 27c; the chat is not rendered here.** The old page kept the chat in
  component state, so a refresh lost a conversation the server still held.

### 27c · Custom speaking conversation — `/custom-speaking/conversation/:conversationId` `[code-verified]`
- **Layout:** full-bleed chat, exactly one viewport tall, no rail, no tab bar, no floating Lexi —
  the same shape as 24b. The log is the scrollport and the answer panel is docked, so a long
  conversation cannot push the composer off screen. On desktop the chat column is widened to
  960px (bubbles up to 680px) and the composer uses the same width, so long text — including the
  live recognition text while recording — wraps less and stays shorter vertically; mobile keeps
  the full-width column.
- **The route is the conversation's own, which is what makes a reload survivable.** `GET
  /custom-speaking-conversations/{id}` returns `turns[]`; each row holds the partner's line and the
  learner's transcript, so the log is rebuilt from the server. The **pending question** is the last
  turn whose `userTranscript` is null. `IN_PROGRESS` conversations resume; `POST .../{id}/turn`
  accepts the next answer.
- **Resuming charges nothing.** The conversation was charged once at start; the line under the
  composer says *"Hội thoại đã trừ 1 credit khi bắt đầu · còn 12 credit"*, and the send control
  carries no price. With the cost table disabled, the line says the conversation is free.
- **The bar:** exit → 27, the conversation's title, `Chủ đề: … · lượt N`, the balance chip on
  desktop, and "Kết thúc". On a phone the finish control is icon-only with an `aria-label`, because
  the title and the exit already fill the bar at 390px.
- **Lexi is spoken, not only printed.** Her latest line is read aloud as soon as the conversation
  opens (the pending question when resuming) and whenever a new reply arrives, using the
  conversation's `voiceName`. Every AI bubble carries a speaker icon in its top-right corner to
  replay that line; while a bubble plays, its corner shows the text "Đang phát" instead of the icon.
  Starting a recording stops the audio first, so Lexi's voice is never captured by the microphone.
  Playback failure is non-fatal: the line stays on screen and its speaker control is the fallback.
- **Lexi's turns do real work:** a correction, the improved sentence, the next question. The
  correction is an italic rewrite, not a red mark — this is practice, not an exam. The in-flight
  state is a waiting bubble with a skeleton and the send control disabled for the same window; an
  empty transcript is refused rather than sent.
- **Recording is a live composer state (mockup `27c-custom-speaking-recording`).** When the
  learner taps the mic, Lexi's audio stops and the composer changes shape:
  - The text input is replaced by a waveform driven by the microphone's real frequency data
    (Web Audio `AnalyserNode`), so the bars move with the learner's voice; it respects
    `prefers-reduced-motion` and carries an accessible recording label.
  - A read-only popover, **exactly as wide as the composer**, sits directly above the composer in
    the suggestion strip's place: the suggestion chips are hidden/overlaid while recording
    because the learner has no reason to pick one mid-answer, so the popover adds no vertical
    chrome. It shows the live recognised text (final words plus the current interim words),
    auto-scrolling to the newest words, capped to two lines so long text does not stretch the
    layout vertically; it shows a "Đang nhận diện" state before any words arrive.
  - The mic control becomes the cancel control: pressing it again aborts recording immediately,
    discards the recognised text, closes the popover and restores the composer (including any
    typed draft that was there before recording started).
  - There is no stop-then-edit phase: pressing **Gửi** stops recognition and sends the
    recognised transcript in one action; it is disabled while there is no recognised text. The
    normal text composer remains available whenever the learner is not recording.
  - **TinyASR WASM + mandatory first-run download popup:** on browsers supporting WASM SIMD +
    `AudioWorklet` + `DecompressionStream`, the screen downloads and caches the TinyASR voice
    bundle (`en-ru-uk` + `vi` + `tinylid` + `silero_vad`, ~71 MB from R2) once in Cache API.
    While downloading, a compact non-blocking popup notifies the learner with progress (`MB` / `%`)
    and ONLY a **Ẩn** (Hide) action — no Cancel — so typing stays uninterrupted while download
    continues in the background. The mic control becomes ready for recording only once the model
    is loaded (tapping it while downloading re-opens the popup). If the browser is unsupported or
    download/WASM fails, recording falls back seamlessly to `POST /api/speech/transcriptions`.
- **Finishing posts `/finish` and goes to 27e.** So does the last allowed turn: the backend
  completes the conversation when `userTurnCount` reaches `maxUserTurns` (50 in the live response,
  not the 10 its env var suggests), so the UI reads that number and navigates instead of offering
  another answer.

### 27d · Custom speaking history — `/custom-speaking/history` `[code-verified]`
- **Layout:** Focus, one column, cards rather than a table — a table whose columns hide on a phone
  is still a table to a screen reader.
- **Each row:** the AI's own conversation title, `Chủ đề: … · N lượt · ngày`, the conversation's own
  configuration (style · personality · expertise as three chips), and on the right either the band
  or a status chip. Without the three chips two conversations on the same topic are
  indistinguishable.
- **An unfinished conversation opens the conversation, not its result.** `IN_PROGRESS` has no band,
  so the row targets 27c and its label says "Tiếp tục". `GRADING` and `FAILED` open 27e, which
  carries the wait or the failure; `GRADED` opens it with the band.
- **The list is paged, so "Tải thêm" is drawn.** A silently truncated history is the one kind of
  loss a learner cannot notice — the same open question 24d records, answered here.
- **No stat tiles.** The endpoint returns pages, not an aggregate; a count/average/best row would
  have to be invented.
- **States:** empty ("Chưa có hội thoại nào" + the action back to 27), error with a retry, and a
  footer action "Bắt đầu hội thoại mới" → 27.

### 27e · Custom speaking result — `/custom-speaking/:conversationId` `[code-verified]`
- **Layout:** Focus, one column, inside the shell.
- **Hero:** Lexi, the conversation's title, `Chủ đề: … · N lượt của bạn`. **No delta chip**: this
  endpoint returns one band and no comparable earlier conversation, so "hơn lần trước" is not a
  claim the screen can support.
- **Eight numbers, no estimates:** overall band, the four criterion scores (Độ trôi chảy, Vốn từ,
  Mạch lạc, Phát âm — the fields the DTO actually carries), speaking time, total turns, and the
  finish date. Two columns on a phone, four from 1024px.
- **The feedback is drawn as it arrives** (markdown) and the **transcript is the substance**: each
  turn pairs the partner's line with the learner's answer, in order.
- **GRADING is a designed wait**, not a null band: the hero becomes "Đang chấm hội thoại" with a
  skeleton, and the criteria, feedback and transcript are absent rather than empty. `FAILED` says
  grading failed and keeps the transcript; it does not pretend the conversation was unmarked by
  choice. With `gradingEnabled` off, the score block is replaced by the sentence that says the
  conversation was never marked — that is a choice, not a failure.
- **Actions:** "Hội thoại mới" → 27, "Luyện Speaking" → 24, and "Tải lại" re-reads the result.
  There is no cost on any of them: restarting a conversation charges only when it starts.

---

## Progress

### 28 · Leaderboard — `/leaderboard` `[code-verified]`
- **Layout:** Wide (`shell__content--wide`), 2 cột trên desktop (`440px` trái + `1fr` phải, xếp dọc dưới `1024px`). Header title "Bảng xếp hạng", subtitle động theo dữ liệu thật (`XP luyện tập · {{total}} người tham gia`).
- **Thanh điều khiển trên cùng:** Segmented 3 kỳ hỗ trợ thật từ BE (`WEEKLY` · `MONTHLY` · `ALL_TIME`: `Tuần` | `Tháng` | `Tất cả`, full-width trên mobile) + nút gọn `Kiếm XP` → `/rewards`.
- **Cột trái — Vị trí của bạn + Podium Top 3:**
  - **Thẻ Vị trí của bạn** (`myRank` từ `GET /api/leaderboard`, bố cục 2 tầng cân đối):
    - Tầng trên (Identity): avatar `52px` + khung đang trang bị (`AVATAR_FRAME`), tên + `Top {{pct}}% · {{total}} người` (tính từ `myRank.rank / page.totalElements`), và chip danh hiệu (`TITLE`) gọn bên phải.
    - Tầng dưới (3 ô chỉ số `.rowbox` chia đều 3 cột, không lồng `.card`): **Hạng** (`#{{rank}}`, `--teal`), **XP** (`★ {{xp}}`, `--attention`), và **Biến động** (`↑ +N` `--correct` / `↓ N` hoặc `—` `--ink-muted`).
    - Khi `myRank === null` (tài khoản chưa có XP): Lexi (`happy`, `sm`) + `Chưa có hạng` + nút `Kiếm XP` → `/rewards` (tuyệt đối không hiện hạng `0`).
  - **Podium Top 3** (xếp thứ tự `2 – 1 – 3` bằng CSS để hạng 1 cao nhất ở giữa, kèm icon vương miện/cúp): mỗi vị trí hiển thị `avatarUrl` (fallback chữ cái đầu) + **Khung avatar (`AVATAR_FRAME`)** + tên 1 dòng + **Danh hiệu (`TITLE`)** (lấy từ `POST /api/users/equipped-items/batch`) + XP (`mono`) + bệ hạng (`mono`).
- **Cột phải — Danh sách xếp hạng (từ hạng 4 trở đi):**
  - Danh sách `.rowbox` gọn (không lồng `.card` trong `.card`, không lặp chữ `"Hạng N"`): số hạng (kèm dấu `=` khi đồng hạng `tiedWithPrevious`), avatar + khung, tên + danh hiệu, biến động hạng gọn (`↑`/`↓`), và XP (`--attention` `mono`).
  - Dòng của chính người dùng được highlight bằng viền `--teal` + nền `--teal-soft` + chip `Bạn`.
  - Phân trang **Tải thêm nối tiếp** (`Tải thêm (shown / total)`) dùng `page` / `totalElements` thật của API.
- **Độ trung thực & ít text (theo `AGENTS.md` & `DESIGN-V2.md`):**
  - Bỏ khẳng định *"mặc định tắt / đổi biệt danh trong Cài đặt"* (BE chỉ có tắt thông báo BXH, chưa có tắt BXH hay biệt danh) và bỏ câu *"Bạn đang ở nhóm đầu bảng"* dựa trên `xpToNextRank = 0`.
  - Giữ đúng 1 dòng cam kết gọn cuối trang: *"Thứ hạng chỉ để tham khảo nhịp học, không khóa phần thưởng."*

### 29 · Weekly report — `/weekly-report` `[code-verified]`
- **Layout:** Focus with two columns.
- **Anatomy:** `.journal-paper` Lexi (`cheerful`) headline with `badgeLantern` emblem and one honest summary → 4 stat tiles → XP-per-day bar chart → per-module breakdown → highlights → next week's goals.
- **Every number is real training data.** `PRODUCT.md` forbids invented metrics, so the chart plots actual XP by weekday, including a zero day (rendered as a dimmed minimum-height bar rather than omitted — a missing bar reads as missing data).
- **Highlights include a negative one** ("Writing chỉ làm 1 bài, ít hơn mục tiêu 2 bài"), because a report that only flatters is not a report.
- Goals next week are checkboxes that feed back into the daily plan.

### 30 · Weekly challenges — `/challenges` `[code-verified]`
- **Điều hướng:** Xuất hiện trực tiếp trong nhóm `Khác` trên Sidebar desktop và `MoreSheet` mobile (`Thử thách tuần`, icon `Flame`, cạnh `Bảng xếp hạng` và `Phần thưởng`).
- **Layout:** Wide (`shell__content--wide`), 2 cột trên desktop (`minmax(0,380px)` trái + `1fr` phải, xếp dọc `<1024px`). Header title `Thử thách tuần`, subtitle đẩy lên shell header dạng bình tĩnh `{{from}} – {{to}} · không bắt buộc` (không có đồng hồ đếm ngược đỏ hay cảnh báo mất thưởng).
- **Dữ liệu thật (`GET /api/user/challenges/weekly/current`):** `weekStart`, `weekEnd`, `challenges[]` gồm `definitionId`, `code`, `title`, `description`, `ruleType` (`LEARNING_COMPLETIONS` · `VOCAB_REVIEWS` · `SPEAKING_DAYS` · `STREAK_GOAL`), `currentValue`, `targetValue`, `progressPercent`, `remainingValue`, `rewardXp`, `status` (`NOT_STARTED` · `IN_PROGRESS` · `COMPLETED` · `REWARDED`), `completed`, `completedAt`, `rewardGrantedAt`.
- **Cột trái — Tổng quan tuần + Tiêu điểm gần đạt nhất:**
  - **Thẻ Tổng quan tuần (2 tầng gọn, `.journal-paper`):** tầng trên gồm Lexi (`wow`, chuyển `congrats` khi xong toàn bộ) + `Tiến độ tuần này` (`done / total thử thách`) + `badgeLantern` + nút gọn `Phần thưởng` → `/rewards`; tầng dưới là 2 ô `.rowbox` chia đôi (**Hoàn thành** `done / total`, `--teal` và **XP tuần này** `★ earned / total`, `--attention`).
  - **Thẻ Tiêu điểm (`Gần đạt nhất`, ẩn khi đã hoàn thành hết):** ưu tiên thử thách chưa xong có `progressPercent` cao nhất, hiển thị icon theo `ruleType`, `+rewardXp XP`, thanh tiến độ `8px`, nút hành động dẫn thẳng đúng kỹ năng (`SPEAKING_DAYS` → `/speaking`, `VOCAB_REVIEWS` → `/review`, `LEARNING_COMPLETIONS`/`STREAK_GOAL` → `/home`) và nút `Chi tiết`.
- **Cột phải — Danh sách thử thách tuần (Quest Row hướng icon, ít text):**
  - Thanh tiêu đề `Danh sách thử thách` + segmented lọc nhanh `Tất cả` | `Đang làm` | `Đã xong`.
  - Mỗi thử thách là 1 **Quest Row** độc lập (không lồng `.card` trong `.card`): ô icon `44×44` theo `ruleType` (chuyển sang `✓` `--correct-soft` và nền hàng `--surface-alt` dịu khi `COMPLETED`/`REWARDED`), tiêu đề 1 dòng, thanh progress mảnh `6px` + `current / target`, chip `+rewardXp XP` (đổi thành chip xanh `✓ +XP` khi đã cộng) và nút `Làm →` (khi chưa xong).
  - **Popup Chi tiết thử thách:** nhấn vào bất kỳ thử thách nào mở dialog Level-3 (không `backdrop-filter`) theo bố cục hướng icon & 2 ô chỉ số: đầu popup gồm ô icon `56×56` đổi sắc thái theo trạng thái (`--teal` đang làm / `--ink-muted` chưa bắt đầu / `✓ --correct` đã xong) + chip loại & trạng thái + tiêu đề; đoạn `description` ngắn từ BE; cặp 2 ô `.rowbox` (**Tiến độ** `current / target` + còn lại/ngày hoàn thành, và **Phần thưởng** `★ +rewardXp XP` + `Tự động cộng` / ngày cộng); thanh tiến độ `10px`; và nút hành động chính dẫn thẳng đúng kỹ năng (hoặc `Xem Phần thưởng` khi đã xong).
- **Độ trung thực:** Bỏ huy hiệu thưởng (`Huy hiệu Tai Thính`) và nút `Tắt thử thách` (BE chỉ thưởng XP tự động và chưa có cờ tắt thử thách). Giữ 1 dòng cam kết bình tĩnh cuối danh sách: *"Thử thách tuần chỉ giúp giữ nhịp học và nhận thêm XP — không ảnh hưởng band hay lộ trình."*

### 31 · Rewards — `/rewards` `[code-verified]`
- **Layout:** Wide (`shell__content--wide`). Header title "Phần thưởng", subtitle "Điểm danh, mốc XP, nhiệm vụ và vật phẩm của bạn".
- **Summary strip above tabs:** compact `.journal-paper` hero card with Lexi (`wow`, `md`), `Tổng XP` (mono, amber/attention), `Tuần này N XP`, `badge-lantern` study emblem, and two ghost links (`Ví credit` showing available credit balance → `/credits`, `Bảng xếp hạng` → `/leaderboard`). Check-in header pairs with `badge-lantern`; XP Milestone Track may render `stamp-passport` / `badge-lantern` / `rankGraduated` fallbacks when a milestone item has no custom CDN `assetUrl`.
- **v1's version of this page is a single 1,604-line file.** v2 splits it into **three tabs — Phần thưởng · Nhiệm vụ · Vật phẩm** — each with its own layout and request boundary, so the page never stacks all concerns into one vertical column:
  - **Phần thưởng (`rw-rewards`, default):**
    - **Điểm danh** (`GET /user/check-in/status`, `POST /user/check-in/today`): header gọn 1 hàng (`Điểm danh` + chip chuỗi `[🔥 N ngày]` + nút `Điểm danh +{{todayXp}} XP`, đổi thành chip `✓ Đã điểm danh` sau khi nhận); dải **7 cột cố định trên 1 hàng duy nhất ở cả mobile lẫn desktop** (không gãy 4+3), mỗi ô tối giản gồm thứ (`T2`–`CN`), chấm icon tròn (`✓` / `★` / `clock`), và `+{{xpReward}}` (đủ `aria-label` chi tiết cho screen reader).
    - **Mốc thưởng XP** (`GET /user/xp-milestones`, `POST /user/xp-milestones/{code}/claim`): **trục mốc ngang tối giản, ưu tiên icon (Icon-first Horizontal Milestone Track)** sắp xếp tăng dần theo `requiredTotalXp`, có nút điều hướng trái/phải (`44×44px`) trên desktop, vuốt ngang `scroll-snap: center` trên mobile, tiêu đề gọn (`Mốc thưởng XP` + chip `claimed / total`) và nút **Về mục tiêu**.
      - **Quy tắc căn giữa mặc định:** ưu tiên căn giữa mốc **Có thể nhận** (`eligible && !claimed`) đầu tiên; nếu không có thì căn giữa mốc **Đang thực hiện** (mốc chưa đủ XP gần nhất); nếu tất cả đã nhận thì căn giữa mốc cuối cùng.
      - **Mặt node gọn, ít chữ** (dùng button `.rw-ms-node`, không lồng `.card` trong `.card`): chấm trạng thái chỉ gồm icon trên đường nối ngang; thân node tập trung vào **cụm icon/ảnh phần thưởng** (1 ảnh `52×52` nếu 1 món, 2 ảnh `44×44` + badge `+N` nếu nhiều món), dòng **XP yêu cầu** (`mono`) và đúng 1 chỉ báo gọn theo 4 trạng thái:
        - **Đã nhận (`claimed`):** nền xám dịu (`--surface-alt`), icon giảm độ nổi, nhãn `✓ Đã nhận`.
        - **Có thể nhận (`claimable`):** nền `--amber-soft`, viền `--amber-edge`, chip gọn `★ Nhận`.
        - **Đang thực hiện (`active` — mục tiêu chưa đạt gần nhất):** viền `--teal` + press-edge `--teal-strong`, **thanh progress nhỏ `6px`** + `%`.
        - **Đang khóa (`locked`):** nền `--surface`, icon khóa `🔒` (không chữ thừa).
      - **Popup chi tiết phần thưởng:** toàn bộ thông tin chữ chi tiết chuyển vào dialog Level-3 (không `backdrop-filter`) khi nhấn vào **bất kỳ node nào**: hiển thị mức XP, chip trạng thái, thanh tiến độ đầy đủ (`totalXp / requiredTotalXp XP`), danh sách đầy đủ mọi `rewardItems[]` kèm tên, loại, độ hiếm, mô tả và nút hành động duy nhất theo trạng thái (`Nhận phần thưởng` → chuyển tại chỗ sang `Trang bị ngay` / `Xem kho vật phẩm`; `Xem trong kho` với mốc `claimed`; `Đóng` với mốc chưa đủ XP).
    - **Lịch sử XP gần đây** (`GET /xp/history`): compact card listing recent `XpHistoryEntry` rows (`description`, `earnedAt`, `+xp XP`) with a "Xem thêm" / "Thu gọn" toggle, plus the commitment note "XP và phần thưởng chỉ đến từ việc học thật, không thể mua."
  - **Nhiệm vụ (`rw-mission`):** (`GET /user/reward-missions?trigger&status`) — **bố cục Thanh nhiệm vụ ngang (Quest Row), hướng icon / ảnh / action, ít text**:
    - Thanh tiêu đề + bộ lọc phân cấp rõ 2 kiểu điều khiển (không trùng nhãn `"Tất cả"`): tiêu đề `Nhiệm vụ` + **Segmented trạng thái** (`Tất cả` | `Đang làm` | `Đã nhận`, full-width trên mobile) bên trái; **1 hàng pill loại vuốt ngang không xuống dòng** (`Mọi loại` · `Ngày` · `Tuần` · `IELTS`) bên phải.
    - Danh sách **Quest Row 1 cột rộng** quét từ trái sang phải (trên mobile xếp gọn 2 tầng: mục tiêu ở trên, thưởng + nút ở dưới):
      - Trái: ô icon `48×48` theo trigger (`--teal-soft` khi đang làm; chuyển sang `✓` `--correct-soft` và nền hàng `--surface-alt` dịu mắt khi đã nhận) + tiêu đề gọn + thanh tiến độ mảnh `6px` kèm phân số `current/target` (hoặc chip band gọn `Reading ≥ 6.5`).
      - Phải: cụm phần thưởng trực tiếp không lồng hộp xám (`[Coin] +N` cho `CREDIT`, ô ảnh `44×44` có badge `×quantity` cho `INVENTORY_ITEM`) + 1 nút hành động gọn (`Làm →` khi `LOCKED`, `Xem kho →` khi `CLAIMED` có vật phẩm, hoặc chip `✓ Đã nhận`).
    - Nhấn vào thân hàng hoặc ô phần thưởng mở **Popup chi tiết nhiệm vụ** hiển thị đầy đủ chu kỳ lặp, tiến độ/điều kiện, tên & mô tả từng vật phẩm, hạn dùng credit, ngày nhận và giải thích trao tự động.
  - **Vật phẩm (`rw-inv`):** (`GET /user/inventory?inventoryItemType&used&name&page&size&sort`) — **hướng ảnh / icon / action, ít text**:
    - Tiêu đề gọn `Kho vật phẩm` + chip số lượng `total`; thanh công cụ rút gọn còn 2 tầng gọn (desktop) / 3 hàng mảnh (mobile, không có ô đứng lẻ):
      - Hàng điều khiển: ô tìm kiếm theo `name` + cặp `Select` chia đôi 50/50 trên mobile (`Trạng thái: Tất cả / Chưa dùng / Đã dùng` và `Sắp xếp: Mới nhất / Tên A–Z`).
      - Hàng loại vật phẩm: **1 hàng pill vuốt ngang không xuống dòng** (`Tất cả` · `Khung avatar` · `Danh hiệu` · `Huy hiệu` · `Thẻ credit` · `Thẻ thưởng` · `Khác`).
    - Lưới 4 cột tile vật phẩm tối giản: góc trên chỉ hiện nhãn loại ngắn + badge icon trạng thái (`✓` teal khi đang trang bị, `+N` amber cho `CREDIT_PACK`, `✓` xám khi đã dùng); trọng tâm là **artwork `72×72`** + tên 1 dòng; đáy tile là đúng **1 nút hành động** (`Trang bị` / `Gỡ trang bị` cho `EQUIPPABLE`, `Dùng ngay` cho `CONSUMABLE` chưa dùng, `Hướng dẫn` cho `CONSUMABLE` đã dùng có `useEffect`, hoặc `✓ Đã dùng` không disabled trần).
    - Nhấn vào artwork/tên vật phẩm mở **Popup chi tiết vật phẩm** xem mô tả đầy đủ, độ hiếm, ngày nhận, nguồn nhận (`Mốc XP` / `Nhiệm vụ` / `Hệ thống`), chi tiết `CREDIT_PACK` và nút hành động.
    - Nút phân trang nối tiếp gộp gọn `Tải thêm (shown / total)` và dòng cam kết cuối trang *"v2 không bán streak freeze. Ngày nghỉ được tặng tự động, không mua được."* (`DESIGN-V2.md` §9).

**THREE THINGS THE FIRST DRAFT DREW THAT THE BACKEND CANNOT SUPPORT — measured, then removed from the
mockup rather than left as a screen the app could never build.**

| Drawn | Reality | Resolution |
|---|---|---|
| A per-mission **"Đã nhận"** claim button | `RewardMissionStatus` is only `LOCKED`/`CLAIMED`, `/user/reward-missions` is GET-only, and the server stamps `claimedAt` itself | removed; a finished mission says the reward is automatic. XP MILESTONES keep their claim button — `/user/xp-milestones/{code}/claim` is real |
| A per-mission **"+50 XP"** chip | `rewardDefinitions` is a sealed interface whose only members are `CREDIT` and `INVENTORY_ITEM`, so `xpValueOf` returns null every time | removed; the card renders `CREDIT` and `INVENTORY_ITEM` rewards directly from `rewardDefinitions` and `rewardItems` |
| An inventory card reading **"Chưa mở"** | the item catalogue is admin-only (`/api/admin/inventory/items`, `@PreAuthorize("hasRole('ADMIN')")`), so a learner's inventory contains only what they own | removed; there is no data behind a locked tile |

**The shop tab, "Đổi thưởng", remains BLOCKED — it is not in the mockup.** No controller in
`en-practice-be` maps to a purchase, redeem or spend route, and `src/api` has no such call, so the
prices the first draft quoted (120/150/300 …) had no source. The one statement that tab carried is a
product commitment rather than a feature — *"v2 không bán streak freeze. Ngày nghỉ được tặng tự
động"* (`DESIGN-V2.md` §9) — and it sits in the inventory tab's footer. Implementing the shop needs a
backend contract first: what is for sale, at what price, and what a purchase debits.

**Inventory: what the tiles are built from** (`UserInventoryItemResponse`) — `item.type`,
`item.usageType` (`EQUIPPABLE` / `CONSUMABLE`, which decides whether the action is *equip* or *use*),
`item.name`, `item.description`, `item.assetUrl`, `item.rarity`, `item.metadata`, `grantSource`,
`grantedAt`, `equipped`, `used`, `usedAt`. All nine `InventoryItemType` values have a label; six of
them had none, so a `TITLE` or `BACKGROUND` row used to render with no type at all.


### 32 · Credits — `/credits` `[code-verified]`
- **Layout:** Wide (`shell__content--wide`), 2 cột bên dưới Hero (`1.15fr` trái + `0.85fr` phải, xếp dọc `<1024px`). Header title `Ví credit`, subtitle `Credit dùng cho các hành động AI tốn chi phí thật` đẩy lên shell header.
- **Hero Số dư (`GET /api/credits/balance`):**
  - Trái: nhãn `Số dư hiện tại`, số dư khả dụng lớn (`mono`, `--teal`) + đơn vị `credit`. Chỉ hiện thêm chip trạng thái thật khi có dữ liệu: `Đang tạm giữ {{count}}` (`chip--amber`, icon khóa) khi `reservedBalance > 0`, và `Ví đang bị tạm khóa` (`chip--wrong`, icon khóa) khi `status === 'FROZEN'`.
  - Phải: 1 nút primary `Nhận thêm credit` → `/rewards` (bỏ dòng ngày hết hạn giả, nút `Nạp credit` chưa có luồng thanh toán và chữ `Đổi bằng XP` do hệ thống chưa có shop).
- **Cột trái — Bảng phí theo hành động (`GET /api/credits/costs`):**
  - Liệt kê đủ 9 mã thật của BE (`IELTS_START`, `WRITING_START`, `WRITING_PRACTICE_START`, `WRITING_PRACTICE_GENERATE`, `SPEAKING_START`, `AI_CHAT`, `VOCABULARY_TEST_GENERATE`, `VOCABULARY_READING_GENERATE`, `AI_EXPLAIN`), mỗi dòng gồm nhãn dễ đọc + mã nội bộ `mono` để đối chiếu trực tiếp với BE.
  - Phản ánh trung thực 3 mode từ BE: hành động tính phí hiện `chip--teal` kèm icon `Coin` và mức phí dương (`mono`); hành động `cost === 0` đang bật hiện `chip--correct` (`Miễn phí`); hành động `mode === 'DISABLED'` hiện chip `Đang tắt` (tuyệt đối không gắn nhãn miễn phí); hành động `mode === 'OBSERVE'` kèm ghi chú ngắn chưa trừ credit.
  - Cuối thẻ đặt khung `verdict` xanh (`--correct` / `--correct-soft` + icon `Check`): khẳng định làm đề, sổ tay từ vựng và báo cáo tiến độ **không tốn credit** và credit miễn phí đủ cho phần học cốt lõi.
- **Cột phải — Lịch sử giao dịch (`GET /api/credits/transactions`) + Credit tạm giữ:**
  - **Lịch sử giao dịch:** danh sách gọn gồm tên giao dịch dễ đọc (ánh xạ từ `actionCode`, `sourceType` hoặc `transactionType`, không in thô enum kỹ thuật), thời gian và số lượng có dấu (`+N` màu `--correct`, `−N` màu `--ink-soft`, `mono`). Hỗ trợ phân trang nối tiếp `Tải thêm (shown / total)` theo `page`/`totalElements` của API.
  - **Credit tạm giữ (`card--flat`):** thẻ giải thích riêng vì sao credit tạm giữ sẽ tự động hoàn lại nếu hành động AI thất bại — tránh hiểu nhầm tạm giữ thành mất credit.

---

## Account

### 33 · Profile — `/profile` `[code-verified]`
- **Layout:** Wide with a two-column body (stacks below 1024px). Header: title "Trang cá nhân", a fixed subtitle ("Tiến độ, mục tiêu và thành tích của bạn") and a **Cài đặt** link. The earlier "Thành viên từ 02/2026" line is dropped: `/user/profile` returns no account-created date, and a date drawn from nowhere is the failure this package keeps naming.
- **Anatomy:** identity hero (avatar with the equipped frame, name with the **membership tier as a tag beside it** (Free / Premium / Pro / Special), email, chips: target band, streak, XP, and a **Sửa hồ sơ** link) → 4 stat tiles (**Bài đã hoàn thành · Từ trong sổ tay · Band ước tính · Huy hiệu**) →
  - left: **Mục tiêu học tập** (target band, exam date, daily minutes, progress to the target with the days remaining, **Đổi mục tiêu**) → **Band theo kỹ năng** (four rows) → **Lexi của bạn** (evolution with the unlock condition and progress to the next level);
  - right: **Từ vựng** → **Trang trí đang dùng** → **Huy hiệu gần đây** → **Hoạt động gần đây**.
- **Decided with the product owner (2026-12-24):** the four tiles follow the design (results, not effort); both "Trang trí đang dùng" (inventory's equipped items) and "Huy hiệu gần đây" (achievements endpoint, the four most recent) are built; "Sửa hồ sơ" and "Đổi mục tiêu" are **links to `/settings`**, not a second editor on this screen; the membership tier is a **tag next to the name** (`AuthContext` already carries `membershipTier`; it gates nothing) while the "member since" subtitle is dropped.
- **Band theo kỹ năng is honest about "chưa đo".** `bandProgress` is all zero for a new account and 0 means nothing graded yet, not band 0.0, so an unmeasured skill draws a dash and the words "Chưa đo". No bar toward a target here — the goals card owns that comparison.
- **One vocabulary card, not two.** The code drew a vocabulary card and a notebook card repeating the same total three times. The total is the "Từ trong sổ tay" tile; the card carries only the split (Đã thuộc · Đang học · Cần ôn hôm nay · Yêu thích) and the mastery rate. With 0 words the rate is replaced by one empty line rather than drawn at 0%.
- **Removed from the code, deliberately:** the weekly leaderboard-rank card (the leaderboard owns it), the standalone calm-streak card (the streak is a hero chip; the grace-day message lives in `/settings`), and "Cần tập trung" (`weakSkills` is a backend default list, not a measurement, and `/evaluation` already shows it).
- **Goals progress needs both ends.** The bar "Band hiện tại → mục tiêu" renders only when a target band is set **and** at least one band is measured; with no target the card asks for one ("Đặt mục tiêu" → `/settings`) instead of drawing a bar toward nothing.
- **Empty states:** a new account has no badges (the card keeps its title and says so in one line — an empty slot reads as a locked reward), no recent activity ("Chưa có hoạt động nào. Làm một bài ngắn để bắt đầu."), and no equipped decorations (the card names the default and links to Rewards).
- **Lexi's level progression is explained, not just displayed**, with only data the API carries: `.journal-paper` card featuring the active **Lexi Band Rank sticker** (`rankBeginner` 3.0–4.5, `rankTryhard` 4.5–6.5, `rankAdvanced` 6.5–7.5, `rankGraduated` 7.5–9.0) + compact 4-stage Band Rank evolution strip, the level chip, a sentence naming the streak (omitted at 0), a bar to the next level, "Còn N XP nữa để lên cấp", and the line that the level is cosmetic. Identity hero carries `.journal-paper`; Band theo kỹ năng carries unified `lucide-react` icons in 4 WCAG skill-tinted pads; Huy hiệu gần đây pairs with the tilted IELTS Passport Stamp (`stamp-passport`) and `badge-lantern`.
- **Trang trí đang dùng shows two equipped items: "Khung avatar" and "Danh hiệu"** (inventory types `AVATAR_FRAME` and `TITLE`). The earlier "Hiệu ứng tên" had no item type behind it. An empty slot reads "Chưa dùng".
- Level is cosmetic only; nothing about the product is gated behind it.

### 34 · Notification centre — `/notifications` `[code-verified]`
- **Layout:** Focus 1 cột (`shell__content--focus`). Header title `Thông báo`, subtitle động đẩy lên shell header (`{{count}} chưa đọc` từ `GET /api/notifications/unread-count`, hoặc `Đã đọc tất cả`). Nút `Đọc tất cả` chỉ hiển thị khi `unreadCount > 0` (không để nút disabled trần).
- **Thanh điều khiển gọn 1 hàng:**
  - Trái: 4 pill lọc tối giản vuốt ngang không vỡ hàng trên mobile (`Tất cả` · `Chưa đọc (N)` gọi BE với `isRead=false` · `Học tập` · `Hệ thống`), ánh xạ đủ toàn bộ **30 `NotificationType`** thật của BE (loại mới chưa biết mặc định vào `Hệ thống`, không làm rơi thông báo).
  - Phải: nút gọn `Cài đặt thông báo` (icon bánh răng) dẫn sang `/settings` — **không bày khối công tắc cài đặt chi tiết trên màn này**.
- **Thẻ thông báo hướng icon (không lồng button-trong-button):**
  - **Chưa đọc:** `Card` viền `--teal`, nền `--surface`, có **chấm tròn `--teal`** cạnh tiêu đề (hình khối + viền + nhãn `sr-only`, không phụ thuộc màu).
  - **Đã đọc:** nền dịu `--surface-alt`, viền `--border`, không chấm tròn.
  - **Ô icon `44×44` theo ngữ cảnh loại thông báo** (Writing `Pen`, Speaking `Mic`, Từ vựng `BookOpen`, Chuỗi/Mục tiêu `Flame`, Thưởng/XP `Star`/`Gift`, BXH `Trophy`, Credit `Coins`, Báo cáo/Band `BarChart3`, Hệ thống `Shield`), nội dung tối đa 2 dòng + thời gian tương đối. Thông báo chuỗi (`STREAK_WARNING` / `VOCABULARY_REMINDER`) mang thông điệp ngày nghỉ miễn phí.
  - **Nút hành động rõ nghĩa ngang cấp với vùng bấm mở link:** `✓` (đánh dấu đã đọc, chỉ hiện khi chưa đọc) và `Xóa` — thao tác optimistic, tự hoàn tác nếu lỗi.
  - **Phân trang nối tiếp:** `Tải thêm (shown / total)` từ `GET /api/notifications?page&size`.

### 35 · Settings — `/settings` `[code-verified]`
- **Layout:** Container tối đa `960px` gồm 2 cột trên desktop (`220px` sidebar tab bên trái + 1 panel bên phải), gập thành thanh tab ngang vuốt mượt ở trên cùng dưới `1024px`. Chỉ hiển thị **1 tab đang chọn** tại một thời điểm, đồng bộ URL qua `?tab=profile|learning|notifications|appearance|security` (hỗ trợ cả `#hash` để tương thích link cũ).
- **Deep-link từ các màn khác:**
  - `/profile`: *Sửa hồ sơ* → `/settings?tab=profile`; *Đặt / Đổi mục tiêu* → `/settings?tab=learning`.
  - `/notifications` và `/challenges`: *Cài đặt thông báo* → `/settings?tab=notifications`.
- **5 Tab (100% gắn API và hành vi thật — lược bỏ card Dữ liệu chưa có API, Ngày nghỉ tự động, Tắt theo dõi chuỗi, note kể về v1 và 2 link thừa cuối trang):**
  1. **Hồ sơ (`?tab=profile`):** đổi ảnh đại diện (`POST /api/files/avatar`, cập nhật `avatarUrl`), `displayName` (1–100 ký tự), `bio` (tối đa 500 ký tự) → lưu bằng nút **Lưu hồ sơ** (`PUT /api/user/profile`).
  2. **Mục tiêu học (`?tab=learning`):** `targetIeltsBand` (`5.0`–`8.5`, bước `0.5`), `dailyGoalMinutes` (`10 / 20 / 30 / 45 / 60` phút), `preferredSkill` (`LISTENING / READING / WRITING / SPEAKING`), `weeklyWordGoal`, `targetExamDate` → lưu bằng nút **Lưu mục tiêu** (`PUT /api/user/profile`, BE tự làm mới lộ trình học). Kèm hàng gọn mở lại `/onboarding`.
  3. **Thông báo (`?tab=notifications`):** công tắc **Tạm dừng tất cả thông báo** (tắt/khôi phục 13 cờ, lưu snapshot local để hoàn tác) + 2 kênh nhận thật (`allowPush`, `allowEmail`) + 11 loại thông báo của `GET/PUT /api/notification-preferences` chia 3 nhóm mở sẵn (*Học tập & ôn luyện*, *Tiến độ & thi đua*, *Khám phá & hệ thống*), xếp 2 cột trên desktop, lưu ngay từng công tắc (partial update).
  4. **Giao diện & Ngôn ngữ (`?tab=appearance`):** **Ngôn ngữ** (`Tiếng Việt` / `English`, đổi `i18n` tức thì + đồng bộ `preferredLanguage` lên `PUT /api/user/profile`), **Chế độ màu** (`Sáng` / `Tối` / `Hệ thống`, local), **Cỡ chữ** (`Vừa` / `Lớn` / `Rất lớn`, local kèm CSS thật theo `html[data-text-size]` áp dụng cả bài đọc).
  5. **Bảo mật (`?tab=security`):** trạng thái email (chip `Đã xác thực` hoặc link gửi lại `/verify-email`), form **Đổi mật khẩu** (`POST /api/auth/change-password`, giữ câu hệ quả *"Các thiết bị khác sẽ được đăng xuất"* ngay cạnh nút), và hành động **Đăng xuất khỏi tất cả thiết bị** (`POST /api/auth/logout-all`, có hàng xác nhận inline trước khi thực hiện).

### 36 · AI coach — `/ai-chat` `[code-verified]`
- **Layout:** Chat, 960px max on desktop (bubbles up to 680px), kéo dài toàn bộ chiều dọc (`flex-1 min-h-0`) để text hiển thị trải ngang hơn, ít bị kéo dài theo chiều dọc; mobile giữ full-width. Chat log giãn trọn chiều dọc, cụm gợi ý xếp trên 1 hàng ngang cuộn mượt (`.chat__suggest`), composer ghim sát đáy cùng width với khung chat.
- **Anatomy:** Header trang (ẩn khi ở mobile `<1024px`, chỉ hiển thị trên desktop `≥1024px` với nút quay lại, Lexi, dòng context; badge credit không hiển thị ở header trang mà chuyển về header chung cạnh notification) → log → suggestion outline chips (`.chat__suggest`) → sleek 1-row composer (`.chat__input`) with the cost on the send button.
- **Compact icon action bar under every finished Lexi answer (Copy · Listen · Retry).** Replaces the bulky bordered "Nghe" button with a tight, borderless icon-only row (`msg-actions`, 28×28px compact icon buttons with 14px icons, hover surface tint, and `title` + `aria-label`):
  1. **Sao chép** (`Copy` → temporary `Check` in `var(--correct)` for ~2s + `aria-live` announcement): copies the answer content.
  2. **Nghe** (`Headphones` → active teal `Square` stop control while playing, so clicking again stops playback immediately): shown **only** when stripped plain text is `< 10,000` characters (matching the backend `/api/tts/stream` cap; answers `≥ 10,000` characters omit the icon). **There is NO autoplay here** — unlike screen 24b, a coach answer waits for a tap. Markdown is stripped to plain text before TTS.
  3. **Thử lại** (`RefreshCw`): re-sends the **nearest preceding / latest user message** so the learner can regenerate an answer without retyping. Omitted on Lexi's opening greeting (no user prompt yet); disabled with explanatory `title`/`aria-label` while sending or when credits are insufficient.
- **The composer takes speech as well as typing (mic), with the same live recording state as 27c (mockup `36-ai-chat-recording`).** Starting a recording stops any answer that is playing, so Lexi's voice is not captured in the learner's question. While recording:
  - The text input is replaced by a waveform driven by the microphone's real frequency data (Web Audio `AnalyserNode`), so the bars move with the learner's voice; it respects `prefers-reduced-motion` and carries an accessible recording label.
  - A read-only popover, **exactly as wide as the composer**, sits directly above the composer in the suggestion strip's place: suggestions are hidden/overlaid while recording because the learner has no reason to pick one mid-question, so the popover adds no vertical chrome. It shows the live recognised text (final words plus current interim words), auto-scrolling to the newest words, capped to two lines so long text does not stretch the layout vertically, with a "Đang nhận diện" state before any words arrive.
  - The mic control becomes the cancel control: pressing it again aborts recording immediately, discards the recognised text, closes the popover and restores the composer, including any typed draft that was there before recording started.
  - Pressing **Gửi** stops recognition and sends the recognised transcript in one action, keeping the existing cost on the send button; it is disabled while there is no recognised text. There is no stop-then-edit phase, and the normal text composer remains available whenever the learner is not recording.
  - Live recognition uses **TinyASR WASM** (`en-ru-uk` + `vi` + `tinylid` + `silero_vad`,
    hosted on Cloudflare R2 and cached once in Cache API). On first run before cache is ready,
    downloading is mandatory: a compact non-blocking popup shows progress (`MB` / `%`) with ONLY
    a **Ẩn** (Hide) button (no Cancel) while download continues in the background; the mic control
    only becomes usable for recording once the model is loaded (pressing it while downloading
    re-opens the popup). If the browser cannot run WASM or download/WASM fails, recording falls
    back automatically to the existing server-STT endpoint (`POST /api/speech/transcriptions`).
    The input still does the whole job when voice is unavailable.
  - The mic/composer component is shared with the floating LexiPanel (36b), so the panel inherits the same recording state.
- **Bubbles:** Lexi bubble is white (`var(--surface)`) with left tail (`.bubble--left`), display font; learner bubble is system teal (`var(--teal-soft)`, border `var(--teal)`) with right tail (`.bubble--right`).
- **Lexi's first message carries real data** ("Tuần này bạn mạnh Listening, yếu Matching Headings") so the coach demonstrates that it knows the user before asking for a question.
- Answers can use structured content (an ordered list for the three-step method) and end with the specific reason it applies to this user ("Bạn hay chọn theo từ trùng — đó là lý do 3 câu sai lần trước").
- The waiting state (before the first streamed token arrives) shows three bouncing teal dots (`.typing-dots`) inside Lexi's bubble alongside `sr-only` "Lexi đang trả lời", replacing empty percentage-width skeleton bars that collapsed to 0px inside a shrink-to-fit bubble.
- **Panel nổi (36b · LexiPanel):** mở từ nút 56px, dialog không modal, giữ nguyên màn đang xem. Cụm gợi ý xếp trên 1 hàng ngang có scroll (`.no-scrollbar`), chip outline, composer gọn ở đáy. Nút nổi và panel bị ẩn hoàn toàn khi người học đang ở chính màn `/ai-chat`. **Panel carries the same voice pair as the page** — the listen control on Lexi's answers and the mic in its composer, including the same live recording state (`36-ai-chat-recording`: waveform, recognition popover, cancel control) and quota-error states — because it renders the same conversation, and an affordance that exists in one of the two would be a difference nobody could explain.

---

## Cross-cutting requirements

These apply to every screen above and are specified in DESIGN-V2.md; they are repeated here because they are the acceptance criteria when each screen is built:

| Requirement | Where it is checked |
|---|---|
| Every state exists: default, loading (skeleton in the final layout's shape), empty (Lexi + one action), error (inline, contextual), and where relevant offline/pending | Per screen |
| No horizontal scrolling at 320px | Playwright `visual` project at 390px, plus a manual 320px pass |
| Interactive targets ≥ 44x44 | Every button, chip-button, answer tile, nav row, switch |
| Focus ring visible on every focusable element, 3px teal, 2px offset | Keyboard walkthrough of each take/review flow |
| Colour never the sole signal | Answer verdicts, badges, chart series, unread dots, mastery rings |
| Verdicts, XP and score changes announced via one `role="status" aria-atomic="true"` region | Per screen |
| Reduced motion removes transforms but keeps colour/state feedback | Per screen |
| Labels above inputs, helper below, error below that, never placeholder-as-label | Per form |
| No hard-coded hex, radius, shadow or `backdrop-filter` in page code | The detector gate |
| Vietnamese strings complete in both locales, no inline `defaultValue` fallback | `i18n:audit` |

## Open questions for the screen review

1. **Home asks one question instead of showing a dashboard.** If you want the six v1 widgets preserved, the page returns to a bento and the "one decision" thesis weakens. Confirm the thesis.
2. **The learning path is new** (screen 06). It requires a curriculum structure the backend may not expose yet — worth checking against `en-practice-be` before Phase 3.
3. **Onboarding is new** (screen 03). It changes the first-run route, which touches SEO and analytics. Confirm the intent before implementation.
4. **Speaking voice analytics** (screen 26) assumes speech-analytics data that `speakingApi` returns; I did not read the response shape. Verify before designing the empty and partial states.
5. **Screen 22's writing editor** is a plain `<textarea>` in the mockup. Confirm whether v2 needs a rich editor (word-count anchoring, autosave-on-blur, paste detection) before the component is built.
6. **The speaking history draws no load-more control** (screen 24d). Both `/speaking/attempts` and `/speaking/conversations` are paged, and the frame shows a finite list without saying where it ends. Decide whether the screen gets a "Tải thêm" control — the honest option — or a size cap stated on screen.
7. **The v1 result keys are still in the locale, unused.** `speaking.resultPage.*` carries its own criteria labels ("Fluency & Coherence", "Lexical Resource", …) plus celebrate strings that no v2 page renders; the screens use `speaking.criterion.*`, which is what screens 26 and 24c now draw. The four criteria labels are settled in favour of the locale's Vietnamese, so what remains is deciding whether the dead `resultPage` block is deleted or kept for the future result redesign.
8. **Four frames still scroll sideways at 320px**, which DESIGN-V2 §12.9 forbids: `01-landing` (419px — a hero button), `02-login` (343px — the auth card), `19-ielts-result` (588px — the segmented switch and a result card) and `20-ielts-history` (326px — the chart columns). All four predate the speaking work — the same sweep on the previous revision found eleven, and the shell-header ones (14, 23, 26, 28, 29, 34) are fixed. These four are outside the speaking module, so they are reported rather than silently re-laid-out.
9. **Every cost in the app renders as a NEGATIVE number** — "Nộp bài · -1 credit", "Hội thoại · -1 credit" — because `getCreditCostDisplay` returns `amountLabel: "-1"`, while every mockup draws "1 credit" (screens 22, 24 and the AI chat composer). The speaking module follows the existing convention rather than establishing a second one, so the frames and the app currently disagree in wording across the whole product. Decide which one is right and change it once: dropping the minus is a one-line change in `src/features/credits/creditPolicy.js` plus the note in `src/app/LexiPanel.test.jsx`.
