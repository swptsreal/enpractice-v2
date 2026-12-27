/* Screens 04–06 — Daily learning. */
import { shell, icon, stat, bar, emptyState, accountHeader, lexiFab, lexiPanel } from '../assets/shell.js';
import { lexi, art } from '../assets/lexi.js';

export const screens = {

/* ==================================================================== 04 */
'04-home': {
    file: '04-home.html',
    title: 'Trang chủ',
    subtitle: 'Operate · 1 quyết định + kế hoạch ngày',
    group: 'Học hằng ngày',
    note: 'Không còn bento 6 widget',
    body: `
<div class="shell">
    <aside class="shell__rail">
        <a class="shell__brand" href="04-home.html">
            <span data-lexi="idle" data-size="xs"></span>
            <span class="grow"><span class="t-h3" style="display:block">EN Practice</span><span class="t-micro muted">Mỗi ngày một bước</span></span>
        </a>
        <nav class="shell__nav" aria-label="Điều hướng chính">
            <div class="nav">
                <a class="nav__item" href="04-home.html" aria-current="page">${icon('home', 20)}<span>Trang chủ</span></a>
                <a class="nav__item" href="36-ai-chat.html">${icon('sparkle', 20)}<span>AI Coach</span></a>
                <a class="nav__item" href="16-ielts-list.html">${icon('target', 20)}<span>Luyện tập</span></a>
                <a class="nav__item" href="29-weekly-report.html">${icon('chart', 20)}<span>Tiến độ</span></a>
                <a class="nav__item" href="33-profile.html">${icon('user', 20)}<span>Cá nhân</span></a>
            </div>
            <div class="nav__group">Khác</div>
            <div class="nav">
                <a class="nav__item" href="06-path.html">${icon('target', 18)}<span>Lộ trình học</span></a>
                <a class="nav__item" href="08b-vocabulary-topics.html">${icon('book', 18)}<span>Chủ đề từ vựng</span></a>
                <a class="nav__item" href="12-dictionary.html">${icon('book', 18)}<span>Sổ tay từ vựng</span></a>
                <a class="nav__item" href="07-vocabulary-check.html">${icon('search', 18)}<span>Tra từ &amp; hỏi AI</span></a>
                <a class="nav__item" href="15-review.html">${icon('clock', 18)}<span>Ôn tập từ vựng</span></a>
                <a class="nav__item" href="21-writing-list.html">${icon('pen', 18)}<span>Luyện Writing</span></a>
                <a class="nav__item" href="24-speaking-list.html">${icon('mic', 18)}<span>Luyện Speaking</span></a>
                <a class="nav__item" href="27-custom-speaking.html">${icon('chat', 18)}<span>Hội thoại tự chọn</span></a>
                <a class="nav__item" href="08-vocabulary-list.html">${icon('book', 18)}<span>Từ vựng</span></a>
                <a class="nav__item" href="28-leaderboard.html">${icon('trophy', 18)}<span>Bảng xếp hạng</span></a>
                <a class="nav__item" href="31-rewards.html">${icon('gift', 18)}<span>Phần thưởng</span></a>
                <a class="nav__item" href="32-credits.html">${icon('coin', 18)}<span>Ví credit</span></a>
                <a class="nav__item" href="34-notifications.html">${icon('bell', 18)}<span>Thông báo</span></a>
                <a class="nav__item" href="35-settings.html">${icon('settings', 18)}<span>Cài đặt</span></a>
            </div>
        </nav>
        <div class="shell__foot">
            <div class="row g8" style="padding:0 4px">
                <span class="chip chip--amber">${icon('flame', 14)} 12 ngày</span>
                <span class="chip chip--teal">${icon('coin', 14)} 240</span>
            </div>
        </div>
    </aside>

    <div class="shell__main">
        <header class="shell__header">
            <div class="grow" style="min-width:0">
                <h1 class="t-h1 truncate">Chào Minh 👋</h1>
                <p class="t-micro muted">Thứ Ba, 13/10 · Còn 20 phút là đủ cho hôm nay</p>
            </div>
            <!-- The account block, once. This frame used to hand-roll its own bell and avatar as
                 well, so when the block was added to every header this one rendered two of each.
                 The hand-rolled pair is gone: one destination, one control. -->
            ${accountHeader()}
</header>

        <main class="shell__content shell__content--wide" id="main">

            <!-- Lexi greeting + the single primary decision synced directly from active IELTS Path -->
            <section class="card card--hero card--edge journal-paper pad-x greet">
                <button type="button" class="greet__lexi lexi-tap" data-lexi-tap data-lexi-bubble="home-lexi-note"
                    data-lexi-msgs="Còn 20 phút là đủ cho hôm nay · mình làm bước tiếp theo nhé!|Chuỗi 12 ngày giữ nhịp rất đều!|Hoàn thành Chặng 2 sẽ đóng dấu tem mới!"
                    aria-label="Chạm vào Lexi để đổi lời động viên">
                    ${lexi({ mood: 'hi', size: 'lg' })}
                </button>
                <div class="grow">
                    <div class="row g8 wrap" style="margin-bottom:10px">
                        <span class="chip chip--reading">${icon('target', 14)} IELTS Core 5.5–6.5</span>
                        <span class="chip chip--amber">Chặng 2 / 4</span>
                        <span class="chip chip--correct">Miễn phí</span>
                    </div>
                    <h2 class="t-h2">Chiến thuật &amp; Drill: True / False / Not Given</h2>
                    <p class="t-body muted" id="home-lexi-note" style="margin-top:4px">Bước tiếp theo trong lộ trình IELTS · khoảng 8 phút · +25 XP</p>
                    <div class="row g12 wrap" style="margin-top:16px">
                        <a class="btn btn--primary btn--lg" href="06g-ielts-strategy-lesson.html">${icon('play', 18)} Học tiếp ngay</a>
                        <a class="btn btn--ghost btn--lg" href="06-path.html">Xem toàn bộ lộ trình ${icon('arrowRight', 16)}</a>
                    </div>
                </div>
                <span class="passport-stamp hide-lg">
                    ${art({ name: 'stampPassport', size: 'sm' })}
                    <span><strong class="t-label" style="display:block">Chặng 1 ✓</strong><span class="t-micro">Đã đóng dấu</span></span>
                </span>
            </section>

            <div class="home-stats">
                ${stat('12', 'Chuỗi ngày', 'amber', 'flame')}
                ${stat('2,480', 'Tổng XP', 'teal', 'star')}
                ${stat('6.0', 'Band ước tính', '', 'chart')}
                ${stat('240', 'Credit', '', 'coin')}
            </div>

            <div class="home-cols">
                <!-- Today's plan: the actionable list, not a widget grid -->
                <section class="card card--edge pad-x">
                    <div class="between">
                        <h2 class="t-h2">Kế hoạch hôm nay</h2>
                        <span class="t-micro muted">1 / 4 xong</span>
                    </div>
                    <div style="margin:12px 0">${bar(25)}</div>
                    <ul class="stack g8">
                        ${[
                            ['book',       'vocab',     'Ôn 12 từ đến hạn', 'Xong · +30 XP', true],
                            ['headphones', 'listening', 'Listening Section 2', '8 phút · chưa làm', false],
                            ['pen',        'writing',   'Writing Task 2 — Environment', 'AI chấm · tốn 1 credit', false],
                            ['mic',        'speaking',  'Speaking Part 2 — Describe a place', '5 phút · ghi âm', false],
                        ].map(([ic, tone, t, m, done]) => `
                            <li class="task ${done ? 'task--done' : ''}">
                                <span class="skill-ic skill-ic--sm skill-ic--${tone}">${icon(ic, 18)}</span>
                                <span class="grow"><strong class="t-label" style="display:block">${t}</strong><span class="t-micro muted">${m}</span></span>
                                ${done ? `<span style="color:var(--correct)">${icon('check', 18)}</span>` : `<a class="btn btn--ghost btn--sm" href="06-path.html">Làm</a>`}
                            </li>`).join('')}
                    </ul>
                </section>

                <div class="stack g16">
                    <!-- Weak skills, honest data -->
                    <section class="card card--edge pad-x">
                        <div class="between g8">
                            <h2 class="t-h3">Cần cải thiện</h2>
                            ${lexi({ mood: 'think', size: 'xs' })}
                        </div>
                        <ul class="stack g12" style="margin-top:12px">
                            ${[
                                ['Matching Headings', 42, 'wrong'],
                                ['True / False / Not Given', 58, 'attention'],
                                ['Từ vựng học thuật', 61, 'attention'],
                            ].map(([t, v, tone]) => `
                                <li>
                                    <div class="between"><span class="t-micro soft">${t}</span><span class="t-micro mono">${v}%</span></div>
                                    <div style="margin-top:4px">${bar(v, tone === 'wrong' ? '' : 'amber')}</div>
                                </li>`).join('')}
                        </ul>
                        <a class="btn btn--ghost btn--sm btn--block" style="margin-top:14px" href="15-review.html">Ôn phần yếu</a>
                    </section>

                    <!-- Streak heatmap, calm ink not a dare -->
                    <section class="card card--edge pad-x">
                        <div class="between wrap g8">
                            <span class="row g8 center">${art({ name: 'badgeLantern', size: 'xs' })}<h2 class="t-h3">Nhịp học 5 tuần</h2></span>
                            <span class="t-micro muted">2 ngày nghỉ phép còn lại</span>
                        </div>
                        <div class="heat" style="margin-top:12px" role="img" aria-label="Mật độ học 5 tuần gần nhất">
                            ${Array.from({ length: 35 }, (_, i) => {
                                const lvl = [0,1,2,3,2,1,0][i % 7];
                                return `<span class="heat__c" data-l="${i % 5 === 3 ? 3 : lvl}"></span>`;
                            }).join('')}
                        </div>
                    </section>
                </div>
            </div>

            <!-- Daily plan as a bottom sheet, inline for review -->
            <section class="card card--edge pad-x">
                <div class="between">
                    <h2 class="t-h3">Gợi ý cho bạn</h2>
                    <a class="t-micro" href="16-ielts-list.html">Xem tất cả</a>
                </div>
                <div class="grid g-auto" style="margin-top:12px">
                    ${[
                        ['18-ielts-take.html',     'headphones', 'listening', 'Listening Section 3', '12 phút'],
                        ['09-vocabulary-take.html','book',       'vocab',     'Test từ vựng chủ đề Education', '8 phút'],
                        ['22-writing-take.html',   'pen',        'writing',   'Writing Task 1 — Bar chart', '20 phút'],
                    ].map(([h, ic, tone, t, m]) => `
                        <a class="rec" href="${h}">
                            <span class="skill-ic skill-ic--sm skill-ic--${tone}">${icon(ic, 18)}</span>
                            <span class="grow"><strong class="t-label" style="display:block">${t}</strong><span class="t-micro muted">${m}</span></span>
                            ${icon('arrowRight', 16)}
                        </a>`).join('')}
                </div>
            </section>
        </main>

        <nav class="tabbar only-mobile" aria-label="Điều hướng chính">
            <a class="tabbar__item" href="04-home.html" aria-current="page">${icon('home', 22)}<span>Trang chủ</span></a>
            <a class="tabbar__item" href="36-ai-chat.html">${icon('sparkle', 22)}<span>AI Coach</span></a>
            <a class="tabbar__item" href="16-ielts-list.html">${icon('target', 22)}<span>Luyện tập</span></a>
            <a class="tabbar__item" href="29-weekly-report.html">${icon('chart', 22)}<span>Tiến độ</span></a>
            <a class="tabbar__item" href="33b-account-menu.html">${icon('menu', 22)}<span>Thêm</span></a>
        </nav>
    </div>
    ${lexiFab()}
</div>`,
    style: `
.greet { display: flex; gap: 20px; align-items: flex-start; }
.greet__lexi { flex: 0 0 auto; }
@media (max-width: 767px) { .greet { flex-direction: column; align-items: center; text-align: center; } .greet .bubble { text-align: left; } }
.home-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; }
@media (max-width: 900px) { .home-stats { grid-template-columns: repeat(2, 1fr); } }
.home-cols { display: grid; grid-template-columns: 1.15fr .85fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1023px) { .home-cols { grid-template-columns: 1fr; } }
.task { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 2px solid var(--border); border-radius: var(--r-control); }
.task--done { background: var(--surface-alt); border-color: transparent; opacity: .8; }
.task__ic { width: 34px; height: 34px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--teal-soft); color: var(--teal); flex: 0 0 auto; }
/* An inner row inside a card is a row, not a second card: border + tint only. */
.rec { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: var(--r-control); background: var(--surface-alt); color: inherit; }
.rec:hover { background: color-mix(in srgb, var(--teal) 10%, var(--surface-alt)); }
.rec__ic { color: var(--teal); flex: 0 0 auto; }
.heat { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
.heat__c { aspect-ratio: 1; border-radius: 5px; background: var(--surface-alt); }
.heat__c[data-l='1'] { background: color-mix(in srgb, var(--teal) 32%, var(--surface-alt)); }
.heat__c[data-l='2'] { background: color-mix(in srgb, var(--teal) 62%, var(--surface-alt)); }
.heat__c[data-l='3'] { background: var(--teal); }
`,
},

/* ==================================================================== 05 */
'05-daily-plan': {
    file: '05-daily-plan.html',
    title: 'Kế hoạch học hôm nay',
    subtitle: 'Bottom sheet · 4 nhiệm vụ',
    group: 'Học hằng ngày',
    note: 'Sheet 28px radius · không có nav',
    body: `
<div class="sheet-stage">
    <!-- The Home screen dimmed behind the sheet, so the sheet is judged in context -->
    <div class="sheet-bg" aria-hidden="true">
        <div class="container" style="padding-top:32px">
            <div class="sk" style="width:220px;height:28px"></div>
            <div class="sk" style="width:100%;height:150px;margin-top:16px;border-radius:var(--r-hero)"></div>
            <div class="grid g-4" style="margin-top:16px">
                ${Array.from({ length: 4 }, () => '<div class="sk" style="height:88px;border-radius:var(--r-card)"></div>').join('')}
            </div>
        </div>
    </div>

    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet__grab" aria-hidden="true"></div>
        <header class="sheet__head">
            <div class="row g12">
                <span data-lexi="explain" data-size="sm"></span>
                <div class="grow">
                    <h2 class="t-h2" id="sheet-title">Kế hoạch hôm nay</h2>
                    <p class="t-micro muted">4 nhiệm vụ · khoảng 32 phút</p>
                </div>
                <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Đóng">${icon('cross', 18)}</button>
            </div>
            <div style="margin-top:14px">${bar(25, 'amber')}</div>
            <div class="between" style="margin-top:6px">
                <span class="t-micro muted">1 / 4 xong</span>
                <span class="t-micro" style="color:var(--attention)">+120 XP còn lại</span>
            </div>
        </header>

        <div class="sheet__body">
            ${[
                ['check', 'Ôn 12 từ đến hạn', 'Ôn ngắt quãng · 4 phút', 'Xong', true, ''],
                ['headphones', 'Listening Section 2', '8 phút · 10 câu', 'Làm', false, '18-ielts-take.html'],
                ['pen', 'Writing Task 2 — Environment', 'AI chấm theo 4 tiêu chí · tốn 1 credit', 'Làm', false, '22-writing-take.html'],
                ['mic', 'Speaking Part 2', 'Describe a place you like · 5 phút', 'Làm', false, '25-speaking-take.html'],
            ].map(([ic, t, m, cta, done, href], i) => `
                <article class="plan ${done ? 'plan--done' : ''}">
                    <span class="plan__step mono">${i + 1}</span>
                    <span class="plan__ic">${icon(ic, 20)}</span>
                    <div class="grow">
                        <strong class="t-h3" style="display:block">${t}</strong>
                        <span class="t-micro muted">${m}</span>
                    </div>
                    ${done
                        ? `<span class="chip chip--correct">${icon('check', 14)} ${cta}</span>`
                        : `<a class="btn btn--primary btn--sm" href="${href}">${cta}</a>`}
                </article>`).join('')}

            <p class="t-micro muted" style="text-align:center;margin-top:8px">
                Kế hoạch được điều chỉnh theo kết quả gần nhất. Bạn có thể bỏ qua bất kỳ nhiệm vụ nào.
            </p>
        </div>

        <footer class="sheet__foot">
            <button class="btn btn--ghost btn--block" type="button">Để mai làm</button>
        </footer>
    </div>
</div>`,
    style: `
.sheet-stage { min-height: 100vh; position: relative; background: var(--canvas); display: flex; flex-direction: column; justify-content: flex-end; }
.sheet-bg { position: absolute; inset: 0; overflow: hidden; opacity: .5; }
.sheet {
    position: relative; width: 100%; max-width: 640px; margin-inline: auto;
    background: var(--surface); border: 2px solid var(--border-strong); border-bottom: 0;
    border-radius: var(--r-hero) var(--r-hero) 0 0;
    box-shadow: 0 -8px 40px -12px rgb(20 35 43 / .35);
    max-height: 88vh; display: flex; flex-direction: column;
}
.sheet__grab { width: 46px; height: 5px; border-radius: 999px; background: var(--border-strong); margin: 10px auto 0; }
.sheet__head { padding: 12px 20px 16px; border-bottom: 2px solid var(--border); }
.sheet__body { padding: 16px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.sheet__foot { padding: 14px 20px calc(14px + env(safe-area-inset-bottom, 0px)); border-top: 2px solid var(--border); }
.plan { display: flex; align-items: center; gap: 12px; padding: 12px; border: 2px solid var(--border); border-radius: var(--r-card); }
.plan--done { background: var(--surface-alt); border-color: transparent; }
.plan--done .t-h3 { text-decoration: line-through; opacity: .7; }
.plan__step { width: 24px; text-align: center; color: var(--ink-faint); }
.plan__ic { width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); flex: 0 0 auto; }
@media (min-width: 1024px) { .sheet { border-radius: var(--r-hero); border-bottom: 2px solid var(--border-strong); margin-bottom: 24px; } .sheet__grab { display: none; } }
`,
},

/* ==================================================================== 06 */
'06-path': {
    file: '06-path.html',
    title: 'Lộ trình IELTS',
    subtitle: '2 panel (Trái: Path · Phải: Tổng quan & Củng cố) · hướng icon gọn mắt',
    group: 'Học hằng ngày',
    note: 'Bố cục 2 panel trên desktop ≥1024px (container wide, ~62% Path trái + 340px Aside sticky phải); dưới 1024px gộp Panel Phải vào 1 thanh tóm tắt + nút mở sheet để thấy ngay Chặng & Node đầu tiên · thiết kế hướng icon, tối giản chữ thừa · Action Card mở inline ngay dưới Node ở Panel Trái · thanh Chặng nằm ngang đầu Panel Trái (cuộn ngang mượt cho Marathon 8–10 chặng) · Exam Sprint tích hợp thành 1 RowBox bật/tắt ngay trong card Tổng quan ở Panel Phải · Diagnostic & Progression dùng chung 1 slot ngữ cảnh cuối Panel Phải để không chồng banner · 0 card lồng card',
    body: shell({
        active: 'home',
        title: 'Lộ trình của bạn',
        subtitle: 'IELTS Core 5.5–6.5 · Chặng 2 / 4',
        container: 'wide',
        body: `
            <!-- Slim top bar: Multi-Path switcher + Track picker trigger -->
            <div class="between wrap g8" style="margin-bottom:14px">
                <nav class="pills" aria-label="Chọn lộ trình">
                    <a class="pill" href="06-path.html" aria-current="page">${icon('target', 16)} Lộ trình IELTS</a>
                    <a class="pill" href="06b-vocabulary-path.html">${icon('book', 16)} Lộ trình Từ vựng</a>
                </nav>
                <div class="row g8">
                    <button class="btn btn--ghost btn--sm" type="button" data-reveal="ielts-track-sheet" data-announce="Mở chọn lộ trình IELTS">
                        IELTS Core 5.5–6.5 ${icon('chevronDown', 15)}
                    </button>
                </div>
            </div>

            <!-- Collapsible Track Picker: 3 compact icon/chip-first groups -->
            <section class="card card--raised pad" id="ielts-track-sheet" hidden style="margin-bottom:16px" aria-label="Chọn lộ trình IELTS">
                <div class="between wrap g8" style="margin-bottom:10px">
                    <strong class="t-label">Chọn Track IELTS</strong>
                    <button class="btn btn--ghost btn--sm" type="button" data-dismiss="ielts-track-sheet">${icon('cross', 15)} Đóng</button>
                </div>
                <div class="itrack-grid">
                    <div>
                        <span class="t-micro muted" style="display:block;margin-bottom:6px;font-weight:700">Tổng hợp 4 kỹ năng</span>
                        <div class="stack g8">
                            ${[
                                ['IELTS Foundation', '4.5→5.5', 100, '20/20', false],
                                ['IELTS Core', '5.5→6.5', 30, '6/20', true],
                                ['IELTS Target', '6.5→7.5+', 0, '0/20', false],
                            ].map(([name, band, pct, count, active]) => `
                                <button class="rowbox rowbox--between itrack-opt ${active ? 'itrack-opt--on' : ''}" type="button" data-dismiss="ielts-track-sheet">
                                    <span class="grow" style="text-align:left;min-width:0">
                                        <span class="row g8 wrap">
                                            <strong class="t-label">${name}</strong>
                                            <span class="chip chip--teal">${band}</span>
                                        </span>
                                        <span class="itrack-opt__bar">${bar(pct, active ? 'amber' : '')}</span>
                                    </span>
                                    <span class="t-micro mono muted">${count}</span>
                                    ${active ? `<span style="color:var(--teal)">${icon('check', 16)}</span>` : ''}
                                </button>`).join('')}
                        </div>
                    </div>
                    <div>
                        <span class="t-micro muted" style="display:block;margin-bottom:6px;font-weight:700">Chuyên sâu kỹ năng</span>
                        <div class="stack g8">
                            ${[
                                ['Writing Booster', 'Writing', '6.0→7.0', 0, '0/15'],
                                ['Speaking Fluency', 'Speaking', '5.5→7.0', 0, '0/15'],
                                ['R & L Speed', 'R & L', '6.0→7.5', 0, '0/15'],
                            ].map(([name, skillChip, band, pct, count]) => `
                                <button class="rowbox rowbox--between itrack-opt" type="button" data-dismiss="ielts-track-sheet">
                                    <span class="grow" style="text-align:left;min-width:0">
                                        <span class="row g8 wrap">
                                            <strong class="t-label">${name}</strong>
                                            <span class="chip chip--amber">${skillChip}</span>
                                            <span class="chip chip--teal">${band}</span>
                                        </span>
                                        <span class="itrack-opt__bar">${bar(pct, '')}</span>
                                    </span>
                                    <span class="t-micro mono muted">${count}</span>
                                </button>`).join('')}
                        </div>
                    </div>
                    <div>
                        <span class="t-micro muted" style="display:block;margin-bottom:6px;font-weight:700">Chặng dài hạn · Marathon</span>
                        <div class="stack g8">
                            ${[
                                ['IELTS Marathon', '8 tuần', '4.5→6.5', 0, '0/64'],
                                ['IELTS Mastery', '12 tuần', '6.0→7.5+', 0, '0/80'],
                            ].map(([name, weeksChip, band, pct, count]) => `
                                <button class="rowbox rowbox--between itrack-opt" type="button" data-dismiss="ielts-track-sheet">
                                    <span class="grow" style="text-align:left;min-width:0">
                                        <span class="row g8 wrap">
                                            <strong class="t-label">${name}</strong>
                                            <span class="chip chip--amber">${weeksChip}</span>
                                            <span class="chip chip--teal">${band}</span>
                                        </span>
                                        <span class="itrack-opt__bar">${bar(pct, '')}</span>
                                    </span>
                                    <span class="t-micro mono muted">${count}</span>
                                </button>`).join('')}
                        </div>
                    </div>
                </div>
                <div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--border)">
                    <a class="btn btn--ghost btn--sm btn--block" href="06h-ielts-diagnostic.html">
                        ${icon('sparkle', 15)} Đo đầu vào IELTS
                    </a>
                </div>
            </section>

            <!-- Mobile/Tablet (<1024px) ultra-compact summary bar opening Right Panel sheet -->
            <div class="rowbox between wrap g8 ipath-mbar" style="margin-bottom:14px">
                <span class="row g8 wrap">
                    <span class="chip chip--teal">5.5→6.5</span>
                    <span class="t-micro mono" style="font-weight:800">29%</span>
                    <span class="chip chip--amber">${icon('flag', 13)} 18d</span>
                </span>
                <button class="btn btn--secondary btn--sm" type="button" data-reveal="ipath-aside" data-announce="Mở tổng quan và củng cố">
                    ${icon('chart', 15)} Tổng quan &amp; Củng cố
                </button>
            </div>

            <!-- 2-PANEL SPLIT: Left = Path (Stages + Nodes + Inline Action Card) | Right = Sticky Overview & Controls -->
            <div class="ipath-split">
                <!-- ==================== LEFT PANEL: PATH ==================== -->
                <div class="ipath-main">
                    <!-- Horizontal Stage Bar (scrollable for 8-10 Marathon stages) -->
                    <div class="istages" role="tablist" aria-label="Các chặng trong lộ trình IELTS" data-tabs="istage">
                        <button class="istage" type="button" role="tab" id="istage-1-tab" aria-controls="istage-1" aria-selected="false" data-tab="istage-1">
                            <span class="istage__badge istage__badge--done">${icon('check', 14)}</span>
                            <span class="istage__meta"><strong class="t-label">Chặng 1</strong><span class="t-micro muted">Đọc · 6/6</span></span>
                        </button>
                        <button class="istage" type="button" role="tab" id="istage-2-tab" aria-controls="istage-2" aria-selected="true" data-tab="istage-2">
                            <span class="istage__badge istage__badge--cur">2</span>
                            <span class="istage__meta"><strong class="t-label">Chặng 2</strong><span class="t-micro muted">Viết · 1/6</span></span>
                        </button>
                        <button class="istage" type="button" role="tab" id="istage-3-tab" aria-controls="istage-3" aria-selected="false" data-tab="istage-3">
                            <span class="istage__badge">${icon('lock', 14)}</span>
                            <span class="istage__meta"><strong class="t-label">Chặng 3</strong><span class="t-micro muted">Nói · 0/6</span></span>
                        </button>
                        <button class="istage" type="button" role="tab" id="istage-4-tab" aria-controls="istage-4" aria-selected="false" data-tab="istage-4">
                            <span class="istage__badge">${icon('trophy', 14)}</span>
                            <span class="istage__meta"><strong class="t-label">Chặng 4</strong><span class="t-micro muted">Mock · 0/6</span></span>
                        </button>
                    </div>

                    <!-- ============ STAGE 2 (ACTIVE) ============ -->
                    <section id="istage-2" data-panel="istage-2" role="tabpanel" aria-labelledby="istage-2-tab" style="margin-top:14px">
                        <div class="rowbox between wrap g8" style="margin-bottom:18px">
                            <strong class="t-label">Chặng 2 · Writing &amp; Reading</strong>
                            <span class="chip chip--amber">1 / 6</span>
                        </div>

                        <!-- Interactive alternating path nodes + dashed Flight Trail + inline Action Card (1A) -->
                        <div class="path" data-tabs="in">
                            ${[
                                ['in-1', 'done', 'check', 'Chiến thuật · Overview & PEEL', '3p', 'done', false, false, false, false, 'writing'],
                                ['in-2', 'current', 'play', 'Chiến thuật · True / False / NG', '3p', '0', true, true, true, false, 'reading'],
                                ['in-3', 'open', 'book', 'Từ vựng · Academic B2', '5p', '0', false, false, false, false, 'vocab'],
                                ['in-4', 'open', 'target', 'Reading Drill · TFNG', '8p', '0', false, false, true, false, 'reading'],
                                ['in-5', 'open', 'pen', 'Writing Task 1 · Biểu đồ cột', '20p', '1', false, false, false, false, 'writing'],
                                ['in-6', 'milestone', 'trophy', 'Checkpoint Chặng 2', '18p', '0', false, false, false, true, ''],
                            ].map(([id, state, ic, t, dur, cost, selected, showLexi, priorityFix, capstone, skillTone], i) => `
                                ${i > 0 ? `<span class="path__seg path__seg--flight ${i === 1 ? 'path__seg--done' : ''}" aria-hidden="true"></span>` : ''}
                                <div class="path__row ${i % 2 ? 'path__row--right' : ''}">
                                    <button class="path__node path__node--${state === 'open' ? 'open' : state}" type="button" data-tab="${id}"
                                        aria-selected="${selected ? 'true' : 'false'}" aria-label="${t} — ${dur}">
                                        ${state === 'current' ? '<span class="path__ring" aria-hidden="true"></span>' : ''}
                                        ${capstone ? art({ name: 'stampPassport', size: 'sm' }) : icon(ic, 24)}
                                    </button>
                                    <div class="path__label grow">
                                        ${(priorityFix || capstone || skillTone) ? `<span class="row g4 wrap ${i % 2 ? 'path__chips--right' : ''}" style="margin-bottom:4px">
                                            ${skillTone ? `<span class="chip chip--${skillTone}">${skillTone === 'reading' ? 'Reading' : skillTone === 'writing' ? 'Writing' : 'Từ vựng'}</span>` : ''}
                                            ${priorityFix ? `<span class="chip chip--amber">${icon('sparkle', 12)} Ưu tiên</span>` : ''}
                                            ${capstone ? `<span class="chip chip--teal">${icon('trophy', 12)} Capstone</span>` : ''}
                                        </span>` : ''}
                                        <strong class="t-label">${t}</strong>
                                        <span class="t-micro mono muted path__meta ${i % 2 ? 'path__chips--right' : ''}">
                                            <span>${dur}</span>
                                            ${cost === 'done'
                                                ? `<span>·</span><span aria-label="Đã xong">${icon('check', 13)}</span>`
                                                : cost !== '0'
                                                    ? `<span>·</span><span class="ic-cost" aria-label="${cost} credit">${icon('coin', 13)} ${cost}</span>`
                                                    : ''}
                                        </span>
                                    </div>
                                    ${showLexi ? `<button type="button" class="path__lexi lexi-tap" data-lexi-tap aria-label="Lexi đang đồng hành">${lexi({ mood: 'studyChill', size: 'sm' })}</button>` : ''}
                                </div>
                                <div class="inode-pop" data-panel="${id}" ${selected ? '' : 'hidden'}>
                                    <div class="card card--raised pad">
                                        <div class="between wrap g8">
                                            <strong class="t-h3" style="min-width:0">${t}</strong>
                                            ${state === 'done'
                                                ? `<span class="chip chip--correct">${icon('check', 14)} Đã xong</span>`
                                                : state === 'milestone'
                                                    ? `<span class="chip chip--amber">${icon('trophy', 14)} Mở Chặng 3</span>`
                                                    : id === 'in-5'
                                                        ? `<span class="chip chip--amber" aria-label="1 credit">${icon('coin', 14)} 1</span>`
                                                        : `<span class="chip chip--teal">+25 XP</span>`}
                                        </div>
                                        <div class="row g8 wrap" style="margin-top:12px">
                                            ${id === 'in-2' || id === 'in-1'
                                                ? `<a class="btn btn--primary btn--sm grow" href="06g-ielts-strategy-lesson.html">${state === 'done' ? 'Ôn lại' : 'Bắt đầu'} ${icon('arrowRight', 15)}</a>`
                                                : id === 'in-3'
                                                    ? `<a class="btn btn--primary btn--sm grow" href="06c-vocabulary-lesson.html">Học từ vựng ${icon('arrowRight', 15)}</a>`
                                                    : id === 'in-4'
                                                        ? `<a class="btn btn--primary btn--sm grow" href="18-ielts-take.html">Làm Drill ${icon('arrowRight', 15)}</a>`
                                                        : id === 'in-5'
                                                            ? `<a class="btn btn--primary btn--sm grow" href="22-writing-take.html">Viết bài ${icon('arrowRight', 15)}</a>`
                                                            : `<a class="btn btn--secondary btn--sm grow" href="18-ielts-take.html">Làm Checkpoint ${icon('arrowRight', 15)}</a>`}
                                        </div>
                                    </div>
                                </div>`).join('')}
                        </div>
                    </section>

                    <!-- ============ STAGE 1 (COMPLETED) ============ -->
                    <section id="istage-1" data-panel="istage-1" role="tabpanel" aria-labelledby="istage-1-tab" style="margin-top:14px" hidden>
                        <div class="rowbox between wrap g8" style="margin-bottom:14px">
                            <span class="row g8 center">
                                <span class="passport-stamp passport-stamp--teal" style="padding:4px 10px 4px 6px">${art({ name: 'stampPassport', size: 'xs' })}<strong class="t-micro">Đã đóng dấu</strong></span>
                                <strong class="t-label">Chặng 1 · Reading &amp; Listening</strong>
                            </span>
                            <span class="chip chip--correct">${icon('check', 14)} 6 / 6</span>
                        </div>
                        <div class="stack g8">
                            ${[
                                ['Chiến thuật · Skimming & Scanning', '3p', '0', '100%'],
                                ['Từ vựng · Environment', '5p', '0', '✓'],
                                ['Reading Drill · Single Choice', '8p', '0', '88%'],
                                ['Listening Drill · Form Completion', '8p', '0', '75%'],
                                ['Listening Section 2', '15p', '0', '80%'],
                                ['Checkpoint Chặng 1', '18p', '0', '6.0'],
                            ].map(([title, dur, cost, score]) => `
                                <div class="rowbox between wrap g8">
                                    <span class="row g12 grow" style="min-width:0">
                                        <span class="istage__badge istage__badge--done">${icon('check', 14)}</span>
                                        <span style="min-width:0"><strong class="t-label" style="display:block">${title}</strong><span class="t-micro mono muted path__meta">${dur}${cost !== '0' ? ` · <span class="ic-cost" aria-label="${cost} credit">${icon('coin', 12)} ${cost}</span>` : ''}</span></span>
                                    </span>
                                    <span class="chip chip--correct">${score}</span>
                                </div>`).join('')}
                        </div>
                    </section>

                    <!-- ============ STAGE 3 (LOCKED) ============ -->
                    <section id="istage-3" data-panel="istage-3" role="tabpanel" aria-labelledby="istage-3-tab" style="margin-top:14px" hidden>
                        <div class="rowbox between wrap g8" style="margin-bottom:14px">
                            <span class="row g8 wrap">
                                <span class="istage__badge">${icon('lock', 14)}</span>
                                <strong class="t-label">Chặng 3 · Speaking Part 2</strong>
                                <span class="chip">≥75% + Checkpoint</span>
                            </span>
                            <button class="btn btn--ghost btn--sm" type="button" data-tab="istage-2">Về Chặng 2</button>
                        </div>
                        <div class="stack g8">
                            ${[
                                ['Chiến thuật · Cue Card 1 phút', '3p', '0'],
                                ['Speaking Part 2 · Memorable journey', '8p', '1'],
                                ['Speaking Hội thoại AI · Education', '10p', '1'],
                                ['Checkpoint Chặng 3 · Speaking', '12p', '1'],
                            ].map(([title, dur, cost]) => `
                                <div class="rowbox between wrap g8" style="opacity:.72">
                                    <span class="row g12 grow">
                                        <span class="istage__badge">${icon('lock', 14)}</span>
                                        <span><strong class="t-label" style="display:block">${title}</strong><span class="t-micro mono muted path__meta">${dur}${cost !== '0' ? ` · <span class="ic-cost" aria-label="${cost} credit">${icon('coin', 12)} ${cost}</span>` : ''}</span></span>
                                    </span>
                                </div>`).join('')}
                        </div>
                    </section>

                    <!-- ============ STAGE 4 (FINAL MILESTONE) ============ -->
                    <section id="istage-4" data-panel="istage-4" role="tabpanel" aria-labelledby="istage-4-tab" style="margin-top:14px" hidden>
                        <div class="rowbox between wrap g8" style="margin-bottom:14px">
                            <span class="row g8 wrap">
                                <span class="istage__badge">${icon('trophy', 14)}</span>
                                <strong class="t-label">Chặng 4 · Full Mock 6.5</strong>
                            </span>
                            <button class="btn btn--ghost btn--sm" type="button" data-tab="istage-2">Về Chặng 2</button>
                        </div>
                        <div class="stack g8">
                            ${[
                                ['Reading Full Section', '20p', '0'],
                                ['Listening Full Section', '15p', '0'],
                                ['Writing Task 2 · Full Essay', '40p', '1'],
                                ['Capstone cuối Track · Mini-Mock 6.5', '35p', '0'],
                            ].map(([title, dur, cost]) => `
                                <div class="rowbox between wrap g8" style="opacity:.72">
                                    <span class="row g12 grow">
                                        <span class="istage__badge">${icon('lock', 14)}</span>
                                        <span><strong class="t-label" style="display:block">${title}</strong><span class="t-micro mono muted path__meta">${dur}${cost !== '0' ? ` · <span class="ic-cost" aria-label="${cost} credit">${icon('coin', 12)} ${cost}</span>` : ''}</span></span>
                                    </span>
                                </div>`).join('')}
                        </div>
                    </section>
                </div>

                <!-- ==================== RIGHT PANEL: STICKY OVERVIEW & CONTROLS ==================== -->
                <aside class="ipath-aside" id="ipath-aside" hidden aria-label="Tổng quan và công cụ lộ trình">
                    <div class="between ipath-aside__mhead">
                        <strong class="t-label">Tổng quan &amp; Củng cố</strong>
                        <button class="btn btn--ghost btn--sm" type="button" data-dismiss="ipath-aside">${icon('cross', 15)} Đóng</button>
                    </div>

                    <!-- Card 1: Track Overview + Lexi Band Rank + Pacing + Integrated Exam Sprint Toggle -->
                    <section class="card card--edge journal-paper pad">
                        <div class="row g12 center">
                            ${lexi({ mood: 'rankTryhard', size: 'md', label: 'Lexi Band 5.5 đến 6.5' })}
                            <div class="grow" style="min-width:0">
                                <div class="row g4 wrap">
                                    <span class="chip chip--teal">5.5 → 6.5</span>
                                    <span class="chip chip--amber">${icon('star', 13)} +310</span>
                                </div>
                                <div class="between wrap g4" style="margin-top:6px">
                                    <h2 class="t-h3">IELTS Core</h2>
                                    <span class="t-micro mono" style="font-weight:800">29%</span>
                                </div>
                            </div>
                        </div>
                        <div style="margin-top:8px">${bar(29, 'amber')}</div>

                        <!-- Icon-first 2-tile pacing metrics -->
                        <div class="grid g-2" style="margin-top:12px">
                            <div class="rowbox row g8">
                                <span style="color:var(--teal)">${icon('clock', 16)}</span>
                                <span style="min-width:0">
                                    <strong class="t-label mono" style="display:block">30p/ngày</strong>
                                    <span class="t-micro muted">~4 tuần</span>
                                </span>
                            </div>
                            <div class="rowbox row g8">
                                <span style="color:var(--attention)">${icon('flag', 16)}</span>
                                <span style="min-width:0">
                                    <strong class="t-label mono" style="display:block">18 ngày</strong>
                                    <span class="t-micro muted">tới kỳ thi</span>
                                </span>
                            </div>
                        </div>

                        <!-- Exam Sprint toggle integrated inside Overview card (when <= 21 days) -->
                        <div class="rowbox between g8 ipath-sprint-row" style="margin-top:10px">
                            <span class="row g8" style="min-width:0">
                                <span style="color:var(--attention)">${icon('flame', 16)}</span>
                                <strong class="t-label">Chế độ Nước rút</strong>
                            </span>
                            <button class="btn btn--secondary btn--sm" type="button" data-toggle aria-pressed="false">Bật</button>
                        </div>

                        <!-- Quick icon actions -->
                        <div class="grid g-2" style="margin-top:12px;padding-top:12px;border-top:2px solid var(--border)">
                            <a class="btn btn--ghost btn--sm" href="06j-ielts-readiness.html">${icon('chart', 15)} Độ sẵn sàng</a>
                            <a class="btn btn--ghost btn--sm" href="35-settings.html">${icon('settings', 15)} Mục tiêu</a>
                        </div>
                    </section>

                    <!-- Card 2: Adaptive Remedial (icon-first compact rows) -->
                    <section class="card card--edge pad" style="border-color:var(--amber)" aria-label="Ưu tiên sửa lỗi">
                        <div class="between wrap g8" style="margin-bottom:10px">
                            <span class="chip chip--amber">${icon('sparkle', 13)} Ưu tiên sửa</span>
                            ${lexi({ mood: 'think', size: 'xs' })}
                        </div>
                        <div class="stack g8">
                            <div class="rowbox between g8">
                                <span style="min-width:0">
                                    <strong class="t-label" style="display:block">Reading · TFNG</strong>
                                    <span class="t-micro mono muted">42% · 6p</span>
                                </span>
                                <a class="btn btn--secondary btn--icon btn--sm" href="18-ielts-take.html" aria-label="Sửa lỗi Reading TFNG">${icon('arrowRight', 15)}</a>
                            </div>
                        </div>
                        <div class="row g8 wrap" style="margin-top:10px">
                            <span class="chip chip--writing" aria-label="Writing TR 5.0/6.5">${icon('pen', 12)} TR 5.0/6.5</span>
                            <span class="chip chip--speaking" aria-label="Speaking GRA 4.5/6.5">${icon('mic', 12)} GRA 4.5/6.5</span>
                        </div>
                    </section>

                    <!-- Card 3: Single contextual slot (Diagnostic OR Track-Completed Progression) -->
                    <section class="card card--flat pad ipath-diag" aria-label="Đánh giá đầu vào IELTS">
                        <div class="row g12">
                            ${lexi({ mood: 'reading', size: 'xs' })}
                            <div class="grow" style="min-width:0">
                                <strong class="t-label" style="display:block">Đo đầu vào</strong>
                                <span class="t-micro mono muted">~10p</span>
                            </div>
                            <a class="btn btn--primary btn--sm" href="06h-ielts-diagnostic.html">Đo ngay ${icon('arrowRight', 14)}</a>
                        </div>
                    </section>
                </aside>
            </div>
        `,
    }),
    style: `
.ipath-split { display: flex; flex-direction: column; gap: 16px; }
.ipath-main { min-width: 0; }
.ipath-aside { display: flex; flex-direction: column; gap: 14px; }
.ipath-aside[hidden] { display: none; }
.ipath-mbar { display: flex; }
.ipath-aside__mhead { display: flex; }
@media (min-width: 1024px) {
    .ipath-split { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 24px; align-items: start; }
    .ipath-aside, .ipath-aside[hidden] { display: flex !important; position: sticky; top: 84px; }
    .ipath-mbar, .ipath-aside__mhead { display: none; }
}
.itrack-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
@media (min-width: 900px) { .itrack-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.ipath-diag { border: 2px dashed var(--teal); background: var(--teal-soft); }
.ipath-sprint-row { border: 2px solid var(--amber); background: var(--amber-soft); }
.itrack-opt { width: 100%; cursor: pointer; text-align: left; }
.itrack-opt--on { border: 2px solid var(--teal); background: var(--teal-soft); }
.itrack-opt__bar { display: block; margin-top: 6px; }
.istages { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
.istages::-webkit-scrollbar { display: none; }
.istage {
    flex: 0 0 auto; min-width: 132px;
    display: flex; align-items: center; gap: 8px; padding: 8px 10px;
    border-radius: var(--r-control); border: 2px solid var(--border);
    background: var(--surface); text-align: left; cursor: pointer;
    box-shadow: 0 2px 0 0 var(--border);
}
@media (min-width: 768px) {
    .istages:not(.istages--long) { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); overflow: visible; }
    .istages:not(.istages--long) .istage { min-width: 0; }
}
.istage[aria-selected='true'] {
    border-color: var(--teal); background: var(--teal-soft);
    box-shadow: 0 2px 0 0 var(--teal);
}
.istage__meta { min-width: 0; display: flex; flex-direction: column; }
.istage__badge {
    width: 26px; height: 26px; border-radius: var(--r-chip); flex: 0 0 auto;
    display: grid; place-items: center;
    background: var(--surface-alt); color: var(--ink-muted);
    font-family: var(--font-mono); font-size: .75rem; font-weight: 800;
}
.istage__badge--done { background: var(--correct-soft); color: var(--correct); }
.istage__badge--cur  { background: var(--teal); color: var(--on-teal); }
.path { display: flex; flex-direction: column; align-items: center; }
.path__seg--flight { width: 0; height: 34px; background: transparent; border-left: 3px dashed var(--border-strong); border-radius: 0; }
.path__seg--done { border-left-color: var(--correct); }
.path__seg--flight { width: 0; height: 34px; background: transparent; border-left: 3px dashed var(--border-strong); border-radius: 0; }
.path__seg--done   { border-left-color: var(--teal); }
.path__row { display: flex; align-items: center; gap: 14px; width: 100%; max-width: 460px; }
.path__row--right { flex-direction: row-reverse; text-align: right; }
.path__chips--right { justify-content: flex-end; }
.path__meta { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ic-cost { display: inline-flex; align-items: center; gap: 3px; }
.path__label strong { display: block; }
.path__node { flex: 0 0 auto; position: relative; }
.path__node--open {
    width: 72px; height: 72px; border-radius: 999px;
    border: 3px solid var(--teal); background: var(--surface); color: var(--teal);
    display: grid; place-items: center; cursor: pointer;
    box-shadow: 0 var(--edge) 0 0 var(--teal-strong);
}
.path__lexi { flex: 0 0 auto; }
.inode-pop { width: 100%; max-width: 460px; margin: 12px 0 6px; }
@media (max-width: 479px) { .path__row { gap: 12px; } .path__lexi { display: none; } }
`,
},

/* =================================================================== 06g */
'06g-ielts-strategy-lesson': {
    file: '06g-ielts-strategy-lesson.html',
    title: 'Chiến thuật IELTS · Micro-Lesson',
    subtitle: '2–3 phút · 3 thẻ tương tác · 0 credit',
    group: 'Học hằng ngày',
    note: 'Layout Take không shell · 3 bước siêu gọn (Quy tắc cốt lõi → Ví dụ & Bẫy thường gặp → Quick Check tức thì) · hoàn thành tự động mở/chuyển sang bài Drill kế tiếp, 0 credit, +15 XP',
    body: `
<div class="take">
    <header class="take__bar">
        <a class="btn btn--ghost btn--icon btn--sm" href="06-path.html" aria-label="Thoát bài chiến thuật">${icon('cross', 18)}</a>
        <div class="grow" style="max-width:520px">${bar(67)}</div>
        <span class="chip chip--teal">Reading · TFNG</span>
        <span class="t-micro muted">0 credit</span>
    </header>

    <main class="take__main" id="main">
        <!-- 3-step interactive preview tabs -->
        <div class="row g8 wrap" data-tabs="sl" style="margin-bottom:20px;justify-content:center">
            <div class="segmented" role="tablist" aria-label="Các bước chiến thuật">
                <button role="tab" id="sl-1-tab" aria-controls="sl-1" aria-selected="false" data-tab="sl-1">1. Quy tắc</button>
                <button role="tab" id="sl-2-tab" aria-controls="sl-2" aria-selected="true" data-tab="sl-2">2. Ví dụ &amp; Bẫy</button>
                <button role="tab" id="sl-3-tab" aria-controls="sl-3" aria-selected="false" data-tab="sl-3">3. Kiểm tra nhanh</button>
            </div>
        </div>

        <!-- Step 1: Core Rule -->
        <section id="sl-1" data-panel="sl-1" role="tabpanel" aria-labelledby="sl-1-tab" hidden>
            <div class="card card--hero pad-x">
                <span class="chip chip--teal">Bước 1 / 3 · Quy tắc cốt lõi</span>
                <h1 class="t-h2" style="margin-top:12px">3 bước xử lý True / False / Not Given</h1>
                <div class="stack g12" style="margin-top:18px">
                    ${[
                        ['1', 'Gạch từ khoá cố định', 'Tên riêng, năm, con số, từ định lượng (only, most, always).'],
                        ['2', 'Đọc đúng câu chứa ý trong bài', 'So sánh nghĩa tương đương (paraphrase), không khớp từ máy móc.'],
                        ['3', 'Phân biệt FALSE và NOT GIVEN', 'FALSE = bài nói NGƯỢC LẠI. NOT GIVEN = bài KHÔNG đề cập chi tiết đó.'],
                    ].map(([num, title, body]) => `
                        <div class="rowbox row g12">
                            <span class="sl-num">${num}</span>
                            <div class="grow">
                                <strong class="t-label" style="display:block">${title}</strong>
                                <span class="t-micro muted">${body}</span>
                            </div>
                        </div>`).join('')}
                </div>
            </div>
        </section>

        <!-- Step 2: Example & Trap (default open) -->
        <section id="sl-2" data-panel="sl-2" role="tabpanel" aria-labelledby="sl-2-tab">
            <div class="card card--hero pad-x">
                <span class="chip chip--amber">Bước 2 / 3 · Ví dụ &amp; Bẫy thường gặp</span>
                <h2 class="t-h2" style="margin-top:12px">Bẫy từ tuyệt đối: “only” / “all”</h2>

                <div class="rowbox stack g4" style="margin-top:16px">
                    <span class="t-micro muted">Đoạn bài đọc</span>
                    <p class="t-body">
                        “Solar panels were initially installed on <strong style="color:var(--teal)">public schools and several hospitals</strong> across the region.”
                    </p>
                </div>

                <div class="rowbox stack g4" style="margin-top:10px">
                    <span class="t-micro muted">Phát biểu đề bài</span>
                    <p class="t-body" style="font-weight:700">
                        “Solar panels were installed <span style="text-decoration:underline">only</span> on public schools.”
                    </p>
                </div>

                <div class="grid g-2" style="margin-top:14px">
                    <div class="rowbox stack g4 sl-trap sl-trap--wrong">
                        <strong class="t-label row g4" style="color:var(--wrong)">${icon('cross', 14)}<span>Hay chọn nhầm: NOT GIVEN</span></strong>
                        <span class="t-micro soft">Nghĩ bài không nhắc từ “only” nên chọn Not Given.</span>
                    </div>
                    <div class="rowbox stack g4 sl-trap sl-trap--ok">
                        <strong class="t-label row g4" style="color:var(--correct)">${icon('check', 14)}<span>Đáp án đúng: FALSE</span></strong>
                        <span class="t-micro soft">Bài nêu rõ cả “several hospitals” → trực tiếp mâu thuẫn với “only”.</span>
                    </div>
                </div>
            </div>
        </section>

        <!-- Step 3: Quick Check -->
        <section id="sl-3" data-panel="sl-3" role="tabpanel" aria-labelledby="sl-3-tab" hidden>
            <div class="card card--hero pad-x">
                <span class="chip chip--teal">Bước 3 / 3 · Kiểm tra hiểu nhanh</span>
                <div class="rowbox" style="margin-top:14px">
                    <p class="t-body">
                        “The city expanded its cycling lanes by 40% in 2024, though commuter surveys have not yet been published.”
                    </p>
                </div>
                <p class="t-body-lg" style="margin-top:14px;font-weight:700">
                    Statement: Most commuters prefer the new cycling lanes to buses.
                </p>

                <div class="stack g8" style="margin-top:14px" data-group>
                    <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">A</span><span>TRUE</span></button>
                    <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">B</span><span>FALSE</span></button>
                    <button class="answer answer--correct" type="button" data-select aria-pressed="true"><span class="answer__key">C</span><span>NOT GIVEN</span></button>
                </div>

                <div class="verdict" style="margin-top:16px;border-color:var(--correct);background:var(--correct-soft)">
                    <span data-lexi="approve" data-size="xs"></span>
                    <div class="grow">
                        <strong class="t-label" style="color:var(--correct);display:block">Chính xác · NOT GIVEN</strong>
                        <span class="t-micro soft">Bài chưa có khảo sát người đi lại và không so sánh với xe buýt.</span>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <footer class="take__foot">
        <div class="take__foot-inner">
            <a class="btn btn--ghost" href="06-path.html">Quay lại lộ trình</a>
            <div class="grow"></div>
            <a class="btn btn--primary btn--lg" href="18-ielts-take.html">
                Hoàn thành (+15 XP) &amp; Làm Drill ${icon('arrowRight', 18)}
            </a>
        </div>
    </footer>
</div>`,
    style: `
.sl-num {
    width: 30px; height: 30px; border-radius: var(--r-chip); flex: 0 0 auto;
    display: grid; place-items: center;
    background: var(--teal); color: var(--on-teal);
    font-family: var(--font-mono); font-size: .875rem; font-weight: 800;
}
.sl-trap { border-left: 4px solid var(--border-strong); align-items: stretch; }
.sl-trap--wrong { border-left-color: var(--wrong); background: var(--wrong-soft); }
.sl-trap--ok { border-left-color: var(--correct); background: var(--correct-soft); }
.segmented button[aria-selected='true'] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 0 0 var(--border); }
`,
},

/* =================================================================== 06h */
'06h-ielts-diagnostic': {
    file: '06h-ielts-diagnostic.html',
    title: 'Đánh giá đầu vào IELTS',
    subtitle: 'Mini Reading + Mini Listening · Writing/Speaking tùy chọn · 0 credit',
    group: 'Học hằng ngày',
    note: 'Layout Take không shell · 0 credit · Phần cốt lõi gồm Mini Reading (5 câu) + Mini Listening (5 câu), bước 3 Writing/Speaking hoàn toàn tùy chọn với nút "Bỏ qua & xem kết quả ngay" rõ ràng',
    body: `
<div class="take">
    <header class="take__bar">
        <a class="btn btn--ghost btn--icon btn--sm" href="06-path.html" aria-label="Thoát đánh giá đầu vào">${icon('cross', 18)}</a>
        <div class="grow" style="max-width:520px">${bar(35)}</div>
        <span class="chip chip--teal">0 credit</span>
        <span class="t-micro mono muted">~10 phút</span>
    </header>

    <main class="take__main" id="main">
        <div class="row g8 wrap" data-tabs="dg" style="margin-bottom:20px;justify-content:center">
            <div class="segmented" role="tablist" aria-label="Các phần đánh giá đầu vào" style="flex-wrap:wrap">
                <button role="tab" id="dg-r-tab" aria-controls="dg-r" aria-selected="true" data-tab="dg-r">1. Mini Reading (5 câu)</button>
                <button role="tab" id="dg-l-tab" aria-controls="dg-l" aria-selected="false" data-tab="dg-l">2. Mini Listening (5 câu)</button>
                <button role="tab" id="dg-ws-tab" aria-controls="dg-ws" aria-selected="false" data-tab="dg-ws">3. W / S (Tùy chọn)</button>
            </div>
        </div>

        <!-- Step 1: Mini Reading -->
        <section id="dg-r" data-panel="dg-r" role="tabpanel" aria-labelledby="dg-r-tab">
            <div class="card card--edge pad-x">
                <div class="between wrap g8">
                    <span class="chip chip--teal">${icon('book', 14)} Phần 1 / 2 · Mini Reading</span>
                    <span class="t-micro mono muted">Câu 2 / 5</span>
                </div>
                <div class="rowbox" style="margin-top:14px">
                    <p class="t-body">
                        Urban vertical farms use up to 90% less water than open-field agriculture by recycling nutrient-rich mist in closed loops. However, high electricity costs for artificial lighting still limit which crops can be grown profitably.
                    </p>
                </div>
                <h1 class="t-h3" style="margin-top:16px">Vertical farms are currently cheaper to power than traditional farms.</h1>
                <div class="stack g8" style="margin-top:12px" data-group>
                    <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">A</span><span>TRUE</span></button>
                    <button class="answer" type="button" data-select aria-pressed="true"><span class="answer__key">B</span><span>FALSE</span></button>
                    <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">C</span><span>NOT GIVEN</span></button>
                </div>
            </div>
        </section>

        <!-- Step 2: Mini Listening -->
        <section id="dg-l" data-panel="dg-l" role="tabpanel" aria-labelledby="dg-l-tab" hidden>
            <div class="card card--edge pad-x">
                <div class="between wrap g8">
                    <span class="chip chip--teal">${icon('headphones', 14)} Phần 2 / 2 · Mini Listening</span>
                    <span class="t-micro mono muted">Câu 1 / 5</span>
                </div>
                <div class="rowbox row g12" style="margin-top:14px">
                    <button class="btn btn--primary btn--icon btn--sm" type="button" aria-label="Phát đoạn nghe">${icon('play', 16)}</button>
                    <div class="grow">${bar(40)}</div>
                    <span class="t-micro mono muted">0:38 / 1:35</span>
                </div>
                <label class="field" style="margin-top:16px">
                    <span class="field__label">The library workshop starts at ______ on Thursday.</span>
                    <input class="input" type="text" placeholder="Điền tối đa 2 từ hoặc số…" />
                </label>
            </div>
        </section>

        <!-- Step 3: Optional Writing / Speaking -->
        <section id="dg-ws" data-panel="dg-ws" role="tabpanel" aria-labelledby="dg-ws-tab" hidden>
            <div class="card card--hero pad-x">
                <div class="row g12">
                    <span data-lexi="thinking" data-size="sm"></span>
                    <div class="grow">
                        <span class="chip chip--amber">Bước bổ sung · Không bắt buộc</span>
                        <h2 class="t-h2" style="margin-top:6px">Thêm mẫu Writing hoặc Speaking?</h2>
                        <p class="t-micro muted" style="margin-top:2px">Nếu đang ở nơi ồn hoặc muốn vào học ngay, bạn có thể bỏ qua bước này.</p>
                    </div>
                </div>
                <div class="grid g-2" style="margin-top:16px">
                    <div class="rowbox stack g8">
                        <strong class="t-label">${icon('pen', 16)} Viết nhanh 1 đoạn ngắn</strong>
                        <span class="t-micro muted">60–80 từ · ~3 phút</span>
                        <a class="btn btn--secondary btn--sm" href="22-writing-take.html">Viết ngay</a>
                    </div>
                    <div class="rowbox stack g8">
                        <strong class="t-label">${icon('mic', 16)} Nói nhanh 1 câu Part 1</strong>
                        <span class="t-micro muted">Ghi âm 30 giây · ~1 phút</span>
                        <a class="btn btn--secondary btn--sm" href="25-speaking-take.html">Ghi âm ngay</a>
                    </div>
                </div>
                <div style="margin-top:16px;padding-top:14px;border-top:2px solid var(--border)">
                    <a class="btn btn--primary btn--lg btn--block" href="06i-ielts-diagnostic-result.html">
                        Bỏ qua &amp; xem kết quả ngay ${icon('arrowRight', 18)}
                    </a>
                </div>
            </div>
        </section>
    </main>

    <footer class="take__foot">
        <div class="take__foot-inner">
            <button class="btn btn--ghost" type="button">${icon('arrowLeft', 18)} Câu trước</button>
            <div class="grow"></div>
            <a class="btn btn--primary btn--lg" href="06i-ielts-diagnostic-result.html">
                Tiếp tục ${icon('arrowRight', 18)}
            </a>
        </div>
    </footer>
</div>`,
    style: `
.segmented button[aria-selected='true'] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 0 0 var(--border); }
`,
},

/* =================================================================== 06i */
'06i-ielts-diagnostic-result': {
    file: '06i-ielts-diagnostic-result.html',
    title: 'Kết quả đánh giá đầu vào IELTS',
    subtitle: 'Điểm mạnh/yếu theo dạng bài · Gợi ý Track IELTS',
    group: 'Học hằng ngày',
    note: 'Hiển thị kết quả đo trung thực từ Mini Reading & Listening (không bịa band nếu chưa đo W/S) · phân tích dạng câu hỏi mạnh/yếu · CTA kích hoạt Track gợi ý',
    body: shell({
        active: 'home',
        title: 'Kết quả đánh giá IELTS',
        subtitle: 'Dựa trên Mini Reading & Listening · 0 credit',
        back: '06-path.html',
        container: 'focus',
        body: `
            <section class="card card--hero card--edge journal-paper pad-x result-head">
                ${lexi({ mood: 'congrats', size: 'lg', label: 'Lexi chúc mừng' })}
                <div class="grow">
                    <span class="chip chip--teal">Mức khởi điểm ước tính (R &amp; L)</span>
                    <h2 class="t-display" style="font-size:2rem;margin-top:8px">Band 5.5 – 6.0</h2>
                    <p class="t-body soft" style="margin-top:4px">
                        Bạn nắm khá chắc dạng chọn đáp án đơn, nhưng còn mất điểm ở True/False/Not Given và Multiple Choice.
                    </p>
                    <div class="row g8 wrap" style="margin-top:12px">
                        <span class="chip chip--reading">${icon('book', 14)} Reading 80% (4/5)</span>
                        <span class="chip chip--listening">${icon('headphones', 14)} Listening 60% (3/5)</span>
                        <span class="chip">${icon('clock', 14)} 9 phút</span>
                    </div>
                </div>
                <span class="passport-stamp passport-stamp--teal hide-lg">
                    ${art({ name: 'stampPassport', size: 'sm' })}
                    <span><strong class="t-label" style="display:block">5.5 – 6.0</strong><span class="t-micro">Đầu vào</span></span>
                </span>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px">
                <h3 class="t-h3">Phân tích theo dạng câu hỏi</h3>
                <ul class="stack g8" style="margin-top:12px">
                    ${[
                        ['Single Choice', '100%', 100, 'Mạnh', 'chip--correct', ''],
                        ['Form Completion', '67%', 67, 'Ổn', 'chip--teal', ''],
                        ['Multiple Choice', '50%', 50, 'Cần luyện', 'chip--amber', 'amber'],
                        ['True / False / Not Given', '40%', 40, 'Ưu tiên sửa', 'chip--wrong', 'amber'],
                    ].map(([type, pctLabel, pct, state, tone, barTone]) => `
                        <li class="rowbox rowbox--center rowbox--wrap g12">
                            <strong class="t-label" style="min-width:170px">${type}</strong>
                            <div class="grow" style="min-width:120px">${bar(pct, barTone)}</div>
                            <span class="t-micro mono" style="min-width:44px;text-align:right">${pctLabel}</span>
                            <span class="chip ${tone}">${state}</span>
                        </li>`).join('')}
                </ul>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px;border-color:var(--teal)">
                <div class="between wrap g12">
                    <div>
                        <span class="chip chip--amber">${icon('sparkle', 14)} Track IELTS gợi ý cho bạn</span>
                        <h3 class="t-h2" style="margin-top:8px">IELTS Core · Band 5.5 → 6.5</h3>
                        <p class="t-micro muted" style="margin-top:4px">4 Chặng · 24 bài (4 kỹ năng + Từ vựng) · dự kiến ~4 tuần ở nhịp 30 phút/ngày.</p>
                    </div>
                    <span class="chip chip--teal">5.5 → 6.5</span>
                </div>
                <div class="row g12 wrap" style="margin-top:16px">
                    <a class="btn btn--primary btn--lg grow" href="06-path.html">
                        Bắt đầu Track IELTS Core ${icon('arrowRight', 18)}
                    </a>
                    <a class="btn btn--ghost btn--lg" href="06-path.html">
                        Xem các Track khác
                    </a>
                </div>
            </section>
        `,
    }),
    style: `
.result-head { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-head { flex-direction: column; text-align: center; } }
`,
},

/* =================================================================== 06j */
'06j-ielts-readiness': {
    file: '06j-ielts-readiness.html',
    title: 'Độ sẵn sàng thi & Tiến bộ IELTS',
    subtitle: 'Hồ sơ 4 kỹ năng đo thực · So sánh Trước / Sau · Mốc Capstone & Full Mock',
    group: 'Học hằng ngày',
    note: 'Báo cáo tiến bộ trung thực (Phase C) · kỹ năng chưa có bài chấm hiển thị "Chưa đo" thay vì bịa band 0.0 · so sánh độ chính xác Trước (Diagnostic) / Sau (hiện tại) theo dạng bài · danh sách mốc Capstone & Full Mock của Track đang học',
    body: shell({
        active: 'home',
        title: 'Độ sẵn sàng thi IELTS',
        subtitle: 'IELTS Core · Band 5.5 → 6.5',
        back: '06-path.html',
        container: 'focus',
        body: `
            <section class="card card--hero card--edge journal-paper pad-x result-head">
                ${lexi({ mood: 'rankTryhard', size: 'lg', label: 'Lexi cấp độ 4.5 đến 6.5' })}
                <div class="grow">
                    <div class="row g8 wrap">
                        <span class="chip chip--teal">Mục tiêu Band 6.5</span>
                        <span class="chip chip--amber">${icon('flag', 14)} Còn 18 ngày tới kỳ thi</span>
                    </div>
                    <h2 class="t-display" style="font-size:2rem;margin-top:8px">63% hoàn thành Track</h2>
                    <div class="row g8 wrap" style="margin-top:12px">
                        <span class="chip chip--correct">${icon('check', 14)} 15 / 24 bài</span>
                        <span class="chip chip--teal">${icon('trophy', 14)} 2 / 4 Checkpoint đạt</span>
                        <span class="chip">${icon('clock', 14)} 30 phút/ngày</span>
                    </div>
                </div>
                <span class="passport-stamp hide-lg">
                    ${art({ name: 'stampPassport', size: 'sm' })}
                    <span><strong class="t-label" style="display:block">2 / 4 tem</strong><span class="t-micro">IELTS Core</span></span>
                </span>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px">
                <div class="between wrap g8">
                    <h3 class="t-h3">Hồ sơ 4 kỹ năng (đo thực tế)</h3>
                    <span class="t-micro muted">Mục tiêu 6.5</span>
                </div>
                <div class="grid g-2" style="margin-top:12px">
                    ${[
                        ['book',       'reading',   'Reading',   'Band 6.0', 'Gần đạt mục tiêu', 'chip--reading',   '18-ielts-take.html',   'Luyện Reading'],
                        ['headphones', 'listening', 'Listening', 'Band 5.5', 'Cần cải thiện',    'chip--listening', '18-ielts-take.html',   'Luyện Listening'],
                        ['pen',        'writing',   'Writing',   'Chưa đo',  'Chưa có bài chấm', '',                '22-writing-take.html', 'Luyện Writing'],
                        ['mic',        'speaking',  'Speaking',  'Chưa đo',  'Chưa có bài chấm', '',                '25-speaking-take.html','Luyện Speaking'],
                    ].map(([ic, skillTone, name, band, status, tone, href, cta]) => `
                        <div class="rowbox stack g8">
                            <div class="between wrap g8">
                                <span class="row g8 center">
                                    <span class="skill-ic skill-ic--sm skill-ic--${skillTone}">${icon(ic, 18)}</span>
                                    <strong class="t-label">${name}</strong>
                                </span>
                                <span class="chip ${tone}">${status}</span>
                            </div>
                            <div class="between wrap g8">
                                <span class="t-h2 mono">${band}</span>
                                <a class="btn btn--ghost btn--sm" href="${href}">${cta} ${icon('arrowRight', 14)}</a>
                            </div>
                        </div>`).join('')}
                </div>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px">
                <div class="between wrap g8">
                    <h3 class="t-h3">So sánh Trước / Sau theo dạng bài</h3>
                    <span class="t-micro muted">Đầu vào → Hiện tại</span>
                </div>
                <ul class="stack g8" style="margin-top:12px">
                    ${[
                        ['True / False / Not Given', '40%', '72%', 72, '+32%', 'chip--correct', ''],
                        ['Multiple Choice', '50%', '68%', 68, '+18%', 'chip--correct', ''],
                        ['Form Completion', '67%', '75%', 75, '+8%', 'chip--teal', ''],
                        ['Matching Headings', '—', '55%', 55, 'Mới đo', 'chip--amber', 'amber'],
                    ].map(([type, before, after, pct, delta, tone, barTone]) => `
                        <li class="rowbox rowbox--center rowbox--wrap g12">
                            <span style="min-width:170px">
                                <strong class="t-label" style="display:block">${type}</strong>
                                <span class="t-micro mono muted">${before} → ${after}</span>
                            </span>
                            <div class="grow" style="min-width:110px">${bar(pct, barTone)}</div>
                            <span class="chip ${tone}">${delta}</span>
                        </li>`).join('')}
                </ul>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px">
                <div class="between wrap g8">
                    <h3 class="t-h3">Mốc Capstone &amp; Thi thử trong Track</h3>
                    <span class="t-micro muted">2 / 4 mốc đạt</span>
                </div>
                <ul class="stack g8" style="margin-top:12px">
                    ${[
                        ['Chặng 1', 'Checkpoint Chặng 1 · Reading + Listening', '0 credit · Đạt 80%', 'Đã đạt', 'chip--correct', '18-ielts-take.html', 'Xem lại'],
                        ['Chặng 2', 'Checkpoint Chặng 2 · Tổng hợp Writing & R/L', '0 credit · Đạt 75%', 'Đã đạt', 'chip--correct', '18-ielts-take.html', 'Xem lại'],
                        ['Chặng 3', 'Checkpoint Chặng 3 · Speaking Part 2', 'AI chấm · 1 credit', 'Sẵn sàng', 'chip--teal', '25-speaking-take.html', 'Làm ngay'],
                        ['Chặng 4', 'Capstone cuối Track · Mini-Mock 6.5', '0 credit · Chưa mở', 'Khoá', '', '06-path.html', 'Về lộ trình'],
                    ].map(([stage, title, meta, state, tone, href, cta]) => `
                        <li class="rowbox rowbox--center rowbox--wrap g12">
                            <span class="grow" style="min-width:180px">
                                <span class="t-micro muted" style="display:block">${stage}</span>
                                <strong class="t-label" style="display:block">${title}</strong>
                                <span class="t-micro muted">${meta}</span>
                            </span>
                            <span class="chip ${tone}">${state}</span>
                            <a class="btn btn--secondary btn--sm" href="${href}">${cta}</a>
                        </li>`).join('')}
                </ul>
            </section>
        `,
    }),
    style: `
.result-head { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-head { flex-direction: column; text-align: center; } }
`,
},

/* =================================================================== 06b */
'06b-vocabulary-path': {
    file: '06b-vocabulary-path.html',
    title: 'Lộ trình Từ vựng',
    subtitle: 'Chuỗi bài học liên tục · phân tách gọn theo chủ đề',
    group: 'Học hằng ngày',
    note: 'Chuỗi liên tục toàn bộ bài học của Track (tải 5 bài/lượt, kéo xuống tải thêm) · giữa các bài dùng đường nối dọc đơn giản, giữa các chủ đề phân tách bằng đường kẻ ngang mảnh kèm tên chủ đề ở cạnh · node so le 2 bên + thẻ thao tác tại chỗ',
    body: shell({
        active: 'home',
        title: 'Lộ trình của bạn',
        subtitle: 'IELTS 5.5–6.5 · 2/28 bài',
        container: 'focus',
        body: `
            <!-- Compact top bar: Multi-Path pills + Track picker trigger + open topics shortcut -->
            <div class="between wrap g8" style="margin-bottom:16px">
                <nav class="pills" aria-label="Chọn lộ trình">
                    <a class="pill" href="06-path.html">${icon('target', 16)} Lộ trình IELTS</a>
                    <a class="pill" href="06b-vocabulary-path.html" aria-current="page">${icon('book', 16)} Lộ trình Từ vựng</a>
                </nav>
                <div class="row g8">
                    <button class="btn btn--ghost btn--sm" type="button" data-reveal="track-sheet" data-announce="Mở chọn lộ trình từ vựng">
                        IELTS 5.5–6.5 ${icon('arrowDown', 14)}
                    </button>
                    <a class="btn btn--ghost btn--sm" href="08b-vocabulary-topics.html">
                        ${icon('search', 16)} <span class="only-lg">Chủ đề</span>
                    </a>
                </div>
            </div>

            <!-- Collapsible Track Picker (all 5 tracks, hidden until clicked) -->
            <section class="card card--raised pad" id="track-sheet" hidden style="margin-bottom:16px" aria-label="Chọn lộ trình từ vựng">
                <div class="between" style="margin-bottom:10px">
                    <strong class="t-label">Chọn lộ trình từ vựng</strong>
                    <span class="t-micro muted">Giữ nguyên tiến độ khi đổi</span>
                </div>
                <div class="stack g8">
                    ${[
                        ['Nền tảng A2–B1', 'A2–B1', 8, '2/24', false],
                        ['IELTS 5.5–6.5', 'B1–B2', 7, '2/28', true],
                        ['IELTS 7.0+', 'B2–C1', 0, '0/24', false],
                        ['Tiếng Anh Công sở', 'B1–B2', 0, '0/16', false],
                        ['Academic Writing', 'B2–C1', 0, '0/12', false],
                    ].map(([name, cefr, pct, count, active]) => `
                        <button class="rowbox rowbox--between vtrack-opt ${active ? 'vtrack-opt--on' : ''}" type="button">
                            <span class="grow" style="text-align:left">
                                <span class="row g8">
                                    <strong class="t-label">${name}</strong>
                                    <span class="chip chip--teal">${cefr}</span>
                                </span>
                                <span class="vtrack-opt__bar">${bar(pct, active ? 'amber' : '')}</span>
                            </span>
                            <span class="t-micro mono muted">${count}</span>
                            ${active ? `<span style="color:var(--teal)">${icon('check', 18)}</span>` : ''}
                        </button>`).join('')}
                </div>
                <div style="margin-top:10px;padding-top:10px;border-top:2px solid var(--border)">
                    <a class="btn btn--ghost btn--sm btn--block" href="06e-vocabulary-placement.html">
                        ${icon('sparkle', 15)} Kiểm tra lại trình độ từ vựng
                    </a>
                </div>
            </section>

            <!-- Compact Placement Test banner (shown only when learner has NOT taken placement yet) -->
            <section class="card card--flat journal-paper pad vplace-banner" style="margin-bottom:14px" aria-label="Gợi ý kiểm tra trình độ">
                <div class="row g12 wrap">
                    ${lexi({ mood: 'reading', size: 'xs', label: 'Lexi đọc sách' })}
                    <div class="grow" style="min-width:180px">
                        <strong class="t-label" style="display:block">Chưa rõ bắt đầu từ lộ trình nào?</strong>
                        <span class="t-micro muted">Đo nhanh trình độ từ vựng A2–C1 · 16 câu</span>
                    </div>
                    <a class="btn btn--primary btn--sm" href="06e-vocabulary-placement.html">
                        Kiểm tra ngay ${icon('arrowRight', 15)}
                    </a>
                </div>
            </section>

            <!-- Continuous lesson chain across ALL topics in the track (5 lessons per batch, scroll to load more) -->
            <div class="path" data-tabs="vp" style="margin-top:8px">
                <!-- Topic 1 finish-line header -->
                <div class="vfinish" aria-label="Chủ đề 1 · Environment · B2">
                    <span class="vfinish__tape" aria-hidden="true"></span>
                    <a class="vfinish__tag" href="08c-vocabulary-topic-detail.html">
                        <span class="t-micro">Environment</span>
                        <span class="vfinish__cefr">B2</span>
                    </a>
                </div>

                <!-- Batch 1: Lessons 1–3 of Environment -->
                ${[
                    ['vp-1', 'done', 'check', 'Bài 1 · Biến đổi khí hậu & khí thải', 'Xong · 100%', false],
                    ['vp-2', 'done', 'check', 'Bài 2 · Năng lượng & bảo tồn', 'Xong · 83%', false],
                    ['vp-3', 'current', 'play', 'Bài 3 · Ô nhiễm & hệ sinh thái', '6 từ · 4 phút', true],
                ].map(([id, state, ic, t, m, selected], i) => `
                    ${i > 0 ? `<span class="path__seg path__seg--flight ${state === 'done' || i === 1 ? 'path__seg--done' : ''}" aria-hidden="true"></span>` : ''}
                    <div class="path__row ${i % 2 ? 'path__row--right' : ''}">
                        <button class="path__node path__node--${state}" type="button" data-tab="${id}"
                            aria-selected="${selected ? 'true' : 'false'}" aria-label="${t} — ${m}">
                            ${state === 'current' ? '<span class="path__ring" aria-hidden="true"></span>' : ''}
                            ${icon(ic, 28)}
                        </button>
                        <div class="path__label grow">
                            <strong class="t-label">${t}</strong>
                            <span class="t-micro muted">${m}</span>
                        </div>
                        ${state === 'current' ? `<span class="path__lexi">${lexi({ mood: 'studyChill', size: 'sm', label: 'Lexi học cùng bạn' })}</span>` : ''}
                    </div>`).join('')}

                <!-- Contextual Action Card (swaps when tapping any node along the continuous stream) -->
                <div class="vpop-wrap">
                    <div class="card card--raised vpop" data-panel="vp-3">
                        <div class="between g12">
                            <div>
                                <strong class="t-h3" style="display:block">Bài 3 · Ô nhiễm &amp; hệ sinh thái</strong>
                                <span class="t-micro muted">Environment · 6 từ · 4 phút · +25 XP</span>
                            </div>
                            <span class="chip chip--teal">0 credit</span>
                        </div>
                        <a class="btn btn--primary btn--lg btn--block" style="margin-top:12px" href="06c-vocabulary-lesson.html">
                            Bắt đầu học ${icon('arrowRight', 18)}
                        </a>
                    </div>

                    <div class="card card--raised vpop" data-panel="vp-1" hidden>
                        <div class="between g12">
                            <div>
                                <strong class="t-h3" style="display:block">Bài 1 · Biến đổi khí hậu &amp; khí thải</strong>
                                <span class="t-micro muted">Environment · Đã xong · 100%</span>
                            </div>
                            <span class="chip chip--correct">${icon('check', 14)} Xong</span>
                        </div>
                        <a class="btn btn--ghost btn--block" style="margin-top:12px" href="06c-vocabulary-lesson.html">
                            ${icon('rotate', 16)} Ôn lại bài này
                        </a>
                    </div>

                    <div class="card card--raised vpop" data-panel="vp-2" hidden>
                        <div class="between g12">
                            <div>
                                <strong class="t-h3" style="display:block">Bài 2 · Năng lượng &amp; bảo tồn</strong>
                                <span class="t-micro muted">Environment · Đã xong · 83%</span>
                            </div>
                            <span class="chip chip--correct">${icon('check', 14)} Xong</span>
                        </div>
                        <a class="btn btn--ghost btn--block" style="margin-top:12px" href="06c-vocabulary-lesson.html">
                            ${icon('rotate', 16)} Ôn lại bài này
                        </a>
                    </div>

                    <div class="card card--raised vpop" data-panel="vp-4" hidden>
                        <div class="between g12">
                            <div>
                                <strong class="t-h3" style="display:block">Kiểm tra cuối chủ đề · Environment</strong>
                                <span class="t-micro muted">Đạt ≥ 80% để mở chủ đề Education</span>
                            </div>
                            <span class="chip chip--amber">${icon('trophy', 14)} Mốc</span>
                        </div>
                        <a class="btn btn--ghost btn--sm btn--block" style="margin-top:12px" href="08c-vocabulary-topic-detail.html">
                            Ôn trước từ vựng chủ đề này
                        </a>
                    </div>

                    <div class="card card--raised vpop" data-panel="vp-5" hidden>
                        <div class="between g12">
                            <div>
                                <strong class="t-h3" style="display:block">Bài 1 · Chương trình &amp; phương pháp học</strong>
                                <span class="t-micro muted">Education · Hoàn thành mốc Environment để mở</span>
                            </div>
                            <span class="chip">${icon('lock', 14)} Khóa</span>
                        </div>
                        <div class="row g8" style="margin-top:12px">
                            <a class="btn btn--primary btn--sm grow" href="06c-vocabulary-lesson.html">Học bài hiện tại</a>
                            <a class="btn btn--ghost btn--sm" href="08c-vocabulary-topic-detail.html">Xem từ</a>
                        </div>
                    </div>
                </div>

                <!-- Lesson 4: Checkpoint Environment -->
                <span class="path__seg path__seg--flight" aria-hidden="true"></span>
                <div class="path__row path__row--right">
                    <button class="path__node path__node--milestone" type="button" data-tab="vp-4"
                        aria-selected="false" aria-label="Kiểm tra cuối chủ đề · Environment — Đạt ≥ 80%">
                        ${icon('trophy', 34)}
                    </button>
                    <div class="path__label grow">
                        <strong class="t-label">Kiểm tra cuối chủ đề · Environment</strong>
                        <span class="t-micro muted">Đạt ≥ 80%</span>
                    </div>
                </div>

                <!-- Checkered finish-line divider between Topic 1 (Environment) and Topic 2 (Education) -->
                <div class="vfinish" aria-label="Chủ đề 2 · Education · B2">
                    <span class="vfinish__tape" aria-hidden="true"></span>
                    <a class="vfinish__tag" href="08c-vocabulary-topic-detail.html">
                        <span class="t-micro">Education</span>
                        <span class="vfinish__cefr">B2</span>
                    </a>
                </div>

                <!-- Lesson 5: Education L1 (still inside Batch 1 of 5) -->
                <div class="path__row">
                    <button class="path__node path__node--locked" type="button" data-tab="vp-5"
                        aria-selected="false" aria-label="Bài 1 · Chương trình &amp; phương pháp học — Mở sau Checkpoint Environment">
                        ${icon('lock', 28)}
                    </button>
                    <div class="path__label grow">
                        <strong class="t-label">Bài 1 · Chương trình &amp; phương pháp học</strong>
                        <span class="t-micro muted">Mở sau Checkpoint Environment</span>
                    </div>
                </div>

                <!-- Batch 2 preview (revealed on click/scroll: Lessons 6–10) -->
                <div class="vbatch-more" id="vp-batch-2" hidden>
                    ${[
                        ['vp-6', 'locked', 'lock', 'Bài 2 · Đánh giá & cơ hội học tập', '6 từ · 4 phút', false, null, null],
                        ['vp-7', 'locked', 'lock', 'Bài 3 · Học phí & gia sư', '6 từ · 4 phút', false, null, null],
                        ['vp-8', 'milestone', 'trophy', 'Kiểm tra cuối chủ đề · Education', 'Đạt ≥ 80%', false, null, null],
                        ['vp-9', 'locked', 'lock', 'Bài 1 · Đổi mới & tự động hóa', '6 từ · 4 phút', true, 'Technology', 'B2'],
                        ['vp-10', 'locked', 'lock', 'Bài 2 · Dữ liệu & quyền riêng tư', '6 từ · 4 phút', false, null, null],
                    ].map(([id, state, ic, t, m, isTopicStart, topic, cefr], i) => `
                        ${isTopicStart
                            ? `<div class="vfinish" aria-label="${topic} · ${cefr}">
                                <span class="vfinish__tape" aria-hidden="true"></span>
                                <a class="vfinish__tag" href="08c-vocabulary-topic-detail.html">
                                    <span class="t-micro">${topic}</span>
                                    <span class="vfinish__cefr">${cefr}</span>
                                </a>
                               </div>`
                            : '<span class="path__seg path__seg--flight" aria-hidden="true"></span>'}
                        <div class="path__row ${(i + 5) % 2 ? 'path__row--right' : ''}">
                            <button class="path__node path__node--${state}" type="button" aria-label="${t} — ${m}">
                                ${icon(ic, state === 'milestone' ? 34 : 28)}
                            </button>
                            <div class="path__label grow">
                                <strong class="t-label">${t}</strong>
                                <span class="t-micro muted">${m}</span>
                            </div>
                        </div>`).join('')}
                </div>

                <!-- Infinite-scroll load-more trigger (5 lessons per batch) -->
                <div class="vload-more">
                    <span class="t-micro muted">Đang hiển thị 5 / 28 bài · Kéo xuống để tải thêm</span>
                    <button class="btn btn--ghost btn--sm" type="button" data-reveal="vp-batch-2" data-announce="Đã tải thêm 5 bài học">
                        Tải thêm 5 bài ${icon('arrowDown', 14)}
                    </button>
                </div>
            </div>
        `,
    }),
    style: `
.vtrack-opt { width: 100%; border: 2px solid transparent; cursor: pointer; }
.vtrack-opt--on { border-color: var(--teal); background: var(--teal-soft); }
.vtrack-opt__bar { display: block; width: 132px; margin-top: 6px; }
.vtrack-opt__bar .bar { height: 8px; }
.path { display: flex; flex-direction: column; align-items: center; }
.path__seg--flight { width: 0; height: 34px; background: transparent; border-left: 3px dashed var(--border-strong); border-radius: 0; }
.path__seg--done { border-left-color: var(--correct); }
.path__row { display: flex; align-items: center; gap: 16px; width: 100%; max-width: 480px; }
.path__row--right { flex-direction: row-reverse; text-align: right; }
.path__label strong { display: block; }
.path__node { flex: 0 0 auto; position: relative; }
.path__node[aria-selected='true']:not(.path__node--current) { outline: 3px solid var(--teal); outline-offset: 4px; }
.path__lexi { flex: 0 0 auto; }
.vpop-wrap { width: 100%; max-width: 480px; margin-top: 14px; }
.vpop { padding: 16px 18px; border-color: var(--teal); }
.vfinish {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    max-width: 520px;
    margin: 22px 0 16px;
}
.vfinish:first-child { margin-top: 4px; }
.vfinish__tape {
    flex: 1;
    height: 2px;
    border-radius: var(--r-chip);
    background: var(--border-strong);
}
.vfinish__tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: var(--r-chip);
    background: var(--teal-soft);
    color: var(--teal);
    font-weight: 800;
    text-decoration: none;
    white-space: nowrap;
}
.vfinish__cefr {
    font-family: var(--font-mono);
    font-size: .72rem;
    opacity: .88;
}
.vbatch-more {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.vbatch-more[hidden] { display: none; }
.vload-more {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    margin-top: 22px;
    padding-top: 14px;
    width: 100%;
    max-width: 480px;
}
@media (max-width: 479px) {
    .path__row { gap: 12px; }
    .path__node { width: 72px; height: 72px; }
    .path__node--milestone { width: 82px; height: 82px; }
    .path__lexi { display: none; }
}
`,
},

/* =================================================================== 06c */
'06c-vocabulary-lesson': {
    file: '06c-vocabulary-lesson.html',
    title: 'Học từ vựng · Bài 3',
    subtitle: 'Micro-loop · Thẻ từ → Thực hành → Lặp từ sai',
    group: 'Học hằng ngày',
    note: 'Layout Take không shell · gồm các bước micro-loop (Thẻ từ · Điền ngữ cảnh · Nghe & gõ · Ghép Collocation · Sắp xếp câu · Word Family) · bấm "Hỏi AI giải thích sâu" mở popup tab trượt từ cạnh phải ngay trên màn học, không rời bài',
    body: `
<div class="take">
    <header class="take__bar">
        <a class="btn btn--ghost btn--icon btn--sm" href="06b-vocabulary-path.html" aria-label="Thoát bài học">${icon('cross', 18)}</a>
        <div class="grow" style="max-width:520px">${bar(45)}</div>
        <span class="t-micro mono muted">Nhóm 1/2 · 4/8</span>
        <span class="chip chip--amber">${icon('star', 14)} +25 XP</span>
    </header>

    <main class="take__main" id="main">
        <!-- Interactive preview tabs for micro-loop + Phase B advanced drill states -->
        <div class="row g8 wrap" data-tabs="vl" style="margin-bottom:20px;justify-content:center">
            <div class="segmented" role="tablist" aria-label="Các bước trong phiên học" style="flex-wrap:wrap">
                <button role="tab" id="vl-intro-tab" aria-controls="vl-intro" aria-selected="true" data-tab="vl-intro">1. Thẻ từ</button>
                <button role="tab" id="vl-cloze-tab" aria-controls="vl-cloze" aria-selected="false" data-tab="vl-cloze">2. Ngữ cảnh</button>
                <button role="tab" id="vl-audio-tab" aria-controls="vl-audio" aria-selected="false" data-tab="vl-audio">3. Nghe &amp; gõ</button>
                <button role="tab" id="vl-colloc-tab" aria-controls="vl-colloc" aria-selected="false" data-tab="vl-colloc">4. Collocation</button>
                <button role="tab" id="vl-order-tab" aria-controls="vl-order" aria-selected="false" data-tab="vl-order">5. Xếp câu</button>
                <button role="tab" id="vl-family-tab" aria-controls="vl-family" aria-selected="false" data-tab="vl-family">6. Word Family</button>
            </div>
        </div>

        <!-- Step 1: Word Card Intro -->
        <section id="vl-intro" data-panel="vl-intro" role="tabpanel" aria-labelledby="vl-intro-tab">
            <div class="card card--hero pad-x">
                <div class="between wrap g8">
                    <div class="row g8 wrap">
                        <span class="chip chip--teal">Từ mới 1/3</span>
                        <span class="chip chip--outline">động từ</span>
                        <span class="chip chip--outline">CEFR B2</span>
                    </div>
                    <span class="t-micro muted">Environment · Bài 3</span>
                </div>

                <h1 class="t-display" style="margin-top:16px;font-family:var(--font-display)">mitigate</h1>
                <div class="row g8 wrap" style="margin-top:8px">
                    <span class="mono" style="color:var(--teal)">/ˈmɪtɪɡeɪt/</span>
                    <button class="btn btn--ghost btn--sm" type="button">${icon('headphones', 16)} Nghe</button>
                    <button class="btn btn--ghost btn--sm" type="button">${icon('clock', 16)} Chậm 0.75x</button>
                </div>

                <div class="stack g12" style="margin-top:20px">
                    <div class="rowbox">
                        <div class="grow">
                            <span class="t-micro muted">Nghĩa tiếng Việt</span>
                            <p class="t-body-lg" style="margin-top:2px;font-weight:700">làm giảm bớt mức độ nghiêm trọng của một tác động xấu</p>
                        </div>
                    </div>

                    <div class="rowbox">
                        <div class="grow">
                            <span class="t-micro muted">Ví dụ trong ngữ cảnh</span>
                            <p class="t-body" style="margin-top:4px">
                                Governments should invest in renewable energy to <strong>mitigate</strong> the effects of climate change.
                            </p>
                            <p class="t-micro muted" style="margin-top:4px">
                                Chính phủ nên đầu tư vào năng lượng tái tạo để giảm thiểu tác động của biến đổi khí hậu.
                            </p>
                        </div>
                    </div>

                    <div class="rowbox">
                        <div class="grow">
                            <span class="t-micro muted">Cụm từ hay đi kèm (Collocations)</span>
                            <div class="row g8 wrap" style="margin-top:8px">
                                <span class="chip chip--teal">mitigate the impact</span>
                                <span class="chip chip--teal">mitigate risks</span>
                                <span class="chip chip--teal">mitigate damage</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="between wrap g12" style="margin-top:18px;padding-top:14px;border-top:2px solid var(--border)">
                    <span class="t-micro muted">Học bài này miễn phí (0 credit)</span>
                    <button class="btn btn--ghost btn--sm" type="button" data-reveal="vl-ai-drawer" data-announce="Mở bảng AI giải thích sâu">
                        ${icon('sparkle', 15)} Hỏi AI giải thích sâu · −1 credit
                    </button>
                </div>
            </div>
        </section>

        <!-- Step 2: Context Cloze + Verdict (Correct & Wrong/Retry states) -->
        <section id="vl-cloze" data-panel="vl-cloze" hidden role="tabpanel" aria-labelledby="vl-cloze-tab">
            <p class="t-micro muted">Điền từ đúng vào ngữ cảnh · Nhóm 1</p>
            <h2 class="t-h2" style="margin-top:8px">
                Governments must act quickly to <span class="cloze-blank">______</span> the impact of rising sea levels.
            </h2>
            <p class="t-micro muted" style="margin-top:6px">Gợi ý ngữ cảnh: làm giảm bớt mức độ nghiêm trọng</p>

            <div class="take__answers" data-group>
                <button class="answer" type="button" data-select data-announce="Đã chọn A"><span class="answer__key">A</span><span>escalate</span></button>
                <button class="answer" type="button" data-select data-announce="Đã chọn B" aria-pressed="true"><span class="answer__key">B</span><span>mitigate</span></button>
                <button class="answer" type="button" data-select data-announce="Đã chọn C"><span class="answer__key">C</span><span>cultivate</span></button>
                <button class="answer" type="button" data-select data-announce="Đã chọn D"><span class="answer__key">D</span><span>imitate</span></button>
            </div>

            <div class="verdict" id="vl-verdict" style="margin-top:16px">
                <span style="color:var(--correct)">${icon('check', 22)}</span>
                <div class="grow">
                    <strong class="t-label">Chính xác</strong>
                    <p class="t-micro soft">"Mitigate the impact" là cụm học thuật phổ biến trong IELTS Writing &amp; Reading.</p>
                </div>
                <span data-lexi="happy" data-size="xs"></span>
            </div>

            <!-- Wrong state preview: explicitly documents the retry-queue contract -->
            <div class="verdict verdict--wrong" style="margin-top:12px">
                <span style="color:var(--wrong)">${icon('cross', 22)}</span>
                <div class="grow">
                    <strong class="t-label">Chưa đúng · Đáp án đúng là mitigate</strong>
                    <p class="t-micro soft">Từ này sẽ tự động quay lại ở cuối bài để bạn luyện thêm một lượt trước khi tổng kết.</p>
                </div>
                <span data-lexi="sad" data-size="xs"></span>
            </div>
        </section>

        <!-- Step 3: Audio Recognition / Spelling + Honest audio skip -->
        <section id="vl-audio" data-panel="vl-audio" hidden role="tabpanel" aria-labelledby="vl-audio-tab">
            <div class="card card--edge pad-x">
                <span class="chip chip--teal">Nghe &amp; gõ từ</span>
                <h2 class="t-h2" style="margin-top:12px">Nghe phát âm và gõ lại từ tiếng Anh</h2>
                <p class="t-micro muted" style="margin-top:4px">Nghĩa gợi ý: làm giảm bớt mức độ nghiêm trọng</p>

                <div class="row g12 wrap" style="margin-top:16px">
                    <button class="btn btn--primary" type="button">${icon('headphones', 18)} Nghe từ</button>
                    <button class="btn btn--ghost" type="button">${icon('clock', 18)} Nghe chậm 0.75x</button>
                </div>

                <label class="field" style="margin-top:20px">
                    <span class="field__label">Từ tiếng Anh bạn nghe được</span>
                    <input class="input" placeholder="Gõ từ tiếng Anh…" value="mitigate" autocomplete="off" spellcheck="false" />
                </label>

                <div class="rowbox rowbox--between rowbox--wrap" style="margin-top:16px">
                    <div class="grow">
                        <strong class="t-micro" style="display:block">Không tiện bật loa lúc này?</strong>
                        <span class="t-micro muted">Tạm bỏ qua bài nghe sẽ đổi sang 1 câu điền ngữ cảnh tương đương.</span>
                    </div>
                    <button class="btn btn--ghost btn--sm" type="button">Tạm bỏ qua bài nghe</button>
                </div>
            </div>
        </section>

        <!-- Step 4 (Phase B): Collocation Matching Pairs -->
        <section id="vl-colloc" data-panel="vl-colloc" hidden role="tabpanel" aria-labelledby="vl-colloc-tab">
            <p class="t-micro muted">Ghép cặp Collocation tự nhiên · Chọn 1 vế trái rồi nối với vế phải</p>
            <h2 class="t-h2" style="margin-top:8px">Ghép cụm từ hay đi kèm</h2>
            <div class="match-grid" style="margin-top:16px">
                <div class="stack g8" aria-label="Vế trái">
                    <button class="answer answer--matched" type="button">${icon('check', 16)}<span>mitigate</span></button>
                    <button class="answer" type="button" aria-pressed="true"><span class="answer__key">2</span><span>conserve</span></button>
                    <button class="answer" type="button"><span class="answer__key">3</span><span>renewable</span></button>
                </div>
                <div class="stack g8" aria-label="Vế phải">
                    <button class="answer" type="button"><span class="answer__key">A</span><span>energy sources</span></button>
                    <button class="answer answer--matched" type="button">${icon('check', 16)}<span>the impact</span></button>
                    <button class="answer" type="button"><span class="answer__key">C</span><span>natural resources</span></button>
                </div>
            </div>
        </section>

        <!-- Step 5 (Phase B): Sentence Builder / Word Order -->
        <section id="vl-order" data-panel="vl-order" hidden role="tabpanel" aria-labelledby="vl-order-tab">
            <p class="t-micro muted">Sắp xếp thành câu hoàn chỉnh</p>
            <h2 class="t-h2" style="margin-top:8px">Chạm các từ theo đúng thứ tự</h2>
            <p class="t-micro muted" style="margin-top:4px">Nghĩa: Chúng ta cần bảo tồn nguồn nước sạch.</p>

            <div class="rowbox rowbox--wrap order-tray" style="margin-top:16px" aria-label="Câu bạn đang ghép">
                <button class="btn btn--ghost btn--sm" type="button">We</button>
                <button class="btn btn--ghost btn--sm" type="button">must</button>
                <button class="btn btn--ghost btn--sm" type="button">conserve</button>
            </div>

            <div class="row g8 wrap" style="margin-top:14px" aria-label="Kho từ">
                <button class="btn btn--secondary btn--sm" type="button">clean</button>
                <button class="btn btn--secondary btn--sm" type="button">water.</button>
                <button class="btn btn--ghost btn--sm" type="button">Xóa xếp lại</button>
            </div>
        </section>

        <!-- Step 6 (Phase B): Word Family Drill -->
        <section id="vl-family" data-panel="vl-family" hidden role="tabpanel" aria-labelledby="vl-family-tab">
            <p class="t-micro muted">Chọn đúng dạng từ (Word Family) · Gốc: sustain</p>
            <h2 class="t-h2" style="margin-top:8px">
                Cities need <span class="cloze-blank">______</span> transport to cut carbon emissions.
            </h2>
            <p class="t-micro muted" style="margin-top:6px">Gợi ý: cần tính từ (adj) bổ nghĩa cho danh từ transport</p>

            <div class="take__answers" data-group>
                <button class="answer" type="button" data-select><span class="answer__key">A</span><span>sustain <span class="t-micro muted">(v)</span></span></button>
                <button class="answer" type="button" data-select aria-pressed="true"><span class="answer__key">B</span><span>sustainable <span class="t-micro muted">(adj)</span></span></button>
                <button class="answer" type="button" data-select><span class="answer__key">C</span><span>sustainability <span class="t-micro muted">(n)</span></span></button>
                <button class="answer" type="button" data-select><span class="answer__key">D</span><span>sustainably <span class="t-micro muted">(adv)</span></span></button>
            </div>
        </section>
    </main>

    <footer class="take__foot">
        <div class="take__foot-inner">
            <a class="btn btn--ghost" href="06b-vocabulary-path.html">${icon('arrowLeft', 18)} Tạm dừng</a>
            <div class="grow"></div>
            <a class="btn btn--primary btn--lg" href="06d-vocabulary-lesson-result.html">
                Tiếp tục ${icon('arrowRight', 18)}
            </a>
        </div>
    </footer>

    <!-- Right-side AI Deep Explain Popup Drawer (keeps learner inside lesson without navigating away) -->
    <div class="vl-drawer-wrap" id="vl-ai-drawer">
        <div class="vl-drawer-scrim" data-dismiss="vl-ai-drawer" data-announce="Đóng bảng AI giải thích sâu" aria-hidden="true"></div>
        <aside class="vl-drawer" role="dialog" aria-modal="true" aria-labelledby="vl-ai-title">
            <header class="vl-drawer__head">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="grow" style="min-width:0">
                    <div class="row g8 wrap">
                        <strong class="t-h3" id="vl-ai-title" style="font-family:var(--font-display)">mitigate</strong>
                        <span class="t-micro mono" style="color:var(--teal)">/ˈmɪtɪɡeɪt/</span>
                    </div>
                    <span class="t-micro muted">AI giải thích sâu · giữ nguyên bài đang học</span>
                </div>
                <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Nghe phát âm">${icon('headphones', 16)}</button>
                <button class="btn btn--ghost btn--icon btn--sm" type="button" data-dismiss="vl-ai-drawer" data-announce="Đóng bảng AI" aria-label="Đóng">${icon('cross', 18)}</button>
            </header>

            <div class="vl-drawer__body">
                <!-- Honest cost-before-click action bar -->
                <div class="rowbox rowbox--between rowbox--wrap">
                    <div class="grow">
                        <strong class="t-micro" style="display:block">Chi phí giải thích AI</strong>
                        <span class="t-micro muted">Bạn còn 240 credit</span>
                    </div>
                    <button class="btn btn--primary btn--sm" type="button">
                        ${icon('sparkle', 15)} Giải thích · −1 credit
                    </button>
                </div>

                <!-- Streaming / completed AI response inside drawer -->
                <div class="between wrap g8" style="margin-top:16px">
                    <span class="chip chip--teal">${icon('sparkle', 14)} Đang trả lời…</span>
                    <button class="btn btn--ghost btn--sm" type="button">Dừng</button>
                </div>

                <div class="stack g12" style="margin-top:12px" aria-live="polite">
                    <div class="rowbox">
                        <div class="grow">
                            <span class="t-micro muted">Nghĩa trong ngữ cảnh bài học</span>
                            <p class="t-body" style="margin-top:4px">
                                <strong>Mitigate</strong> luôn đi với tác động xấu (<em>climate change, risks, damage</em>), mang sắc thái giảm nhẹ mức độ nghiêm trọng chứ không triệt tiêu hoàn toàn.
                            </p>
                        </div>
                    </div>

                    <div class="rowbox">
                        <div class="grow">
                            <span class="t-micro muted">Dễ nhầm với</span>
                            <ul class="stack g8" style="margin-top:6px">
                                <li class="row g8"><span class="chip chip--wrong">khác</span><span class="t-micro"><strong>prevent</strong> — ngăn chặn hoàn toàn từ đầu</span></li>
                                <li class="row g8"><span class="chip chip--teal">gần nghĩa</span><span class="t-micro"><strong>alleviate</strong> — làm dịu cơn đau / cảm giác khó chịu</span></li>
                            </ul>
                        </div>
                    </div>

                    <div class="rowbox">
                        <div class="grow">
                            <span class="t-micro muted">Mở rộng cho IELTS Writing</span>
                            <p class="t-micro soft" style="margin-top:4px">
                                Dùng cấu trúc <em>"measures to mitigate the impact of…"</em> để nâng điểm Lexical Resource lên Band 7.0+.
                            </p>
                        </div>
                    </div>

                    <div class="sk" style="width:52%;height:12px"></div>
                    <div class="sk" style="width:36%;height:12px"></div>
                </div>
            </div>

            <footer class="vl-drawer__foot">
                <button class="btn btn--ghost btn--block" type="button" data-dismiss="vl-ai-drawer" data-announce="Quay lại bài học">
                    Quay lại bài học
                </button>
            </footer>
        </aside>
    </div>
</div>`,
    style: `
.cloze-blank { display: inline-block; min-width: 96px; padding: 0 8px; text-align: center; border-bottom: 3px solid var(--teal); color: var(--teal); font-family: var(--font-mono); }
.take__answers { display: flex; flex-direction: column; gap: 10px; margin-top: 20px; text-align: left; }
.take__answers .answer[aria-pressed='true'] { border-color: var(--teal); background: var(--teal-soft); box-shadow: 0 4px 0 0 var(--teal-strong); }
.take__answers .answer[aria-pressed='true'] .answer__key { border-color: var(--teal); color: var(--teal); }
.match-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.answer--matched { border-color: var(--correct); background: var(--correct-soft); color: var(--correct); }
.order-tray { min-height: 60px; align-items: center; gap: 8px; }
.vl-drawer-wrap { position: fixed; inset: 0; z-index: 40; display: flex; justify-content: flex-end; }
.vl-drawer-wrap[hidden] { display: none; }
.vl-drawer-scrim { position: absolute; inset: 0; background: color-mix(in srgb, var(--ink) 26%, transparent); }
.vl-drawer {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: min(440px, 100vw);
    height: 100dvh;
    background: var(--surface);
    border-left: 2px solid var(--border-strong);
    box-shadow: -12px 0 32px -18px color-mix(in srgb, var(--ink) 38%, transparent);
}
.vl-drawer__head {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px;
    border-bottom: 2px solid var(--border);
}
.vl-drawer__body {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
}
.vl-drawer__foot {
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
    border-top: 2px solid var(--border);
    background: var(--surface);
}
@media (max-width: 639px) {
    .vl-drawer { width: 100vw; border-left: 0; }
}
`,
},

/* =================================================================== 06d */
'06d-vocabulary-lesson-result': {
    file: '06d-vocabulary-lesson-result.html',
    title: 'Hoàn thành bài học từ vựng',
    subtitle: 'Tổng kết · Đồng bộ Sổ tay & SRS',
    group: 'Học hằng ngày',
    note: 'Hiện rõ lịch ôn SRS từng từ vừa đồng bộ · giữ nguyên mức nhớ cao hơn nếu từ đã có trong Sổ tay',
    body: shell({
        active: 'home',
        title: 'Kết quả bài học',
        subtitle: 'Environment · Bài 3 · Biến đổi khí hậu',
        back: '06b-vocabulary-path.html',
        container: 'focus',
        body: `
            <section class="card card--hero pad-x result-head">
                <div data-lexi="celebrate" data-size="lg" data-label="Lexi ăn mừng"></div>
                <div class="grow">
                    <span class="chip chip--correct">${icon('check', 14)} Đã mở khóa Bài 4</span>
                    <h2 class="t-display" style="font-size:1.85rem;margin-top:8px">Hoàn thành Bài 3!</h2>
                    <p class="t-body soft" style="margin-top:4px">
                        Bạn đã nắm 6 từ mới và hoàn thành lượt lặp từ sai. Tất cả đã vào lịch ôn SRS tự động.
                    </p>
                    <div class="row g8 wrap" style="margin-top:12px">
                        <span class="chip chip--amber">${icon('star', 14)} +25 XP</span>
                        <span class="chip chip--teal">Chính xác 88%</span>
                        <span class="chip">4 phút 10 giây</span>
                    </div>
                </div>
            </section>

            <div class="grid g-4" style="margin-top:16px">
                ${stat('6', 'Từ đã học', 'teal', 'book')}
                ${stat('88%', 'Độ chính xác', '', 'check')}
                ${stat('4:10', 'Thời lượng', '', 'clock')}
                ${stat('+25', 'XP nhận được', 'amber', 'star')}
            </div>

            <section class="card card--edge pad-x" style="margin-top:16px">
                <div class="between wrap g8">
                    <div>
                        <h3 class="t-h3">Đã đồng bộ vào Sổ tay &amp; Lịch ôn SRS</h3>
                        <p class="t-micro muted">Nguồn: Từ lộ trình · Chủ đề Environment · CEFR B2</p>
                    </div>
                    <a class="btn btn--ghost btn--sm" href="12-dictionary.html">Mở Sổ tay</a>
                </div>

                <ul class="stack g8" style="margin-top:14px">
                    ${[
                        ['mitigate', '/ˈmɪtɪɡeɪt/', 'làm giảm bớt mức độ nghiêm trọng', 'Ôn sau 1 ngày · Mức 1/5', 'chip--teal'],
                        ['emission', '/ɪˈmɪʃn/', 'khí thải, sự phát thải', 'Ôn sau 1 ngày · Mức 1/5', 'chip--teal'],
                        ['deforestation', '/ˌdiːˌfɒrɪˈsteɪʃn/', 'nạn phá rừng (làm sai 1 lượt)', 'Ôn sớm sau 4 giờ · Mức 0/5', 'chip--amber'],
                        ['renewable', '/rɪˈnjuːəbl/', 'có thể tái tạo', 'Đã có trong Sổ tay · giữ Mức 3/5', 'chip--correct'],
                    ].map(([w, ipa, mean, srs, tone]) => `
                        <li class="rowbox rowbox--between rowbox--wrap">
                            <div class="grow">
                                <div class="row g8 wrap">
                                    <strong class="t-label">${w}</strong>
                                    <span class="t-micro mono muted">${ipa}</span>
                                </div>
                                <span class="t-micro soft" style="display:block;margin-top:2px">${mean}</span>
                            </div>
                            <span class="chip ${tone}">${srs}</span>
                        </li>`).join('')}
                </ul>
            </section>

            <div class="row g12 wrap" style="margin-top:20px">
                <a class="btn btn--primary btn--lg grow" href="06c-vocabulary-lesson.html">
                    Học tiếp: Bài 4 · Bảo tồn sinh thái ${icon('arrowRight', 18)}
                </a>
                <a class="btn btn--ghost btn--lg" href="06b-vocabulary-path.html">Về lộ trình từ vựng</a>
            </div>
        `,
    }),
    style: `
.result-head { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-head { flex-direction: column; text-align: center; } }
`,
},

/* =================================================================== 06e */
'06e-vocabulary-placement': {
    file: '06e-vocabulary-placement.html',
    title: 'Kiểm tra trình độ từ vựng',
    subtitle: '16 câu A2→C1 · 0 credit · 1 câu/màn',
    group: 'Học hằng ngày',
    note: 'Layout Take không có shell · 4 bậc CEFR (A2/B1/B2/C1) × 4 câu · không hiện đáp án giữa chừng để giữ khách quan',
    shell: true,
    body: `
<div class="take">
    <header class="take__bar">
        <div class="take__bar-inner">
            <a class="btn btn--ghost btn--icon btn--sm" href="06b-vocabulary-path.html" aria-label="Thoát kiểm tra trình độ">${icon('cross', 18)}</a>
            <div class="grow">${bar(31)}</div>
            <span class="t-label mono">5 / 16</span>
        </div>
    </header>

    <main class="take__body" id="main">
        <div class="row g8 wrap" style="margin-bottom:12px">
            <span class="chip chip--teal">Bậc B1</span>
            <span class="chip">Điền từ vào ngữ cảnh</span>
            <span class="t-micro muted" style="margin-left:auto">0 credit</span>
        </div>

        <h1 class="t-h2">
            Public campaigns help raise <span class="cloze-blank">______</span> about water conservation.
        </h1>
        <p class="t-micro muted" style="margin-top:6px">Chọn 1 đáp án phù hợp nhất (phím tắt 1–4).</p>

        <div class="take__answers" data-group>
            <button class="answer" type="button" data-select aria-pressed="true"><span class="answer__key">1</span><span>awareness</span></button>
            <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">2</span><span>furniture</span></button>
            <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">3</span><span>departure</span></button>
            <button class="answer" type="button" data-select aria-pressed="false"><span class="answer__key">4</span><span>ingredient</span></button>
        </div>
    </main>

    <footer class="take__foot">
        <div class="take__foot-inner">
            <button class="btn btn--ghost" type="button">${icon('arrowLeft', 18)} Câu trước</button>
            <div class="grow"></div>
            <a class="btn btn--primary btn--lg" href="06f-vocabulary-placement-result.html">
                Câu tiếp theo ${icon('arrowRight', 18)}
            </a>
        </div>
    </footer>
</div>`,
    style: `
.cloze-blank { display: inline-block; padding: 0 10px; border-bottom: 3px solid var(--teal); color: var(--teal); font-family: var(--font-mono); }
`,
},

/* =================================================================== 06f */
'06f-vocabulary-placement-result': {
    file: '06f-vocabulary-placement-result.html',
    title: 'Kết quả kiểm tra trình độ',
    subtitle: 'Ước lượng CEFR · Gợi ý lộ trình từ đầu',
    group: 'Học hằng ngày',
    note: 'Hiển thị tỷ lệ đúng theo 4 bậc A2/B1/B2/C1 · bấm Bắt đầu lộ trình gợi ý sẽ kích hoạt Track từ bài đầu tiên (không skip bài giữa chừng)',
    body: shell({
        active: 'home',
        title: 'Kết quả trình độ từ vựng',
        subtitle: 'Đo từ 16 câu · A2 đến C1',
        back: '06b-vocabulary-path.html',
        container: 'focus',
        body: `
            <section class="card card--hero pad-x result-head">
                <div data-lexi="celebrate" data-size="lg" data-label="Lexi chúc mừng"></div>
                <div class="grow">
                    <span class="chip chip--teal">Trình độ ước lượng</span>
                    <h2 class="t-display" style="font-size:2rem;margin-top:8px">CEFR B2</h2>
                    <p class="t-body soft" style="margin-top:4px">
                        Bạn nắm chắc nền tảng A2–B1 và làm tốt phần lớn từ vựng học thuật bậc B2.
                    </p>
                    <div class="row g8 wrap" style="margin-top:12px">
                        <span class="chip chip--correct">${icon('check', 14)} 12/16 câu đúng (75%)</span>
                        <span class="chip">${icon('clock', 14)} 2 phút 45 giây</span>
                    </div>
                </div>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px">
                <h3 class="t-h3">Chi tiết theo từng bậc CEFR</h3>
                <ul class="stack g8" style="margin-top:12px">
                    ${[
                        ['A2', '4/4 câu', 100, 'Đạt', 'chip--correct', ''],
                        ['B1', '4/4 câu', 100, 'Đạt', 'chip--correct', ''],
                        ['B2', '3/4 câu', 75, 'Đạt', 'chip--teal', ''],
                        ['C1', '1/4 câu', 25, 'Cần luyện thêm', 'chip--amber', 'amber'],
                    ].map(([lvl, ratio, pct, state, tone, barTone]) => `
                        <li class="rowbox rowbox--center rowbox--wrap g12">
                            <span class="chip chip--teal" style="min-width:44px;justify-content:center">${lvl}</span>
                            <div class="grow" style="min-width:140px">${bar(pct, barTone)}</div>
                            <span class="t-micro mono" style="min-width:64px;text-align:right">${ratio}</span>
                            <span class="chip ${tone}">${state}</span>
                        </li>`).join('')}
                </ul>
            </section>

            <section class="card card--edge pad-x" style="margin-top:16px;border-color:var(--teal)">
                <div class="between wrap g12">
                    <div>
                        <span class="chip chip--amber">${icon('sparkle', 14)} Lộ trình gợi ý cho bạn</span>
                        <h3 class="t-h2" style="margin-top:8px">IELTS 5.5–6.5</h3>
                        <p class="t-micro muted" style="margin-top:4px">B1–B2 · Mở sẵn từ bài đầu tiên để xây nền chắc, không bỏ qua bài giữa chừng.</p>
                    </div>
                    <span class="chip chip--teal">B1–B2</span>
                </div>
                <div class="row g12 wrap" style="margin-top:16px">
                    <a class="btn btn--primary btn--lg grow" href="06b-vocabulary-path.html">
                        Bắt đầu lộ trình gợi ý ${icon('arrowRight', 18)}
                    </a>
                    <a class="btn btn--ghost btn--lg" href="06e-vocabulary-placement.html">
                        ${icon('rotate', 16)} Làm lại
                    </a>
                </div>
            </section>
        `,
    }),
    style: `
.result-head { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-head { flex-direction: column; text-align: center; } }
`,
},

};
