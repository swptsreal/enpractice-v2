/* Screens 16–36 — IELTS, Progress, Account. */
import { shell, icon, stat, bar, emptyState, skeletonCard, accountHeader, lexiFab, lexiPanel } from '../assets/shell.js';
import { lexi, art } from '../assets/lexi.js';

/* The rail is identical on every app screen, so it lives here once. */
const rail = (active) => `
<aside class="shell__rail">
    <a class="shell__brand" href="04-home.html"><span data-lexi="idle" data-size="xs"></span>
        <span class="grow"><span class="t-h3" style="display:block">EN Practice</span><span class="t-micro muted">Mỗi ngày một bước</span></span></a>
    <nav class="shell__nav" aria-label="Điều hướng chính">
        <div class="nav">
            <a class="nav__item" href="04-home.html" ${active === 'home' ? 'aria-current="page"' : ''}>${icon('home', 20)}<span>Trang chủ</span></a>
            <a class="nav__item" href="36-ai-chat.html" ${active === 'ai-chat' ? 'aria-current="page"' : ''}>${icon('sparkle', 20)}<span>AI Coach</span></a>
            <a class="nav__item" href="16-ielts-list.html" ${active === 'practice' ? 'aria-current="page"' : ''}>${icon('target', 20)}<span>IELTS</span></a>
            <a class="nav__item" href="08b-vocabulary-topics.html" ${active === 'vocabulary' ? 'aria-current="page"' : ''}>${icon('book', 20)}<span>Từ vựng</span></a>
            <a class="nav__item" href="29-weekly-report.html" ${active === 'progress' ? 'aria-current="page"' : ''}>${icon('chart', 20)}<span>Tiến độ</span></a>
            <a class="nav__item" href="33-profile.html" ${active === 'account' ? 'aria-current="page"' : ''}>${icon('user', 20)}<span>Cá nhân</span></a>
        </div>
        <div class="nav__group">Khác</div>
        <div class="nav">
            <a class="nav__item" href="06-path.html">${icon('target', 18)}<span>Lộ trình học</span></a>
            <a class="nav__item" href="12-dictionary.html">${icon('book', 18)}<span>Sổ tay từ vựng</span></a>
            <a class="nav__item" href="07-vocabulary-check.html">${icon('search', 18)}<span>Tra từ &amp; hỏi AI</span></a>
            <a class="nav__item" href="27-custom-speaking.html">${icon('chat', 18)}<span>Hội thoại tự chọn</span></a>
            <a class="nav__item" href="28-leaderboard.html">${icon('trophy', 18)}<span>Bảng xếp hạng</span></a>
            <a class="nav__item" href="30-challenges.html">${icon('flame', 18)}<span>Thử thách tuần</span></a>
            <a class="nav__item" href="31-rewards.html">${icon('gift', 18)}<span>Phần thưởng</span></a>
            <a class="nav__item" href="32-credits.html">${icon('coin', 18)}<span>Ví credit</span></a>
        </div>
    </nav>
    <div class="shell__foot"><div class="row g8" style="padding:0 4px">
        <span class="chip chip--amber">${icon('flame', 14)} 12 ngày</span>
        <span class="chip chip--teal">${icon('coin', 14)} 240</span>
    </div></div>
</aside>`;

const tabbar = (active) => `
<nav class="tabbar only-mobile" aria-label="Điều hướng chính">
    <a class="tabbar__item" href="04-home.html" ${active === 'home' ? 'aria-current="page"' : ''}>${icon('home', 22)}<span>Trang chủ</span></a>
    <a class="tabbar__item" href="36-ai-chat.html" ${active === 'ai-chat' ? 'aria-current="page"' : ''}>${icon('sparkle', 22)}<span>AI Coach</span></a>
    <a class="tabbar__item" href="16-ielts-list.html" ${active === 'practice' ? 'aria-current="page"' : ''}>${icon('target', 22)}<span>IELTS</span></a>
    <a class="tabbar__item" href="08b-vocabulary-topics.html" ${active === 'vocabulary' ? 'aria-current="page"' : ''}>${icon('book', 22)}<span>Từ vựng</span></a>
    <a class="tabbar__item" href="33b-account-menu.html" ${active === 'more' || active === 'account' || active === 'progress' ? 'aria-current="page"' : ''}>${icon('menu', 22)}<span>Thêm</span></a>
</nav>`;

/* The rail is identical on every app screen, so it lives here once. `lexiOpen` exists for the one
   frame that reviews the helper's PANEL rather than the helper. */
const wrap = (active, body, { lexiOpen = false } = {}) => `<div class="shell">${rail(active)}<div class="shell__main">${body}${tabbar(active)}</div>${lexiFab({ open: lexiOpen })}</div>`;

export const screens = {

/* ==================================================================== 16 */
'16-ielts-list': { file: '16-ielts-list.html', title: 'IELTS', subtitle: '4 kỹ năng ?skill=LISTENING|READING|WRITING|SPEAKING', group: 'IELTS',
  note: 'Đổi tên mục Luyện tập -> IELTS · bỏ tab Tất cả · chia 4 kho đề theo ?skill=LISTENING (mặc định), READING, WRITING, SPEAKING · /writing và /speaking redirect về đúng tab', body: wrap('practice', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">IELTS</h1>
    <p class="t-micro muted">Listening · Reading · Writing · Speaking</p></div>
    <a class="btn btn--ghost btn--sm" href="20-ielts-history.html">${icon('clock', 16)} Lịch sử</a>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <div class="pills" style="margin-bottom:16px" role="tablist" aria-label="Kỹ năng">
        <a class="pill" href="16-ielts-list.html" aria-current="page">${icon('headphones', 16)} Listening</a>
        <a class="pill" href="16-ielts-list.html">${icon('book', 16)} Reading</a>
        <a class="pill" href="21-writing-list.html">${icon('pen', 16)} Writing</a>
        <a class="pill" href="24-speaking-list.html">${icon('mic', 16)} Speaking</a>
    </div>

    <h2 class="t-h2" style="margin-bottom:12px">Đề có sẵn</h2>
    <!-- TWO CARD STATES, and each is all-or-nothing.

         NOT ATTEMPTED: the type chip, the title, the skills + time, and a PRIMARY "Bắt đầu".
         ATTEMPTED: the same, plus the band badge at the right of the chip row, an accuracy bar,
         the caption under it, and a GHOST "Làm lại". They arrive together because ONE response
         field produces all four — a card showing a band while saying "Bắt đầu" would be describing
         two different learners.

         THE CAPTION SAYS "Cao nhất", NOT "Lần trước", and that is not a wording preference.
         POST /ielts/tests/highest-scores returns the BEST attempt per test, not the latest:
         IeltsTestServiceImpl groups by test and keeps the higher band, with a tie going to the
         more recent attempt. Every number on this card comes from that one attempt, so the badge,
         the bar and the caption describe the same sitting. "Lần trước" over a highest-of-all-time
         figure is a claim the API cannot support, and a frame may not promise a value nobody can
         fetch.

         ONE CEILING, stated here because the card cannot state it: the endpoint counts COMPLETED
         FULL-mode attempts only, so a learner who practised a single reading passage still sees
         this card as untouched. That is the correct reading — a band from one passage would be
         meaningless — but it is a limit of the card, not what the word "attempted" means. -->
    <div class="grid g-3">
        ${[
            ['Cambridge 19 — Test 1', 'Listening', 'Trung bình', 40, 30, 0, 0],
            ['Cambridge 19 — Test 2', 'Listening', 'Trung bình', 40, 30, 6.5, 88],
            ['Reading Practice — Education', 'Reading', 'Dễ', 40, 60, 7.0, 92],
            ['Listening Practice — Travel', 'Listening', 'Dễ', 20, 15, 0, 0],
            ['Cambridge 18 — Test 4', 'Reading', 'Khó', 40, 60, 6.0, 74],
            ['Reading Practice — Environment', 'Reading', 'Trung bình', 40, 60, 0, 0],
        ].map(([t, skill, diff, qs, mins, band, score]) => `
            <article class="card card--edge pad-l stack g12">
                <div class="between g8">
                    <div class="row g8">
                        <span class="chip ${skill === 'Reading' ? 'chip--teal' : 'chip--info'}">${skill}</span>
                        <span class="chip ${diff === 'Dễ' ? 'chip--correct' : diff === 'Khó' ? 'chip--wrong' : 'chip--amber'}">${diff}</span>
                    </div>
                    ${band ? `<span class="band">${band.toFixed(1)}</span>` : ''}
                </div>
                <h3 class="t-h3" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.375;min-height:2.75em">${t}</h3>
                <div class="rowbox row wrap g12" style="padding:10px 12px">
                    <span class="row g6 t-micro" style="font-weight:700;color:var(--ink-soft)">
                        <span style="color:var(--teal)">${icon('check', 15)}</span> ${qs} câu
                    </span>
                    <span class="row g6 t-micro" style="font-weight:700;color:var(--ink-soft)">
                        <span style="color:var(--info)">${icon('clock', 15)}</span> ${mins} phút
                    </span>
                    ${score ? `<span class="chip ${score >= 80 ? 'chip--teal' : 'chip--amber'} mono" style="margin-left:auto;height:22px;padding:0 8px;font-size:.75rem">${score}%</span>` : ''}
                </div>
                <div class="grow"></div>
                ${band ? `
                <div class="row g8">
                    <a class="btn btn--primary btn--sm grow" href="17-ielts-detail.html">${icon('rotate', 15)} Làm lại</a>
                    <a class="btn btn--ghost btn--sm grow" href="19-ielts-result.html">Xem kết quả</a>
                </div>` : `
                <a class="btn btn--primary btn--sm btn--block" href="17-ielts-detail.html">Bắt đầu ${icon('arrowRight', 15)}</a>`}
            </article>`).join('')}
    </div>
</main>`) },

/* ==================================================================== 17 */
'17-ielts-detail': { file: '17-ielts-detail.html', title: 'Chi tiết đề thi', subtitle: 'Cấu trúc + CTA', group: 'IELTS',
  note: 'Cho biết chính xác sẽ tốn bao nhiêu credit', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="16-ielts-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Cambridge 19 — Test 1</h1>
    <p class="t-micro muted">Listening + Reading · 80 phút</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main">
    <section class="card card--hero pad-x">
        <div class="between wrap g12">
            <div><span class="chip chip--teal">Full test</span>
                <h2 class="t-h2" style="margin-top:10px">Cambridge IELTS 19 — Academic Test 1</h2>
                <p class="t-body muted">4 phần Listening · 3 passage Reading · 40 + 40 câu</p></div>
            <div style="text-align:right">
                <span class="t-micro muted">Chi phí</span>
                <div class="chip chip--teal" style="height:auto;padding:8px 14px">${icon('coin', 16)} 1 credit</div>
                <p class="t-micro muted" style="margin-top:4px">Bạn còn 240 credit</p>
            </div>
        </div>
    </section>

    <section class="card card--edge pad-x" style="margin-top:16px">
        <h2 class="t-h3">Cấu trúc bài thi</h2>
        <ul class="stack g8" style="margin-top:12px">
            ${[
                ['headphones', 'Listening — Section 1', '10 câu · hội thoại đời thường', '10 phút'],
                ['headphones', 'Listening — Section 2', '10 câu · độc thoại', '10 phút'],
                ['book', 'Reading — Passage 1', '13 câu · Matching Headings', '20 phút'],
                ['book', 'Reading — Passage 2', '13 câu · True/False/Not Given', '20 phút'],
                ['book', 'Reading — Passage 3', '14 câu · Summary Completion', '20 phút'],
            ].map(([ic, t, c, d]) => `
                <li class="row g12" style="padding:10px 12px;border:2px solid var(--border);border-radius:var(--r-control)">
                    <span style="color:var(--teal)">${icon(ic, 18)}</span>
                    <span class="grow"><strong class="t-label" style="display:block">${t}</strong><span class="t-micro muted">${c}</span></span>
                    <span class="t-micro mono muted">${d}</span>
                </li>`).join('')}
        </ul>
        <div class="verdict" style="margin-top:16px;border-color:var(--info);background:color-mix(in srgb,var(--info) 10%,var(--surface));box-shadow:0 4px 0 0 var(--info)">
            <span style="color:var(--info)">${icon('shield', 20)}</span>
            <span class="t-micro">Transcript Listening chỉ hiện <strong>sau khi nộp bài</strong>, để giữ trải nghiệm giống thi thật.</span>
        </div>
    </section>

    <div class="row g12" style="margin-top:16px">
        <a class="btn btn--primary btn--lg grow" href="18-ielts-take.html">${icon('play', 18)} Bắt đầu làm bài</a>
        <a class="btn btn--ghost btn--lg" href="16-ielts-list.html">Để sau</a>
    </div>
</main>`) },

/* ==================================================================== 18 */
'18-ielts-take': { file: '18-ielts-take.html', title: 'Phòng thi IELTS', subtitle: 'Split pane · tab trên mobile', group: 'IELTS',
  note: 'Sửa lỗi lớn nhất của v1: passage và câu hỏi cùng nhìn thấy được',
  body: `
<div class="exam">
    <header class="exam__bar">
        <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Thoát">${icon('cross', 18)}</button>
        <div class="grow" style="min-width:0">
            <span class="t-label truncate" style="display:block">Reading — Passage 1</span>
            <span class="t-micro muted">Câu 1–13 · Matching Headings</span>
        </div>
        <span class="timer" id="timer" role="timer" aria-live="off">${icon('clock', 16)} <span class="mono">18:42</span></span>
        <a class="btn btn--primary btn--sm" href="19-ielts-result.html">Nộp bài</a>
    </header>

    <!-- Mobile: a two-tab switch. Desktop: both panes visible at once. -->
    <div class="exam__tabs only-mobile" role="tablist" aria-label="Chuyển giữa bài đọc và câu hỏi" data-tabs="ex">
        <button role="tab" aria-selected="true" data-tab="ex-passage">${icon('book', 16)} Bài đọc</button>
        <button role="tab" aria-selected="false" data-tab="ex-questions">${icon('target', 16)} Câu hỏi (3/13)</button>
    </div>

    <div class="exam__body">
        <section class="exam__pane exam__pane--passage" data-panel="ex-passage" aria-label="Bài đọc">
            <article class="passage">
                <h2 class="t-h2">The Return of the Urban Bee</h2>
                <p class="t-micro muted">Reading Passage 1 · khoảng 900 từ</p>
                <div class="passage__text prose">
                    <p><span class="passage__para mono">A</span> For most of the twentieth century, the city was assumed to be
                    hostile territory for pollinators. Concrete, traffic and a scarcity of flowering plants were thought to
                    make urban environments a net loss for insect diversity. That assumption has been quietly overturned
                    over the past fifteen years.</p>
                    <p><span class="passage__para mono">B</span> Surveys conducted across a dozen European cities found that
                    certain bee species are <mark>not merely surviving</mark> in urban areas but thriving there, in some cases
                    at higher densities than in the surrounding farmland. The explanation appears to lie in two factors:
                    the diversity of garden planting, and the absence of the monoculture farming that dominates rural land.</p>
                    <p><span class="passage__para mono">C</span> The finding is not universally encouraging, however. The
                    species that benefit tend to be generalists, able to feed on many plant types. Specialist species,
                    which depend on a single plant family, have continued to decline in cities as they have elsewhere.</p>
                    <p class="muted">…</p>
                </div>
            </article>
        </section>

        <section class="exam__pane exam__pane--questions" data-panel="ex-questions" aria-label="Câu hỏi">
            <div class="exam__qhead">
                <span class="t-label">Questions 1–5</span>
                <span class="t-micro muted">Chọn tiêu đề đúng cho mỗi đoạn</span>
            </div>

            <div class="stack g12">
                ${[
                    ['1', 'Đoạn A', ['A challenge to a long-held belief', 'How gardens are designed', 'The economics of farming']],
                    ['2', 'Đoạn B', ['Why cities now suit some bees', 'The decline of farmland', 'Measuring insect populations']],
                ].map(([n, para, opts]) => `
                    <fieldset class="q">
                        <legend class="q__legend"><span class="q__num mono">${n}</span> ${para}</legend>
                        <div class="stack g8" data-group>
                            ${opts.map((o, i) => `
                                <button class="answer" type="button" data-select aria-pressed="${i === 0}" style="min-height:52px">
                                    <span class="answer__key">${'ABC'[i]}</span><span class="grow t-label">${o}</span>
                                </button>`).join('')}
                        </div>
                    </fieldset>`).join('')}
                <p class="t-micro muted" style="text-align:center">Câu 3–13 tiếp theo…</p>
            </div>

            <!-- Navigator: the one place a dense grid is right -->
            <div class="exam__nav">
                <span class="t-micro muted">Điều hướng câu hỏi</span>
                <div class="qn" role="group" aria-label="Điều hướng câu hỏi">
                    ${Array.from({ length: 13 }, (_, i) => {
                        const state = i < 2 ? 'answered' : i === 2 ? 'current' : '';
                        return `<button class="qn__b qn__b--${state || 'idle' || ''}" type="button"
                            ${i === 2 ? 'aria-current="true"' : ''} aria-label="Câu ${i + 1}${state === 'answered' ? ' đã trả lời' : ''}">${i + 1}</button>`;
                    }).join('')}
                </div>
            </div>
        </section>
    </div>
</div>`,
  style: `
.exam { min-height: 100vh; display: flex; flex-direction: column; background: var(--canvas); }
.exam__bar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: var(--surface); border-bottom: 2px solid var(--border); position: sticky; top: 0; z-index: 15; }
.timer { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: var(--r-control); background: var(--surface-alt); color: var(--ink-soft); }
.timer--warn { background: var(--wrong-soft); color: var(--wrong); }
.exam__tabs { display: flex; gap: 6px; padding: 8px 12px; background: var(--surface); border-bottom: 2px solid var(--border); }
.exam__tabs [role='tab'] { flex: 1; min-height: 42px; border: 0; border-radius: var(--r-sm); background: var(--surface-alt); color: var(--ink-muted); font-weight: 700; font-size: .875rem; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.exam__tabs [role='tab'][aria-selected='true'] { background: var(--teal); color: var(--on-teal); }
.exam__body { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 0; min-height: 0; }
.exam__pane { overflow-y: auto; padding: 20px; }
.exam__pane--passage { border-right: 2px solid var(--border); background: var(--surface); }
.exam__pane--questions { background: var(--canvas); display: flex; flex-direction: column; gap: 16px; }
.exam__qhead { display: flex; flex-direction: column; gap: 2px; }
.passage { max-width: 68ch; }
.passage__text p { margin-top: 14px; }
.passage__para { color: var(--teal); margin-right: 8px; }
.passage mark { background: color-mix(in srgb, var(--amber) 46%, transparent); color: inherit; border-radius: 3px; }
.q { border: 0; padding: 0; margin: 0; }
.q__legend { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: .9375rem; padding: 0 0 8px; }
.q__num { width: 26px; height: 26px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--teal); color: var(--on-teal); font-size: .75rem; }
.answer[aria-pressed='true'] { border-color: var(--teal); background: var(--teal-soft); box-shadow: 0 4px 0 0 var(--teal-strong); }
.answer[aria-pressed='true'] .answer__key { border-color: var(--teal); color: var(--teal); }
.exam__nav { margin-top: auto; padding-top: 16px; border-top: 2px solid var(--border); }
.qn { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.qn__b { width: 40px; height: 40px; border-radius: var(--r-sm); border: 2px solid var(--border); background: var(--surface); color: var(--ink-muted); font-weight: 700; font-size: .8125rem; cursor: pointer; }
.qn__b--answered { background: var(--correct-soft); border-color: var(--correct); color: var(--correct); }
.qn__b--current { background: var(--teal); border-color: var(--teal); color: var(--on-teal); }
@media (max-width: 1023px) {
    .exam__body { grid-template-columns: 1fr; }
    .exam__pane { padding: 16px 14px 110px; }
    .exam__pane--passage { border-right: 0; }
    .exam__pane[hidden] { display: none; }
    .exam__nav { position: sticky; bottom: 0; background: var(--surface); margin: 0 -14px -110px; padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 2px solid var(--border); }
}
@media (min-width: 1024px) { .exam__pane { padding: 24px; } }
`,
},

/* ==================================================================== 19 */
'19-ielts-result': { file: '19-ielts-result.html', title: 'Kết quả IELTS', subtitle: 'Band theo kỹ năng + review', group: 'IELTS',
  note: 'Band là ước tính luyện tập, không phải điểm thi thật', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="16-ielts-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Kết quả · Cambridge 19 Test 1</h1>
    <p class="t-micro muted">Nộp lúc 15:04 · 76 phút</p></div>
    <button class="btn btn--ghost btn--sm" type="button">${icon('chart', 16)} Chia sẻ</button>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <section class="card card--hero card--edge journal-paper pad-x result-hero">
        ${lexi({ mood: 'congrats', size: 'lg', label: 'Lexi chúc mừng' })}
        <div class="grow">
            <span class="t-micro muted">Band ước tính</span>
            <div class="row g12 baseline wrap">
                <span class="t-display" style="font-family:var(--font-mono);color:var(--teal)">6.5</span>
                <span class="chip chip--correct">${icon('chart', 14)} +0.5 so với lần trước</span>
            </div>
            <p class="t-body soft">Listening tốt hơn Reading rõ rệt. Phần Matching Headings kéo điểm Reading xuống.</p>
        </div>
        <span class="passport-stamp">
            ${art({ name: 'stampPassport', size: 'sm' })}
            <span><strong class="t-label" style="display:block">Hoàn thành</strong><span class="t-micro mono">+180 XP</span></span>
        </span>
    </section>

    <div class="grid g-4" style="margin-top:16px">
        ${[
            ['Listening', '7.0', 82, 'headphones', 'listening'],
            ['Reading',   '6.0', 66, 'book',       'reading'],
        ].map(([k, b, pct, ic, tone]) => `
            <article class="card card--edge pad-x">
                <div class="between g8">
                    <span class="chip chip--${tone}">${k}</span>
                    <span class="skill-ic skill-ic--sm skill-ic--${tone}">${icon(ic, 18)}</span>
                </div>
                <div class="row g8 baseline" style="margin-top:8px"><span class="stat__value">${b}</span><span class="t-micro muted">/ 9.0</span></div>
                <div style="margin-top:10px">${bar(pct)}</div>
                <span class="t-micro muted" style="display:block;margin-top:6px">Đúng ${Math.round(pct * 0.4)}/40 câu</span>
            </article>`).join('')}
        ${stat('76', 'Phút làm bài', '', 'clock')}
        ${stat('+180', 'XP nhận được', 'amber', 'star')}
    </div>

    <div class="result-cols2">
        <section class="card card--edge pad-x">
            <div class="between">
                <h2 class="t-h3">Review đáp án</h2>
                <div class="segmented" role="group" aria-label="Lọc câu">
                    <button aria-pressed="true">Sai (7)</button>
                    <button aria-pressed="false">Tất cả (40)</button>
                </div>
            </div>
            <ul class="stack g12" style="margin-top:14px">
                ${[
                    ['3', 'Matching Headings', 'Đáp án đúng: B — Why cities now suit some bees', 'Bạn chọn: C — Measuring insect populations'],
                    ['7', 'True / False / Not Given', 'Đáp án đúng: NOT GIVEN', 'Bạn chọn: FALSE'],
                    ['11', 'Matching Headings', 'Đáp án đúng: D — A partial picture', 'Bạn chọn: A — A challenge to a belief'],
                ].map(([n, type, right, wrong]) => `
                    <li class="rowbox">
                        <div class="row g8"><span class="q__num mono">${n}</span><span class="t-micro muted">${type}</span></div>
                        <p class="t-body" style="margin-top:8px;color:var(--correct)">${icon('check', 16)} ${right}</p>
                        <p class="t-body" style="color:var(--wrong)">${icon('cross', 16)} ${wrong}</p>
                        <div class="row g8" style="margin-top:10px">
                            <button class="btn btn--ghost btn--sm" type="button">${icon('book', 14)} Đọc lại đoạn B</button>
                            <button class="btn btn--ghost btn--sm" type="button">${icon('chat', 14)} Hỏi Lexi</button>
                        </div>
                    </li>`).join('')}
            </ul>
        </section>

        <div class="stack g16">
            <section class="card card--edge pad-x">
                <div class="row g12">${lexi({ mood: 'think', size: 'sm' })}
                    <div><h2 class="t-h3">Lexi nhận xét</h2>
                    <p class="t-body soft" style="margin-top:4px">Bạn mất nhiều thời gian ở đoạn A và chọn tiêu đề theo từ khoá trùng lặp. Thử đọc câu chủ đề của mỗi đoạn trước.</p></div>
                </div>
                <a class="btn btn--primary btn--sm btn--block" style="margin-top:12px" href="15-review.html">Luyện dạng này</a>
            </section>

            <section class="card card--edge pad-x">
                <h2 class="t-h3">Transcript Listening</h2>
                <p class="t-micro muted">Đã mở khoá vì bạn đã nộp bài</p>
                <div class="transcript" style="margin-top:10px">
                    <p><span class="mono muted">00:12</span> Good morning, and welcome to the city transport museum.</p>
                    <p><span class="mono muted">00:19</span> The museum was founded in 1987 by a group of retired drivers…</p>
                </div>
                <button class="btn btn--ghost btn--sm btn--block" style="margin-top:10px" type="button">Xem toàn bộ transcript</button>
            </section>
        </div>
    </div>
</main>`),
  style: `
.result-hero { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-hero { flex-direction: column; text-align: center; } }
.result-cols2 { display: grid; grid-template-columns: 1.2fr .8fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1023px) { .result-cols2 { grid-template-columns: 1fr; } }
.transcript p { font-size: .875rem; color: var(--ink-soft); margin-top: 8px; line-height: 1.6; }
.q__num { width: 26px; height: 26px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--teal); color: var(--on-teal); font-size: .75rem; }
` },

/* ==================================================================== 20 */
'20-ielts-history': { file: '20-ielts-history.html', title: 'Lịch sử thi IELTS', subtitle: 'Tiến bộ theo thời gian', group: 'IELTS',
  note: 'Chart + danh sách, không dùng bảng cuộn ngang', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="16-ielts-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Lịch sử thi</h1>
    <p class="t-micro muted">8 bài · band trung bình 5.9</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <section class="card card--edge pad-x">
        <div class="between"><h2 class="t-h3">Band theo thời gian</h2><span class="t-micro muted">8 tuần gần nhất</span></div>
        <div class="chart" role="img" aria-label="Biểu đồ band Listening và Reading qua 8 tuần">
            ${[
                ['T1', 5.0, 4.5], ['T2', 5.5, 5.0], ['T3', 5.5, 5.0], ['T4', 6.0, 5.5],
                ['T5', 6.0, 5.5], ['T6', 6.5, 6.0], ['T7', 6.5, 6.0], ['T8', 7.0, 6.0],
            ].map(([w, l, r]) => `
                <div class="chart__col">
                    <div class="chart__bars">
                        <span class="chart__b" style="height:${l / 9 * 100}%;background:var(--teal)" title="Listening ${l}"></span>
                        <span class="chart__b" style="height:${r / 9 * 100}%;background:var(--amber)" title="Reading ${r}"></span>
                    </div>
                    <span class="t-micro muted">${w}</span>
                </div>`).join('')}
        </div>
        <div class="row g16" style="justify-content:center;margin-top:8px">
            <span class="row g8 t-micro"><span class="dot" style="background:var(--teal)"></span> Listening</span>
            <span class="row g8 t-micro"><span class="dot" style="background:var(--amber)"></span> Reading</span>
        </div>
    </section>

    <section class="card card--edge" style="margin-top:16px;overflow:hidden">
        <div class="pad-x" style="padding-bottom:0"><h2 class="t-h3">Các bài đã làm</h2></div>
        <ul class="stack" style="padding:12px 16px">
            ${[
                ['Cambridge 19 — Test 1', '13/10/2026', '6.5', '+180 XP'],
                ['Cambridge 18 — Test 4', '08/10/2026', '6.0', '+150 XP'],
                ['Reading Practice — Education', '05/10/2026', '6.5', '+90 XP'],
                ['Cambridge 17 — Test 2', '01/10/2026', '5.5', '+140 XP'],
            ].map(([t, d, b, xp]) => `
                <li style="border-bottom:2px solid var(--border)">
                    <a class="row g12 wrap" href="19-ielts-result.html" style="color:inherit;padding:14px 0">
                        <span class="grow"><strong class="t-label" style="display:block">${t}</strong>
                        <span class="t-micro muted">${d} · ${xp}</span></span>
                        <span class="band">${b}</span>
                        ${icon('arrowRight', 16)}
                    </a>
                </li>`).join('')}
        </ul>
    </section>
</main>`),
  style: `
.chart { display: grid; grid-template-columns: repeat(8, 1fr); gap: 10px; height: 200px; align-items: end; margin-top: 16px; }
.chart__col { display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; justify-content: flex-end; }
.chart__bars { display: flex; align-items: flex-end; gap: 3px; height: 100%; width: 100%; justify-content: center; }
.chart__b { width: 12px; border-radius: 4px 4px 2px 2px; display: block; }
.dot { width: 10px; height: 10px; border-radius: 999px; display: inline-block; }
` },

/* ==================================================================== 21 */
'21-writing-list': { file: '21-writing-list.html', title: 'Writing — danh sách', subtitle: 'Task 1 / Task 2', group: 'IELTS',
  note: 'Nêu rõ chấm bất đồng bộ và có trạng thái chờ', body: wrap('practice', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Luyện Writing</h1>
    <p class="t-micro muted">AI chấm theo 4 tiêu chí IELTS · tốn 1 credit mỗi bài</p></div>
    <a class="btn btn--ghost btn--sm" href="23-writing-result.html">${icon('clock', 16)} Bài đã chấm</a>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <div class="segmented" role="group" aria-label="Loại task" style="margin-bottom:16px">
        <button aria-pressed="true">Tất cả</button>
        <button aria-pressed="false">Task 1</button>
        <button aria-pressed="false">Task 2</button>
    </div>

    <div class="grid g-3">
        ${[
            ['Task 2', 'Trung bình', 'Some people think governments should spend money on public transport rather than roads. Discuss.', '250–300 từ', '40 phút', 'done'],
            ['Task 1', 'Dễ', 'The bar chart shows the percentage of households with internet access in five countries.', '150–200 từ', '20 phút', 'grading'],
            ['Task 2', 'Khó', 'Many people believe that university education should be free. To what extent do you agree?', '250–300 từ', '40 phút', ''],
            ['Task 1', 'Trung bình', 'The diagram illustrates the process of recycling aluminium cans.', '150–200 từ', '20 phút', ''],
            ['Task 2', 'Trung bình', 'International tourism has grown rapidly. Is this a positive or negative development?', '250–300 từ', '40 phút', ''],
            ['Task 2', 'Dễ', 'Some argue that children should start school at a very early age. Discuss both views.', '250–300 từ', '40 phút', ''],
        ].map(([type, diff, prompt, words, time, state]) => `
            <article class="card card--edge pad-l stack g12">
                <div class="row wrap g8">
                    <span class="chip ${type === 'Task 2' ? 'chip--teal' : 'chip--info'}">${type}</span>
                    <span class="chip ${diff === 'Dễ' ? 'chip--correct' : diff === 'Khó' ? 'chip--wrong' : 'chip--amber'}">${diff}</span>
                    ${state === 'grading' ? `<span class="chip chip--amber">${icon('clock', 14)} Đang chấm</span>` : ''}
                </div>
                <h3 class="t-h3" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.375;min-height:2.75em">${prompt}</h3>
                <div class="rowbox row wrap g12" style="padding:10px 12px">
                    <span class="row g6 t-micro" style="font-weight:700;color:var(--ink-soft)">
                        <span style="color:var(--teal)">${icon('book', 15)}</span> ${words}
                    </span>
                    <span class="row g6 t-micro" style="font-weight:700;color:var(--ink-soft)">
                        <span style="color:var(--info)">${icon('clock', 15)}</span> ${time}
                    </span>
                    ${state === 'done' ? '<span class="chip chip--teal mono" style="margin-left:auto;height:22px;padding:0 8px;font-size:.75rem">6.5</span>' : ''}
                </div>
                <div class="grow"></div>
                <div class="stack g8">
                    <a class="btn btn--${state === 'grading' ? 'secondary' : 'primary'} btn--sm btn--block"
                       href="${state === 'done' ? '22-writing-take.html' : '22-writing-take.html'}">
                        ${state === 'done' ? `${icon('rotate', 15)} Viết lại` : state === 'grading' ? 'Xem trạng thái' : `Viết bài ${icon('arrowRight', 15)}`}
                    </a>
                    ${state === 'done' ? '<a class="btn btn--ghost btn--sm btn--block" href="23-writing-result.html">Xem kết quả</a>' : ''}
                </div>
            </article>`).join('')}
    </div>
</main>`) },

/* ==================================================================== 22 */
'22-writing-take': { file: '22-writing-take.html', title: 'Writing — phòng viết', subtitle: 'Prompt + editor', group: 'IELTS',
  note: 'Đếm từ, cảnh báo thiếu từ, lưu nháp tự động', shell: true, body: `
<div class="write">
    <header class="exam__bar">
        <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Thoát">${icon('cross', 18)}</button>
        <div class="grow" style="min-width:0"><span class="t-label truncate" style="display:block">Writing Task 2 — Public transport</span>
        <span class="t-micro muted">Tối thiểu 250 từ · khuyến nghị 40 phút</span></div>
        <span class="timer">${icon('clock', 16)}<span class="mono">27:15</span></span>
        <span class="chip chip--teal hide-lg">${icon('coin', 14)} 1 credit</span>
    </header>

    <!-- Mobile: a two-tab switch. Desktop: both panes visible at once. -->
    <div class="exam__tabs only-mobile" role="tablist" aria-label="Chuyển giữa đề bài và làm bài" data-tabs="wr">
        <button role="tab" aria-selected="true" data-tab="wr-prompt">${icon('book', 16)} Đề bài</button>
        <button role="tab" aria-selected="false" data-tab="wr-editor">${icon('pen', 16)} Làm bài (142 từ)</button>
    </div>

    <div class="write__body">
        <section class="write__prompt" data-panel="wr-prompt" aria-label="Đề bài">
            <span class="chip chip--outline">Task 2 · Essay</span>
            <h2 class="t-h3" style="margin-top:12px">Some people think governments should spend money on public transport rather than on new roads.</h2>
            <p class="t-body soft" style="margin-top:8px">Discuss both views and give your own opinion.</p>
            <div class="hr" style="margin:16px 0"></div>
            <h3 class="t-label">Tiêu chí chấm</h3>
            <ul class="stack g8" style="margin-top:8px">
                ${['Task Response', 'Coherence &amp; Cohesion', 'Lexical Resource', 'Grammatical Range'].map((c) => `
                    <li class="row g8 t-micro soft">${icon('check', 14)} ${c}</li>`).join('')}
            </ul>
            <div class="hr" style="margin:16px 0"></div>
            <div class="between wrap g8">
                <h3 class="t-label">Thử dùng từ vừa học</h3>
                <span class="t-micro mono muted">1/3</span>
            </div>
            <div class="row g8 wrap" style="margin-top:8px">
                <span class="chip chip--correct" title="bền vững">${icon('check', 13)} sustainable</span>
                <span class="chip chip--teal" title="giảm thiểu">mitigate</span>
                <span class="chip chip--teal" title="khí thải">emission</span>
            </div>
            <div class="hr" style="margin:16px 0"></div>
            <div class="row g8"><span data-lexi="explain" data-size="xs"></span>
                <p class="t-micro soft">Mẹo: mỗi đoạn thân bài nên có một câu chủ đề rõ ràng.</p></div>
        </section>

        <section class="write__editor" data-panel="wr-editor" aria-label="Bài viết">
            <label class="field" style="height:100%">
                <span class="sr-only">Bài viết của bạn</span>
                <textarea class="textarea" style="min-height:380px;height:100%">It is often argued that public money would be better spent on public transport than on building new roads. While I accept that road expansion can relieve congestion in the short term, I believe that investment in public transport produces greater long-term benefits for both the environment and social equality.

On the one hand, supporters of road building point out that…</textarea>
            </label>
            <div class="write__meta">
                <span class="t-micro muted">Tự động lưu lúc 15:42</span>
                <div class="grow"></div>
                <span class="chip chip--amber" id="wc">${icon('pen', 14)} 142 / 250 từ</span>
            </div>
            <div class="row g12 hide-lg" style="justify-content:flex-end">
                <button class="btn btn--ghost" type="button">Lưu nháp</button>
                <a class="btn btn--primary" href="23-writing-result.html">${icon('sparkle', 18)} Nộp bài để AI chấm</a>
            </div>
        </section>
    </div>

    <footer class="write__foot hide-lg">
        <div class="row g12" style="max-width:1240px;margin-inline:auto;width:100%">
            <span class="t-micro muted grow">Nộp bài sẽ tốn 1 credit và cần khoảng 30–60 giây để chấm.</span>
            <a class="btn btn--primary" href="23-writing-result.html">Nộp bài · ${icon('coin', 14)} 1 credit</a>
        </div>
    </footer>
</div>`,
  style: `
.write { min-height: 100vh; display: flex; flex-direction: column; background: var(--canvas); }
.exam__tabs { display: flex; gap: 6px; padding: 8px 12px; background: var(--surface); border-bottom: 2px solid var(--border); }
.exam__tabs [role='tab'] { flex: 1; min-height: 42px; border: 0; border-radius: var(--r-sm); background: var(--surface-alt); color: var(--ink-muted); font-weight: 700; font-size: .875rem; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.exam__tabs [role='tab'][aria-selected='true'] { background: var(--teal); color: var(--on-teal); }
.write__body { flex: 1; display: grid; grid-template-columns: 380px 1fr; gap: 0; min-height: 0; }
.write__prompt { padding: 24px; background: var(--surface); border-right: 2px solid var(--border); overflow-y: auto; }
.write__editor { padding: 20px 24px; display: flex; flex-direction: column; gap: 10px; }
.write__meta { display: flex; align-items: center; gap: 12px; }
.write__foot { padding: 12px 24px calc(12px + env(safe-area-inset-bottom, 0px)); background: var(--surface); border-top: 2px solid var(--border); }
@media (max-width: 1023px) {
    .write__body { grid-template-columns: 1fr; }
    .write__prompt { border-right: 0; padding: 16px 14px; }
    .write__prompt[hidden] { display: none; }
    .write__editor { padding: 14px; padding-bottom: 90px; }
    .write__editor[hidden] { display: none; }
}
` },

/* ==================================================================== 23 */
'23-writing-result': { file: '23-writing-result.html', title: 'Writing — bài đã chấm', subtitle: '4 tiêu chí + sửa lỗi', group: 'IELTS',
  note: 'Phản hồi gắn với câu cụ thể trong bài', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="21-writing-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Writing Task 2 — Public transport</h1>
    <p class="t-micro muted">Nộp 13/10/2026 · 268 từ</p></div>
    <button class="btn btn--ghost btn--sm" type="button">${icon('pen', 16)} Viết lại</button>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <section class="card card--hero card--edge journal-paper pad-x result-hero">
        <div class="grow">
            <div class="row g8 wrap" style="margin-bottom:6px">
                <span class="chip chip--writing">${icon('pen', 14)} Writing</span>
                <span class="t-micro muted">Band ước tính</span>
            </div>
            <div class="row g12 baseline"><span class="t-display" style="font-family:var(--font-mono);color:var(--teal)">6.5</span>
            <span class="chip chip--correct">${icon('chart', 14)} +1.0 so với bài trước</span></div>
            <p class="t-body soft">Lập luận rõ và có ví dụ. Lỗi chính là lặp từ và một số câu quá dài.</p>
        </div>
        <span class="passport-stamp hide-lg">
            ${art({ name: 'stampPassport', size: 'sm' })}
            <span><strong class="t-label" style="display:block">Band 6.5</strong><span class="t-micro">Writing</span></span>
        </span>
        ${lexi({ mood: 'congrats', size: 'lg', label: 'Lexi chúc mừng' })}
    </section>

    <div class="grid g-4" style="margin-top:16px">
        ${[['Task Response', '6.5', 72], ['Coherence &amp; Cohesion', '7.0', 78], ['Lexical Resource', '6.0', 66], ['Grammatical Range', '6.5', 72]].map(([k, b, pct]) => `
            <article class="card card--edge pad-x">
                <span class="t-label">${k}</span>
                <div class="row g8 baseline" style="margin-top:8px"><span class="stat__value">${b}</span><span class="t-micro muted">/ 9.0</span></div>
                <div style="margin-top:10px">${bar(pct)}</div>
            </article>`).join('')}
    </div>

    <div class="wc-cols">
        <section class="card card--edge pad-x">
            <h2 class="t-h3">Bài của bạn, kèm nhận xét</h2>
            <div class="annot" style="margin-top:12px">
                <p class="t-body">It is often argued that public money would be better spent on public transport than on building new roads.
                <span class="annot__tag annot__tag--good">${icon('check', 12)} Câu chủ đề rõ</span></p>
                <p class="t-body">While I accept that road expansion can relieve congestion in the short term, I believe that investment in public transport produces
                <span class="hl" data-note="Trạng từ chỉ mức độ giúp lập luận chặt hơn.">greater</span> long-term benefits for both the environment and social equality.</p>
                <p class="t-body">On the one hand, supporters of road building point out that
                <span class="hl hl--bad" data-note="Câu quá dài (38 từ) và thiếu động từ chính. Tách thành 2 câu.">the construction of additional lanes may reduce journey times for drivers in the short term although it frequently induces new demand which eventually returns traffic to its previous level of congestion and sometimes worse than before</span>.</p>
                <div class="hr" style="margin:14px 0"></div>
                <p class="t-body muted">…</p>
            </div>
            <div class="row g8 wrap" style="margin-top:14px">
                <span class="chip chip--correct">${icon('check', 14)} Câu chủ đề rõ</span>
                <span class="chip chip--wrong">${icon('cross', 14)} 3 câu quá dài</span>
                <span class="chip chip--amber">${icon('sparkle', 14)} 5 từ lặp</span>
            </div>
        </section>

        <div class="stack g16">
            <section class="card card--edge pad-x">
                <h2 class="t-h3">Sửa lỗi cụ thể</h2>
                <ul class="stack g12" style="margin-top:12px">
                    ${[
                        ['Lặp từ', '"important" xuất hiện 3 lần', 'Thử: crucial, vital, significant'],
                        ['Câu quá dài', 'Câu 3 dài 38 từ', 'Tách thành 2 câu, mỗi câu một ý'],
                        ['Mạo từ', '"in the short term" thiếu "the" ở câu 2', 'Thêm "the" trước "short term"'],
                    ].map(([t, d, fix]) => `
                        <li class="rowbox">
                            <span class="chip chip--amber">${t}</span>
                            <p class="t-micro soft" style="margin-top:8px">${d}</p>
                            <p class="t-micro" style="margin-top:4px;color:var(--correct)">${icon('arrowRight', 12)} ${fix}</p>
                        </li>`).join('')}
                </ul>
            </section>
            <div class="row g8">
                <a class="btn btn--primary grow" href="22-writing-take.html">Viết lại bài này</a>
                <a class="btn btn--ghost" href="21-writing-list.html">Bài khác</a>
            </div>
        </div>
    </div>
</main>`),
  style: `
.result-hero { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-hero { flex-direction: column; text-align: center; } }
.wc-cols { display: grid; grid-template-columns: 1.25fr .75fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1023px) { .wc-cols { grid-template-columns: 1fr; } }
.annot p { margin-top: 12px; }
.annot__tag { display: inline-flex; align-items: center; gap: 4px; font-size: .75rem; font-weight: 700; padding: 2px 8px; border-radius: var(--r-chip); background: var(--correct-soft); color: var(--correct); margin-left: 4px; }
.hl { background: color-mix(in srgb, var(--amber) 40%, transparent); border-bottom: 2px solid var(--attention); border-radius: 2px; cursor: help; }
.hl--bad { background: var(--wrong-soft); border-bottom-color: var(--wrong); }
` },

/* ==================================================================== 24 */
'24-speaking-list': { file: '24-speaking-list.html', title: 'Speaking — chủ đề', subtitle: 'Nói một mình hoặc hội thoại AI', group: 'IELTS',
  note: 'Hai lối vào mỗi chủ đề; Part 2 chỉ có một lối vì không có câu hỏi phụ', body: wrap('practice', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Luyện Speaking</h1>
    <p class="t-micro muted">Nói theo đề và nhận chấm theo bốn tiêu chí IELTS</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <!-- The notice carries both things a learner must know BEFORE the first press: the microphone
         needs HTTPS, and credit is taken at a different moment in each of the two modes. v1 told
         them about the permission dialog only after they pressed record, and showed the cost
         only inside one of the two modes' buttons. -->
    <div class="card card--flat pad row g12" style="margin-bottom:16px">
        <span style="color:var(--teal)">${icon('mic', 20)}</span>
        <div class="grow">
            <p class="t-micro soft">Speaking cần quyền truy cập micro và kết nối bảo mật (HTTPS). Trình duyệt sẽ hỏi bạn ở lần ghi đầu tiên.</p>
            <p class="t-micro muted" style="margin-top:4px">Nói một mình trừ credit khi bạn nộp bản ghi âm; hội thoại trừ ngay khi bắt đầu. Mỗi chủ đề chỉ trừ một lần cho mỗi chế độ.</p>
        </div>
    </div>

    <!-- THE MODE IS A PROPERTY OF A CARD, NOT A PAGE-LEVEL PILL. The previous draft copied v1's
         pill row ("Theo chủ đề / Hội thoại AI / Đề ngẫu nhiên") and two of its three pills could
         not exist: there is no random-topic endpoint, and "Hội thoại AI" opened /custom-speaking,
         which is a different feature — free-form conversation with no topic. A conversation here
         starts from a topic (POST /speaking/conversations/start?topicId=), so it belongs on that
         topic's own card. This row filters by part, which GET /speaking/topics?part= supports. -->
    <div class="pills" data-group role="group" aria-label="Lọc theo phần thi" style="margin-bottom:16px">
        ${['Tất cả', 'Part 1', 'Part 2', 'Part 3'].map((label, i) => `
            <button class="pill" type="button" data-select aria-pressed="${i === 0}">${label}</button>`).join('')}
    </div>

    <ul class="grid g-3">
        ${[
            {
                part: 'Part 1', diff: 'Trung bình',
                q: 'Do you enjoy meeting new people?',
                meta: '3 câu hỏi · khoảng 3 phút',
                status: '',
                practice: 'Luyện nói', practiceTone: 'primary', practiceHref: '25-speaking-take.html',
                conversation: 'Hội thoại · 1 credit', convTone: 'ghost', convHref: '24b-speaking-conversation.html',
                resultHref: '',
            },
            {
                part: 'Part 2', diff: 'Khó',
                q: 'Describe a book you enjoyed.',
                meta: '1 phút chuẩn bị · 2 phút nói',
                status: '',
                practice: 'Luyện nói', practiceTone: 'primary', practiceHref: '25-speaking-take.html',
                conversation: '', convTone: '', convHref: '',
                resultHref: '',
            },
            {
                part: 'Part 3', diff: 'Khó',
                q: 'Why do people value free time more today?',
                meta: '4 câu hỏi · khoảng 4 phút',
                status: `<span class="chip chip--teal">${icon('chat', 14)} Hội thoại</span><span class="band">${icon('chart', 14)} 6.0</span>`,
                practice: 'Luyện lại', practiceTone: 'ghost', practiceHref: '25-speaking-take.html',
                conversation: 'Hội thoại', convTone: 'ghost', convHref: '24b-speaking-conversation.html',
                resultHref: '24c-speaking-conversation-result.html',
            },
            {
                part: 'Part 1', diff: 'Dễ',
                q: 'What do you usually do at the weekend?',
                meta: '3 câu hỏi · khoảng 2 phút',
                status: `<span class="chip chip--teal">${icon('chat', 14)} Đang hội thoại</span>`,
                practice: 'Luyện nói', practiceTone: 'ghost', practiceHref: '25-speaking-take.html',
                conversation: 'Tiếp tục hội thoại', convTone: 'primary', convHref: '24b-speaking-conversation.html',
                resultHref: '',
            },
            {
                part: 'Part 2', diff: 'Trung bình',
                q: 'Describe a skill you want to learn.',
                meta: '1 phút chuẩn bị · 2 phút nói',
                status: `<span class="chip chip--amber">${icon('clock', 14)} Đang chấm</span>`,
                practice: 'Xem trạng thái', practiceTone: 'ghost', practiceHref: '26-speaking-result.html',
                conversation: '', convTone: '', convHref: '',
                resultHref: '',
            },
        ].map((c) => `
            <li class="card card--edge pad">
                <div class="between wrap g8">
                    <span class="row g8 wrap">
                        <span class="chip chip--outline">${c.part}</span>
                        <span class="chip chip--amber">${c.diff}</span>
                    </span>
                    ${c.status}
                </div>
                <h3 class="t-h3" style="margin-top:10px">${c.q}</h3>
                <p class="t-micro muted">${c.meta}</p>
                <div class="stack g8" style="margin-top:12px">
                    <a class="btn btn--${c.practiceTone} btn--sm btn--block" href="${c.practiceHref}">${icon('play', 16)} ${c.practice}</a>
                    ${c.conversation ? `<a class="btn btn--${c.convTone} btn--sm btn--block" href="${c.convHref}">${icon('chat', 16)} ${c.conversation}</a>` : ''}
                </div>
                ${c.resultHref ? `<a class="t-micro" style="display:block;text-align:center;margin-top:8px" href="${c.resultHref}">Xem kết quả</a>` : ''}
            </li>`).join('')}
    </ul>

    <!-- PART 2 DRAWS ITS MISSING BUTTON rather than hiding the rule. A cue-card topic has no
         follow-up questions, so totalExpectedQuestions is 1 and a "conversation" would be one
         question long; v1's list gates the same button on topic.part !== 'PART_2'.

         THE CREDIT CLAIM LIVES WHERE THE CHARGE HAPPENS. Conversation charges at
         POST /speaking/conversations/start, so its button carries the cost. Practice charges at
         submit — a control that lives on screen 25 — so the practice button claims no cost it is
         not about to take. The charge is idempotent per userId + mode + topicId, which is why
         the graded card and the in-progress card show conversation with NO cost chip: that topic
         has already paid for a conversation once.

         Resume is not a new route in the product's head, it is the same screen: the frame for it
         is 24b, opened with the conversation in progress. "Xem kết quả" therefore leads on to 24c
         and says which mode the band came from, because the same number appears on screen 26 for
         a practice attempt.

         ONE ENTRY POINT TO HISTORY, and it lives in the page's own footer row (24d), not in the
         shell header. The app's header context carries exactly one thing — a subtitle string —
         and its own note says expanding that for a single screen would be the wrong trade, so the
         frame puts the link where the page can actually render it: next to Lexi, with the typical
         length of a turn. It is drawn once on the screen; a second link to the same place in the
         header would be a second thing to read, not a second way to get there. -->
    <div class="row g8 wrap" style="justify-content:center;margin-top:4px">
        <span data-lexi="happy" data-size="xs"></span>
        <a class="t-label" href="24d-speaking-history.html">Các lượt đã làm</a>
        <span class="t-micro muted row g4">${icon('clock', 13)} Mỗi lượt khoảng 2 phút nói</span>
    </div>
</main>`),
  style: `
` },

/* =================================================================== 24b */
'24b-speaking-conversation': { file: '24b-speaking-conversation.html', title: 'Speaking — hội thoại', subtitle: 'AI đọc câu hỏi · gợi ý · chấm band', group: 'IELTS',
  note: 'Log giãn hết chiều cao, khung trả lời ghim đáy như màn chat; câu hỏi được đọc thành tiếng', shell: true, body: `
<div class="conv">
    <header class="exam__bar">
        <a class="btn btn--ghost btn--icon btn--sm" href="24-speaking-list.html" aria-label="Thoát hội thoại">${icon('cross', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-label truncate" style="display:block">Hội thoại — Do you enjoy meeting new people?</h1>
        <span class="t-micro muted">Part 1 · câu 3 / 3 · lượt cuối</span></div>
        <span class="chip chip--outline hide-lg">${icon('coin', 14)} 12 credit</span>
    </header>

    <main class="conv__body" id="main">
        <!-- THE BAR CARRIES NO "Đã kết nối" CHIP, and that is a correction to v1 rather than an
             omission. v1 ran this screen over STOMP and could honestly report a socket's state; v2
             runs it over the same REST pair as /custom-speaking (POST .../conversations/start
             and POST .../conversations/{id}/turn), so there is no socket to report on. A
             "connected" chip here would describe something that does not exist. What the frame
             shows instead is REST's own progress: the part and the question counter in the bar,
             and the in-flight state as a waiting bubble in the log ("Lexi đang phản hồi…") with
             the send control disabled for the same window.

             Turn 2 in the live data proves how a turn is stored: the AI's line and the learner's
             transcript live on the SAME turn row, which is why the log pairs them and why the
             resume route can rebuild the whole conversation from GET /conversations/{id}.

             THE QUESTION IS SPOKEN, NOT ONLY PRINTED. This screen is a listening task as much as
             a speaking one: the partner asks out loud, so the question is read aloud as soon as it
             appears — the first question when the conversation starts, the next one (or a hint)
             when a turn comes back, and the pending question when a conversation is resumed. v1
             got its audio from the socket payload; v2 asks the TTS endpoint for the same sentence,
             which is why the button below repeats the request rather than replaying a cached clip.
             WHILE IT PLAYS THE REPLAY BUTTON READS "Đang phát…" AND IS DISABLED — that is the
             reason for the disabled state, not decoration — and pressing record stops the audio
             first, so the partner's voice is never recorded into the learner's answer. If a browser
             blocks playback, the question is still on screen in full and the button is the way to
             hear it. -->
        <!-- The log reads exactly like /custom-speaking (screen 27) — partner on the left, learner
             on the right — because two chat screens must not look like two different products. What
             differs is what a turn IS. Here the learner speaks, the transcript comes back from
             speech recognition, and the ONLY per-turn measurements the browser can honestly make
             are words and words per minute; v1 also printed word-confidence, which v2 cannot
             measure at all (see speechAnalytics in features/speaking/useSpeaking.js), so no
             confidence chip is drawn. A HINT turn is visibly a hint and not another question. -->
        <div class="conv__log" aria-live="polite">
            <div class="msg msg--ai">
                <span data-lexi="idle" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <span class="t-micro muted" style="display:block">Câu 1 · Lexi</span>
                    Do you enjoy meeting new people?
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">
                    Yes, I do. I like meeting new people because they bring different ideas, and I usually learn something from them.
                    <span class="row g8 wrap" style="margin-top:8px">
                        <span class="chip chip--outline">22 từ</span><span class="chip chip--outline">142 từ/phút</span>
                    </span>
                </div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left conv__hint">
                    <span class="t-label" style="color:var(--attention);display:block">${icon('sparkle', 14)} Gợi ý</span>
                    Thử nói thêm về tần suất: <em>"I meet new people mostly at work…"</em>
                </div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="idle" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <span class="t-micro muted" style="display:block">Câu 2 · Lexi</span>
                    How often do you meet someone new?
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">
                    Maybe once a week. I meet new clients at work, and sometimes my friends introduce me to their friends.
                    <span class="row g8 wrap" style="margin-top:8px">
                        <span class="chip chip--outline">17 từ</span><span class="chip chip--outline">128 từ/phút</span>
                    </span>
                </div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <span class="t-micro muted" style="display:block">Câu 3 · Lexi</span>
                    Who was the last person you met for the first time, and how did it go?
                </div>
            </div>
        </div>

        <!-- THE ANSWER IS RECORDED, NOT TYPED, but the transcript is shown and editable before it
             is sent: speech recognition makes mistakes, and the text is what the graders read. So
             the panel names the two things the learner does here — speak, then check the words —
             and the recording state itself is screen 25's treatment, unchanged: a red "Đang ghi
             âm" chip, a mono clock, a 48-bar waveform that is aria-hidden, and the control
             that ends it. Empty transcript is refused with a warning rather than sent. -->
        <section class="card card--edge pad conv__rec">
            <div class="between wrap g12">
                <span>
                    <span class="t-micro muted" style="display:block">Câu trả lời của bạn</span>
                    <strong class="t-h3">Câu 3 / 3 — lượt cuối</strong>
                </span>
                <span class="chip chip--outline">${icon('clock', 14)} 30–60 giây</span>
            </div>

            <div class="row g12 wrap" style="margin-top:14px">
                <button class="btn btn--primary btn--lg" type="button">${icon('mic', 18)} Trả lời câu cuối</button>
                <button class="btn btn--ghost" type="button">${icon('headphones', 18)} Nghe lại câu hỏi</button>
            </div>

            <p class="t-micro muted" style="margin-top:12px">Sau khi bạn nói, bản chữ hiện ra để bạn sửa lại trước khi gửi. Bản chữ là thứ AI chấm điểm.</p>
            <p class="t-micro muted" style="text-align:center;margin-top:8px">Hội thoại trừ 1 credit ngay khi bắt đầu · còn 12 credit</p>
        </section>
    </main>
</div>`,
  style: `
/* A CHAT SHAPE, NOT A PAGE. The log takes every pixel left between the bar and the answer
   panel, scrolls INSIDE itself, and the panel is pinned at the bottom: exactly like screen 27.
   The frame is drawn at 100vh so the stretched log and the bottom-docked controls are visible
   in a screenshot — a page that grows with its content would hide that. */
.conv { height: 100vh; display: flex; flex-direction: column; background: var(--canvas); overflow: hidden; }
.conv__body { flex: 1; min-height: 0; width: 100%; max-width: 760px; margin-inline: auto; padding: 16px 16px 0; display: flex; flex-direction: column; gap: 12px; }
.conv__log { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
.conv__main .msg { display: flex; gap: 10px; align-items: flex-end; }
.conv__body .msg { display: flex; gap: 10px; align-items: flex-end; }
.conv__body .msg--me { justify-content: flex-end; }
.conv__body .msg .bubble { max-width: min(78%, 520px); }
.conv__hint { background: var(--amber-soft); border-color: var(--attention); }
.conv__hint::after { background: var(--amber-soft); border-color: var(--attention); }
.conv__rec { flex: 0 0 auto; margin-bottom: 16px; }
.conv__rec .row .btn--lg { flex: 1 1 220px; }
` },

/* =================================================================== 24c */
'24c-speaking-conversation-result': { file: '24c-speaking-conversation-result.html', title: 'Hội thoại — kết quả', subtitle: 'Band · 4 tiêu chí · bản chữ', group: 'IELTS',
  note: 'Đang chấm là một trạng thái có thiết kế, không phải màn trắng', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="24-speaking-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Hội thoại — Do you enjoy meeting new people?</h1>
    <p class="t-micro muted truncate">3 lượt · 3 phút 12 giây</p></div>
    <span class="chip chip--teal" style="white-space:nowrap">${icon('check', 14)} Đã chấm</span>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main">
    <section class="card card--hero pad result-hero">
        <div data-lexi="celebrate" data-size="lg" data-label="Lexi"></div>
        <div class="grow">
            <span class="t-micro muted">Band hội thoại</span>
            <div class="row g12 baseline"><span class="t-display" style="font-family:var(--font-mono);color:var(--teal)">6.0</span>
                <span class="chip chip--teal">${icon('chat', 14)} 3 lượt · 3 phút 12 giây</span></div>
            <p class="t-body soft" style="margin-top:6px">Cùng bốn tiêu chí như bài nói một mình, nhưng chấm trên cả cuộc hội thoại.</p>
        </div>
    </section>

    <div class="grid g-4" style="margin-top:12px">
        ${[['Độ trôi chảy (Fluency)', '6.5', 74], ['Vốn từ (Lexical Resource)', '6.0', 66], ['Ngữ pháp (Grammar)', '5.5', 58], ['Phát âm (Pronunciation)', '6.0', 64]].map(([k, b, pct]) => `
            <article class="card card--edge pad">
                <span class="t-label">${k}</span>
                <div class="row g8 baseline" style="margin-top:8px"><span class="stat__value">${b}</span><span class="t-micro muted">/ 9.0</span></div>
                <div style="margin-top:10px">${bar(pct)}</div>
            </article>`).join('')}
    </div>

    <section class="card card--edge pad" style="margin-top:12px">
        <div class="row g8">${icon('sparkle', 18)}<h2 class="t-h3">Nhận xét chi tiết</h2></div>
        <p class="t-body soft" style="margin-top:10px">Bạn giữ được mạch nói và trả lời đúng trọng tâm từng câu hỏi. Hai chỗ nên sửa: đuôi từ ở danh từ số nhiều còn thiếu, và bạn dùng "very" bốn lần thay vì một tính từ mạnh hơn. Ở câu 3 bạn trả lời ngắn hơn hai câu trước — thử thêm một ví dụ cụ thể.</p>
    </section>

    <!-- THE TRANSCRIPT IS THE SUBSTANCE of this screen, and it is a DIALOGUE: each turn pairs the
         question with the answer and carries the two measurements that belong to that answer.
         Word confidence is deliberately absent — the browser cannot measure it (see
         speechAnalytics), so it is not printed rather than filled with a plausible number. A
         repeated word is highlighted in the answer it repeats in, as on screen 26. -->
    <section class="card card--edge pad" style="margin-top:12px">
        <h2 class="t-h3">Nội dung đã chấm</h2>
        <p class="t-micro muted" style="margin-top:4px">Phần nhận dạng giọng nói có thể nghe sai. Đây đúng là nội dung mà hệ thống đã dựa vào để chấm.</p>
        <div style="margin-top:12px">
            ${[
                ['Lexi', 'Do you enjoy meeting new people?', '22 từ', '142 từ/phút',
                 'Yes, I do. I like meeting new people because they bring different ideas, and I usually learn something from them.'],
                ['Lexi', 'How often do you meet someone new?', '17 từ', '128 từ/phút',
                 'Maybe once a week. I meet new clients at work, and sometimes my friends introduce me to their friends.'],
                ['Lexi', 'Who was the last person you met for the first time, and how did it go?', '14 từ', '96 từ/phút',
                 'A very kind woman at a workshop. We talked about a very interesting project and she gave me her contact.'],
            ].map(([who, question, words, wpm, answer], i) => `
                <div class="turn">
                    <span class="t-micro muted">Lượt ${i + 1} · ${who}</span>
                    <p class="t-body" style="margin-top:2px">${question}</p>
                    <div class="between wrap g8" style="margin-top:8px">
                        <span class="t-micro muted">Bạn trả lời</span>
                        <span class="row g8"><span class="chip chip--outline">${words}</span><span class="chip chip--outline">${wpm}</span></span>
                    </div>
                    <p class="t-body" style="margin-top:2px">${answer.replace(/very/g, '<span class="hl--bad" title="Lặp lại — thử: extremely, genuinely">very</span>')}</p>
                </div>`).join('')}
        </div>
    </section>

    <!-- COST IS NOT REPEATED HERE: a topic pays for a conversation once (see 24), so repeating the
         charge would be a claim the backend does not make. -->
    <div class="row g12 wrap" style="justify-content:center;margin-top:16px">
        <a class="btn btn--primary" href="24b-speaking-conversation.html">${icon('chat', 18)} Hội thoại lại chủ đề này</a>
        <a class="btn btn--ghost" href="24-speaking-list.html">Về danh sách chủ đề</a>
    </div>

    <!-- THE OTHER FOUR STATES OF THIS SCREEN, because a frame is one moment and grading is
         asynchronous (submit → COMPLETED → GRADING → GRADED, measured ~9 s — same shape as
         screens 23 and 26):

           - GRADING / COMPLETED: the header chip reads "Đang chấm" (chip--amber, clock icon) and
             the band block is replaced by a skeleton card inside the hero card plus the line
             "AI đang chấm hội thoại này. Bạn có thể rời màn, kết quả vẫn được lưu." The criteria
             grid, the feedback and the transcript are NOT drawn before they exist.
           - FAILED: an amber card replaces the hero — "Chấm điểm thất bại" with the reason and the
             one action that helps ("Thử chấm lại"), plus the exit.
           - IN_PROGRESS (an old tab, a resumed link): the screen is not the result at all; it sends
             the learner back to 24b. Nothing on this frame is drawn for it.
           - No transcript: the transcript card is absent rather than empty — a submit with a
             transcript but no audio is accepted, and the reverse cannot happen. -->
</main>`),
  style: `
.result-hero { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-hero { flex-direction: column; text-align: center; } }
.turn { padding: 12px 14px; border-radius: var(--r-control); background: var(--surface-alt); }
.turn + .turn { margin-top: 12px; }
.hl--bad { background: var(--wrong-soft); border-bottom: 2px solid var(--wrong); border-radius: 2px; }
` },

/* =================================================================== 24d */
'24d-speaking-history': { file: '24d-speaking-history.html', title: 'Lịch sử Speaking', subtitle: 'Hai tab · lượt luyện và hội thoại', group: 'IELTS',
  note: 'Hai tab là hai endpoint; hội thoại đang dở mở thẳng vào lượt nói dở', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="24-speaking-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Lịch sử Speaking</h1>
    <p class="t-micro muted">Xem lại các lượt nói và hội thoại, tiếp tục nếu bạn chưa xong</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main" data-tabs="sp">
    <!-- TWO TABS BECAUSE THEY ARE TWO LISTS, not two views of one. GET /speaking/attempts returns
         recorded attempts; GET /speaking/conversations returns conversations, which carry fields an
         attempt does not have (totalTurns, and their own status set — a conversation can be
         IN_PROGRESS while an attempt cannot). The tab is addressable (?tab=conversation) so a
         finished conversation can link straight into its own tab, which is what v1 did with
         /speaking/history?tab=conversation.

         CARDS, NOT A TABLE, matching the rest of v2's histories: a table whose columns hide on a
         phone is still a table to a screen reader, and v1's scroll-x history had no mobile
         fallback at all.

         NO "TẢI THÊM" IN THIS FRAME. Both endpoints are paged and the honest control is a load-more
         button at the end of the list — it is simply not drawn here. Whoever builds the screen
         must either add it or cap the list out loud; a silently truncated history is the one kind
         of loss the learner cannot notice. Recorded as open question 6. -->
    <div class="segmented" role="tablist" aria-label="Loại lượt đã làm" style="margin-bottom:14px">
        <button role="tab" id="sp-practice-tab" aria-controls="sp-practice" aria-selected="true" data-tab="sp-practice">Luyện tập</button>
        <button role="tab" id="sp-conv-tab" aria-controls="sp-conv" aria-selected="false" data-tab="sp-conv">Hội thoại</button>
    </div>

    <div data-panel="sp-practice" role="tabpanel" aria-labelledby="sp-practice-tab">
        <div class="grid g-3" style="margin-bottom:12px">
            ${stat('9', 'Lượt đã làm', 'teal', 'mic')}
            ${stat('6.1', 'Band trung bình', '', 'chart')}
            ${stat('6.5', 'Band cao nhất', 'amber', 'trophy')}
        </div>

        <ul class="stack g8">
            ${[
                ['Describe a person who influenced you', 'Part 2 · 2 phút · 12/10', `<span class="t-mono" style="color:var(--teal)">6.0</span>`, '26-speaking-result.html'],
                ['Do you enjoy meeting new people?', 'Part 1 · 1 phút · 12/10', `<span class="chip chip--amber">${icon('clock', 14)} Đang chấm</span>`, '26-speaking-result.html'],
                ['Describe a skill you want to learn.', 'Part 2 · 2 phút · 09/10', `<span class="chip chip--wrong">${icon('cross', 14)} Chấm lỗi</span>`, '26-speaking-result.html'],
                ['Why do people value free time more today?', 'Part 3 · 2 phút · 05/10', `<span class="t-mono" style="color:var(--teal)">5.5</span>`, '26-speaking-result.html'],
            ].map(([q, meta, right, href]) => `
                <li>
                    <a class="rowbox rowbox--between" href="${href}" style="text-decoration:none;color:inherit">
                        <span class="grow">
                            <strong class="t-label" style="display:block">${q}</strong>
                            <span class="t-micro muted" style="display:block;margin-top:2px">${meta}</span>
                        </span>
                        <span class="row g8">${right}${icon('arrowRight', 16)}</span>
                    </a>
                </li>`).join('')}
        </ul>
    </div>

    <div data-panel="sp-conv" role="tabpanel" aria-labelledby="sp-conv-tab" hidden>
        <div class="grid g-3" style="margin-bottom:12px">
            ${stat('4', 'Cuộc hội thoại', 'teal', 'chat')}
            ${stat('5.8', 'Band trung bình', '', 'chart')}
            ${stat('6.0', 'Band cao nhất', 'amber', 'trophy')}
        </div>

        <!-- An unfinished conversation opens the CONVERSATION, not its result: IN_PROGRESS has no
             band, and screen 24c sends the learner back to 24b anyway. So the row's own target is
             the truth about where it can go, and the label says so ("Tiếp tục"). -->
        <ul class="stack g8">
            ${[
                ['Do you enjoy meeting new people?', 'Part 1 · 3 lượt · 3 phút 12 giây · 12/10', `<span class="t-mono" style="color:var(--teal)">6.0</span>`, '24c-speaking-conversation-result.html', ''],
                ['What do you usually do at the weekend?', 'Part 1 · 2 lượt · hôm nay', `<span class="chip chip--teal">${icon('chat', 14)} Đang hội thoại</span><span class="t-label" style="color:var(--teal);white-space:nowrap">Tiếp tục</span>`, '24b-speaking-conversation.html', ''],
                ['Why do people value free time more today?', 'Part 3 · 4 lượt · 11/10', `<span class="chip chip--amber">${icon('clock', 14)} Đang chấm</span>`, '24c-speaking-conversation-result.html', ''],
            ].map(([q, meta, right, href]) => `
                <li>
                    <a class="rowbox rowbox--between" href="${href}" style="text-decoration:none;color:inherit">
                        <span class="grow">
                            <strong class="t-label" style="display:block">${q}</strong>
                            <span class="t-micro muted" style="display:block;margin-top:2px">${meta}</span>
                        </span>
                        <span class="row g8">${right}${icon('arrowRight', 16)}</span>
                    </a>
                </li>`).join('')}
        </ul>
    </div>

    <!-- THE EMPTY STATE IS PER TAB, and neither is a blank list. Practice: "Chưa có lượt luyện nào"
         + the action back to the topic list (v1's historyEmptyTitle / historyEmptyBody in the
         locale). Hội thoại: the same shape with a conversation-specific line, because a learner
         who has never started one must not be told they have no attempts. Each tab also needs its
         own error state; the retry reloads the tab that failed. -->
</main>`),
  style: `
/* Three stat tiles stay ONE ROW on a phone. The shared grid drops to a single column below 480px,
   which turned the summary into three full-width cards and pushed the first real row off the
   screen — the summary is three numbers, not three sections. Padding and the value step come down
   with it so the row stays readable at 358px of content width. */
@media (max-width: 479px) {
    .grid.g-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .stat { padding: 10px 12px; }
    .stat__value { font-size: 1.25rem; }
    .stat__label { font-size: .75rem; }
}

/* A status chip is a one-line label, and a row that gives it a squeezed column used to fold it in
   half inside its own fixed 30px height. The chip keeps its line and the row's flexible half —
   the topic text — takes the extra line instead. Scoped to this frame rather than added to
   .chip globally: at 320px the global version pushed two other screens into overflow. */
.rowbox .chip, .rowbox .band, .rowbox .t-label { white-space: nowrap; }
` },

/* ==================================================================== 25 */
'25-speaking-take': { file: '25-speaking-take.html', title: 'Speaking — ghi âm', subtitle: 'Sóng âm · đồng hồ', group: 'IELTS',
  note: 'Trạng thái ghi rõ ràng, có nút dừng to', shell: true, body: `
<div class="spk">
    <header class="exam__bar">
        <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Thoát">${icon('cross', 18)}</button>
        <div class="grow" style="min-width:0"><span class="t-label truncate" style="display:block">Speaking Part 2</span>
        <span class="t-micro muted">Describe a place you like to visit</span></div>
        <span class="chip chip--wrong" id="recstate">${icon('mic', 14)} Đang ghi âm</span>
    </header>

    <main class="spk__main" id="main">
        <section class="card card--hero pad spk__cue">
            <span class="chip chip--outline">Cue card</span>
            <h1 class="t-h2" style="margin-top:10px">Describe a place you like to visit.</h1>
            <p class="t-body soft" style="margin-top:6px">You should say:</p>
            <ul class="stack g8" style="margin-top:8px">
                ${['where it is', 'how often you go there', 'what you do there', 'and explain why you like it'].map((t) => `
                    <li class="row g8 t-body"><span style="color:var(--teal)">${icon('arrowRight', 14)}</span>${t}</li>`).join('')}
            </ul>
            <div class="row g8" style="margin-top:12px">
                <span class="chip">1 phút chuẩn bị</span><span class="chip">2 phút nói</span>
            </div>
            <div class="rowbox rowbox--between rowbox--wrap" style="margin-top:12px">
                <span class="t-micro muted">Thử dùng từ vừa học · 1/3</span>
                <div class="row g8 wrap">
                    <span class="chip chip--correct" title="bền vững">${icon('check', 13)} sustainable</span>
                    <span class="chip chip--teal" title="bảo tồn">conserve</span>
                    <span class="chip chip--teal" title="cảnh đẹp">scenic</span>
                </div>
            </div>
        </section>

        <section class="card card--edge pad spk__rec" aria-live="polite">
            <div class="row g16">
                <span data-lexi="thinking" data-size="md" data-label="Lexi đang lắng nghe"></span>
                <div class="grow">
                    <span class="t-micro muted">Đang ghi âm</span>
                    <div class="mono" style="font-size:2.5rem;line-height:1.1" id="clock">01:14</div>
                    <div class="wave" aria-hidden="true">
                        ${Array.from({ length: 48 }, (_, i) => {
                            const h = [18, 34, 52, 70, 44, 26, 60, 82, 48, 30, 66, 40][i % 12];
                            return `<span style="height:${h}%"></span>`;
                        }).join('')}
                    </div>
                    <p class="t-micro muted">Còn 46 giây. Nói tự nhiên, đừng lo lỗi nhỏ.</p>
                </div>
            </div>

            <div class="row g12 wrap" style="justify-content:center;margin-top:16px">
                <button class="btn btn--ghost" type="button">${icon('pause', 18)} Tạm dừng</button>
                <a class="btn btn--primary btn--lg" href="26-speaking-result.html">${icon('check', 18)} Dừng &amp; chấm điểm</a>
            </div>
        </section>

        <div class="row g8 wrap" style="justify-content:center">
            <button class="btn btn--ghost btn--sm" type="button">Ghi lại từ đầu</button>
            <button class="btn btn--ghost btn--sm" type="button">Nghe lại đoạn vừa nói</button>
        </div>
    </main>
</div>`,
  style: `
.spk { min-height: 100vh; display: flex; flex-direction: column; background: var(--canvas); }
.spk__main { flex: 1; width: 100%; max-width: 760px; margin-inline: auto; padding: 16px 16px 32px; display: flex; flex-direction: column; gap: 12px; }
.spk__cue { text-align: left; }
.spk__rec { text-align: left; }
.wave { display: flex; align-items: center; gap: 3px; height: 60px; margin-top: 12px; }
.wave span { flex: 1; border-radius: 999px; background: var(--teal); min-height: 6px; }
@media (prefers-reduced-motion: no-preference) {
    .wave span { animation: wv 1.4s ease-in-out infinite; }
    .wave span:nth-child(3n) { animation-delay: .12s; }
    .wave span:nth-child(4n) { animation-delay: .24s; }
    .wave span:nth-child(5n) { animation-delay: .36s; }
}
@keyframes wv { 0%,100% { transform: scaleY(.55); } 50% { transform: scaleY(1); } }
` },

/* ==================================================================== 26 */
'26-speaking-result': { file: '26-speaking-result.html', title: 'Speaking — kết quả', subtitle: 'Band + analytics giọng nói', group: 'IELTS',
  note: 'Số liệu giọng nói thật, không phóng đại', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="24-speaking-list.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Speaking — Describe a place</h1>
    <p class="t-micro muted">1 phút 58 giây · 214 từ</p></div>
    <button class="btn btn--ghost btn--sm" type="button">${icon('headphones', 16)} Nghe lại</button>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <section class="card card--hero card--edge journal-paper pad result-hero">
        ${lexi({ mood: 'congrats', size: 'lg', label: 'Lexi chúc mừng' })}
        <div class="grow">
            <div class="row g8 wrap" style="margin-bottom:6px">
                <span class="chip chip--speaking">${icon('mic', 14)} Speaking</span>
                <span class="t-micro muted">Band ước tính</span>
            </div>
            <div class="row g12 baseline"><span class="t-display" style="font-family:var(--font-mono);color:var(--teal)">6.0</span>
                <span class="chip chip--teal">${icon('chart', 14)} Trôi chảy hơn lần trước</span></div>
            <p class="t-body soft">Bạn nói liền mạch, ít ngập ngừng. Phát âm đuôi từ còn thiếu.</p>
        </div>
        <span class="passport-stamp hide-lg">
            ${art({ name: 'stampPassport', size: 'sm' })}
            <span><strong class="t-label" style="display:block">Band 6.0</strong><span class="t-micro">Speaking</span></span>
        </span>
    </section>

    <div class="grid g-4" style="margin-top:12px">
        ${[['Độ trôi chảy (Fluency)', '6.5', 74], ['Vốn từ (Lexical Resource)', '6.0', 66], ['Ngữ pháp (Grammar)', '5.5', 58], ['Phát âm (Pronunciation)', '6.0', 64]].map(([k, b, pct]) => `
            <article class="card card--edge pad">
                <span class="t-label">${k}</span>
                <div class="row g8 baseline" style="margin-top:8px"><span class="stat__value">${b}</span><span class="t-micro muted">/ 9.0</span></div>
                <div style="margin-top:10px">${bar(pct)}</div>
            </article>`).join('')}
    </div>

    <div class="spk-cols">
        <section class="card card--edge pad">
            <h2 class="t-h3">Số đo khi nói</h2>
            <ul class="stack g12" style="margin-top:12px">
                ${[
                    ['Tốc độ nói (từ/phút)', '142 từ/phút', 'Trong khoảng tự nhiên (120–160)'],
                    ['Thời gian im lặng', '6.2 giây (5%)', 'Chủ yếu ở đầu bài'],
                    ['Từ đệm', '4 lần "um"', 'Giảm bằng cách ngắt câu ngắn'],
                    ['Từ vựng lặp', '3 lần "beautiful"', 'Thử: stunning, picturesque'],
                ].map(([k, v, note]) => `
                    <li class="between wrap g12" style="padding:8px 0;border-bottom:2px solid var(--border)">
                        <span class="t-micro soft">${k}</span>
                        <span class="row g8"><span class="mono">${v}</span><span class="t-micro muted">${note}</span></span>
                    </li>`).join('')}
            </ul>
        </section>

        <section class="card card--edge pad">
            <h2 class="t-h3">Nội dung đã chấm</h2>
            <p class="t-micro muted">Phần nhận dạng giọng nói có thể nghe sai. Đây đúng là nội dung mà hệ thống đã dựa vào để chấm.</p>
            <div class="transcript" style="margin-top:8px">
                <p><span class="mono muted">00:00</span> Well, um, the place I would like to talk about is a small coastal town…</p>
                <p><span class="mono muted">00:24</span> I usually go there maybe twice a year with my family, and we always…</p>
                <p><span class="mono muted">00:52</span> The most <span class="hl hl--bad">beautiful</span> thing is the sunset over the harbour…</p>
                <p class="muted">…</p>
            </div>
            <a class="btn btn--primary btn--sm btn--block" style="margin-top:10px" href="25-speaking-take.html">Luyện lại chủ đề này</a>
        </section>
    </div>
</main>`),
  style: `
.result-hero { display: flex; gap: 20px; align-items: center; }
@media (max-width: 639px) { .result-hero { flex-direction: column; text-align: center; } }
.spk-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
@media (max-width: 1023px) { .spk-cols { grid-template-columns: 1fr; } }
.transcript p { font-size: .875rem; color: var(--ink-soft); margin-top: 6px; line-height: 1.6; }
.hl--bad { background: var(--wrong-soft); border-bottom: 2px solid var(--wrong); border-radius: 2px; }
` },

/* ==================================================================== 27 */
'27-custom-speaking': { file: '27-custom-speaking.html', title: 'Hội thoại tự chọn — chủ đề & cấu hình', subtitle: 'Template bên cạnh · form tự cấu hình', group: 'IELTS',
  note: 'Template điền sẵn cấu hình; credit chỉ hiện trên nút bắt đầu dạng icon credit + số 1; các thiết lập gom vào select, switch chấm điểm nằm bên cạnh; card Lexi nằm dưới Lưu thành template và chứa câu giới thiệu đã chuyển xuống', body: wrap('practice', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Hội thoại tự chọn</h1>
    <p class="t-micro muted">Chủ đề có sẵn hoặc tự cấu hình</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
  <div class="setup-wrap">
    <div class="setup-grid">
        <!-- ============================================================ form -->
        <form class="setup-form" onsubmit="return false">
            <!-- THE FORM IS UNCHANGED. A template fills these same six fields; it does not start
                 anything and it does not charge. The price stays on the one button that sends
                 POST /custom-speaking-conversations/start. -->
            <div class="card card--edge pad">
                <label class="stack g4">
                    <span class="t-label">Chủ đề</span>
                    <span class="t-micro muted">Viết tự do — càng cụ thể thì hội thoại càng sát ý bạn.</span>
                    <input class="input" style="margin-top:6px" value="IELTS Speaking Part 1: your hometown. Where you grew up, what you like about it, and how it has changed." />
                </label>
            </div>

            <!-- THE FOUR SETTINGS ARE SELECTS, with the grading switch beside them on desktop.
                 The start button lives inside this settings card, below the row, with a smaller
                 auto width; its credit cost sits on the right side of the button. -->
            <div class="card card--edge pad setup-settings">
                <div class="setup-settings__row">
                    <div class="setup-selects">
                        ${[
                            ['Phong cách nói', 'Thân mật'],
                            ['Tính cách người đối thoại', 'Thân thiện'],
                            ['Lĩnh vực am hiểu', 'Giáo dục'],
                            ['Giọng đọc', 'Nữ trẻ'],
                        ].map(([label, value]) => `
                            <div class="select">
                                <span class="t-label">${label}</span>
                                <button class="select__trigger" type="button" aria-haspopup="listbox" aria-expanded="false">
                                    <span>${value}</span>${icon('chevronDown', 16)}
                                </button>
                            </div>`).join('')}
                    </div>

                    <div class="setup-grade">
                        <button class="switch" type="button" role="switch" aria-checked="true" data-toggle aria-label="Chấm điểm hội thoại này"><span></span></button>
                        <span class="grow">
                            <span class="t-label" style="display:block">Chấm điểm hội thoại này</span>
                            <span class="t-micro muted">Bật để nhận điểm và nhận xét sau khi kết thúc. </span>
                        </span>
                    </div>
                </div>

                <div class="setup-start">
                    <a class="btn btn--primary btn--lg setup-start__btn" href="27c-custom-speaking-chat.html" aria-label="Bắt đầu hội thoại · 1 credit" title="Bắt đầu hội thoại · 1 credit">
                        <span class="row g8">${icon('sparkle', 18)} Bắt đầu hội thoại</span>
                        <span class="setup-start__cost">${icon('coin', 14)} 1</span>
                    </a>
                </div>
            </div>

            <!-- Saving is a disclosure because it is a second action. Shown open here to specify
                 the row: the name input stretches to fill the remaining width with the Save button
                 beside it on the right. -->
            <details class="save" open>
                <summary>Lưu thành template</summary>
                <div class="save__body">
                    <div class="save__row">
                        <label class="save__field stack g4">
                            <span class="t-label">Tên template</span>
                            <input class="input" placeholder="Ví dụ: Phỏng vấn ở công ty công nghệ" />
                        </label>
                        <button class="btn btn--primary" type="button">${icon('plus', 16)} Lưu</button>
                    </div>
                </div>
            </details>

            <!-- THE INTRO MOVED BELOW THE SAVE DISCLOSURE INTO A LEXI CARD. The top info line is
                 gone; the same sentence now sits in this card at the bottom of the form column. -->
            <div class="card card--flat pad setup-lexi">
                <span data-lexi="explain" data-size="md" data-label="Lexi"></span>
                <p class="t-body soft grow" style="margin:0">
                    Chọn chủ đề, phong cách và người đối thoại. Lexi sẽ nhập vai theo đúng những lựa chọn này, và sửa lại câu của bạn trong lúc trò chuyện.
                </p>
            </div>
        </form>

        <!-- ========================================================= template list -->
        <aside class="pick" aria-labelledby="pick-title">
            <div class="between">
                <h2 class="t-h3" id="pick-title">Chủ đề có sẵn</h2>
            </div>

            <div class="row g8 wrap" data-group role="group" aria-label="Lọc chủ đề">
                ${['IELTS', 'Đời sống', 'Hội thoại đơn giản', 'Của tôi'].map((label, i) => `
                    <button class="pill" type="button" data-select aria-pressed="${i === 0}">${label}</button>`).join('')}
            </div>

            <!-- THE LIST IS VERTICAL AND EACH ROW HAS ONE ACTION. "Dùng" fills the six fields of
                 the form beside it; it does not start a conversation and cannot spend credit. The
                 applied row says "Đang dùng", and the form shows exactly that configuration.

                 Own templates carry one extra icon: delete. It is an icon rather than a second
                 labelled button because the row's verb is "Dùng"; the confirmation is a state. -->
            <ul class="pick__list stack g8">
                ${[
                    {
                        title: 'Công nghệ và đời sống của tôi',
                        summary: 'IELTS Speaking Part 3: technology in daily life. Benefits, drawbacks, and how it may change the way we live.',
                        level: 'B2', group: 'IELTS', own: true, state: 'idle',
                    },
                    {
                        title: 'Nơi bạn lớn lên',
                        summary: 'Nơi lớn lên, điều bạn thích và cách nơi đó đã thay đổi.',
                        level: 'B1', group: 'IELTS', state: 'inUse',
                    },
                    {
                        title: 'Công việc hoặc việc học',
                        summary: 'Công việc hoặc việc học, lịch hằng ngày và điều bạn muốn đổi.',
                        level: 'B1', group: 'IELTS', state: 'idle',
                    },
                    {
                        title: 'Một người bạn ngưỡng mộ',
                        summary: 'Một người bạn ngưỡng mộ: họ là ai và vì sao.',
                        level: 'B2', group: 'IELTS', state: 'idle',
                    },
                    {
                        title: 'Một nơi bạn thích đến',
                        summary: 'Một nơi bạn thích đến: ở đâu, bao lâu một lần, vì sao.',
                        level: 'B1', group: 'IELTS', state: 'idle',
                    },
                    {
                        title: 'Công nghệ trong đời sống',
                        summary: 'Lợi ích, mặt trái và cách công nghệ thay đổi đời sống.',
                        level: 'B2', group: 'IELTS', state: 'idle',
                    },
                ].map((item) => `
                    <li>
                        <div class="rowbox" style="align-items:center;gap:10px">
                            <div class="grow" style="min-width:0">
                                <div class="row g4 wrap">
                                    <span class="chip chip--outline">${item.level}</span>
                                    <span class="chip chip--outline">${item.group}</span>
                                    ${item.own ? `<span class="chip chip--teal">${icon('user', 14)} Của tôi</span>` : ''}
                                </div>
                                <strong class="t-label" style="display:block;margin-top:6px">${item.title}</strong>
                                <span class="t-micro muted" style="display:block;margin-top:2px">${item.summary}</span>
                            </div>
                            <div class="stack g4" style="align-items:flex-end;flex-shrink:0">
                                ${item.state === 'inUse'
                                    ? `<button class="btn btn--ghost btn--sm" type="button" disabled>${icon('check', 16)} Đang dùng</button>`
                                    : `<button class="btn btn--secondary btn--sm" type="button">Dùng</button>`}
                                ${item.own ? `<button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Xoá template">${icon('trash', 16)}</button>` : ''}
                            </div>
                        </div>
                    </li>`).join('')}
            </ul>

            <a class="t-label" href="27d-custom-speaking-history.html">Các lượt đã làm</a>
        </aside>
    </div>
  </div>
</main>`),
  style: `
fieldset { border: 0; padding: 0; margin: 0; }
.setup-wrap { max-width: 1120px; margin-inline: auto; }
.setup-grid { display: grid; gap: 16px; margin-top: 0; align-items: start; }
.setup-lexi { display: flex; align-items: center; gap: 12px; }
.setup-form { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.setup-form fieldset, .setup-form .card, .setup-form .save { margin: 0; }
.pick { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
@media (max-width: 1023px) {
    .pick { order: -1; }
    .pick__list { max-height: 46vh; overflow-y: auto; padding-right: 4px; }
}
@media (min-width: 1024px) {
    .setup-grid { grid-template-columns: minmax(0, 1fr) 360px; }
    .pick { position: sticky; top: 12px; }
    .pick__list { max-height: calc(100vh - 240px); overflow-y: auto; padding-right: 4px; }
}
.setup-settings { display: flex; flex-direction: column; gap: 14px; }
.setup-settings__row { display: flex; flex-direction: column; gap: 14px; }
.setup-selects { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; min-width: 0; flex: 1; }
.select { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.select__trigger { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 44px; padding: 0 14px; border: 2px solid var(--border-strong); border-radius: var(--r-control); background: var(--surface); color: var(--ink); box-shadow: 0 2px 0 0 var(--border); font-weight: 700; cursor: pointer; }
.setup-grade { display: flex; align-items: flex-start; gap: 12px; padding-top: 14px; border-top: 2px solid var(--border); }
@media (min-width: 1024px) {
    .setup-settings__row { flex-direction: row; align-items: flex-start; gap: 20px; }
    .setup-grade { width: 250px; flex: 0 0 auto; padding-top: 0; padding-left: 20px; border-top: 0; border-left: 2px solid var(--border); }
}
@media (max-width: 639px) {
    .setup-selects { grid-template-columns: minmax(0, 1fr); }
}
.setup-start { display: flex; justify-content: flex-end; margin-top: 16px; }
.setup-start__btn { width: auto; min-width: 220px; gap: 20px; justify-content: space-between; padding-inline: 20px; font-variant-numeric: tabular-nums; }
.setup-start__cost { display: inline-flex; align-items: center; gap: 4px; font-size: .875rem; font-weight: 800; opacity: .9; }
.switch { position: relative; width: 52px; height: 30px; flex: 0 0 auto; padding: 0; border-radius: 999px; border: 2px solid var(--border-strong); background: var(--surface-alt); cursor: pointer; }
.switch span { position: absolute; top: 2px; left: 2px; width: 22px; height: 22px; border-radius: 999px; background: var(--surface); border: 2px solid var(--border-strong); }
.switch[aria-checked='true'] { background: var(--teal); border-color: var(--teal); }
.switch[aria-checked='true'] span { transform: translateX(22px); border-color: var(--teal); }
.save { border: 2px solid var(--border); border-radius: var(--r-card); background: var(--surface); overflow: hidden; }
.save > summary { padding: 12px 14px; font-weight: 800; color: var(--ink-soft); cursor: pointer; }
.save__body { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px 14px; border-top: 2px solid var(--border); }
.save__row { display: flex; align-items: flex-end; gap: 8px; }
.save__field { flex: 1; min-width: 0; }
.save__row .btn { flex: 0 0 auto; white-space: nowrap; }
` },

/* =================================================================== 27c */
'27c-custom-speaking-chat': { file: '27c-custom-speaking-chat.html', title: 'Hội thoại tự chọn — đang nói', subtitle: 'Chat · một khung nhìn', group: 'IELTS',
  note: 'Tải lại trang vẫn còn hội thoại: log dựng lại từ các lượt đã lưu; câu của Lexi được đọc thành tiếng và tự động phát câu gần nhất khi mở màn', shell: true, body: `
<div class="chat">
    <header class="exam__bar">
        <a class="btn btn--ghost btn--icon btn--sm" href="27-custom-speaking.html" aria-label="Thoát hội thoại">${icon('arrowLeft', 18)}</a>
        <div class="grow" style="min-width:0"><span class="t-label truncate" style="display:block">Hội thoại AI</span>
        <span class="t-micro muted">Chủ đề: Du lịch bền vững · lượt 4</span></div>
        <span class="chip chip--teal hide-lg">${icon('coin', 14)} 12 credit</span>
        <button class="btn btn--ghost btn--sm" type="button" aria-label="Kết thúc hội thoại">${icon('flag', 16)} <span class="finish-label">Kết thúc</span></button>
    </header>

    <div class="chat__body" id="main">
        <!-- THE ROUTE IS /custom-speaking/conversation/:id, not the set-up screen. That is what makes
             a refresh survivable: the log is rebuilt from turns[] of GET /custom-speaking-conversations/{id},
             and the pending turn is the last row whose userTranscript is null. v1 had a chat route and
             v2 had none, which is why a reload used to lose a conversation the server still held.

             RESUMING CHARGES NOTHING. The conversation was charged once at start (SPEAKING_START);
             sending a turn is free. The line under the composer says exactly that, and the send
             control never carries a price. The old screen priced every send as AI_CHAT, which is
             neither the action nor the moment the backend uses.

             LEXI IS SPOKEN, NOT ONLY PRINTED. Her latest line is read aloud as soon as the
             conversation is opened (the pending question when resuming) and again whenever a new
             reply arrives, using the conversation's chosen voiceName. Every AI bubble carries a
             speaker icon in its top-right corner to replay that line; while a bubble plays, its
             corner shows the text "Đang phát" instead of the icon. Starting a recording stops the
             audio first so Lexi's voice is never captured by the microphone. -->
        <div class="chat__log" aria-live="polite">
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">Chúng ta nói về du lịch bền vững nhé. Theo bạn, du lịch đại chúng gây hại gì cho địa phương?
                    <button class="msg-act bubble__audio" type="button" aria-label="Nghe lại câu của Lexi" title="Nghe lại">${icon('volume', 14)}</button>
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">I think it can destroy the environment because too many people visit the same place and it makes a lot of rubbish.</div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="thinking" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    Ý tốt. Thử dùng <strong>"overtourism"</strong> thay cho "too many people" — tự nhiên hơn trong Writing.
                    <span class="t-micro muted" style="display:block;margin-top:6px">Bạn muốn mình sửa lại cả câu không?</span>
                    <button class="msg-act bubble__audio" type="button" aria-label="Nghe lại câu của Lexi" title="Nghe lại">${icon('volume', 14)}</button>
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">Yes please, and then ask me the next question.</div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <em>"Overtourism can damage the environment, as large numbers of visitors generate substantial waste in the same area."</em>
                    <span class="bubble__audio t-micro muted">Đang phát</span>
                </div>
            </div>
        </div>

        <div class="chat__suggest">
            <span class="t-micro muted">Gợi ý</span>
            <div class="row g8 nowrap no-scrollbar" style="margin-top:6px;overflow-x:auto;flex-wrap:nowrap">
                ${['Cho tôi một câu hỏi khó hơn', 'Sửa lỗi ngữ pháp của tôi', 'Giải thích "overtourism"'].map((s) => `<button class="chip chip--outline" style="flex-shrink:0;white-space:nowrap" type="button">${s}</button>`).join('')}
            </div>
        </div>

        <form class="chat__input" onsubmit="return false">
            <button class="btn btn--ghost btn--icon" type="button" aria-label="Ghi âm">${icon('mic', 20)}</button>
            <label class="grow"><span class="sr-only">Nhập tin nhắn</span>
                <input class="input" placeholder="Nhập câu trả lời hoặc bấm micro để nói…" /></label>
            <button class="btn btn--primary" type="submit">${icon('arrowRight', 18)} Gửi</button>
        </form>
        <p class="t-micro muted" style="text-align:center;padding-bottom:8px">Hội thoại đã trừ 1 credit khi bắt đầu · còn 12 credit</p>
    </div>
    <div class="chat__bar only-mobile"></div>
</div>`,
  style: `
.chat { height: 100dvh; display: flex; flex-direction: column; overflow: hidden; background: var(--canvas); }
.exam__bar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: var(--surface); border-bottom: 2px solid var(--border); position: sticky; top: 0; z-index: 15; flex: 0 0 auto; }
.chat__body { flex: 1; min-height: 0; width: 100%; max-width: 960px; margin-inline: auto; display: flex; flex-direction: column; padding: 16px 16px 0; gap: 12px; }
.chat__log { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }
.msg { display: flex; gap: 10px; align-items: flex-end; }
.msg--me { justify-content: flex-end; }
.msg .bubble { max-width: min(84%, 680px); }
.msg--ai .bubble { padding-right: 40px; }
.bubble__audio { position: absolute; top: 6px; right: 6px; }
span.bubble__audio { padding: 4px 6px; }
.chat__input { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); padding: 8px; box-shadow: 0 4px 0 0 var(--border); }
.chat__input .input { border: 0; box-shadow: none; }
.chat__input .input:focus { outline: none; }
.chat__input .btn { flex: 0 0 auto; white-space: nowrap; }
.chat__input label { min-width: 0; }
.chat__bar { height: calc(var(--shell-tabbar) + env(safe-area-inset-bottom, 0px)); flex: 0 0 auto; }
.asr-pop { position: fixed; right: 16px; bottom: 84px; z-index: 35; width: min(360px, calc(100vw - 24px)); padding: 14px 16px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); box-shadow: 0 6px 0 -2px var(--border), 0 16px 32px -18px color-mix(in srgb, var(--ink) 38%, transparent); }
.asr-pop__ic { width: 40px; height: 40px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
@media (max-width: 639px) {
    .exam__bar { gap: 8px; padding: 8px 10px; }
    .finish-label { display: none; }
    .asr-pop { right: 12px; left: 12px; width: auto; bottom: calc(var(--shell-tabbar) + 84px); }
}
` },

/* =================================================================== 27c recording */
'27c-custom-speaking-recording': { file: '27c-custom-speaking-recording.html', title: 'Hội thoại tự chọn — đang ghi âm', subtitle: 'Ghi âm · nhận diện trực tiếp', group: 'IELTS',
  note: 'Trạng thái ghi âm: popup nhỏ phía trên hiển thị text đang nhận diện, ô input thành sóng âm theo tần số giọng nói, bấm mic lần nữa để hủy', shell: true, body: `
<div class="chat">
    <header class="exam__bar">
        <a class="btn btn--ghost btn--icon btn--sm" href="27-custom-speaking.html" aria-label="Thoát hội thoại">${icon('arrowLeft', 18)}</a>
        <div class="grow" style="min-width:0"><span class="t-label truncate" style="display:block">Hội thoại AI</span>
        <span class="t-micro muted">Chủ đề: Du lịch bền vững · lượt 4</span></div>
        <span class="chip chip--teal hide-lg">${icon('coin', 14)} 12 credit</span>
        <button class="btn btn--ghost btn--sm" type="button" aria-label="Kết thúc hội thoại">${icon('flag', 16)} <span class="finish-label">Kết thúc</span></button>
    </header>

    <div class="chat__body" id="main">
        <!-- RECORDING STATE (27c). While the learner speaks, the composer is a live input:
             - the text field is replaced by a waveform driven by the microphone's real frequency
               data (Web Audio AnalyserNode), so bars move with the learner's voice;
             - a full-width read-only popover (same width as the composer) overlays the suggestion
               strip and shows the live recognised text (final words + current interim words),
               auto-scrolling to the newest words; suggestions are hidden while recording;
             - the mic control becomes the cancel control: pressing it again aborts recording and
               discards the transcript, restoring any typed draft that was in the composer before;
             - pressing "Gửi" stops recognition and sends the recognised transcript in one action
               (nothing is edited inside the composer during recording). -->
        <div class="chat__log" aria-live="polite">
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">Chúng ta nói về du lịch bền vững nhé. Theo bạn, du lịch đại chúng gây hại gì cho địa phương?
                    <button class="msg-act bubble__audio" type="button" aria-label="Nghe lại câu của Lexi" title="Nghe lại">${icon('volume', 14)}</button>
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">I think it can destroy the environment because too many people visit the same place and it makes a lot of rubbish.</div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="thinking" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    Ý tốt. Thử dùng <strong>"overtourism"</strong> thay cho "too many people" — tự nhiên hơn trong Writing.
                    <span class="t-micro muted" style="display:block;margin-top:6px">Bạn muốn mình sửa lại cả câu không?</span>
                    <button class="msg-act bubble__audio" type="button" aria-label="Nghe lại câu của Lexi" title="Nghe lại">${icon('volume', 14)}</button>
                </div>
            </div>
        </div>

        <div class="rec-pop" role="status" aria-live="polite" aria-label="Text đang được nhận diện">
            <span class="t-micro muted rec-pop__label"><span class="rec-dot" aria-hidden="true"></span> Đang nhận diện</span>
            <p class="t-body rec-pop__text">I think we should protect the old town because it brings a lot of…</p>
        </div>

        <form class="chat__input chat__input--recording" onsubmit="return false">
            <button class="btn btn--icon rec-cancel" type="button" aria-label="Hủy ghi âm" title="Hủy ghi âm">${icon('micOff', 20)}</button>
            <div class="chat__wave" role="img" aria-label="Sóng âm thanh đang ghi âm">
                ${Array.from({ length: 24 }, (_, i) => {
                    const h = [26, 54, 82, 44, 68, 92, 36, 62, 74, 48, 86, 58][i % 12];
                    return `<span style="height:${h}%"></span>`;
                }).join('')}
            </div>
            <button class="btn btn--primary" type="submit">${icon('arrowRight', 18)} Gửi</button>
        </form>
        <p class="t-micro muted" style="text-align:center;padding-bottom:8px">Hội thoại đã trừ 1 credit khi bắt đầu · còn 12 credit</p>
    </div>
    <!-- First-run mandatory voice model download popup (non-blocking, ONLY Hide button, no cancel).
         Shown once while TinyASR WASM models (~71 MB) download & cache in Cache API; mic stays
         in preparing state until ready, and clicking mic while hidden reopens this popup. -->
    <aside class="asr-pop" role="status" aria-live="polite" aria-label="Đang chuẩn bị micro">
        <div class="row g12">
            <span class="asr-pop__ic" aria-hidden="true">${icon('mic', 18)}</span>
            <div class="grow" style="min-width:0">
                <strong class="t-label" style="display:block">Đang chuẩn bị micro</strong>
                <span class="t-micro muted" style="display:block">Tải gói giọng nói một lần (~71 MB), lưu trên thiết bị.</span>
            </div>
            <button class="btn btn--ghost btn--sm" type="button">Ẩn</button>
        </div>
        <div class="stack g4" style="margin-top:10px">
            <div class="between t-micro muted">
                <span class="mono">34.2 / 71.0 MB</span>
                <span class="mono">48%</span>
            </div>
            <div class="bar"><span class="bar__fill" style="width:48%"></span></div>
        </div>
    </aside>
    <div class="chat__bar only-mobile"></div>
</div>`,
  style: `
.chat { height: 100dvh; display: flex; flex-direction: column; overflow: hidden; background: var(--canvas); }
.exam__bar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: var(--surface); border-bottom: 2px solid var(--border); position: sticky; top: 0; z-index: 15; flex: 0 0 auto; }
.chat__body { flex: 1; min-height: 0; width: 100%; max-width: 960px; margin-inline: auto; display: flex; flex-direction: column; padding: 16px 16px 0; gap: 12px; }
.chat__log { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }
.msg { display: flex; gap: 10px; align-items: flex-end; }
.msg--me { justify-content: flex-end; }
.msg .bubble { max-width: min(84%, 680px); }
.msg--ai .bubble { padding-right: 40px; }
.bubble__audio { position: absolute; top: 6px; right: 6px; }
.chat__input { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); padding: 8px; box-shadow: 0 4px 0 0 var(--border); }
.chat__input .btn { flex: 0 0 auto; white-space: nowrap; }
.chat__input--recording { border-color: var(--teal); }
.rec-cancel { background: var(--wrong); color: var(--on-teal); border-color: var(--wrong); }
.rec-cancel:hover { background: var(--wrong); color: var(--on-teal); }
.chat__wave { flex: 1; min-width: 0; height: 36px; display: flex; align-items: center; justify-content: center; gap: 3px; padding-inline: 6px; }
.chat__wave span { width: 3px; min-height: 4px; border-radius: 999px; background: var(--teal); }
.rec-pop { width: 100%; max-width: 100%; padding: 8px 12px 10px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); box-shadow: 0 4px 0 0 var(--border); }
.rec-pop__label { display: flex; align-items: center; gap: 6px; }
.rec-pop__text { margin-top: 3px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rec-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--wrong); }
@media (prefers-reduced-motion: no-preference) {
    .chat__wave span { animation: recwave 1.1s ease-in-out infinite; }
    .chat__wave span:nth-child(3n) { animation-delay: .1s; }
    .chat__wave span:nth-child(4n) { animation-delay: .2s; }
    .chat__wave span:nth-child(5n) { animation-delay: .3s; }
    .rec-dot { animation: recdot 1.2s ease-in-out infinite; }
}
@keyframes recwave { 0%,100% { transform: scaleY(.55); } 50% { transform: scaleY(1); } }
@keyframes recdot { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
.chat__bar { height: calc(var(--shell-tabbar) + env(safe-area-inset-bottom, 0px)); flex: 0 0 auto; }
.asr-pop { position: fixed; right: 16px; bottom: 84px; z-index: 35; width: min(360px, calc(100vw - 24px)); padding: 14px 16px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); box-shadow: 0 6px 0 -2px var(--border), 0 16px 32px -18px color-mix(in srgb, var(--ink) 38%, transparent); }
.asr-pop__ic { width: 40px; height: 40px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
@media (max-width: 639px) {
    .exam__bar { gap: 8px; padding: 8px 10px; }
    .finish-label { display: none; }
    .asr-pop { right: 12px; left: 12px; width: auto; bottom: calc(var(--shell-tabbar) + 84px); }
}
` },

/* =================================================================== 27d */
'27d-custom-speaking-history': { file: '27d-custom-speaking-history.html', title: 'Hội thoại tự chọn — lịch sử', subtitle: 'Tiếp tục hội thoại dở hoặc xem kết quả', group: 'IELTS',
  note: 'Hội thoại dở mở đúng chỗ nó đang dừng; không mở bảng điểm rỗng', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="27-custom-speaking.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Lịch sử hội thoại</h1>
    <p class="t-micro muted">Tiếp tục hội thoại dở hoặc xem lại kết quả</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main">
    <!-- CARDS, NOT A TABLE, for the same reason as 24d: a table whose columns hide on a phone is still
         a table to a screen reader. Each row is one conversation: the AI's own title, the topic, the
         number of learner turns and the date on the left; the band or the status on the right.

         AN UNFINISHED CONVERSATION OPENS THE CONVERSATION. IN_PROGRESS has no band and the result
         screen has nothing to show, so the row's target is 27c and its label says "Tiếp tục".
         GRADING opens the result, which is where the wait state lives. FAILED opens the result too -
         it keeps the transcript - and the chip says what happened rather than colour alone.

         THE STYLE / PERSONALITY / EXPERTISE CHIPS ARE THE CONVERSATION'S OWN CONFIGURATION. Without
         them two conversations on the same topic are indistinguishable, and v1 showed the same three
         labels in its history table.

         LOAD MORE IS DRAWN because the endpoint is paged. 24d records the absence as an open question;
         here the control exists in the frame, so the screen cannot silently truncate a history. -->
    <ul class="stack g8">
        ${[
            {
                title: 'Talking about sustainable travel',
                meta: 'Chủ đề: du lịch bền vững · 4 lượt · 12/10',
                chips: ['Thân mật', 'Kiên nhẫn', 'Du lịch'],
                right: `<span class="t-mono" style="color:var(--teal)">6.0</span>`,
                href: '27e-custom-speaking-result.html',
                resume: '',
            },
            {
                title: 'Weekend plans and who you go with',
                meta: 'Chủ đề: kế hoạch cuối tuần · 2 lượt · hôm nay',
                chips: ['Vui vẻ', 'Hài hước', 'Chung'],
                right: `<span class="chip chip--teal">${icon('chat', 14)} Đang hội thoại</span>`,
                href: '27c-custom-speaking-chat.html',
                resume: 'Tiếp tục',
            },
            {
                title: 'A job interview for a marketing role',
                meta: 'Chủ đề: phỏng vấn xin việc · 3 lượt · 11/10',
                chips: ['Chuyên nghiệp', 'Tự tin', 'Kinh doanh'],
                right: `<span class="chip chip--amber">${icon('clock', 14)} Đang chấm</span>`,
                href: '27e-custom-speaking-result.html',
                resume: '',
            },
            {
                title: 'Ordering food and asking about allergies',
                meta: 'Chủ đề: gọi món ở nhà hàng · 5 lượt · 09/10',
                chips: ['Thân mật', 'Kiên nhẫn', 'Chung'],
                right: `<span class="chip chip--wrong">${icon('cross', 14)} Chấm lỗi</span>`,
                href: '27e-custom-speaking-result.html',
                resume: '',
            },
        ].map((r) => `
            <li>
                <a class="rowbox rowbox--between" href="${r.href}" style="text-decoration:none;color:inherit">
                    <span class="grow" style="min-width:0">
                        <strong class="t-label" style="display:block">${r.title}</strong>
                        <span class="t-micro muted" style="display:block;margin-top:2px">${r.meta}</span>
                        <span class="row g4 wrap" style="margin-top:6px">
                            ${r.chips.map((c) => `<span class="chip chip--outline">${c}</span>`).join('')}
                        </span>
                    </span>
                    <span class="row g8" style="flex-shrink:0">
                        ${r.right}${r.resume ? `<span class="t-label" style="color:var(--teal);white-space:nowrap">${r.resume}</span>` : ''}
                        ${icon('arrowRight', 16)}
                    </span>
                </a>
            </li>`).join('')}
    </ul>

    <div style="display:flex;justify-content:center;margin-top:12px">
        <button class="btn btn--ghost btn--sm" type="button">Tải thêm</button>
    </div>

    <div class="row g8 wrap" style="justify-content:center;margin-top:16px">
        <span data-lexi="happy" data-size="xs"></span>
        <a class="t-label" href="27-custom-speaking.html">Bắt đầu hội thoại mới</a>
    </div>
</main>`),
  style: `
.rowbox .chip, .rowbox .t-label { white-space: nowrap; }
` },

/* =================================================================== 27e */
'27e-custom-speaking-result': { file: '27e-custom-speaking-result.html', title: 'Hội thoại tự chọn — kết quả', subtitle: 'Band · bốn tiêu chí · bản hội thoại', group: 'IELTS',
  note: 'Kết quả đến sau khi chấm; chưa chấm xong thì không hiện điểm rỗng', body: wrap('practice', `
<header class="shell__header">
    <a class="btn btn--ghost btn--icon btn--sm" href="27d-custom-speaking-history.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Kết quả hội thoại</h1>
    <p class="t-micro muted">Điểm theo bốn tiêu chí và nội dung đã nói</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main">
    <!-- THE HERO NAMES THE CONVERSATION, not the template that started it. The title is the model's
         own and the topic is the learner's; both are needed because the same topic can be talked
         through twice with different personas.

         NO DELTA CHIP. This screen has one band and no earlier conversation with a comparable
         configuration, so "hơn lần trước" is not a claim it can support (same rule as 24c). -->
    <section class="card card--hero pad-x">
        <div class="row g12 wrap">
            <span data-lexi="celebrate" data-size="md"></span>
            <div class="grow" style="min-width:0">
                <span class="t-micro muted">Hội thoại</span>
                <h2 class="t-h2" style="margin-top:4px">Talking about sustainable travel</h2>
                <p class="t-micro muted" style="margin-top:2px">Chủ đề: du lịch bền vững · 4 lượt của bạn</p>
            </div>
        </div>
    </section>

    <!-- EIGHT NUMBERS, the same shape as screen 26: the overall band first, then the four criteria,
         then the three facts that describe the session. None of them is an estimate. -->
    <div class="stat-grid" style="margin-top:12px">
        ${stat('6.0', 'Điểm tổng', 'teal', 'chart')}
        ${stat('6.0', 'Độ trôi chảy', '', 'mic')}
        ${stat('5.5', 'Vốn từ', '', 'book')}
        ${stat('6.0', 'Mạch lạc', '', 'chat')}
    </div>
    <div class="stat-grid" style="margin-top:8px">
        ${stat('5.5', 'Phát âm', '', 'headphones')}
        ${stat('8', 'Thời gian nói (phút)', '')}
        ${stat('9', 'Tổng số lượt', '')}
        ${stat('12/10', 'Kết thúc lúc', '')}
    </div>

    <section class="card card--edge pad-x" style="margin-top:12px">
        <h2 class="t-h3">Nhận xét chi tiết</h2>
        <p class="t-body soft" style="margin-top:8px">Bạn giữ được mạch nói và dùng đúng từ vựng của chủ đề. Hai chỗ nên sửa: dùng thì hiện tại hoàn thành khi kể kinh nghiệm, và thay "too many people" bằng <strong>"overtourism"</strong> để câu tự nhiên hơn.</p>
    </section>

    <!-- THE TRANSCRIPT IS THE SUBSTANCE. A turn is one AI line and the learner's answer to it; both
         are stored on the same row, which is why they are paired here and why the chat screen can
         rebuild itself after a reload. -->
    <section class="card card--edge pad-x" style="margin-top:12px">
        <h2 class="t-h3 row g8" style="align-items:center">${icon('chat', 18)} Nội dung hội thoại</h2>
        <ol class="stack g8" style="margin-top:12px">
            ${[
                ['Chúng ta nói về du lịch bền vững nhé. Theo bạn, du lịch đại chúng gây hại gì cho địa phương?', 'I think it can destroy the environment because too many people visit the same place and it makes a lot of rubbish.'],
                ['Ý tốt. Thử dùng "overtourism" thay cho "too many people". Vậy theo bạn, chính phủ nên làm gì?', 'They should limit the number of visitors and use the money for local services.'],
            ].map(([ai, me], i) => `
                <li class="rowbox" style="flex-direction:column;align-items:stretch;gap:6px">
                    <span class="t-micro muted">Lượt ${i + 1}</span>
                    <span class="row g8" style="align-items:flex-start">
                        <span data-lexi="idle" data-size="xs"></span>
                        <span class="t-body soft grow">${ai}</span>
                    </span>
                    <span class="t-body"><strong class="t-label">Bạn:</strong> ${me}</span>
                </li>`).join('')}
        </ol>
    </section>

    <div class="row g8 wrap" style="margin-top:12px">
        <a class="btn btn--primary" href="27-custom-speaking.html">${icon('chat', 16)} Hội thoại mới</a>
        <a class="btn btn--ghost" href="24-speaking-list.html">${icon('mic', 16)} Luyện Speaking</a>
        <button class="btn btn--ghost" type="button">${icon('refresh', 16)} Tải lại</button>
    </div>

    <!-- TWO STATES ARE SPECIFIED BUT NOT DRAWN, because each is a different moment of the same
         screen. While the status is GRADING the hero is replaced by "Đang chấm hội thoại" and a
         skeleton where the band will be: the criteria, the feedback and the transcript are absent
         rather than empty. With grading turned off at start the score block is replaced by the
         sentence that says so; the transcript stays. IN_PROGRESS never reaches this screen. -->
</main>`),
  style: `
.stat-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
@media (min-width: 1024px) { .stat-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; } }
` },

/* ==================================================================== 28 */
'28-leaderboard': { file: '28-leaderboard.html', title: 'Bảng xếp hạng', subtitle: 'Wide 2 cột · Podium Top 3 có khung/danh hiệu + danh sách hạng 4+', group: 'Tiến độ',
  note: 'Wide 2 cột (trái: vị trí của bạn + Podium Top 3; phải: danh sách từ hạng 4 có Tải thêm & highlight dòng của bạn). Hiển thị avatar thật + Khung avatar (AVATAR_FRAME) + Danh hiệu (TITLE) từ POST /users/equipped-items/batch. Xử lý trung thực đồng hạng (tie) và chưa xếp hạng (myRank = null). Bỏ câu giả "mặc định tắt / biệt danh" vì BE chưa có setting này — xem SCREENS-V2 §28.',
  body: wrap('progress', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Bảng xếp hạng</h1>
    <p class="t-micro muted">XP luyện tập · 84 người tham gia</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <!--
        API CONTRACT (verified against en-practice-be):
          - GET /api/leaderboard?period=WEEKLY|MONTHLY|ALL_TIME&page&size
              -> { myRank: { rank, xp, rankChange, rankChangeDirection } | null,
                   topUsers: [{ rank, userId, displayName, avatarUrl, xp, rankChange, rankChangeDirection }],
                   page: { page, totalPages, totalElements } }
          - POST /api/users/equipped-items/batch { userIds[] }
              -> [{ userId, items: [{ itemType, item: { name, assetUrl, ... } }] }]
              Used to render AVATAR_FRAME (frame ring/overlay) and TITLE (compact badge).

        UNDRAWN STATES SPECIFIED HERE (matching SCREENS-V2 §28):
          - Unranked (myRank = null): the standing hero renders Lexi (happy, sm) + "Chưa có hạng" +
            a single "Kiếm XP" link to /rewards — never rank 0.
          - Tie (two entries sharing the same rank): both keep the same rank number and carry an "="
            tie badge ("Đồng hạng") rather than breaking ties arbitrarily.
          - No invented claims: BE does not fill xpToNextRank or support a leaderboard opt-out/pseudonym
            setting, so those sentences are deliberately absent.
    -->
    <div class="between wrap g12" style="margin-bottom:16px">
        <div class="lb-seg" role="group" aria-label="Khoảng thời gian" data-group>
            <button type="button" aria-pressed="true" data-select>Tuần</button>
            <button type="button" aria-pressed="false" data-select>Tháng</button>
            <button type="button" aria-pressed="false" data-select>Tất cả</button>
        </div>
        <a class="btn btn--ghost btn--sm" href="31-rewards.html">${icon('gift', 16)} Kiếm XP</a>
    </div>

    <div class="lb-grid">
        <!-- LEFT COLUMN: Your standing + Top 3 Podium -->
        <div class="stack g16">
            <section class="card card--hero card--edge pad-l stack g16">
                <div class="between g12">
                    <div class="row g12" style="min-width:0">
                        <span class="lb-av lb-av--lg lb-av--framed" aria-hidden="true">M</span>
                        <div class="stack g4" style="min-width:0">
                            <strong class="t-h3 truncate">Minh</strong>
                            <span class="t-micro muted">Top 15% · 84 người</span>
                        </div>
                    </div>
                    <span class="lb-title-tag" style="flex-shrink:0">${icon('sparkle', 12)} Kiên trì</span>
                </div>

                <div class="lb-metrics">
                    <div class="rowbox lb-metric">
                        <span class="lb-metric__val t-mono" style="color:var(--teal)">#12</span>
                        <span class="t-micro muted">Hạng</span>
                    </div>
                    <div class="rowbox lb-metric">
                        <span class="lb-metric__val t-mono" style="color:var(--attention)">${icon('star', 15)} 1,240</span>
                        <span class="t-micro muted">XP</span>
                    </div>
                    <div class="rowbox lb-metric">
                        <span class="lb-metric__val t-mono" style="color:var(--correct)">${icon('arrowUp', 15)} +3</span>
                        <span class="t-micro muted">Biến động</span>
                    </div>
                </div>
            </section>

            <section class="card card--edge pad-l stack g16">
                <div class="between g8">
                    <h2 class="t-h2">Top 3</h2>
                    <span class="chip">Tuần này</span>
                </div>
                <ol class="podium">
                    ${[
                        { rank: 2, name: 'linh.reads', title: 'Chăm chỉ', xp: '3,120', framed: true },
                        { rank: 1, name: 'bao.ielts', title: 'Bậc thầy', xp: '3,840', framed: true },
                        { rank: 3, name: 'thaovy', title: '', xp: '2,960', framed: false },
                    ].map((p) => `
                        <li class="podium__i podium__i--${p.rank}">
                            ${p.rank === 1 ? `<span class="podium__crown" aria-hidden="true">${icon('trophy', 20)}</span>` : ''}
                            <span class="podium__av ${p.framed ? 'lb-av--framed' : ''}" aria-hidden="true">${p.name.charAt(0).toUpperCase()}</span>
                            <strong class="t-label truncate" style="max-width:100%">${p.name}</strong>
                            ${p.title ? `<span class="lb-title-tag truncate">${p.title}</span>` : `<span class="lb-title-spacer" aria-hidden="true"></span>`}
                            <span class="t-micro t-mono" style="color:${p.rank === 1 ? 'var(--attention)' : 'var(--ink-soft)'}">${p.xp} XP</span>
                            <span class="podium__base t-mono">${p.rank}</span>
                        </li>`).join('')}
                </ol>
            </section>
        </div>

        <!-- RIGHT COLUMN: Rank 4+ list with avatar, equipped frame/title, tie support, highlight self, Load more -->
        <section class="card card--edge pad-l stack g12">
            <div class="between g8">
                <h2 class="t-h2">Xếp hạng</h2>
                <span class="chip t-mono">84</span>
            </div>

            <ul class="stack g8">
                ${[
                    { rank: 4, tie: false, name: 'nam.reading', title: 'Vững nhịp', delta: 2, xp: '2,410', framed: true, me: false },
                    { rank: 5, tie: false, name: 'hanh.vn', title: '', delta: 0, xp: '2,180', framed: false, me: false },
                    { rank: 5, tie: true, name: 'khang.ielts', title: 'Khởi đầu', delta: 1, xp: '2,180', framed: false, me: false },
                    { rank: 7, tie: false, name: 'thao.speak', title: '', delta: -1, xp: '1,890', framed: false, me: false },
                    { rank: 8, tie: false, name: 'duy.write', title: '', delta: 4, xp: '1,650', framed: true, me: false },
                    { rank: 12, tie: false, name: 'Minh', title: 'Kiên trì', delta: 3, xp: '1,240', framed: true, me: true },
                ].map((r) => `
                    <li class="rowbox rowbox--center lb-row ${r.me ? 'lb-row--me' : ''} ${r.tie ? 'lb-row--tie' : ''}">
                        <span class="lb-pos t-mono">
                            ${r.rank}${r.tie ? `<span class="lb-tie-mark" title="Đồng hạng">=</span>` : ''}
                        </span>
                        <span class="lb-av ${r.framed ? 'lb-av--framed' : ''}" aria-hidden="true">${r.name.charAt(0).toUpperCase()}</span>
                        <div class="grow" style="min-width:0">
                            <div class="row wrap g6">
                                <strong class="t-label truncate">${r.name}</strong>
                                ${r.me ? `<span class="chip chip--teal" style="height:22px;padding:0 8px;font-size:.75rem">Bạn</span>` : ''}
                                ${r.title ? `<span class="lb-title-tag">${r.title}</span>` : ''}
                            </div>
                        </div>
                        <div class="row g8" style="flex-shrink:0">
                            ${r.delta > 0
                                ? `<span class="lb-delta lb-delta--up t-mono">${icon('arrowUp', 12)}+${r.delta}</span>`
                                : r.delta < 0
                                    ? `<span class="lb-delta t-mono">${icon('arrowDown', 12)}${r.delta}</span>`
                                    : ''}
                            <span class="t-mono" style="color:var(--attention)">${r.xp} XP</span>
                        </div>
                    </li>`).join('')}
            </ul>

            <div class="row" style="justify-content:center;padding-top:4px">
                <button class="btn btn--ghost btn--sm" type="button">Tải thêm (9 / 84)</button>
            </div>
        </section>
    </div>

    <p class="t-micro muted" style="text-align:center;margin-top:16px">
        Thứ hạng chỉ để tham khảo nhịp học, không khóa phần thưởng.
    </p>
</main>`),
  style: `
.lb-seg { display: inline-flex; gap: 4px; padding: 4px; border-radius: var(--r-control); background: var(--surface-alt); }
.lb-seg button { min-height: 40px; padding: 0 16px; border: 0; border-radius: var(--r-sm); background: transparent; color: var(--ink-muted); font-size: .875rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
.lb-seg button[aria-pressed="true"] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 0 0 var(--border); }
@media (max-width: 639px) { .lb-seg { display: flex; width: 100%; } .lb-seg button { flex: 1 1 0; } }

.lb-grid { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); align-items: start; }
@media (min-width: 1024px) { .lb-grid { grid-template-columns: minmax(0, 440px) minmax(0, 1fr); } }

.lb-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.lb-metric { flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 10px 6px; text-align: center; }
.lb-metric__val { display: inline-flex; align-items: center; gap: 4px; font-size: 1.125rem; font-weight: 800; line-height: 1.2; }
.lb-av { width: 40px; height: 40px; border-radius: var(--r-chip); background: var(--teal); color: var(--on-teal); display: inline-grid; place-items: center; font-weight: 800; font-size: .9375rem; flex-shrink: 0; }
.lb-av--lg { width: 52px; height: 52px; font-size: 1.125rem; }
.lb-av--framed { box-shadow: 0 0 0 3px var(--surface), 0 0 0 5px var(--amber-edge); }
.lb-title-tag { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px; border-radius: var(--r-chip); background: var(--amber-soft); color: var(--attention); font-size: .75rem; font-weight: 700; max-width: 100%; }
.lb-title-spacer { height: 22px; display: block; }

.podium { display: flex; align-items: flex-end; justify-content: center; gap: 10px; list-style: none; padding: 4px 0 0; }
.podium__i { display: flex; flex-direction: column; align-items: center; gap: 5px; flex: 1 1 0; min-width: 0; max-width: 140px; text-align: center; }
.podium__crown { color: var(--attention); }
.podium__av { width: 52px; height: 52px; border-radius: var(--r-chip); background: var(--teal); color: var(--on-teal); display: grid; place-items: center; font-weight: 800; font-size: 1.125rem; }
.podium__base { display: grid; place-items: center; width: 100%; border-radius: var(--r-control) var(--r-control) 0 0; background: var(--surface-alt); color: var(--ink-muted); font-size: 1.125rem; font-weight: 800; margin-top: 4px; }
.podium__i--1 .podium__av { width: 64px; height: 64px; background: var(--amber); color: var(--on-amber); font-size: 1.375rem; }
.podium__i--1 .podium__base { height: 76px; background: var(--amber-soft); color: var(--attention); }
.podium__i--2 .podium__base { height: 56px; }
.podium__i--3 .podium__base { height: 42px; }

.lb-row { padding: 10px 12px; gap: 10px; border: 2px solid transparent; }
.lb-row--me { background: var(--teal-soft); border-color: var(--teal); }
.lb-row--tie { border-left: 4px solid var(--amber-edge); }
.lb-pos { width: 34px; text-align: center; color: var(--ink-muted); font-weight: 800; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; gap: 2px; }
.lb-tie-mark { color: var(--attention); font-size: .75rem; }
.lb-delta { display: inline-flex; align-items: center; gap: 2px; font-size: .75rem; color: var(--ink-muted); }
.lb-delta--up { color: var(--correct); }
` },

/* ==================================================================== 29 */
'29-weekly-report': { file: '29-weekly-report.html', title: 'Báo cáo tuần', subtitle: 'XP theo ngày + điểm mạnh/yếu', group: 'Tiến độ',
  note: 'Chỉ số đều là dữ liệu luyện tập thật', body: wrap('progress', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Báo cáo tuần</h1>
    <p class="t-micro muted">Tuần 13–19/10/2026</p></div>
    <button class="btn btn--ghost btn--sm" type="button">${icon('clock', 16)} Các tuần trước</button>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <section class="card card--hero card--edge journal-paper pad-x report-head">
        ${lexi({ mood: 'cheerful', size: 'md', label: 'Lexi vui vẻ' })}
        <div class="grow">
            <h2 class="t-h2">Tuần tốt nhất của bạn trong 2 tháng</h2>
            <p class="t-body soft">Bạn học 6/7 ngày, nhiều hơn tuần trước 2 ngày. Writing vẫn là kỹ năng yếu nhất.</p>
        </div>
        <div class="row g8 center">
            ${art({ name: 'badgeLantern', size: 'sm' })}
            <span class="chip chip--amber">${icon('star', 14)} 1,240 XP</span>
        </div>
    </section>

    <div class="grid g-4" style="margin-top:16px">
        ${stat('6/7', 'Ngày có học', 'teal', 'flame')}
        ${stat('148', 'Phút học', '', 'clock')}
        ${stat('9', 'Bài hoàn thành', '', 'check')}
        ${stat('5.9', 'Band trung bình', 'amber', 'chart')}
    </div>

    <section class="card card--edge pad-x" style="margin-top:16px">
        <div class="between"><h2 class="t-h3">XP theo ngày</h2><span class="t-micro muted">Tổng 1,240 XP</span></div>
        <div class="days" role="img" aria-label="XP theo từng ngày trong tuần">
            ${[['T2', 180], ['T3', 240], ['T4', 0], ['T5', 320], ['T6', 160], ['T7', 220], ['CN', 120]].map(([d, v]) => `
                <div class="days__c">
                    <div class="days__track"><span class="days__fill ${v === 0 ? 'days__fill--off' : ''}" style="height:${v / 320 * 100}%"></span></div>
                    <span class="t-micro ${v === 0 ? 'muted' : ''}">${d}</span>
                </div>`).join('')}
        </div>
    </section>

    <div class="rep-cols">
        <section class="card card--edge pad-x">
            <h2 class="t-h3">Theo module</h2>
            <ul class="stack g12" style="margin-top:12px">
                ${[['Từ vựng', '34 từ mới · 82%', 82], ['Listening', '3 section · 78%', 78], ['Reading', '2 passage · 66%', 66], ['Writing', '1 bài · 6.0 band', 60], ['Speaking', '2 bài · 6.0 band', 60]].map(([t, m, pct]) => `
                    <li>
                        <div class="between"><span class="t-label">${t}</span><span class="t-micro muted">${m}</span></div>
                        <div style="margin-top:6px">${bar(pct)}</div>
                    </li>`).join('')}
            </ul>
        </section>

        <div class="stack g16">
            <section class="card card--edge pad-x">
                <h2 class="t-h3">Điểm nổi bật</h2>
                <ul class="stack g12" style="margin-top:12px">
                    ${[
                        ['check', 'Chuỗi 12 ngày — dài nhất từ trước tới nay'],
                        ['chart', 'Reading tăng 0.5 band so với tuần trước'],
                        ['cross', 'Writing chỉ làm 1 bài, ít hơn mục tiêu 2 bài'],
                    ].map(([ic, t]) => `<li class="row g12"><span style="color:var(--${ic === 'cross' ? 'wrong' : ic === 'check' ? 'correct' : 'teal'})">${icon(ic, 18)}</span><span class="t-body">${t}</span></li>`).join('')}
                </ul>
            </section>
            <section class="card card--edge pad-x">
                <h2 class="t-h3">Mục tiêu tuần tới</h2>
                <div class="stack g10" style="margin-top:10px">
                    ${[['Học 6 ngày', true], ['Viết 2 bài Writing', false], ['Ôn hết 128 từ trong sổ tay', false]].map(([t, on]) => `
                        <label class="row g12 t-body" style="min-height:44px"><input type="checkbox" ${on ? 'checked' : ''}/> ${t}</label>`).join('')}
                </div>
                <a class="btn btn--primary btn--sm btn--block" style="margin-top:12px" href="04-home.html">Đưa vào kế hoạch ngày</a>
            </section>
        </div>
    </div>
</main>`),
  style: `
.report-head { display: flex; gap: 16px; align-items: center; }
@media (max-width: 639px) { .report-head { flex-direction: column; text-align: center; } }
.days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; height: 180px; margin-top: 16px; }
.days__c { display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; }
.days__track { flex: 1; width: 100%; max-width: 44px; background: var(--surface-alt); border-radius: var(--r-sm); display: flex; align-items: flex-end; padding: 3px; }
.days__fill { width: 100%; border-radius: var(--r-sm); background: var(--amber); display: block; min-height: 8px; }
.days__fill--off { background: var(--border); min-height: 6px; }
.rep-cols { display: grid; grid-template-columns: 1.1fr .9fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1023px) { .rep-cols { grid-template-columns: 1fr; } }
` },

/* ==================================================================== 30 */
'30-challenges': { file: '30-challenges.html', title: 'Thử thách tuần', subtitle: 'Tổng quan · tiêu điểm · danh sách thử thách', group: 'Tiến độ',
  note: 'Layout 2 cột wide · hướng icon/action ít text · đồng bộ ruleType từ BE (icon + CTA dẫn thẳng đúng kỹ năng) · không đếm ngược đỏ · bỏ huy hiệu và nút Tắt thử thách không có API BE · nhấn bất kỳ thử thách để mở popup chi tiết',
  style: `
    .wc-layout { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 16px; align-items: start; }
    @media (max-width: 1023px) { .wc-layout { grid-template-columns: 1fr; } }

    .wc-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .wc-metric { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 10px 8px; text-align: center; }

    .wc-focus-ic { width: 48px; height: 48px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }

    .wc-seg { display: inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr; padding: 3px; background: var(--surface-alt); border: 2px solid var(--border); border-radius: var(--r-control); gap: 2px; }
    .wc-seg button { min-height: 36px; padding: 0 12px; border: 0; border-radius: calc(var(--r-control) - 4px); background: transparent; color: var(--ink-muted); font-weight: 700; font-size: .8125rem; cursor: pointer; white-space: nowrap; }
    .wc-seg button[aria-pressed="true"] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 0 0 var(--border); }
    @media (max-width: 639px) { .wc-seg { display: grid; width: 100%; } }

    .wc-list { display: flex; flex-direction: column; gap: 10px; }
    .wc-row { display: flex; align-items: center; gap: 14px; padding: 12px 14px; }
    .wc-row--done { background: var(--surface-alt); border-color: var(--border); box-shadow: 0 2px 0 0 var(--border); }
    .wc-row__main { display: flex; align-items: center; gap: 12px; flex: 1 1 0; min-width: 0; background: transparent; border: 0; padding: 0; text-align: left; color: inherit; cursor: pointer; }
    .wc-row__ic { width: 44px; height: 44px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
    .wc-row--idle .wc-row__ic { background: var(--surface-alt); color: var(--ink-muted); }
    .wc-row--done .wc-row__ic { background: var(--correct-soft); color: var(--correct); }
    .wc-row__body { display: flex; flex-direction: column; gap: 6px; flex: 1 1 0; min-width: 0; }
    .wc-row__prog { display: flex; align-items: center; gap: 8px; }
    .wc-row__track { flex: 1 1 auto; max-width: 220px; height: 6px; border-radius: var(--r-chip); background: var(--surface-alt); overflow: hidden; }
    .wc-row--done .wc-row__track { background: var(--surface); }
    .wc-row__fill { display: block; height: 100%; border-radius: var(--r-chip); background: var(--teal); }
    .wc-row--done .wc-row__fill { background: var(--correct); }
    .wc-row__tail { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    @media (max-width: 639px) {
        .wc-row { flex-direction: column; align-items: stretch; gap: 10px; }
        .wc-row__tail { justify-content: space-between; padding-top: 8px; border-top: 2px solid var(--border); }
        .wc-row__track { max-width: none; }
    }

    .wc-modal-backdrop { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; padding: 16px; background: color-mix(in srgb, var(--ink) 45%, transparent); }
    .wc-modal-backdrop[hidden] { display: none; }
    .wc-modal { width: 100%; max-width: 440px; max-height: 88vh; overflow-y: auto; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-hero); padding: 20px; box-shadow: 0 6px 0 -2px var(--border), 0 18px 36px -18px color-mix(in srgb, var(--ink) 40%, transparent); }
    .wc-modal__head { display: flex; align-items: flex-start; gap: 14px; }
    .wc-modal__hero-ic { width: 56px; height: 56px; border-radius: var(--r-card); border: 2px solid var(--teal); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
    .wc-modal__hero-ic--idle { border-color: var(--border-strong); background: var(--surface-alt); color: var(--ink-muted); }
    .wc-modal__hero-ic--done { border-color: var(--correct); background: var(--correct-soft); color: var(--correct); }
    .wc-modal__stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .wc-modal__stat { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 12px 10px; text-align: center; }
    .wc-modal__bar { height: 10px; border-radius: var(--r-chip); background: var(--surface-alt); overflow: hidden; }
    .wc-modal__bar-fill { display: block; height: 100%; border-radius: var(--r-chip); background: var(--teal); transition: width var(--m-base) var(--ease-out); }
    .wc-modal__bar-fill--done { background: var(--correct); }
  `,
  body: wrap('progress', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Thử thách tuần</h1>
    <p class="t-micro muted">19/10 – 25/10 · không bắt buộc</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <!--
        Backed by GET /api/user/challenges/weekly/current:
        { weekStart, weekEnd, challenges[{ definitionId, code, title, description, ruleType,
          currentValue, targetValue, progressPercent, remainingValue, rewardXp, status,
          completed, completedAt, rewardGrantedAt }] }.
        - Rewards are XP-only (auto-granted; no claim button, no badges).
        - ruleType maps each challenge to its icon and direct practice route:
            LEARNING_COMPLETIONS -> /home, VOCAB_REVIEWS -> /review,
            SPEAKING_DAYS -> /speaking, STREAK_GOAL -> /home.
        - No opt-out switch (BE has no disable-challenges preference).
    -->
    <div class="wc-layout">
        <!-- LEFT: Weekly overview + nearest active spotlight -->
        <div class="stack g16">
            <section class="card card--hero card--edge journal-paper pad-x stack g16">
                <div class="between g12">
                    <div class="row g12" style="min-width:0">
                        ${lexi({ mood: 'wow', size: 'sm', label: 'Lexi hào hứng' })}
                        <div class="grow" style="min-width:0">
                            <span class="t-micro muted" style="display:block">Tiến độ tuần này</span>
                            <strong class="t-h3 truncate" style="display:block">1 / 4 thử thách</strong>
                        </div>
                    </div>
                    <div class="row g8 center">
                        ${art({ name: 'badgeLantern', size: 'xs' })}
                        <a class="btn btn--ghost btn--sm" href="31-rewards.html">${icon('gift', 15)} Phần thưởng</a>
                    </div>
                </div>
                <div class="wc-metrics">
                    <div class="rowbox wc-metric">
                        <span class="mono" style="font-size:1.125rem;font-weight:800;color:var(--teal)">1 / 4</span>
                        <span class="t-micro muted">Hoàn thành</span>
                    </div>
                    <div class="rowbox wc-metric">
                        <span class="row g4 mono" style="font-size:1.125rem;font-weight:800;color:var(--attention)">${icon('star', 15)} 120 / 620</span>
                        <span class="t-micro muted">XP tuần này</span>
                    </div>
                </div>
            </section>

            <section class="card card--edge pad-x stack g12">
                <div class="between wrap g8">
                    <span class="chip chip--teal">${icon('flame', 14)} Gần đạt nhất</span>
                    <span class="chip chip--amber mono">${icon('star', 14)} +200 XP</span>
                </div>
                <div class="row g12">
                    <span class="wc-focus-ic" aria-hidden="true">${icon('mic', 22)}</span>
                    <div class="grow" style="min-width:0">
                        <h2 class="t-h3">Luyện Speaking 3 ngày trong tuần</h2>
                        <span class="t-micro muted mono">2 / 3 · 67%</span>
                    </div>
                </div>
                <div>${bar(67)}</div>
                <div class="row g8">
                    <a class="btn btn--primary btn--sm grow" href="24-speaking-list.html">Luyện Speaking ${icon('arrowRight', 15)}</a>
                    <button class="btn btn--ghost btn--sm" type="button" data-wc-open="wc-speaking">Chi tiết</button>
                </div>
            </section>
        </div>

        <!-- RIGHT: Filterable Quest Row list -->
        <div class="stack g12">
            <div class="between wrap g12">
                <h2 class="t-h2">Danh sách thử thách</h2>
                <div class="wc-seg" role="group" aria-label="Lọc trạng thái thử thách" data-wc-filter>
                    <button type="button" aria-pressed="true" data-filter="all">Tất cả</button>
                    <button type="button" aria-pressed="false" data-filter="active">Đang làm</button>
                    <button type="button" aria-pressed="false" data-filter="done">Đã xong</button>
                </div>
            </div>

            <div class="wc-list" id="wc-list">
                ${[
                    {
                        id: 'wc-speaking',
                        rule: 'SPEAKING_DAYS',
                        ic: 'mic',
                        title: 'Luyện Speaking 3 ngày trong tuần',
                        frac: '2 / 3',
                        pct: 67,
                        xp: '+200 XP',
                        state: 'in_progress',
                        href: '24-speaking-list.html',
                    },
                    {
                        id: 'wc-vocab',
                        rule: 'VOCAB_REVIEWS',
                        ic: 'book',
                        title: 'Ôn 50 lượt từ vựng trong tuần',
                        frac: '18 / 50',
                        pct: 36,
                        xp: '+150 XP',
                        state: 'in_progress',
                        href: '15-review.html',
                    },
                    {
                        id: 'wc-streak',
                        rule: 'STREAK_GOAL',
                        ic: 'flame',
                        title: 'Đạt mục tiêu học hằng ngày 5 ngày',
                        frac: '0 / 5',
                        pct: 0,
                        xp: '+150 XP',
                        state: 'not_started',
                        href: '04-home.html',
                    },
                    {
                        id: 'wc-learn',
                        rule: 'LEARNING_COMPLETIONS',
                        ic: 'check',
                        title: 'Hoàn thành bài học 3 ngày khác nhau',
                        frac: '3 / 3',
                        pct: 100,
                        xp: '+120 XP',
                        state: 'rewarded',
                        href: '04-home.html',
                    },
                ].map((c) => {
                    const isDone = c.state === 'rewarded';
                    const isIdle = c.state === 'not_started';
                    return `
                    <article class="card card--edge wc-row ${isDone ? 'wc-row--done' : isIdle ? 'wc-row--idle' : ''}" data-wc-state="${isDone ? 'done' : 'active'}">
                        <button type="button" class="wc-row__main" data-wc-open="${c.id}" aria-haspopup="dialog">
                            <span class="wc-row__ic" aria-hidden="true">${icon(c.ic, 20)}</span>
                            <span class="wc-row__body">
                                <span class="t-h3 truncate" style="color:${isDone ? 'var(--ink-muted)' : 'var(--ink)'}">${c.title}</span>
                                <span class="wc-row__prog">
                                    <span class="wc-row__track"><span class="wc-row__fill" style="width:${c.pct}%"></span></span>
                                    <span class="t-micro mono muted">${c.frac}</span>
                                </span>
                            </span>
                        </button>
                        <div class="wc-row__tail">
                            ${isDone
                                ? `<span class="chip chip--correct mono">${icon('check', 13)} ${c.xp}</span>`
                                : `<span class="chip chip--amber mono">${icon('star', 13)} ${c.xp}</span>
                                   <a class="btn btn--primary btn--sm" href="${c.href}">Làm ${icon('arrowRight', 15)}</a>`}
                        </div>
                    </article>`;
                }).join('')}
            </div>

            <p class="t-micro muted" style="text-align:center;margin-top:4px">
                Thử thách tuần chỉ giúp giữ nhịp học và nhận thêm XP — không ảnh hưởng band hay lộ trình.
            </p>
        </div>
    </div>

    <!-- Challenge Detail Modal — icon-first 2-metric layout (interactive preview on click of any challenge row) -->
    <div id="wc-modal" class="wc-modal-backdrop" hidden>
        <div class="wc-modal stack g16" role="dialog" aria-modal="true" aria-labelledby="wc-m-title">
            <div class="wc-modal__head">
                <span class="wc-modal__hero-ic" id="wc-m-ic" aria-hidden="true">${icon('mic', 26)}</span>
                <div class="grow stack g6" style="min-width:0">
                    <div class="row wrap g6">
                        <span class="chip" id="wc-m-rule" style="height:24px;padding:0 10px;font-size:.75rem">Speaking</span>
                        <span class="chip chip--teal" id="wc-m-status" style="height:24px;padding:0 10px;font-size:.75rem">Đang làm</span>
                    </div>
                    <h2 class="t-h3" id="wc-m-title">Luyện Speaking 3 ngày trong tuần</h2>
                </div>
                <button class="btn btn--ghost btn--sm btn--icon" type="button" data-wc-close aria-label="Đóng">
                    ${icon('cross', 18)}
                </button>
            </div>

            <p class="t-body soft" id="wc-m-desc">Hoàn thành ít nhất 1 lượt luyện Speaking hoặc hội thoại AI trong 3 ngày khác nhau của tuần này.</p>

            <div class="wc-modal__stats">
                <div class="rowbox wc-modal__stat">
                    <span class="t-micro muted">Tiến độ</span>
                    <span class="mono" id="wc-m-frac" style="font-size:1.25rem;font-weight:800;color:var(--teal)">2 / 3</span>
                    <span class="t-micro muted" id="wc-m-remain">Còn 1 nữa · 67%</span>
                </div>
                <div class="rowbox wc-modal__stat">
                    <span class="t-micro muted">Phần thưởng</span>
                    <span class="row g4 mono" id="wc-m-xp" style="font-size:1.25rem;font-weight:800;color:var(--attention)">${icon('star', 16)} +200 XP</span>
                    <span class="t-micro muted" id="wc-m-reward-sub">Tự động cộng</span>
                </div>
            </div>

            <div class="wc-modal__bar" aria-hidden="true">
                <span class="wc-modal__bar-fill" id="wc-m-bar" style="width:67%"></span>
            </div>

            <div class="row g8" id="wc-m-actions">
                <a class="btn btn--primary btn--sm grow" href="24-speaking-list.html">Luyện Speaking ${icon('arrowRight', 15)}</a>
                <button class="btn btn--ghost btn--sm" type="button" data-wc-close>Đóng</button>
            </div>
        </div>
    </div>

    <script>
    (function () {
        var modal = document.getElementById('wc-modal');
        var filterBar = document.querySelector('[data-wc-filter]');
        var rows = document.querySelectorAll('[data-wc-state]');
        if (filterBar) {
            filterBar.addEventListener('click', function (e) {
                var btn = e.target.closest('button[data-filter]');
                if (!btn) return;
                filterBar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
                var mode = btn.dataset.filter;
                rows.forEach(function (r) { r.hidden = mode !== 'all' && r.dataset.wcState !== mode; });
            });
        }
        var ICONS = {
            mic: ${JSON.stringify(icon('mic', 26))},
            book: ${JSON.stringify(icon('book', 26))},
            flame: ${JSON.stringify(icon('flame', 26))},
            check: ${JSON.stringify(icon('check', 26))},
            star: ${JSON.stringify(icon('star', 16))},
            checkSm: ${JSON.stringify(icon('check', 16))},
            arrow: ${JSON.stringify(icon('arrowRight', 15))}
        };
        var ITEMS = {
            'wc-speaking': { title: 'Luyện Speaking 3 ngày trong tuần', ic: 'mic', icMod: '', status: 'Đang làm', statusCls: 'chip chip--teal', rule: 'Speaking', xp: '+200 XP', rewardSub: 'Tự động cộng', desc: 'Hoàn thành ít nhất 1 lượt luyện Speaking hoặc hội thoại AI trong 3 ngày khác nhau của tuần này.', frac: '2 / 3', remain: 'Còn 1 nữa · 67%', pct: 67, cta: 'Luyện Speaking', href: '24-speaking-list.html', done: false },
            'wc-vocab': { title: 'Ôn 50 lượt từ vựng trong tuần', ic: 'book', icMod: '', status: 'Đang làm', statusCls: 'chip chip--teal', rule: 'Ôn từ vựng', xp: '+150 XP', rewardSub: 'Tự động cộng', desc: 'Ôn tập tổng cộng 50 lượt từ trong Sổ tay hoặc phiên ôn tập trong tuần.', frac: '18 / 50', remain: 'Còn 32 nữa · 36%', pct: 36, cta: 'Ôn từ vựng', href: '15-review.html', done: false },
            'wc-streak': { title: 'Đạt mục tiêu học hằng ngày 5 ngày', ic: 'flame', icMod: 'wc-modal__hero-ic--idle', status: 'Chưa bắt đầu', statusCls: 'chip', rule: 'Mục tiêu ngày', xp: '+150 XP', rewardSub: 'Tự động cộng', desc: 'Đạt đủ số phút học mục tiêu mỗi ngày trong 5 ngày của tuần này.', frac: '0 / 5', remain: 'Còn 5 nữa · 0%', pct: 0, cta: 'Học bài hôm nay', href: '04-home.html', done: false },
            'wc-learn': { title: 'Hoàn thành bài học 3 ngày khác nhau', ic: 'check', icMod: 'wc-modal__hero-ic--done', status: 'Đã cộng XP', statusCls: 'chip chip--correct', rule: 'Bài học', xp: '+120 XP', rewardSub: 'Đã cộng 21/10', desc: 'Hoàn thành ít nhất 1 hoạt động học tập mỗi ngày trong 3 ngày khác nhau của tuần.', frac: '3 / 3', remain: 'Hoàn thành 21/10', pct: 100, cta: '', href: '', done: true }
        };
        document.addEventListener('click', function (e) {
            var trigger = e.target.closest('[data-wc-open]');
            if (trigger && modal) {
                var info = ITEMS[trigger.dataset.wcOpen];
                if (!info) return;
                var icEl = document.getElementById('wc-m-ic');
                icEl.innerHTML = ICONS[info.ic];
                icEl.className = 'wc-modal__hero-ic ' + info.icMod;
                document.getElementById('wc-m-title').textContent = info.title;
                var st = document.getElementById('wc-m-status');
                st.textContent = info.status; st.className = info.statusCls;
                document.getElementById('wc-m-rule').textContent = info.rule;
                document.getElementById('wc-m-desc').textContent = info.desc;
                var fracEl = document.getElementById('wc-m-frac');
                fracEl.textContent = info.frac;
                fracEl.style.color = info.done ? 'var(--correct)' : 'var(--teal)';
                document.getElementById('wc-m-remain').textContent = info.remain;
                var xpEl = document.getElementById('wc-m-xp');
                xpEl.innerHTML = (info.done ? ICONS.checkSm : ICONS.star) + ' ' + info.xp;
                xpEl.style.color = info.done ? 'var(--correct)' : 'var(--attention)';
                document.getElementById('wc-m-reward-sub').textContent = info.rewardSub;
                var barEl = document.getElementById('wc-m-bar');
                barEl.style.width = info.pct + '%';
                barEl.className = 'wc-modal__bar-fill' + (info.done ? ' wc-modal__bar-fill--done' : '');
                document.getElementById('wc-m-actions').innerHTML = info.done
                    ? '<a class="btn btn--primary btn--sm grow" href="31-rewards.html">Xem Phần thưởng ' + ICONS.arrow + '</a><button class="btn btn--ghost btn--sm" type="button" data-wc-close>Đóng</button>'
                    : '<a class="btn btn--primary btn--sm grow" href="' + info.href + '">' + info.cta + ' ' + ICONS.arrow + '</a><button class="btn btn--ghost btn--sm" type="button" data-wc-close>Đóng</button>';
                modal.hidden = false;
                return;
            }
            if (modal && !modal.hidden && (e.target === modal || e.target.closest('[data-wc-close]'))) {
                modal.hidden = true;
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modal && !modal.hidden) modal.hidden = true;
        });
    })();
    </script>
</main>`),
},

/* ==================================================================== 31 */
'31-rewards': { file: '31-rewards.html', title: 'Phần thưởng', subtitle: 'Ba tab · phần thưởng, nhiệm vụ và kho vật phẩm', group: 'Tiến độ',
  note: 'Ba tab: Phần thưởng (điểm danh 7 ngày, trục mốc XP ngang có điều hướng 2 bên + căn giữa mục tiêu + popup chi tiết phần thưởng, lịch sử XP gọn) · Nhiệm vụ (lưới 3 cột, lọc trạng thái/loại, thưởng credit + preview vật phẩm, trao tự động) · Vật phẩm (lưới 4 cột, tìm kiếm, lọc loại/trạng thái, sắp xếp, tải thêm nối tiếp, modal nhận/dùng vật phẩm). Tab Đổi thưởng vẫn chưa có API mua/đổi ở backend — xem SCREENS-V2 §31.',
  style: `
    /* Mobile-safe 7-column single-row Check-in strip (never wraps 4+3) */
    .rw-week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
    .rw-day { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; border-radius: var(--r-control); background: var(--surface-alt); border: 2px solid transparent; text-align: center; min-width: 0; }
    .rw-day--today { background: var(--amber-soft); border-color: var(--amber-edge); }
    .rw-day--done { background: var(--correct-soft); border-color: transparent; }
    .rw-day__ic { width: 28px; height: 28px; border-radius: var(--r-chip); display: inline-grid; place-items: center; background: var(--surface); color: var(--ink-muted); }
    .rw-day--done .rw-day__ic { background: var(--correct); color: var(--on-teal); }
    .rw-day--today .rw-day__ic { background: var(--amber); color: var(--on-amber); }
    .rw-day__xp { font-family: var(--font-mono); font-size: .75rem; font-weight: 700; color: var(--ink); line-height: 1; }
    .rw-day--done .rw-day__xp { color: var(--correct); }
    .rw-day--today .rw-day__xp { color: var(--attention); }
    @media (max-width: 639px) {
        .rw-week { gap: 4px; }
        .rw-day { gap: 4px; padding: 8px 2px; border-radius: var(--r-sm); }
        .rw-day__ic { width: 24px; height: 24px; }
        .rw-day__xp { font-size: .75rem; }
    }

    /* Horizontal XP Milestone Track — icon-first, minimal text */
    .rw-ms-stage { position: relative; display: flex; align-items: center; gap: 10px; }
    .rw-ms-nav { flex-shrink: 0; min-width: 44px; min-height: 44px; border-radius: var(--r-control); border: 2px solid var(--border-strong); background: var(--surface); color: var(--ink); display: inline-grid; place-items: center; cursor: pointer; box-shadow: 0 var(--edge) 0 0 var(--border); transition: transform var(--m-press) var(--ease-out), box-shadow var(--m-press) var(--ease-out); }
    .rw-ms-nav:active { transform: translateY(var(--edge)); box-shadow: none; }
    .rw-ms-nav:hover { background: var(--surface-alt); }
    @media (max-width: 639px) { .rw-ms-nav { display: none; } }

    .rw-ms-viewport { flex: 1 1 auto; min-width: 0; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 4px 4px 10px; }
    .rw-ms-viewport::-webkit-scrollbar { display: none; }
    .rw-ms-track { display: flex; align-items: stretch; gap: 0; min-width: max-content; padding-inline: 24px; }
    @media (max-width: 639px) { .rw-ms-track { padding-inline: 12px; } }

    .rw-ms-slot { display: flex; flex-direction: column; align-items: center; width: 172px; flex-shrink: 0; scroll-snap-align: center; position: relative; padding-inline: 8px; }
    .rw-ms-slot--focus { width: 196px; }

    /* Connector rail across the top of nodes */
    .rw-ms-rail { width: 100%; display: flex; align-items: center; justify-content: center; position: relative; margin-bottom: 10px; height: 28px; }
    .rw-ms-rail::before, .rw-ms-rail::after { content: ''; position: absolute; top: 50%; height: 4px; width: 50%; transform: translateY(-50%); background: var(--border); z-index: 0; }
    .rw-ms-rail::before { left: -8px; width: calc(50% + 8px); }
    .rw-ms-rail::after { right: -8px; width: calc(50% + 8px); }
    .rw-ms-slot:first-child .rw-ms-rail::before { display: none; }
    .rw-ms-slot:last-child .rw-ms-rail::after { display: none; }
    .rw-ms-slot--done .rw-ms-rail::before, .rw-ms-slot--done .rw-ms-rail::after { background: var(--teal); }
    .rw-ms-slot--claimable .rw-ms-rail::before { background: var(--teal); }
    .rw-ms-slot--claimable .rw-ms-rail::after { background: var(--amber); }
    .rw-ms-slot--active .rw-ms-rail::before { background: var(--teal); }

    /* Icon-only status dot on the rail */
    .rw-ms-dot { position: relative; z-index: 1; width: 28px; height: 28px; display: inline-grid; place-items: center; border-radius: var(--r-chip); border: 2px solid var(--border-strong); background: var(--surface); color: var(--ink-muted); }
    .rw-ms-slot--done .rw-ms-dot { background: var(--surface-alt); border-color: var(--teal); color: var(--teal); }
    .rw-ms-slot--claimable .rw-ms-dot { background: var(--amber); border-color: var(--amber-edge); color: var(--on-amber); }
    .rw-ms-slot--active .rw-ms-dot { background: var(--teal); border-color: var(--teal-strong); color: var(--on-teal); }

    /* Compact icon-first node button (never nested .card) */
    .rw-ms-node { width: 100%; flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px 12px 14px; border-radius: var(--r-card); border: 2px solid var(--border-strong); background: var(--surface); box-shadow: 0 var(--edge) 0 0 var(--border); text-align: center; cursor: pointer; transition: transform var(--m-press) var(--ease-out), box-shadow var(--m-press) var(--ease-out), border-color var(--m-fast) var(--ease-out); }
    .rw-ms-node:hover { border-color: var(--teal); }
    .rw-ms-node:active { transform: translateY(var(--edge)); box-shadow: none; }

    /* Claimed = calm grey surface with full contrast */
    .rw-ms-node--claimed { background: var(--surface-alt); border-color: var(--border); box-shadow: 0 2px 0 0 var(--border); }
    .rw-ms-node--claimed .rw-ms-icon { background: var(--surface); color: var(--ink-muted); opacity: .72; }
    /* Claimable = amber emphasis (dark ink on amber-soft) */
    .rw-ms-node--claimable { background: var(--amber-soft); border-color: var(--amber-edge); box-shadow: 0 var(--edge) 0 0 var(--amber-edge); }
    .rw-ms-node--claimable .rw-ms-icon { background: var(--surface); color: var(--attention); }
    /* Current in-progress target = teal emphasis */
    .rw-ms-node--active { border-color: var(--teal); box-shadow: 0 var(--edge) 0 0 var(--teal-strong); }

    /* Icon cluster representing the milestone rewards */
    .rw-ms-icons { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 52px; }
    .rw-ms-icon { width: 44px; height: 44px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
    .rw-ms-icon--solo { width: 52px; height: 52px; border-radius: var(--r-card); }
    .rw-ms-more { height: 28px; padding: 0 8px; border-radius: var(--r-chip); background: var(--surface); border: 2px solid var(--border); font-family: var(--font-mono); font-size: .75rem; font-weight: 700; color: var(--ink-soft); display: inline-flex; align-items: center; }

    .rw-ms-xp { font-family: var(--font-mono); font-size: .9375rem; font-weight: 700; color: var(--ink); line-height: 1.2; }
    .rw-ms-node--claimed .rw-ms-xp { color: var(--ink-muted); }

    .rw-ms-prog { width: 100%; display: flex; align-items: center; gap: 6px; }
    .rw-ms-prog__track { flex: 1 1 auto; height: 6px; border-radius: var(--r-chip); background: var(--surface-alt); overflow: hidden; }
    .rw-ms-prog__fill { display: block; height: 100%; border-radius: var(--r-chip); background: var(--teal); }
    .rw-ms-badge { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 10px; border-radius: var(--r-chip); font-size: .75rem; font-weight: 800; }
    .rw-ms-badge--amber { background: var(--amber); color: var(--on-amber); }
    .rw-ms-badge--muted { color: var(--ink-muted); padding: 0; }

    /* Detail popup overlay (no backdrop-filter, Level-3 opaque surface) */
    .rw-modal-backdrop { position: fixed; inset: 0; z-index: 60; background: rgb(12 22 27 / .45); display: flex; align-items: center; justify-content: center; padding: 16px; }
    .rw-modal { width: 100%; max-width: 460px; border-radius: var(--r-card); border: 2px solid var(--border-strong); background: var(--surface); padding: 24px; box-shadow: 0 6px 0 -2px var(--border), 0 16px 32px -18px rgb(20 35 43 / .38); }

    /* Compact filter primitives: segmented status + 1-row horizontal pill rail + 50/50 mobile selects */
    .rw-seg-mini { display: inline-flex; gap: 4px; padding: 4px; border-radius: var(--r-control); background: var(--surface-alt); }
    .rw-seg-mini button { min-height: 36px; padding: 0 12px; border: 0; border-radius: var(--r-sm); background: transparent; color: var(--ink-muted); font-size: .875rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .rw-seg-mini button[aria-pressed="true"] { background: var(--surface); color: var(--ink); box-shadow: 0 2px 0 0 var(--border); }
    @media (max-width: 639px) {
        .rw-seg-mini { display: flex; width: 100%; }
        .rw-seg-mini button { flex: 1 1 0; }
    }

    .rw-pill-rail { display: flex; flex-wrap: nowrap; align-items: center; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
    .rw-pill-rail::-webkit-scrollbar { display: none; }
    .rw-pill-rail .pill { flex-shrink: 0; white-space: nowrap; }

    .rw-inv-controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .rw-inv-selects { display: flex; gap: 8px; flex-shrink: 0; }
    @media (max-width: 639px) {
        .rw-inv-selects { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; }
        .rw-inv-selects .rw-select { width: 100%; justify-content: space-between; }
    }

    .rw-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .rw-search { flex: 1 1 220px; min-width: 0; position: relative; }
    .rw-search input { width: 100%; min-height: 44px; padding: 0 14px 0 38px; border-radius: var(--r-control); border: 2px solid var(--border-strong); background: var(--surface); font-size: .9375rem; }
    .rw-search__ic { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-muted); pointer-events: none; }
    .rw-select { min-height: 44px; padding: 0 14px; border-radius: var(--r-control); border: 2px solid var(--border-strong); background: var(--surface); font-size: .875rem; font-weight: 700; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; white-space: nowrap; }
    .rw-art { width: 72px; height: 72px; border-radius: var(--r-card); background: var(--surface-alt); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
    .rw-art--sm { width: 42px; height: 42px; border-radius: var(--r-sm); }
    .rw-reward-slot { position: relative; display: inline-grid; place-items: center; width: 44px; height: 44px; border-radius: var(--r-sm); background: var(--surface); color: var(--teal); border: 2px solid var(--border); flex-shrink: 0; }
    .rw-reward-qty { position: absolute; right: -6px; bottom: -6px; height: 20px; padding: 0 6px; border-radius: var(--r-chip); background: var(--teal); color: var(--on-teal); font-family: var(--font-mono); font-size: .6875rem; font-weight: 800; display: inline-flex; align-items: center; }
    .rw-inv-hit { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 4px 0 0; border: 0; background: transparent; cursor: pointer; text-align: center; }
    .rw-inv-hit:hover .rw-art { filter: brightness(.97); }
    .rw-ms-head-btn { width: 100%; display: flex; align-items: flex-start; gap: 10px; border: 0; background: transparent; padding: 0; text-align: left; cursor: pointer; }

    /* Tab 2 · Quest Row layout (horizontal scan: icon -> goal/progress -> rewards -> action) */
    .rw-quest-list { display: flex; flex-direction: column; gap: 10px; }
    .rw-quest { display: flex; align-items: center; gap: 16px; padding: 14px 18px; transition: border-color var(--m-fast) var(--ease-out); }
    .rw-quest:hover { border-color: var(--teal); }
    .rw-quest--done { background: var(--surface-alt); box-shadow: 0 2px 0 0 var(--border); }
    .rw-quest--done:hover { border-color: var(--border-strong); }
    .rw-quest__main { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 14px; border: 0; background: transparent; padding: 0; text-align: left; cursor: pointer; }
    .rw-quest__icon { width: 48px; height: 48px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
    .rw-quest--done .rw-quest__icon { background: var(--correct-soft); color: var(--correct); }
    .rw-quest__body { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .rw-quest__prog { display: flex; align-items: center; gap: 8px; max-width: 280px; }
    .rw-quest__track { flex: 1 1 auto; height: 6px; border-radius: var(--r-chip); background: var(--surface-alt); overflow: hidden; }
    .rw-quest--done .rw-quest__track { background: var(--surface); }
    .rw-quest__fill { display: block; height: 100%; border-radius: var(--r-chip); background: var(--amber); }
    .rw-quest--done .rw-quest__fill { background: var(--teal); }
    .rw-quest__tail { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
    .rw-quest__rewards { display: flex; align-items: center; gap: 8px; }
    .rw-quest--done .rw-reward-slot { opacity: .72; }
    @media (max-width: 767px) {
        .rw-quest { flex-direction: column; align-items: stretch; gap: 12px; padding: 14px; }
        .rw-quest__prog { max-width: none; }
        .rw-quest__tail { justify-content: space-between; width: 100%; }
    }
  `,
  body: wrap('progress', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Phần thưởng</h1>
    <p class="t-micro muted">Điểm danh, mốc XP, nhiệm vụ và vật phẩm của bạn</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main" data-tabs="rw">
    <!-- Summary strip above tabs: totals come from GET /xp/history and CreditProvider (GET /credits/balance). -->
    <section class="card card--hero card--edge journal-paper pad-l row wrap g16 center" style="margin-bottom:16px">
        ${lexi({ mood: 'wow', size: 'md', label: 'Lexi hào hứng' })}
        <div class="grow" style="min-width:180px">
            <span class="t-micro muted">Tổng XP</span>
            <div class="row wrap baseline g12">
                <span class="t-display t-mono" style="color:var(--attention)">2,480</span>
                <span class="chip chip--amber">Tuần này +180 XP</span>
            </div>
        </div>
        <span class="art-badge art-badge--amber hide-lg">${art({ name: 'badgeLantern', size: 'md' })}</span>
        <div class="row wrap g8">
            <a class="btn btn--ghost btn--sm" href="32-credits.html">${icon('coin', 16)} 240 credit</a>
            <a class="btn btn--ghost btn--sm" href="28-leaderboard.html">${icon('trophy', 16)} Bảng xếp hạng</a>
        </div>
    </section>

    <div class="segmented" role="tablist" aria-label="Mục" style="margin-bottom:20px">
        <button role="tab" id="rw-rewards-tab" aria-controls="rw-rewards" aria-selected="true" data-tab="rw-rewards">Phần thưởng</button>
        <button role="tab" id="rw-mission-tab" aria-controls="rw-mission" aria-selected="false" data-tab="rw-mission">Nhiệm vụ</button>
        <button role="tab" id="rw-inv-tab" aria-controls="rw-inv" aria-selected="false" data-tab="rw-inv">Vật phẩm</button>
    </div>

    <!--
        TAB 1 · PHẦN THƯỞNG (rw-rewards)
        Three real API sources, zero invented fields:
          1. GET /user/check-in/status + POST /user/check-in/today
          2. GET /user/xp-milestones + POST /user/xp-milestones/{code}/claim
             HORIZONTAL MILESTONE TRACK (decided with product owner):
               - Nodes laid out horizontally in ascending requiredTotalXp order with left/right
                 scroll buttons (desktop) and swipe snap-center (mobile).
               - Center focus priority: first CLAIMABLE (eligible && !claimed) node; otherwise
                 the nearest IN-PROGRESS (!eligible && !claimed) node; otherwise the last node.
               - Claimed nodes render in calm grey (--surface-alt + check glyph + "Đã nhận").
               - In-progress target node carries a compact progress bar (currentXp / requiredTotalXp).
               - Each node is icon-first and minimal-text: 1 large icon (52px) or 2 icons (44px)
                 plus a "+N" pill when more items exist, the XP threshold, and one compact
                 state/progress cue (full names and descriptions live in the detail popup).
               - Clicking ANY node opens the Milestone Detail popup showing full XP progress,
                 complete reward list with descriptions, and the single valid CTA ("Nhận phần thưởng"
                 for claimable -> transitions in-place to "Trang bị ngay" / "Xem kho vật phẩm";
                 "Xem trong kho" for claimed; calm close for in-progress / locked).
          3. GET /xp/history?page=0&size=8 (XpHistoryEntry: id, source, description, xp, earnedAt)
    -->
    <div id="rw-rewards" data-panel="rw-rewards" role="tabpanel" aria-labelledby="rw-rewards-tab" class="stack g24">
        <section class="card card--edge pad-l stack g16">
            <div class="between wrap g12">
                <div class="row wrap g8 center">
                    ${art({ name: 'badgeLantern', size: 'xs' })}
                    <h2 class="t-h2">Điểm danh</h2>
                    <span class="chip chip--amber">3 ngày</span>
                </div>
                <button class="btn btn--reward btn--sm" type="button">${icon('sparkle', 15)} Điểm danh +20 XP</button>
            </div>
            <div class="rw-week" role="list" aria-label="Điểm danh 7 ngày trong tuần">
                ${[
                    ['T2', '+10', 'done', 'Thứ 2 · Đã nhận +10 XP'],
                    ['T3', '+15', 'done', 'Thứ 3 · Đã nhận +15 XP'],
                    ['T4', '+15', 'done', 'Thứ 4 · Đã nhận +15 XP'],
                    ['T5', '+20', 'today', 'Hôm nay · Nhận +20 XP'],
                    ['T6', '+20', 'pending', 'Thứ 6 · Sắp tới +20 XP'],
                    ['T7', '+25', 'pending', 'Thứ 7 · Sắp tới +25 XP'],
                    ['CN', '+30', 'pending', 'Chủ nhật · Sắp tới +30 XP'],
                ].map(([d, xp, st, aria]) => `
                    <div role="listitem" aria-label="${aria}" class="rw-day ${st === 'today' ? 'rw-day--today' : st === 'done' ? 'rw-day--done' : ''}">
                        <span class="t-micro muted">${d}</span>
                        <span class="rw-day__ic" aria-hidden="true">
                            ${icon(st === 'done' ? 'check' : st === 'today' ? 'sparkle' : 'clock', 14)}
                        </span>
                        <span class="rw-day__xp">${xp}</span>
                    </div>`).join('')}
            </div>
        </section>

        <section class="card card--edge pad-l stack g16">
            <div class="between wrap g12">
                <div class="row wrap g8">
                    <h2 class="t-h2">Mốc thưởng XP</h2>
                    <span class="chip">2 / 5</span>
                </div>
                <button class="btn btn--ghost btn--sm" type="button" id="rw-ms-center-btn">${icon('target', 15)} Về mục tiêu</button>
            </div>

            <div class="rw-ms-stage">
                <button class="rw-ms-nav" type="button" id="rw-ms-prev" aria-label="Xem mốc XP trước">
                    ${icon('arrowLeft', 18)}
                </button>

                <div class="rw-ms-viewport" id="rw-ms-viewport" tabindex="0" aria-label="Danh sách mốc thưởng XP theo chiều ngang">
                    <ol class="rw-ms-track">
                        ${[
                            {
                                id: 'ms-500',
                                xp: '500 XP',
                                state: 'claimed',
                                iconName: 'check',
                                focus: false,
                                pct: 100,
                                aria: 'Mốc 500 XP · Đã nhận · 1 phần thưởng',
                                icons: ['star'],
                                extraCount: 0,
                            },
                            {
                                id: 'ms-1000',
                                xp: '1,000 XP',
                                state: 'claimed',
                                iconName: 'check',
                                focus: false,
                                pct: 100,
                                aria: 'Mốc 1,000 XP · Đã nhận · 1 phần thưởng',
                                icons: ['shield'],
                                extraCount: 0,
                            },
                            {
                                id: 'ms-2000',
                                xp: '2,000 XP',
                                state: 'claimable',
                                iconName: 'sparkle',
                                focus: true,
                                pct: 100,
                                aria: 'Mốc 2,000 XP · Có thể nhận · 3 phần thưởng',
                                icons: ['sparkle', 'star'],
                                extraCount: 1,
                            },
                            {
                                id: 'ms-5000',
                                xp: '5,000 XP',
                                state: 'active',
                                iconName: 'target',
                                focus: false,
                                pct: 50,
                                aria: 'Mốc 5,000 XP · Đang thực hiện 50% · 2 phần thưởng',
                                icons: ['shield', 'sparkle'],
                                extraCount: 0,
                            },
                            {
                                id: 'ms-10000',
                                xp: '10,000 XP',
                                state: 'locked',
                                iconName: 'lock',
                                focus: false,
                                pct: 25,
                                aria: 'Mốc 10,000 XP · Đang khóa · 1 phần thưởng',
                                icons: ['trophy'],
                                extraCount: 0,
                            },
                        ].map((m) => `
                            <li class="rw-ms-slot ${m.state === 'claimed' ? 'rw-ms-slot--done' : m.state === 'claimable' ? 'rw-ms-slot--claimable' : m.state === 'active' ? 'rw-ms-slot--active' : ''} ${m.focus ? 'rw-ms-slot--focus' : ''}" ${m.focus ? 'data-ms-focus="true"' : ''}>
                                <div class="rw-ms-rail">
                                    <span class="rw-ms-dot" aria-hidden="true">${icon(m.iconName, 14)}</span>
                                </div>
                                <button
                                    type="button"
                                    class="rw-ms-node ${m.state === 'claimed' ? 'rw-ms-node--claimed' : m.state === 'claimable' ? 'rw-ms-node--claimable' : m.state === 'active' ? 'rw-ms-node--active' : ''}"
                                    data-ms-open="${m.id}"
                                    aria-haspopup="dialog"
                                    aria-label="${m.aria}"
                                >
                                    <div class="rw-ms-icons">
                                        ${m.id === 'ms-2000'
                                            ? `<span class="art-badge art-badge--sm art-badge--amber">${art({ name: 'stampPassport', size: 'xs' })}</span><span class="art-badge art-badge--sm art-badge--teal">${art({ name: 'badgeLantern', size: 'xs' })}</span>`
                                            : m.id === 'ms-5000'
                                                ? `<span class="art-badge art-badge--sm art-badge--teal">${art({ name: 'stampPassport', size: 'xs' })}</span>`
                                                : m.id === 'ms-10000'
                                                    ? `${lexi({ mood: 'rankGraduated', size: 'sm' })}`
                                                    : m.icons.map((ic) => `<span class="rw-ms-icon ${m.icons.length === 1 && m.extraCount === 0 ? 'rw-ms-icon--solo' : ''}">${icon(ic, m.icons.length === 1 && m.extraCount === 0 ? 24 : 20)}</span>`).join('')}
                                        ${m.extraCount > 0 ? `<span class="rw-ms-more">+${m.extraCount}</span>` : ''}
                                    </div>

                                    <span class="rw-ms-xp">${m.xp}</span>

                                    ${m.state === 'claimable'
                                        ? `<span class="rw-ms-badge rw-ms-badge--amber">${icon('sparkle', 12)} Nhận</span>`
                                        : m.state === 'active'
                                            ? `<div class="rw-ms-prog"><span class="rw-ms-prog__track"><span class="rw-ms-prog__fill" style="width:${m.pct}%"></span></span><span class="t-micro t-mono muted">${m.pct}%</span></div>`
                                            : m.state === 'claimed'
                                                ? `<span class="rw-ms-badge rw-ms-badge--muted">${icon('check', 13)} Đã nhận</span>`
                                                : `<span class="rw-ms-badge rw-ms-badge--muted">${icon('lock', 13)}</span>`}
                                </button>
                            </li>`).join('')}
                    </ol>
                </div>

                <button class="rw-ms-nav" type="button" id="rw-ms-next" aria-label="Xem mốc XP tiếp theo">
                    ${icon('arrowRight', 18)}
                </button>
            </div>
        </section>

        <section class="card card--edge pad-l stack g12">
            <div class="between wrap g8">
                <h2 class="t-h2">Lịch sử XP gần đây</h2>
                <button class="btn btn--ghost btn--sm" type="button">Xem thêm</button>
            </div>
            <ul class="stack g8">
                ${[
                    ['Hoàn thành bài IELTS Reading', '22/10/2026', '+40 XP'],
                    ['Điểm danh hằng ngày', '21/10/2026', '+15 XP'],
                    ['Ôn tập 20 từ vựng', '20/10/2026', '+25 XP'],
                ].map(([desc, date, delta]) => `
                    <li class="rowbox rowbox--between">
                        <div class="grow" style="min-width:0">
                            <span class="t-label" style="display:block">${desc}</span>
                            <span class="t-micro muted">${date}</span>
                        </div>
                        <span class="t-mono" style="color:var(--attention)">${delta}</span>
                    </li>`).join('')}
            </ul>
        </section>

        <p class="t-micro muted row g8" style="justify-content:center">
            ${icon('lock', 15)} XP và phần thưởng chỉ đến từ việc học thật, không thể mua.
        </p>
    </div>

    <!--
        MILESTONE DETAIL POPUP (previewed interactively when clicking any node above).
        Shows XP threshold, status chip, full XP progress bar, complete rewardItems list with
        descriptions, and the state-appropriate action ("Nhận phần thưởng" / "Xem trong kho" / "Đóng").
    -->
    <div id="rw-ms-modal" class="rw-modal-backdrop" hidden>
        <div class="rw-modal stack g16" role="dialog" aria-modal="true" aria-labelledby="rw-ms-modal-title">
            <div class="between g12">
                <div class="row wrap g8">
                    <h2 class="t-h2" id="rw-ms-modal-title">Mốc 2,000 XP</h2>
                    <span class="chip chip--amber" id="rw-ms-modal-badge">Có thể nhận</span>
                </div>
                <button class="btn btn--ghost btn--sm btn--icon" type="button" data-dismiss="rw-ms-modal" aria-label="Đóng">
                    ${icon('cross', 18)}
                </button>
            </div>

            <div class="stack g4">
                <div class="between t-micro muted">
                    <span id="rw-ms-modal-progress-text">2,480 / 2,000 XP</span>
                    <span class="t-mono" id="rw-ms-modal-pct">100%</span>
                </div>
                <div class="bar bar--amber"><span id="rw-ms-modal-bar" style="width:100%"></span></div>
                <p class="t-micro muted" id="rw-ms-modal-note">Đủ điều kiện nhận phần thưởng mốc này</p>
            </div>

            <div class="stack g8">
                <h3 class="t-h3">Phần thưởng trong mốc</h3>
                <ul class="stack g8" id="rw-ms-modal-items">
                    <li class="rowbox rowbox--center">
                        <span class="rw-art rw-art--sm">${icon('sparkle', 20)}</span>
                        <div class="grow" style="min-width:0">
                            <span class="t-label" style="display:block">Danh hiệu: Kiên trì</span>
                            <span class="t-micro muted" style="display:block">Danh hiệu · Hiếm</span>
                            <span class="t-micro soft">Hiển thị cạnh tên của bạn trên trang cá nhân và bảng xếp hạng.</span>
                        </div>
                    </li>
                    <li class="rowbox rowbox--center">
                        <span class="rw-art rw-art--sm">${icon('star', 20)}</span>
                        <div class="grow" style="min-width:0">
                            <span class="t-label" style="display:block">Huy hiệu: Bền bỉ</span>
                            <span class="t-micro muted" style="display:block">Huy hiệu · Hiếm</span>
                            <span class="t-micro soft">Dấu ấn hoàn thành chặng 2,000 XP học thật.</span>
                        </div>
                    </li>
                    <li class="rowbox rowbox--center">
                        <span class="rw-art rw-art--sm">${icon('gift', 20)}</span>
                        <div class="grow" style="min-width:0">
                            <span class="t-label" style="display:block">Nền hồ sơ: Bình minh</span>
                            <span class="t-micro muted" style="display:block">Nền · Hiếm</span>
                            <span class="t-micro soft">Nền trang trí nhẹ nhàng cho hồ sơ cá nhân.</span>
                        </div>
                    </li>
                </ul>
            </div>

            <div class="row g8" id="rw-ms-modal-actions">
                <button class="btn btn--reward btn--sm grow" type="button" data-dismiss="rw-ms-modal">Nhận phần thưởng</button>
                <button class="btn btn--ghost btn--sm" type="button" data-dismiss="rw-ms-modal">Đóng</button>
            </div>
        </div>
    </div>

    <script>
    (function () {
        var viewport = document.getElementById('rw-ms-viewport');
        var prevBtn = document.getElementById('rw-ms-prev');
        var nextBtn = document.getElementById('rw-ms-next');
        var centerBtn = document.getElementById('rw-ms-center-btn');
        var modal = document.getElementById('rw-ms-modal');
        if (!viewport) return;

        function centerFocus(behavior) {
            var focusEl = viewport.querySelector('[data-ms-focus="true"]');
            if (!focusEl) return;
            var left = focusEl.offsetLeft - (viewport.clientWidth - focusEl.clientWidth) / 2;
            viewport.scrollTo({ left: Math.max(0, left), behavior: behavior || 'auto' });
        }
        window.addEventListener('load', function () { centerFocus('auto'); });
        setTimeout(function () { centerFocus('auto'); }, 60);

        if (prevBtn) prevBtn.addEventListener('click', function () { viewport.scrollBy({ left: -190, behavior: 'smooth' }); });
        if (nextBtn) nextBtn.addEventListener('click', function () { viewport.scrollBy({ left: 190, behavior: 'smooth' }); });
        if (centerBtn) centerBtn.addEventListener('click', function () { centerFocus('smooth'); });

        var DATA = {
            'ms-500': {
                title: 'Mốc 500 XP', badge: 'Đã nhận', badgeClass: 'chip chip--correct', pct: 100,
                progress: '2,480 / 500 XP', note: 'Bạn đã nhận phần thưởng mốc này và có thể trang bị trong kho vật phẩm.',
                cta: 'inventory',
                items: [['Huy hiệu: Khởi đầu', 'Huy hiệu · Thường', 'Mở khóa khi đạt 500 XP tích lũy đầu tiên.']]
            },
            'ms-1000': {
                title: 'Mốc 1,000 XP', badge: 'Đã nhận', badgeClass: 'chip chip--correct', pct: 100,
                progress: '2,480 / 1,000 XP', note: 'Bạn đã nhận phần thưởng mốc này và có thể trang bị trong kho vật phẩm.',
                cta: 'inventory',
                items: [['Khung avatar: Đồng', 'Khung avatar · Thường', 'Khung viền đồng dành cho người học đạt 1,000 XP.']]
            },
            'ms-2000': {
                title: 'Mốc 2,000 XP', badge: 'Có thể nhận', badgeClass: 'chip chip--amber', pct: 100,
                progress: '2,480 / 2,000 XP', note: 'Đủ điều kiện nhận phần thưởng mốc này.',
                cta: 'claim',
                items: [
                    ['Danh hiệu: Kiên trì', 'Danh hiệu · Hiếm', 'Hiển thị cạnh tên của bạn trên trang cá nhân và bảng xếp hạng.'],
                    ['Huy hiệu: Bền bỉ', 'Huy hiệu · Hiếm', 'Dấu ấn hoàn thành chặng 2,000 XP học thật.'],
                    ['Nền hồ sơ: Bình minh', 'Nền · Hiếm', 'Nền trang trí nhẹ nhàng cho hồ sơ cá nhân.']
                ]
            },
            'ms-5000': {
                title: 'Mốc 5,000 XP', badge: 'Đang thực hiện', badgeClass: 'chip chip--teal', pct: 50,
                progress: '2,480 / 5,000 XP', note: 'Còn 2,520 XP nữa để mở mốc này. Hoàn thành bài học hoặc điểm danh để tích thêm XP.',
                cta: 'close',
                items: [
                    ['Khung avatar: Bạc', 'Khung avatar · Sử thi', 'Khung viền ánh bạc dành cho mốc 5,000 XP.'],
                    ['Danh hiệu: Vững nhịp', 'Danh hiệu · Hiếm', 'Danh hiệu cho người giữ nhịp luyện tập đều đặn.']
                ]
            },
            'ms-10000': {
                title: 'Mốc 10,000 XP', badge: 'Đang khóa', badgeClass: 'chip', pct: 25,
                progress: '2,480 / 10,000 XP', note: 'Còn 7,520 XP nữa để mở mốc này.',
                cta: 'close',
                items: [['Khung avatar: Vàng', 'Khung avatar · Huyền thoại', 'Khung viền vàng cho chặng 10,000 XP.']]
            }
        };

        document.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-ms-open]');
            if (btn && modal) {
                var info = DATA[btn.dataset.msOpen];
                if (!info) return;
                document.getElementById('rw-ms-modal-title').textContent = info.title;
                var badgeEl = document.getElementById('rw-ms-modal-badge');
                badgeEl.textContent = info.badge;
                badgeEl.className = info.badgeClass;
                document.getElementById('rw-ms-modal-progress-text').textContent = info.progress;
                document.getElementById('rw-ms-modal-pct').textContent = info.pct + '%';
                document.getElementById('rw-ms-modal-bar').style.width = info.pct + '%';
                document.getElementById('rw-ms-modal-note').textContent = info.note;

                var list = document.getElementById('rw-ms-modal-items');
                list.innerHTML = info.items.map(function (it) {
                    return '<li class="rowbox rowbox--center"><div class="grow" style="min-width:0">' +
                        '<span class="t-label" style="display:block">' + it[0] + '</span>' +
                        '<span class="t-micro muted" style="display:block">' + it[1] + '</span>' +
                        '<span class="t-micro soft">' + it[2] + '</span></div></li>';
                }).join('');

                var actions = document.getElementById('rw-ms-modal-actions');
                if (info.cta === 'claim') {
                    actions.innerHTML = '<button class="btn btn--reward btn--sm grow" type="button" data-dismiss="rw-ms-modal">Nhận phần thưởng</button>' +
                        '<button class="btn btn--ghost btn--sm" type="button" data-dismiss="rw-ms-modal">Đóng</button>';
                } else if (info.cta === 'inventory') {
                    actions.innerHTML = '<button class="btn btn--primary btn--sm grow" type="button" data-dismiss="rw-ms-modal" data-tab="rw-inv">Xem trong kho</button>' +
                        '<button class="btn btn--ghost btn--sm" type="button" data-dismiss="rw-ms-modal">Đóng</button>';
                } else {
                    actions.innerHTML = '<button class="btn btn--ghost btn--sm btn--block" type="button" data-dismiss="rw-ms-modal">Đóng</button>';
                }
                modal.hidden = false;
                return;
            }
            if (modal && !modal.hidden && e.target === modal) {
                modal.hidden = true;
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modal && !modal.hidden) modal.hidden = true;
        });
    })();
    </script>

    <!--
        TAB 2 · NHIỆM VỤ (rw-mission) — Option A: Horizontal Quest Row layout (approved for mockup review).
        Backed by GET /user/reward-missions?trigger&status.
        Single compact filter bar on top (status + trigger pills).
        Each mission is a horizontal scan row:
          [48px trigger/done icon] -> [title + thin progress bar or band chip] -> [direct reward visuals] -> [compact action button].
        Claimed missions calm down to --surface-alt with a green check icon tile so active quests pop.
        Clicking a row body or reward slot opens the Mission Detail popup with full repeat policy,
        credit expiry days, item descriptions, and claimed date.
    -->
    <div id="rw-mission" data-panel="rw-mission" hidden role="tabpanel" aria-labelledby="rw-mission-tab" class="stack g16">
        <div class="between wrap g12">
            <div class="row wrap g12" style="flex:1 1 auto;min-width:0">
                <h2 class="t-h2">Nhiệm vụ</h2>
                <div class="rw-seg-mini" role="group" aria-label="Lọc trạng thái nhiệm vụ" data-group>
                    <button type="button" aria-pressed="true" data-select>Tất cả</button>
                    <button type="button" aria-pressed="false" data-select>Đang làm</button>
                    <button type="button" aria-pressed="false" data-select>Đã nhận</button>
                </div>
            </div>
            <div class="rw-pill-rail" role="group" aria-label="Lọc loại nhiệm vụ" data-group>
                <button class="pill" type="button" aria-pressed="true" data-select>Mọi loại</button>
                <button class="pill" type="button" aria-pressed="false" data-select>${icon('clock', 15)} Ngày</button>
                <button class="pill" type="button" aria-pressed="false" data-select>${icon('trophy', 15)} Tuần</button>
                <button class="pill" type="button" aria-pressed="false" data-select>${icon('target', 15)} IELTS</button>
            </div>
        </div>

        <div class="rw-quest-list">
            ${[
                {
                    id: 'q-daily',
                    iconName: 'clock',
                    name: 'Hoàn thành kế hoạch học hôm nay',
                    frac: '2/3',
                    pct: 67,
                    cond: '',
                    credit: '+45',
                    itemIc: 'gift',
                    qty: '×1',
                    state: 'locked',
                    href: '04-home.html',
                },
                {
                    id: 'q-ielts',
                    iconName: 'target',
                    name: 'Đạt band mục tiêu IELTS Reading',
                    frac: '',
                    pct: 0,
                    cond: 'Reading ≥ 6.5',
                    credit: '+20',
                    itemIc: 'star',
                    qty: '×1',
                    state: 'locked',
                    href: '16-ielts-list.html',
                },
                {
                    id: 'q-weekly-open',
                    iconName: 'trophy',
                    name: 'Hoàn thành 3 thử thách tuần',
                    frac: '1/3',
                    pct: 33,
                    cond: '',
                    credit: '+30',
                    itemIc: '',
                    qty: '',
                    state: 'locked',
                    href: '30-challenges.html',
                },
                {
                    id: 'q-weekly-done',
                    iconName: 'check',
                    name: 'Hoàn thành thử thách tuần đầu tiên',
                    frac: '1/1',
                    pct: 100,
                    cond: '',
                    credit: '',
                    itemIc: 'coin',
                    qty: '×1',
                    state: 'claimed',
                    href: '',
                },
            ].map((q) => `
                <article class="card card--edge rw-quest ${q.state === 'claimed' ? 'rw-quest--done' : ''}">
                    <button type="button" class="rw-quest__main" data-quest-open="${q.id}" aria-haspopup="dialog">
                        <span class="rw-quest__icon" aria-hidden="true">${icon(q.iconName, 22)}</span>
                        <span class="rw-quest__body">
                            <span class="t-h3 truncate" style="color:${q.state === 'claimed' ? 'var(--ink-muted)' : 'var(--ink)'}">${q.name}</span>
                            ${q.frac
                                ? `<span class="rw-quest__prog"><span class="rw-quest__track"><span class="rw-quest__fill" style="width:${q.pct}%"></span></span><span class="t-micro t-mono muted">${q.frac}</span></span>`
                                : q.cond
                                    ? `<span><span class="chip chip--teal" style="height:24px;padding:0 10px;font-size:.75rem">${icon('target', 13)} ${q.cond}</span></span>`
                                    : ''}
                        </span>
                    </button>

                    <div class="rw-quest__tail">
                        <div class="rw-quest__rewards">
                            ${q.credit ? `<span class="chip chip--amber t-mono">${icon('coin', 14)} ${q.credit}</span>` : ''}
                            ${q.itemIc ? `<button type="button" class="rw-reward-slot" data-quest-open="${q.id}" aria-haspopup="dialog" aria-label="Xem phần thưởng nhiệm vụ ${q.name}">${icon(q.itemIc, 20)}<span class="rw-reward-qty">${q.qty}</span></button>` : ''}
                        </div>

                        ${q.state === 'claimed'
                            ? q.itemIc
                                ? `<button class="btn btn--ghost btn--sm" type="button" data-tab="rw-inv">Xem kho ${icon('arrowRight', 15)}</button>`
                                : `<span class="chip chip--correct">${icon('check', 14)} Đã nhận</span>`
                            : `<a class="btn btn--primary btn--sm" href="${q.href}">Làm ${icon('arrowRight', 15)}</a>`}
                    </div>
                </article>`).join('')}
        </div>

        <p class="t-micro muted" style="text-align:center">Phần thưởng tự động cộng khi hoàn thành.</p>
    </div>

    <!-- Mission detail popup preview (interactive on click of any Quest Row) -->
    <div id="rw-quest-modal" class="rw-modal-backdrop" hidden>
        <div class="rw-modal stack g16" role="dialog" aria-modal="true" aria-labelledby="rw-q-title">
            <div class="between g12">
                <div class="row wrap g8">
                    <h2 class="t-h3" id="rw-q-title">Hoàn thành kế hoạch học hôm nay</h2>
                    <span class="chip" id="rw-q-badge">Đang làm</span>
                </div>
                <button class="btn btn--ghost btn--sm btn--icon" type="button" data-dismiss="rw-quest-modal" aria-label="Đóng">
                    ${icon('cross', 18)}
                </button>
            </div>
            <div class="row wrap g8" id="rw-q-tags">
                <span class="chip chip--teal">Hằng ngày</span>
                <span class="t-micro muted">Mỗi ngày</span>
            </div>
            <p class="t-micro muted" id="rw-q-meta">Tiến độ: 2/3 nhiệm vụ hôm nay (67%)</p>
            <ul class="stack g8" id="rw-q-rewards">
                <li class="rowbox rowbox--center">
                    <span class="rw-art rw-art--sm" style="background:var(--amber-soft);color:var(--attention)">${icon('coin', 18)}</span>
                    <div class="grow"><span class="t-label" style="display:block">+45 credit</span><span class="t-micro muted">HSD 30 ngày</span></div>
                </li>
                <li class="rowbox rowbox--center">
                    <span class="rw-art rw-art--sm">${icon('gift', 18)}</span>
                    <div class="grow"><span class="t-label" style="display:block">Thẻ thưởng ngày ×1</span><span class="t-micro muted">Thẻ thưởng dùng trong kho vật phẩm</span></div>
                </li>
            </ul>
            <p class="t-micro muted" id="rw-q-note">Phần thưởng tự động cộng khi hoàn thành.</p>
            <div class="row g8" id="rw-q-actions">
                <a class="btn btn--primary btn--sm grow" href="04-home.html">Làm ngay</a>
                <button class="btn btn--ghost btn--sm" type="button" data-dismiss="rw-quest-modal">Đóng</button>
            </div>
        </div>
    </div>

    <script>
    (function () {
        var qModal = document.getElementById('rw-quest-modal');
        if (!qModal) return;
        var QUESTS = {
            'q-daily': {
                title: 'Hoàn thành kế hoạch học hôm nay', badge: 'Đang làm', badgeClass: 'chip',
                trigger: 'Hằng ngày', repeat: 'Mỗi ngày', meta: 'Tiến độ: 2/3 nhiệm vụ hôm nay (67%)',
                note: 'Phần thưởng tự động cộng khi hoàn thành.', href: '04-home.html', claimed: false,
                rewards: [['+45 credit', 'HSD 30 ngày'], ['Thẻ thưởng ngày ×1', 'Thẻ thưởng mở trong kho vật phẩm']]
            },
            'q-ielts': {
                title: 'Đạt band mục tiêu IELTS Reading', badge: 'Đang làm', badgeClass: 'chip',
                trigger: 'IELTS', repeat: 'Một lần', meta: 'Điều kiện: Reading · Band ≥ 6.5',
                note: 'Phần thưởng tự động cộng khi hoàn thành.', href: '16-ielts-list.html', claimed: false,
                rewards: [['+20 credit', 'HSD 30 ngày'], ['Huy hiệu Reading ×1', 'Trang bị hiển thị trên hồ sơ cá nhân']]
            },
            'q-weekly-open': {
                title: 'Hoàn thành 3 thử thách tuần', badge: 'Đang làm', badgeClass: 'chip',
                trigger: 'Hằng tuần', repeat: 'Mỗi tuần', meta: 'Tiến độ: 1/3 thử thách tuần (33%)',
                note: 'Phần thưởng tự động cộng khi hoàn thành.', href: '30-challenges.html', claimed: false,
                rewards: [['+30 credit', 'HSD 30 ngày']]
            },
            'q-weekly-done': {
                title: 'Hoàn thành thử thách tuần đầu tiên', badge: 'Đã nhận', badgeClass: 'chip chip--correct',
                trigger: 'Hằng tuần', repeat: 'Mỗi tuần', meta: 'Tiến độ: 1/1 thử thách tuần (100%)',
                note: 'Đã nhận 21/10/2026', href: '', claimed: true,
                rewards: [['Gói 10 credit ×1', 'Sử dụng trong kho vật phẩm để cộng 10 credit vào ví']]
            }
        };
        document.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-quest-open]');
            if (btn) {
                var info = QUESTS[btn.dataset.questOpen];
                if (!info) return;
                document.getElementById('rw-q-title').textContent = info.title;
                var b = document.getElementById('rw-q-badge');
                b.textContent = info.badge;
                b.className = info.badgeClass;
                document.getElementById('rw-q-tags').innerHTML = '<span class="chip chip--teal">' + info.trigger + '</span><span class="t-micro muted">' + info.repeat + '</span>';
                document.getElementById('rw-q-meta').textContent = info.meta;
                document.getElementById('rw-q-note').textContent = info.note;
                document.getElementById('rw-q-rewards').innerHTML = info.rewards.map(function (r) {
                    return '<li class="rowbox rowbox--center"><div class="grow"><span class="t-label" style="display:block">' + r[0] + '</span><span class="t-micro muted">' + r[1] + '</span></div></li>';
                }).join('');
                document.getElementById('rw-q-actions').innerHTML = info.claimed
                    ? '<button class="btn btn--primary btn--sm grow" type="button" data-dismiss="rw-quest-modal" data-tab="rw-inv">Xem trong kho</button><button class="btn btn--ghost btn--sm" type="button" data-dismiss="rw-quest-modal">Đóng</button>'
                    : '<a class="btn btn--primary btn--sm grow" href="' + info.href + '">Làm ngay</a><button class="btn btn--ghost btn--sm" type="button" data-dismiss="rw-quest-modal">Đóng</button>';
                qModal.hidden = false;
                return;
            }
            if (!qModal.hidden && e.target === qModal) qModal.hidden = true;
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !qModal.hidden) qModal.hidden = true;
        });
    })();
    </script>

    <!--
        TAB 3 · VẬT PHẨM (rw-inv) — icon / artwork / action first, minimal text.
        Backed by GET /user/inventory?inventoryItemType&used&name&page&size&sort.
        Tile face shows only: corner status/credit badge, large centered artwork (72px), 1-line
        name, 1-word type label, and 1 action button ("Trang bị" / "Gỡ trang bị" / "Dùng ngay").
        Tapping the artwork/title opens the Item Detail popup with description, rarity, grant date,
        grant source, credit expiry, and redemption instructions (metadata.useEffect).
    -->
    <div id="rw-inv" data-panel="rw-inv" hidden role="tabpanel" aria-labelledby="rw-inv-tab" class="stack g16">
        <div class="between wrap g12">
            <div class="row g8">
                <h2 class="t-h2">Kho vật phẩm</h2>
                <span class="chip t-mono">12</span>
            </div>
        </div>

        <div class="rw-inv-controls">
            <div class="rw-search">
                <span class="rw-search__ic">${icon('search', 16)}</span>
                <label class="sr-only" for="rw-inv-search">Tìm vật phẩm theo tên</label>
                <input id="rw-inv-search" type="search" placeholder="Tìm vật phẩm..." />
            </div>
            <div class="rw-inv-selects">
                <button class="rw-select" type="button" aria-label="Lọc trạng thái sử dụng">
                    <span>Trạng thái: Tất cả</span>${icon('chevronDown', 16)}
                </button>
                <button class="rw-select" type="button" aria-label="Sắp xếp vật phẩm">
                    <span>Mới nhất</span>${icon('chevronDown', 16)}
                </button>
            </div>
        </div>

        <div class="rw-pill-rail" role="group" aria-label="Lọc loại vật phẩm" data-group>
            <button class="pill" type="button" aria-pressed="true" data-select>Tất cả</button>
            <button class="pill" type="button" aria-pressed="false" data-select>Khung avatar</button>
            <button class="pill" type="button" aria-pressed="false" data-select>Danh hiệu</button>
            <button class="pill" type="button" aria-pressed="false" data-select>Huy hiệu</button>
            <button class="pill" type="button" aria-pressed="false" data-select>Thẻ credit</button>
            <button class="pill" type="button" aria-pressed="false" data-select>Thẻ thưởng</button>
            <button class="pill" type="button" aria-pressed="false" data-select>Khác</button>
        </div>

        <div class="grid g-4">
            ${[
                ['Khung avatar: Đồng', 'Khung avatar', 'shield', 'equippable', true, false, ''],
                ['Danh hiệu: Kiên trì', 'Danh hiệu', 'sparkle', 'equippable', false, false, ''],
                ['Gói 10 credit', 'Thẻ credit', 'coin', 'consumable', false, false, '+10'],
                ['Thẻ thưởng 50K', 'Thẻ thưởng', 'gift', 'consumable', false, true, ''],
            ].map(([name, typeLabel, ic, usage, equipped, used, creditBadge]) => `
                <article class="card card--edge pad stack g12" style="align-items:center;text-align:center">
                    <div class="between g8" style="width:100%;min-height:24px">
                        <span class="t-micro muted">${typeLabel}</span>
                        ${equipped
                            ? `<span class="chip chip--teal" style="height:24px;padding:0 8px">${icon('check', 13)}</span>`
                            : creditBadge
                                ? `<span class="chip chip--amber t-mono" style="height:24px;padding:0 8px">${icon('coin', 13)} ${creditBadge}</span>`
                                : used
                                    ? `<span class="chip" style="height:24px;padding:0 8px">${icon('check', 13)}</span>`
                                    : ''}
                    </div>
                    <button type="button" class="rw-inv-hit" aria-haspopup="dialog" aria-label="Xem chi tiết ${name}">
                        <span class="rw-art" style="${used ? 'opacity:.65' : ''}">${icon(ic, 32)}</span>
                        <span class="t-label truncate" style="max-width:100%;color:var(--ink)">${name}</span>
                    </button>
                    <div class="grow"></div>
                    <div style="width:100%">
                        ${usage === 'consumable'
                            ? used
                                ? `<button class="btn btn--ghost btn--sm btn--block" type="button">Hướng dẫn</button>`
                                : `<button class="btn btn--reward btn--sm btn--block" type="button">Dùng ngay</button>`
                            : equipped
                                ? `<button class="btn btn--ghost btn--sm btn--block" type="button">Gỡ trang bị</button>`
                                : `<button class="btn btn--primary btn--sm btn--block" type="button">Trang bị</button>`}
                    </div>
                </article>`).join('')}
        </div>

        <div class="row" style="justify-content:center">
            <button class="btn btn--ghost btn--sm" type="button">Tải thêm (4 / 12)</button>
        </div>

        <!-- Product commitment kept from DESIGN-V2 §9 -->
        <p class="t-micro muted" style="text-align:center">
            v2 không bán streak freeze. Ngày nghỉ được tặng tự động, không mua được.
        </p>
    </div>
</main>`),
},

/* ==================================================================== 32 */
'32-credits': { file: '32-credits.html', title: 'Ví credit', subtitle: 'Số dư · bảng phí · lịch sử', group: 'Tiến độ',
  note: 'Bảng phí công khai kèm mã hành động thật từ BE · nói rõ cái gì miễn phí · chỉ hiển thị dữ liệu BE hỗ trợ', body: wrap('progress', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Ví credit</h1>
    <p class="t-micro muted">Credit dùng cho các hành động AI tốn chi phí thật</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <!-- Balance comes from GET /api/credits/balance ({ availableBalance, reservedBalance, status }).
         Expiry date and top-up CTA are intentionally omitted because BE does not expose expiring lots
         or a purchase flow yet. When reservedBalance > 0 or status === 'FROZEN', real status chips
         appear beside the balance. -->
    <section class="card card--hero pad-x">
        <div class="between wrap g16">
            <div>
                <span class="t-micro muted">Số dư hiện tại</span>
                <div class="row g12 baseline wrap">
                    <span class="t-display" style="font-family:var(--font-mono);color:var(--teal)">240</span>
                    <span class="t-body muted">credit</span>
                    <span class="chip chip--amber">${icon('lock', 14)} Đang tạm giữ 2</span>
                </div>
            </div>
            <div class="row g8">
                <a class="btn btn--primary" href="31-rewards.html">${icon('gift', 16)} Nhận thêm credit</a>
            </div>
        </div>
    </section>

    <div class="cr-cols">
        <section class="card card--edge pad-x">
            <h2 class="t-h3">Bảng phí theo hành động</h2>
            <ul class="stack" style="margin-top:10px">
                ${[
                    ['Làm đề IELTS (Listening + Reading)', 1, 'IELTS_START'],
                    ['Chấm Writing Task 1 &amp; 2', 1, 'WRITING_START'],
                    ['Chấm Writing Practice', 1, 'WRITING_PRACTICE_START'],
                    ['Tạo đề Writing Practice bằng AI', 1, 'WRITING_PRACTICE_GENERATE'],
                    ['Luyện Speaking với AI', 1, 'SPEAKING_START'],
                    ['Hỏi AI Coach (mỗi tin nhắn)', 1, 'AI_CHAT'],
                    ['Tạo bài test từ vựng bằng AI', 2, 'VOCABULARY_TEST_GENERATE'],
                    ['Tạo bài đọc từ vựng bằng AI', 1, 'VOCABULARY_READING_GENERATE'],
                    ['Giải thích từ bằng AI', 1, 'AI_EXPLAIN'],
                ].map(([label, cost, code]) => `
                    <li class="between wrap g8 cr-row">
                        <span class="grow" style="min-width:0">
                            <strong class="t-label" style="display:block">${label}</strong>
                            <span class="t-micro muted mono">${code}</span>
                        </span>
                        <span class="chip chip--teal mono">${icon('coin', 14)} ${cost}</span>
                    </li>`).join('')}
            </ul>
            <div class="verdict" style="margin-top:14px;border-color:var(--correct);background:var(--correct-soft);box-shadow:0 4px 0 0 var(--correct)">
                <span style="color:var(--correct)">${icon('check', 20)}</span>
                <span class="t-micro">Làm đề, sổ tay từ vựng và báo cáo tiến độ <strong>không tốn credit</strong>. Bạn được cấp credit miễn phí đủ cho phần học cốt lõi.</span>
            </div>
        </section>

        <div class="stack g16">
            <section class="card card--edge pad-x">
                <h2 class="t-h3">Lịch sử giao dịch</h2>
                <ul class="stack" style="margin-top:10px">
                    ${[
                        ['−1', 'Chấm Writing Task 1 &amp; 2', '13/10 15:04'],
                        ['+1', 'Hoàn credit tạm giữ', '13/10 15:06'],
                        ['−1', 'Giải thích từ bằng AI', '13/10 14:20'],
                        ['−1', 'Làm đề IELTS (Listening + Reading)', '13/10 13:40'],
                        ['+50', 'Thưởng nhiệm vụ', '06/10 09:12'],
                    ].map(([amt, label, when]) => `
                        <li class="between wrap g8 cr-row">
                            <span class="grow" style="min-width:0">
                                <strong class="t-label" style="display:block">${label}</strong>
                                <span class="t-micro muted">${when}</span>
                            </span>
                            <span class="mono" style="color:${amt.startsWith('+') ? 'var(--correct)' : 'var(--ink-soft)'}">${amt}</span>
                        </li>`).join('')}
                </ul>
                <div class="row" style="justify-content:center;margin-top:12px">
                    <button class="btn btn--ghost btn--sm" type="button">Tải thêm (5 / 18)</button>
                </div>
            </section>
            <section class="card card--flat pad-x">
                <h2 class="t-h3">Credit tạm giữ</h2>
                <p class="t-micro soft" style="margin-top:6px">Khi một hành động AI đang chạy, credit được tạm giữ và hoàn lại nếu hành động thất bại. Bạn không bao giờ mất credit vì lỗi hệ thống.</p>
            </section>
        </div>
    </div>
</main>`),
  style: `
.cr-cols { display: grid; grid-template-columns: 1.15fr .85fr; gap: 16px; margin-top: 16px; align-items: start; }
.cr-row { padding: 10px 0; border-bottom: 2px solid var(--border); }
.cr-row:last-child { border-bottom: 0; padding-bottom: 0; }
@media (max-width: 1023px) { .cr-cols { grid-template-columns: 1fr; } }
` },

/* =============================================================== 33b · menu */
/**
 * The account block, OPEN.
 *
 * A specimen frame rather than a variant of one screen, because this panel is shell furniture: it
 * is reachable from every screen in the product, from the same 44px avatar button, so reviewing it
 * once beside the account screens is reviewing it everywhere. It exists because the top-right of
 * the header had NEVER been drawn — `headerRight` was a `shell()` parameter no screen passed — and
 * the app filled the gap with a letter and a link, with no real avatar, no account menu and no
 * membership, even though `/auth/me` already returns all three.
 *
 * WHAT THE ROWS ARE AND WHERE THEY GO is the content, because the point of the frame is to fix the
 * anatomy: identity (who), membership (what plan, until when), the three account destinations, then
 * sign-out on its own.
 */
'33b-account-menu': { file: '33b-account-menu.html', title: 'Menu tài khoản (đang mở)', subtitle: 'Avatar · hạng · điều hướng tài khoản', group: 'Tài khoản',
  note: 'Disclosure, không phải role=menu: panel chỉ có link nên không hứa điều hướng bằng phím mũi tên', body: wrap('account', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Menu tài khoản</h1>
    <p class="t-micro muted">Mở từ avatar ở góc phải, giống nhau trên mọi màn</p></div>
    ${accountHeader({ open: true, unread: 3, initial: 'M', tier: 'Premium' })}
</header>
<main class="shell__content shell__content--focus" id="main">
    <section class="card card--edge pad-x">
        <h2 class="t-h3">Trong panel có gì</h2>
        <ul class="stack g12" style="margin-top:12px">
            <li><strong class="t-label">Danh tính</strong><p class="t-body muted">Avatar thật (hoặc chữ cái đầu khi tài khoản chưa có ảnh), tên hiển thị, email.</p></li>
            <li><strong class="t-label">Hạng thành viên</strong><p class="t-body muted">Tier và ngày hết hạn. Hạng là thông tin, KHÔNG khoá tính năng nào — cùng nguyên tắc với level.</p></li>
            <li><strong class="t-label">Ba điểm đến</strong><p class="t-body muted">Hồ sơ · Cài đặt · Thông báo, mỗi dòng cao 44px.</p></li>
            <li><strong class="t-label">Đăng xuất</strong><p class="t-body muted">Tách riêng, màu <span class="mono">--wrong</span>, và luôn là hành động cuối cùng.</p></li>
        </ul>
    </section>

    <section class="card card--flat pad-x" style="margin-top:16px">
        <h2 class="t-h3">Vì sao là disclosure, không phải menu</h2>
        <p class="t-body muted" style="margin-top:6px">
            Chuẩn <span class="mono">role="menu"</span> đòi điều hướng bằng phím mũi tên và roving
            focus. Panel này chỉ có link, nên dùng disclosure (<span class="mono">aria-expanded</span>
            + <span class="mono">aria-controls</span> + danh sách link) mới đúng: hứa một hành vi
            bàn phím mà không làm là cùng loại nói dối với việc in một band chưa đo.
        </p>
    </section>
</main>`),
},

/* ==================================================================== 33 */
'33-profile': { file: '33-profile.html', title: 'Trang cá nhân', subtitle: 'Mục tiêu band · trang trí · Lexi', group: 'Tài khoản',
  note: 'Lexi tiến hoá theo level, chỉ hiển thị ở đây và lúc mở khoá · Sửa hồ sơ và Đổi mục tiêu đều dẫn sang Cài đặt · không còn hạng bảng xếp hạng, thẻ chuỗi, Cần tập trung', body: wrap('account', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Trang cá nhân</h1>
    <p class="t-micro muted">Tiến độ, mục tiêu và thành tích của bạn</p></div>
    <a class="btn btn--ghost btn--sm" href="35-settings.html">${icon('settings', 16)} Cài đặt</a>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <section class="card card--hero card--edge journal-paper pad-x prof-head">
        <span class="prof-av">M<span class="prof-av__frame" aria-hidden="true"></span></span>
        <div class="grow">
            <!-- The membership label is a TAG beside the name, not a clause in the email line. It reads the
                 account's tier (Free / Premium / Pro / Special) and gates nothing. -->
            <div class="row g8 wrap"><h2 class="t-h2">Minh Nguyễn</h2><span class="chip chip--outline">Free</span></div>
            <p class="t-micro muted">minh@email.com</p>
            <div class="row g8 wrap" style="margin-top:10px">
                <span class="chip chip--teal">Mục tiêu band 6.5</span>
                <span class="chip chip--amber">${icon('flame', 14)} Chuỗi 12 ngày</span>
                <span class="chip">${icon('star', 14)} 2,480 XP</span>
            </div>
        </div>
        <!-- A LINK TO SETTINGS, not a form. Name and goals are edited in /settings; a second editor here
             would be a second place for the same fields to drift. -->
        <div class="row g8"><a class="btn btn--ghost btn--sm" href="35-settings.html">${icon('pen', 16)} Sửa hồ sơ</a></div>
    </section>

    <div class="grid g-4" style="margin-top:16px">
        ${stat('48', 'Bài đã hoàn thành', 'teal', 'check')}
        ${stat('128', 'Từ trong sổ tay', '', 'book')}
        ${stat('6.0', 'Band ước tính', 'amber', 'chart')}
        ${stat('18', 'Huy hiệu', '', 'trophy')}
    </div>

    <div class="prof-cols">
        <div class="stack g16">
            <section class="card card--edge pad-x">
                <h2 class="t-h3">Mục tiêu học tập</h2>
                <div class="stack g16" style="margin-top:12px">
                    <div class="between"><span class="t-label">Band mục tiêu</span><span class="band">6.5</span></div>
                    <div class="between"><span class="t-label">Ngày thi dự kiến</span><span class="t-body mono">20/12/2026</span></div>
                    <div class="between"><span class="t-label">Thời gian học mỗi ngày</span><span class="t-body mono">20 phút</span></div>
                </div>
                <div class="field" style="margin-top:14px">
                    <span class="field__label">Tiến độ tới mục tiêu</span>
                    ${bar(75)}
                    <span class="field__help">Band hiện tại 6.0 → mục tiêu 6.5 · còn 68 ngày</span>
                </div>
                <a class="btn btn--ghost btn--sm btn--block" style="margin-top:12px" href="35-settings.html">Đổi mục tiêu</a>
            </section>

            <!-- ADDED IN THE 2026-12 PROFILE PASS. The four skill bands the learner already has
                 (bandProgress). A zero from the API means "chưa đo", never band 0.0, so an unmeasured skill
                 draws a dash and the words "Chưa đo" - drawn here on Speaking so the state is designed, not
                 improvised. No bar toward a target: the goals card above owns that. -->
            <section class="card card--edge pad-x">
                <h2 class="t-h3">Band theo kỹ năng</h2>
                <div class="grid g-2" style="margin-top:12px">
                    ${[
                        ['Listening', '6.5', true,  'headphones', 'listening'],
                        ['Reading',   '7.0', true,  'book',       'reading'],
                        ['Writing',   '5.5', true,  'pen',        'writing'],
                        ['Speaking',  '—',   false, 'mic',        'speaking'],
                    ].map(([k, v, ok, ic, tone]) => `
                        <div class="rowbox rowbox--between" style="padding:10px 12px">
                            <span class="row g8">
                                <span class="skill-ic skill-ic--sm skill-ic--${tone}">${icon(ic, 18)}</span>
                                <span class="t-label">${k}</span>
                            </span>
                            ${ok ? `<span class="band">${v}</span>` : `<span class="t-micro muted">${v} Chưa đo</span>`}
                        </div>`).join('')}
                </div>
            </section>

            <section class="card card--edge journal-paper pad-x">
                <div class="between wrap g8">
                    <h2 class="t-h3">Lexi của bạn</h2>
                    <span class="chip chip--teal">Cấp 4 · Band 4.5–6.5</span>
                </div>
                <div class="row g16 wrap" style="margin-top:12px">
                    ${lexi({ mood: 'rankTryhard', size: 'lg', label: 'Lexi cấp độ 4.5 đến 6.5' })}
                    <div class="grow" style="min-width:200px">
                        <p class="t-body soft">Lexi đang cùng bạn giữ nhịp học 12 ngày liên tiếp.</p>
                        <div class="field" style="margin-top:10px">
                            <div class="between"><span class="t-micro muted">Tiến độ tới cấp tiếp theo</span><span class="t-micro mono">62%</span></div>
                            ${bar(62, 'amber')}
                            <span class="field__help">Còn 38 XP nữa để lên cấp (đã có 62)</span>
                            <span class="field__help">Cấp chỉ để đổi diện mạo Lexi. Không có tính năng nào bị khoá sau cấp.</span>
                        </div>
                    </div>
                </div>
                <div class="grid g-4" style="margin-top:14px">
                    ${[
                        ['rankBeginner',  '3.0–4.5', true,  false],
                        ['rankTryhard',   '4.5–6.5', true,  true],
                        ['rankAdvanced',  '6.5–7.5', false, false],
                        ['rankGraduated', '7.5–9.0', false, false],
                    ].map(([mood, lbl, unlocked, cur]) => `
                        <div class="rowbox stack center g4" style="padding:10px 6px;text-align:center;${cur ? 'outline:2px solid var(--teal);background:var(--teal-soft)' : unlocked ? '' : 'opacity:.5'}">
                            ${lexi({ mood, size: 'sm' })}
                            <span class="t-micro mono" style="font-weight:700">${lbl}</span>
                        </div>`).join('')}
                </div>
            </section>
        </div>

        <div class="stack g16">
            <!-- ADDED IN THE 2026-12 PROFILE PASS. ONE vocabulary card. The code used to draw two (a vocabulary
                 card and a notebook card) that repeated the same total three times. The total is already the
                 "Từ trong sổ tay" tile above, so this card carries only what the tile cannot: how the words split
                 and how many are due today. The mastery rate needs a denominator: with 0 words the bar is
                 replaced by the empty line, never drawn at 0%. -->
            <section class="card card--edge pad-x">
                <div class="between"><h2 class="t-h3">Từ vựng</h2><a class="t-micro" href="12-dictionary.html">Sổ tay</a></div>
                <div class="grid g-2" style="margin-top:12px">
                    ${[['Đã thuộc', '24', 'check'], ['Đang học', '71', 'book'], ['Cần ôn hôm nay', '12', 'clock'], ['Yêu thích', '9', 'star']].map(([k, v, ic]) => `
                        <div class="rowbox rowbox--between" style="padding:12px 14px">
                            <span class="row g8 t-micro soft"><span style="color:var(--teal)">${icon(ic, 15)}</span>${k}</span>
                            <strong class="t-label mono">${v}</strong>
                        </div>`).join('')}
                </div>
                <div class="field" style="margin-top:14px">
                    <div class="between"><span class="t-micro muted">Mức thuộc</span><span class="t-micro mono">19%</span></div>
                    ${bar(19)}
                </div>
            </section>

            <section class="card card--edge pad-x">
                <div class="between"><h2 class="t-h3">Trang trí đang dùng</h2><a class="t-micro" href="31-rewards.html">Đổi</a></div>
                <div class="grid g-2" style="margin-top:12px">
                    ${[['Khung avatar', 'Lá', 'shield'], ['Danh hiệu', 'Người bền bỉ', 'sparkle']].map(([k, v, ic]) => `
                        <div class="rowbox" style="text-align:center;flex-direction:column;align-items:center">
                            <span style="color:var(--teal)">${icon(ic, 22)}</span>
                            <p class="t-micro muted" style="margin-top:6px">${k}</p>
                            <strong class="t-label">${v}</strong>
                        </div>`).join('')}
                </div>
            </section>

            <section class="card card--edge pad-x">
                <!-- Badges come from the achievements endpoint; the card shows the four most recent. A new
                     account has none: the card keeps its title and says so in one line instead of drawing empty
                     slots, because an empty slot reads as a locked reward rather than as "nothing yet". -->
                <div class="between wrap g8">
                    <h2 class="t-h3">Huy hiệu gần đây</h2>
                    <span class="passport-stamp" style="padding:4px 10px 4px 6px">${art({ name: 'stampPassport', size: 'xs' })}<strong class="t-micro">18 tem</strong></span>
                </div>
                <div class="row g8 wrap" style="margin-top:12px">
                    <span class="chip chip--amber" style="height:34px;padding:0 12px 0 6px">${art({ name: 'badgeLantern', size: 'xs', className: 'prof-chip-art' })} Chuỗi 7 ngày</span>
                    <span class="chip chip--amber" style="height:34px;padding:0 12px 0 6px">${art({ name: 'stampPassport', size: 'xs', className: 'prof-chip-art' })} 10,000 XP</span>
                    <span class="chip chip--reading">${icon('book', 14)} Reading 7.0</span>
                    <span class="chip chip--vocab">${icon('star', 14)} 100 từ</span>
                </div>
            </section>

            <section class="card card--edge pad-x">
                <h2 class="t-h3">Hoạt động gần đây</h2>
                <ul class="stack g8" style="margin-top:10px">
                    ${[['Hoàn thành Cambridge 19 Test 1', 'Hôm nay'], ['Lưu 4 từ mới', 'Hôm qua'], ['Đạt chuỗi 12 ngày', '2 ngày trước']].map(([t, w]) => `
                        <li class="between" style="padding:8px 0;border-bottom:2px solid var(--border)">
                            <span class="t-micro soft">${t}</span><span class="t-micro muted">${w}</span></li>`).join('')}
                </ul>
            </section>
        </div>
    </div>
</main>`),
  style: `
.prof-head { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; }
.prof-av { position: relative; width: 80px; height: 80px; border-radius: 999px; background: var(--teal); color: var(--on-teal); display: grid; place-items: center; font-size: 2rem; font-weight: 800; flex: 0 0 auto; }
.prof-av__frame { position: absolute; inset: -6px; border-radius: 999px; border: 3px solid var(--amber); }
.prof-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1023px) { .prof-cols { grid-template-columns: 1fr; } }
` },

/* ==================================================================== 34 */
'34-notifications': { file: '34-notifications.html', title: 'Trung tâm thông báo', subtitle: 'Focus 1 cột · 4 pill lọc · cài đặt gọn bên phải', group: 'Tài khoản',
  note: 'Focus 1 cột · thanh filter 1 hàng gồm 4 pill lọc gọn (Tất cả / Chưa đọc / Học tập / Hệ thống) bên trái và nút Cài đặt thông báo dẫn sang /settings bên phải · không bày khối công tắc cài đặt chi tiết trên màn này · icon theo 30 loại BE · Chưa đọc dùng chấm tròn + viền teal, Đã đọc nền dịu · nút thao tác ngang cấp (✓ đọc / xóa) · phân trang Tải thêm',
  body: wrap('account', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Thông báo</h1>
    <p class="t-micro muted">3 chưa đọc</p></div>
    <button class="btn btn--ghost btn--sm" type="button">${icon('check', 16)} Đọc tất cả</button>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main">
    <div class="notif-bar">
        <div class="notif-pills" role="group" aria-label="Lọc thông báo" data-notif-filter>
            <button class="pill" type="button" aria-pressed="true" data-filter="all">Tất cả</button>
            <button class="pill" type="button" aria-pressed="false" data-filter="unread">Chưa đọc (3)</button>
            <button class="pill" type="button" aria-pressed="false" data-filter="learning">Học tập</button>
            <button class="pill" type="button" aria-pressed="false" data-filter="system">Hệ thống</button>
        </div>
        <a class="btn btn--ghost btn--sm notif-settings-btn" href="35-settings.html">${icon('settings', 16)} Cài đặt thông báo</a>
    </div>

    <ul class="stack g8">
        ${[
            ['flame', 'Nhắc giữ nhịp học hôm nay', 'Nghỉ một ngày cũng không sao — v2 tặng 2 ngày nghỉ mỗi tháng, không thể mua thêm.', '5 phút trước', true, 'amber', 'learning'],
            ['pen', 'Bài Writing đã chấm xong', 'Writing Task 2 — Public transport đạt band 6.5.', '1 giờ trước', true, 'teal', 'learning'],
            ['star', 'Nhận thưởng +120 XP', 'Bạn vừa hoàn thành thử thách tuần và được cộng XP tự động.', '3 giờ trước', true, 'amber', 'learning'],
            ['trophy', 'Bạn tăng 12 hạng tuần này', 'Hiện tại bạn đang ở Top 18% bảng xếp hạng tuần.', 'Hôm qua', false, '', 'system'],
            ['coin', 'Cấp +50 credit vào ví', 'Credit miễn phí đã được cộng sẵn cho các hành động AI.', '2 ngày trước', false, '', 'system'],
            ['book', '34 từ đến hạn ôn', 'Ôn hết sẽ mất khoảng 9 phút trong Sổ tay từ vựng.', '3 ngày trước', false, '', 'learning'],
        ].map(([ic, title, body, when, unread, tone, cat]) => `
            <li class="card ${unread ? 'card--edge notif-item--unread' : 'notif-item--read'} notif-item" data-notif-unread="${unread}" data-notif-cat="${cat}">
                <a class="notif-item__main" href="04-home.html">
                    <span class="notif__ic notif__ic--${tone || 'plain'}" aria-hidden="true">${icon(ic, 20)}</span>
                    <span class="grow" style="min-width:0">
                        <span class="row g8">
                            ${unread ? '<span class="notif-dot" aria-hidden="true"></span>' : ''}
                            <strong class="t-label truncate">${title}</strong>
                        </span>
                        <span class="t-micro soft notif-body">${body}</span>
                        <span class="t-micro muted">${when}</span>
                    </span>
                </a>
                <div class="notif-item__actions">
                    ${unread ? `<button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Đánh dấu đã đọc: ${title}">${icon('check', 16)}</button>` : ''}
                    <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Xóa thông báo: ${title}">${icon('cross', 15)}</button>
                </div>
            </li>`).join('')}
    </ul>

    <div class="row" style="justify-content:center;margin-top:14px">
        <button class="btn btn--ghost btn--sm" type="button">Tải thêm (6 / 18)</button>
    </div>

    <script>
    (function () {
        var bar = document.querySelector('[data-notif-filter]');
        if (!bar) return;
        var rows = document.querySelectorAll('[data-notif-cat]');
        bar.addEventListener('click', function (e) {
            var btn = e.target.closest('button[data-filter]');
            if (!btn) return;
            bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
            var mode = btn.dataset.filter;
            rows.forEach(function (r) {
                if (mode === 'all') r.hidden = false;
                else if (mode === 'unread') r.hidden = r.dataset.notifUnread !== 'true';
                else r.hidden = r.dataset.notifCat !== mode;
            });
        });
    })();
    </script>
</main>`),
  style: `
.notif-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.notif-pills { display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 8px; padding-bottom: 2px; min-width: 0; flex: 1 1 auto; scrollbar-width: none; }
.notif-pills::-webkit-scrollbar { display: none; }
.notif-pills .pill { flex-shrink: 0; }
.notif-pills .pill[aria-pressed='true'] { background: var(--teal); border-color: var(--teal); color: var(--on-teal); }
.notif-settings-btn { flex-shrink: 0; }
@media (max-width: 639px) {
    .notif-bar { flex-direction: column; align-items: stretch; gap: 10px; }
    .notif-settings-btn { align-self: flex-end; }
}
.notif-item { display: flex; align-items: center; gap: 10px; padding: 12px 14px; }
.notif-item--unread { border-color: var(--teal); background: var(--surface); }
.notif-item--read { background: var(--surface-alt); border-color: var(--border); box-shadow: 0 2px 0 0 var(--border); }
.notif-item__main { display: flex; align-items: flex-start; gap: 12px; flex: 1 1 0; min-width: 0; color: inherit; }
.notif-item__actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
.notif-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--teal); flex-shrink: 0; }
.notif-body { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 2px; }
.notif__ic { width: 44px; height: 44px; border-radius: var(--r-control); display: grid; place-items: center; background: var(--surface-alt); color: var(--ink-muted); flex: 0 0 auto; }
.notif-item--read .notif__ic { background: var(--surface); }
.notif__ic--teal { background: var(--teal-soft); color: var(--teal); }
.notif__ic--amber { background: var(--amber-soft); color: var(--attention); }
` },

/* ==================================================================== 35 */
'35-settings': { file: '35-settings.html', title: 'Cài đặt', subtitle: 'Hồ sơ · mục tiêu · thông báo · giao diện · bảo mật', group: 'Tài khoản',
  note: '5 tab gọn 100% gắn API và hành vi thật: Hồ sơ (?tab=profile), Mục tiêu học (?tab=learning), Thông báo (?tab=notifications — Tạm dừng + Push/Email + 11 loại chia 3 nhóm mở sẵn), Giao diện & Ngôn ngữ (?tab=appearance — Ngôn ngữ sync BE, Màu, Cỡ chữ CSS thật), Bảo mật (?tab=security — Email, Đổi mật khẩu, Đăng xuất tất cả thiết bị). Bỏ card Dữ liệu, Ngày nghỉ tự động và Tắt theo dõi chuỗi.', body: wrap('account', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Cài đặt</h1>
    <p class="t-micro muted">Hồ sơ · mục tiêu · thông báo · giao diện · bảo mật</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--wide" id="main">
    <div class="set-shell">
        <div class="set-cols">
            <!-- Sidebar tab trên desktop (>=1024px), thanh pill ngang cuộn mượt trên mobile -->
            <div class="set-nav" role="tablist" aria-label="Mục cài đặt" data-tabs="set">
                <button class="set-tab" type="button" role="tab" id="tab-set-profile" aria-controls="panel-set-profile" aria-selected="true" data-tab="set-profile">
                    ${icon('user', 18)}<span>Hồ sơ</span>
                </button>
                <button class="set-tab" type="button" role="tab" id="tab-set-learning" aria-controls="panel-set-learning" aria-selected="false" data-tab="set-learning">
                    ${icon('target', 18)}<span>Mục tiêu học</span>
                </button>
                <button class="set-tab" type="button" role="tab" id="tab-set-notifications" aria-controls="panel-set-notifications" aria-selected="false" data-tab="set-notifications">
                    ${icon('bell', 18)}<span>Thông báo</span>
                </button>
                <button class="set-tab" type="button" role="tab" id="tab-set-appearance" aria-controls="panel-set-appearance" aria-selected="false" data-tab="set-appearance">
                    ${icon('sun', 18)}<span>Giao diện</span>
                </button>
                <button class="set-tab" type="button" role="tab" id="tab-set-security" aria-controls="panel-set-security" aria-selected="false" data-tab="set-security">
                    ${icon('shield', 18)}<span>Bảo mật</span>
                </button>
            </div>

            <div class="set-panels">
                <!-- ================= 1. HỒ SƠ (?tab=profile) ================= -->
                <section class="card card--edge pad-x" role="tabpanel" id="panel-set-profile" aria-labelledby="tab-set-profile" data-panel="set-profile">
                    <div class="set-head">
                        <span class="set-head__ic">${icon('user', 20)}</span>
                        <h2 class="t-h3">Hồ sơ cá nhân</h2>
                    </div>

                    <div class="rowbox set-avatar-row">
                        <span class="set-avatar" aria-hidden="true">M</span>
                        <div class="grow" style="min-width:0">
                            <strong class="t-label" style="display:block">Ảnh đại diện</strong>
                            <span class="t-micro muted">JPG, PNG hoặc WebP · tối đa 5 MB</span>
                        </div>
                        <button class="btn btn--secondary btn--sm" type="button">${icon('pen', 15)} Đổi ảnh</button>
                    </div>

                    <div class="stack g16" style="margin-top:16px">
                        <label class="field">
                            <span class="field__label">Tên hiển thị</span>
                            <input class="input" type="text" value="Minh Anh" maxlength="100" />
                        </label>

                        <label class="field">
                            <span class="between">
                                <span class="field__label">Giới thiệu ngắn</span>
                                <span class="t-micro muted t-mono">38 / 500</span>
                            </span>
                            <textarea class="textarea set-bio" maxlength="500" placeholder="Đôi dòng về mục tiêu học tiếng Anh của bạn…">Ôn IELTS 6.5 để nộp hồ sơ cuối năm.</textarea>
                        </label>
                    </div>

                    <div class="set-foot">
                        <button class="btn btn--primary btn--sm" type="button">${icon('check', 16)} Lưu hồ sơ</button>
                    </div>
                </section>

                <!-- ================= 2. MỤC TIÊU HỌC (?tab=learning) ================= -->
                <section class="card card--edge pad-x" role="tabpanel" id="panel-set-learning" aria-labelledby="tab-set-learning" data-panel="set-learning" hidden>
                    <div class="set-head">
                        <span class="set-head__ic">${icon('target', 20)}</span>
                        <h2 class="t-h3">Mục tiêu học</h2>
                    </div>

                    <div class="stack g16">
                        <div class="stack g8">
                            <span class="t-label">Band IELTS mục tiêu</span>
                            <div class="set-pills" data-group>
                                ${['5.0', '5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5'].map((b) => `
                                    <button class="set-choice" type="button" data-select aria-pressed="${b === '6.5'}">${b}</button>`).join('')}
                            </div>
                        </div>

                        <div class="stack g8">
                            <span class="t-label">Thời gian học mỗi ngày</span>
                            <div class="set-pills" data-group>
                                ${[['10', '10 phút'], ['20', '20 phút'], ['30', '30 phút'], ['45', '45 phút'], ['60', '60 phút']].map(([v, lbl]) => `
                                    <button class="set-choice" type="button" data-select aria-pressed="${v === '30'}">${lbl}</button>`).join('')}
                            </div>
                        </div>

                        <div class="stack g8">
                            <span class="t-label">Kỹ năng ưu tiên</span>
                            <div class="set-pills" data-group>
                                ${[['LISTENING', 'Listening', 'headphones'], ['READING', 'Reading', 'book'], ['WRITING', 'Writing', 'pen'], ['SPEAKING', 'Speaking', 'mic']].map(([v, lbl, ic]) => `
                                    <button class="set-choice" type="button" data-select aria-pressed="${v === 'READING'}">${icon(ic, 15)}<span>${lbl}</span></button>`).join('')}
                            </div>
                        </div>

                        <div class="grid g-2">
                            <label class="field">
                                <span class="field__label">Từ mới mỗi tuần</span>
                                <input class="input t-mono" type="number" min="1" max="10000" value="50" />
                            </label>
                            <label class="field">
                                <span class="field__label">Ngày thi dự kiến</span>
                                <input class="input" type="date" value="2027-03-15" />
                            </label>
                        </div>
                    </div>

                    <div class="set-foot">
                        <button class="btn btn--primary btn--sm" type="button">${icon('check', 16)} Lưu mục tiêu</button>
                    </div>

                    <div class="rowbox between wrap g12" style="margin-top:16px">
                        <span class="row g12">
                            <span class="set-ic-soft">${icon('sparkle', 17)}</span>
                            <span>
                                <strong class="t-label" style="display:block">Khảo sát đầu vào</strong>
                                <span class="t-micro muted">Thiết lập lại nhanh trong 4 bước</span>
                            </span>
                        </span>
                        <a class="btn btn--ghost btn--sm" href="03-onboarding.html">Làm lại ${icon('arrowRight', 15)}</a>
                    </div>
                </section>

                <!-- ================= 3. THÔNG BÁO (?tab=notifications) ================= -->
                <section class="card card--edge pad-x" role="tabpanel" id="panel-set-notifications" aria-labelledby="tab-set-notifications" data-panel="set-notifications" hidden>
                    <div class="set-head">
                        <span class="set-head__ic">${icon('bell', 20)}</span>
                        <h2 class="t-h3">Thông báo</h2>
                    </div>

                    <!-- Tạm dừng tất cả -->
                    <div class="rowbox between g12">
                        <span class="row g12 grow" style="min-width:0">
                            <span class="set-ic-soft set-ic-soft--amber">${icon('pause', 17)}</span>
                            <span style="min-width:0">
                                <strong class="t-label" style="display:block">Tạm dừng tất cả thông báo</strong>
                                <span class="t-micro muted">Tắt toàn bộ, bật lại để khôi phục cấu hình cũ</span>
                            </span>
                        </span>
                        <button class="switch" type="button" role="switch" aria-checked="false" aria-label="Tạm dừng tất cả thông báo" data-toggle><span></span></button>
                    </div>

                    <!-- 2 kênh nhận thật từ BE: allowPush, allowEmail -->
                    <div class="set-group">
                        <span class="set-group__label">Kênh nhận</span>
                        <div class="grid g-2">
                            <div class="rowbox between g12">
                                <span class="row g8"><span class="set-ic-inline">${icon('bell', 16)}</span><strong class="t-label">Thông báo đẩy</strong></span>
                                <button class="switch" type="button" role="switch" aria-checked="true" aria-label="Thông báo đẩy" data-toggle><span></span></button>
                            </div>
                            <div class="rowbox between g12">
                                <span class="row g8"><span class="set-ic-inline">${icon('mail', 16)}</span><strong class="t-label">Email</strong></span>
                                <button class="switch" type="button" role="switch" aria-checked="true" aria-label="Email" data-toggle><span></span></button>
                            </div>
                        </div>
                    </div>

                    <!-- 11 loại thông báo thật của BE, chia 3 nhóm mở sẵn, 2 cột trên desktop -->
                    <div class="set-group">
                        <span class="set-group__label">Học tập &amp; ôn luyện</span>
                        <div class="grid g-2 set-notif-grid">
                            ${[
                                ['Nhắc ôn từ vựng', true],
                                ['Báo khi chấm bài xong', true],
                                ['Nhắc tiến độ học', true],
                                ['Nhắc quay lại học', false],
                            ].map(([lbl, on]) => `
                                <div class="set-sw-item">
                                    <span class="t-body">${lbl}</span>
                                    <button class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${lbl}" data-toggle><span></span></button>
                                </div>`).join('')}
                        </div>
                    </div>

                    <div class="set-group">
                        <span class="set-group__label">Tiến độ &amp; thi đua</span>
                        <div class="grid g-2 set-notif-grid">
                            ${[
                                ['Báo cáo tuần', true],
                                ['Thay đổi band ước tính', true],
                                ['Thông báo thưởng XP', true],
                                ['Bảng xếp hạng &amp; thử thách', false],
                            ].map(([lbl, on]) => `
                                <div class="set-sw-item">
                                    <span class="t-body">${lbl}</span>
                                    <button class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${lbl}" data-toggle><span></span></button>
                                </div>`).join('')}
                        </div>
                    </div>

                    <div class="set-group">
                        <span class="set-group__label">Khám phá &amp; hệ thống</span>
                        <div class="grid g-2 set-notif-grid">
                            ${[
                                ['Gợi ý cá nhân hoá', true],
                                ['Nội dung mới', false],
                                ['Thông báo hệ thống', true],
                            ].map(([lbl, on]) => `
                                <div class="set-sw-item">
                                    <span class="t-body">${lbl}</span>
                                    <button class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${lbl}" data-toggle><span></span></button>
                                </div>`).join('')}
                        </div>
                    </div>
                </section>

                <!-- ================= 4. GIAO DIỆN & NGÔN NGỮ (?tab=appearance) ================= -->
                <section class="card card--edge pad-x" role="tabpanel" id="panel-set-appearance" aria-labelledby="tab-set-appearance" data-panel="set-appearance" hidden>
                    <div class="set-head">
                        <span class="set-head__ic">${icon('sun', 20)}</span>
                        <h2 class="t-h3">Giao diện &amp; Ngôn ngữ</h2>
                    </div>

                    <div class="stack">
                        <div class="set-row">
                            <span class="row g12">
                                <span class="set-ic-soft">${icon('globe', 17)}</span>
                                <span>
                                    <strong class="t-label" style="display:block">Ngôn ngữ</strong>
                                    <span class="t-micro muted">Đồng bộ theo tài khoản</span>
                                </span>
                            </span>
                            <div class="segmented" data-group>
                                <button type="button" data-select aria-pressed="true">Tiếng Việt</button>
                                <button type="button" data-select aria-pressed="false">English</button>
                            </div>
                        </div>

                        <div class="set-row">
                            <span class="row g12">
                                <span class="set-ic-soft">${icon('sun', 17)}</span>
                                <span>
                                    <strong class="t-label" style="display:block">Chế độ màu</strong>
                                    <span class="t-micro muted">Lưu trên thiết bị này</span>
                                </span>
                            </span>
                            <div class="segmented" data-group>
                                <button type="button" data-select aria-pressed="false">Sáng</button>
                                <button type="button" data-select aria-pressed="false">Tối</button>
                                <button type="button" data-select aria-pressed="true">Hệ thống</button>
                            </div>
                        </div>

                        <div class="set-row set-row--last">
                            <span class="row g12">
                                <span class="set-ic-soft">${icon('type', 17)}</span>
                                <span>
                                    <strong class="t-label" style="display:block">Cỡ chữ</strong>
                                    <span class="t-micro muted">Áp dụng cả bài đọc · lưu trên thiết bị này</span>
                                </span>
                            </span>
                            <div class="segmented" data-group>
                                <button type="button" data-select aria-pressed="true">Vừa</button>
                                <button type="button" data-select aria-pressed="false">Lớn</button>
                                <button type="button" data-select aria-pressed="false">Rất lớn</button>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- ================= 5. BẢO MẬT (?tab=security) ================= -->
                <section class="card card--edge pad-x" role="tabpanel" id="panel-set-security" aria-labelledby="tab-set-security" data-panel="set-security" hidden>
                    <div class="set-head">
                        <span class="set-head__ic">${icon('shield', 20)}</span>
                        <h2 class="t-h3">Bảo mật</h2>
                    </div>

                    <div class="rowbox between wrap g12">
                        <span class="row g12">
                            <span class="set-ic-soft">${icon('mail', 17)}</span>
                            <span>
                                <strong class="t-label" style="display:block">Email tài khoản</strong>
                                <span class="t-micro muted">mi***@example.com</span>
                            </span>
                        </span>
                        <span class="chip chip--correct">${icon('check', 14)} Đã xác thực</span>
                    </div>

                    <div class="stack g12" style="margin-top:20px">
                        <strong class="t-label">Đổi mật khẩu</strong>
                        <label class="field">
                            <span class="field__label">Mật khẩu hiện tại</span>
                            <input class="input" type="password" autocomplete="current-password" />
                        </label>
                        <div class="grid g-2">
                            <label class="field">
                                <span class="field__label">Mật khẩu mới</span>
                                <input class="input" type="password" placeholder="Ít nhất 8 ký tự" autocomplete="new-password" />
                            </label>
                            <label class="field">
                                <span class="field__label">Nhập lại mật khẩu mới</span>
                                <input class="input" type="password" autocomplete="new-password" />
                            </label>
                        </div>
                        <div class="row g12 wrap">
                            <button class="btn btn--primary btn--sm" type="button">${icon('lock', 16)} Đổi mật khẩu</button>
                            <span class="t-micro muted">Các thiết bị khác sẽ được đăng xuất.</span>
                        </div>
                    </div>

                    <div class="set-danger-block">
                        <div class="between wrap g12">
                            <span class="row g12 grow" style="min-width:0">
                                <span class="set-ic-soft set-ic-soft--wrong">${icon('logout', 17)}</span>
                                <span style="min-width:0">
                                    <strong class="t-label" style="display:block">Đăng xuất khỏi tất cả thiết bị</strong>
                                    <span class="t-micro muted">Thu hồi toàn bộ phiên đang mở trên trình duyệt và điện thoại</span>
                                </span>
                            </span>
                            <button class="btn btn--danger btn--sm" type="button" data-reveal="set-logout-all-confirm">${icon('logout', 15)} Đăng xuất tất cả</button>
                        </div>
                        <div class="rowbox between wrap g12" id="set-logout-all-confirm" style="margin-top:12px" hidden>
                            <span class="t-micro soft">Xác nhận đăng xuất trên mọi thiết bị kể cả máy này?</span>
                            <div class="row g8">
                                <button class="btn btn--ghost btn--sm" type="button" data-dismiss="set-logout-all-confirm">Huỷ</button>
                                <button class="btn btn--danger btn--sm" type="button" data-dismiss="set-logout-all-confirm">Xác nhận</button>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    </div>
</main>`),
  style: `
.set-shell { max-width: 960px; margin-inline: auto; }
.set-cols { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 20px; align-items: start; }
.set-nav {
    position: sticky; top: 80px;
    display: flex; flex-direction: column; gap: 4px;
    padding: 8px; border-radius: var(--r-card);
    background: var(--surface); border: 2px solid var(--border);
    box-shadow: 0 var(--edge) 0 0 var(--border);
}
.set-tab {
    display: flex; align-items: center; gap: 10px;
    width: 100%; min-height: 44px; padding: 0 12px;
    border: 2px solid transparent; border-radius: var(--r-control);
    background: transparent; color: var(--ink-soft);
    font-size: .875rem; font-weight: 700; text-align: left; cursor: pointer;
    transition: background var(--m-fast) var(--ease-out), color var(--m-fast) var(--ease-out);
}
.set-tab:hover { background: var(--surface-alt); color: var(--ink); }
.set-tab[aria-selected='true'] { background: var(--teal-soft); border-color: var(--teal); color: var(--teal); }
.set-panels { min-width: 0; }
.set-head { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.set-head__ic {
    width: 36px; height: 36px; border-radius: var(--r-sm);
    display: grid; place-items: center; flex: 0 0 auto;
    background: var(--teal-soft); color: var(--teal);
}
.set-ic-soft {
    width: 36px; height: 36px; border-radius: var(--r-sm);
    display: grid; place-items: center; flex: 0 0 auto;
    background: var(--surface); color: var(--teal);
}
.set-row .set-ic-soft { background: var(--teal-soft); }
.set-ic-soft--amber { background: var(--amber-soft); color: var(--attention); }
.set-ic-soft--wrong { background: var(--wrong-soft); color: var(--wrong); }
.set-ic-inline { color: var(--teal); display: inline-grid; place-items: center; }
.set-avatar-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.set-avatar {
    width: 56px; height: 56px; border-radius: var(--r-chip); flex: 0 0 auto;
    display: grid; place-items: center;
    background: var(--teal); color: var(--on-teal);
    font-family: var(--font-display); font-size: 1.5rem; font-weight: 800;
}
.set-bio { min-height: 88px; }
.set-foot { display: flex; align-items: center; gap: 12px; margin-top: 20px; padding-top: 16px; border-top: 2px solid var(--border); }
.set-pills { display: flex; flex-wrap: wrap; gap: 8px; }
.set-choice {
    display: inline-flex; align-items: center; gap: 6px;
    min-height: 44px; padding: 0 14px;
    border: 2px solid var(--border-strong); border-radius: var(--r-control);
    background: var(--surface); color: var(--ink-soft);
    font-size: .875rem; font-weight: 700; cursor: pointer;
    box-shadow: 0 2px 0 0 var(--border);
}
.set-choice[aria-pressed='true'] {
    border-color: var(--teal); background: var(--teal-soft); color: var(--teal);
    box-shadow: 0 2px 0 0 var(--teal);
}
.set-group { margin-top: 18px; padding-top: 16px; border-top: 2px solid var(--border); }
.set-group__label {
    display: block; margin-bottom: 10px;
    font-size: .75rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase;
    color: var(--ink-muted);
}
.set-notif-grid { gap: 10px 16px; }
.set-sw-item {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    min-height: 44px; padding: 8px 12px;
    border-radius: var(--r-control); background: var(--surface-alt);
}
.set-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding: 14px 0; border-bottom: 2px solid var(--border);
}
.set-row--last { border-bottom: 0; padding-bottom: 0; }
.set-danger-block { margin-top: 20px; padding-top: 18px; border-top: 2px solid var(--border); }
.switch { width: 52px; height: 30px; border-radius: 999px; border: 2px solid var(--border-strong); background: var(--surface-alt); position: relative; cursor: pointer; padding: 0; flex: 0 0 auto; }
.switch span { position: absolute; top: 2px; left: 2px; width: 22px; height: 22px; border-radius: 999px; background: var(--surface); border: 2px solid var(--border-strong); transition: transform var(--m-fast) var(--ease-out); }
.switch[aria-checked='true'] { background: var(--teal); border-color: var(--teal); }
.switch[aria-checked='true'] span { transform: translateX(22px); border-color: var(--teal); }
@media (max-width: 1023px) {
    .set-cols { grid-template-columns: minmax(0, 1fr); gap: 14px; }
    .set-nav {
        position: static; flex-direction: row; overflow-x: auto; scrollbar-width: none;
        padding: 6px; gap: 6px;
    }
    .set-nav::-webkit-scrollbar { display: none; }
    .set-tab { width: auto; flex: 0 0 auto; white-space: nowrap; }
}
` },

/* ========================================================= 36b · panel ==== */
/**
 * The floating helper, OPEN — and the fix for a contradiction in this package.
 *
 * `DESIGN-V2.md` §7.3 has always said the 56px helper "Opens the Lexi panel", but the mockup drew
 * `<a href="36-ai-chat.html">`, and the app followed the mockup: pressing "Hỏi Lexi" navigated away
 * from the screen the question was about. That is the one thing a floating helper must not do.
 *
 * The panel is a NON-MODAL dialog on purpose: the page behind it stays readable and scrollable, so
 * a learner can look at the passage or the question they are asking about. `aria-modal="true"`
 * would claim the opposite. It is anchored bottom-right at >=1024px and becomes a sheet above the
 * tab bar on phones, because a 380px popover next to a 56px button does not fit a 390px screen.
 *
 * It is a SPECIMEN frame, not a variant of one route: the helper is shell furniture present on
 * every shell screen except the timed ones (see the Sparingly Rule), so reviewing it once reviews
 * it everywhere. `/ai-chat` (screen 36) remains the full-page version with history and context.
 */
'36b-lexi-panel': { file: '36b-lexi-panel.html', title: 'Lexi — panel nổi', subtitle: 'Mở từ nút 56px · không rời màn đang xem', group: 'Tài khoản',
  note: 'Dialog KHÔNG modal: trang phía sau vẫn đọc được · cùng nội dung với AI Coach · dưới mỗi câu Lexi là cụm icon gọn (Sao chép · Nghe khi < 10.000 ký tự · Thử lại) · cùng trạng thái "Đang nhận diện…" và lỗi quota như màn 36', body: wrap('account', `
<header class="shell__header">
    <div class="grow" style="min-width:0"><h1 class="t-h1 truncate">Panel của Lexi</h1>
    <p class="t-micro muted">Hỏi ngay tại chỗ, không mất màn đang làm</p></div>
    ${accountHeader()}
</header>
<main class="shell__content shell__content--focus" id="main">
    <section class="card card--edge pad-x">
        <h2 class="t-h3">Nút nổi mở gì</h2>
        <ul class="stack g12" style="margin-top:12px">
            <li><strong class="t-label">Một panel, không phải một trang</strong><p class="t-body muted">Bấm nút là panel hiện ngay tại chỗ; nội dung đang đọc vẫn nằm sau lưng nó.</p></li>
            <li><strong class="t-label">Lexi nói rõ cô ấy thấy gì</strong><p class="t-body muted">Dòng ngữ cảnh ("Đang xem: Trang chủ") để người học không phải đoán.</p></li>
            <li><strong class="t-label">Ba gợi ý, không phải mười</strong><p class="t-body muted">Vừa đủ để bắt đầu khi ô nhập còn trống — lúc dễ bỏ cuộc nhất.</p></li>
            <li><strong class="t-label">Chi phí nằm ở ô gửi</strong><p class="t-body muted">Trước khi bấm, như mọi chỗ khác trong sản phẩm.</p></li>
        </ul>
    </section>

    <section class="card card--flat pad-x" style="margin-top:16px">
        <h2 class="t-h3">Không xuất hiện ở đâu</h2>
        <p class="t-body muted" style="margin-top:6px">
            Trong phòng thi, phòng viết và phòng nói (Sparingly Rule): một chú cún nói chuyện giữa
            bài đọc 60 phút là mối nguy, không phải người bạn đồng hành. Vì các màn đó nằm ngoài
            shell, chúng không có nút này.
        </p>
    </section>
</main>`, { lexiOpen: true }),
},

/* ==================================================================== 36 */
'36-ai-chat': { file: '36-ai-chat.html', title: 'AI Coach', subtitle: 'Chat streaming · mic · nghe lại', group: 'Tài khoản',
  note: 'Bỏ nút Nghe lớn; dưới mỗi câu trả lời hoàn chỉnh của Lexi là cụm nút icon gọn không viền: Sao chép (đổi dấu tick khi đã copy), Nghe (chỉ hiện khi nội dung thuần < 10.000 ký tự, bấm lại để dừng), và Thử lại (gửi lại câu gần nhất của user; ẩn trên lời chào mở đầu). Ô nhập có mic để hỏi bằng giọng nói.', shell: true, body: `
<div class="chat">
    <header class="exam__bar only-lg">
        <a class="btn btn--ghost btn--icon btn--sm" href="04-home.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
        <span data-lexi="idle" data-size="xs"></span>
        <div class="grow" style="min-width:0"><span class="t-label truncate" style="display:block">Lexi — AI Coach</span>
        <span class="t-micro muted">Biết tiến độ và điểm yếu của bạn</span></div>
        <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Lịch sử">${icon('clock', 18)}</button>
    </header>

    <div class="chat__body" id="main">
        <!-- THE SAME VOICE PAIR AS THE CONVERSATION SCREEN, and deliberately a PAIR:
              - every Lexi answer can be HEARD ("Nghe"), because reading a long explanation and
                hearing it are different jobs and this product grades speaking;
              - the composer can be SPOKEN into (mic), because typing a question in a second
                language is the friction the coach exists to remove.

             NO AUTOPLAY, and that is the difference from screen 24b. A conversation question is
             one sentence you must answer, so it plays as soon as it appears; a coach answer is a
             page of explanation that would start talking over whatever the learner is doing. The
             answer waits for a press, and the button states it is playing.

             WHILE RECORDING the input is replaced by a red chip "Đang ghi âm" and a mono timer,
             the mic becomes a stop control, and send is disabled — the same recording language as
             screens 24b/25. The transcript lands IN the input for editing before it is sent: speech
             recognition errs, and a question sent to a paid coach should not be a transcript nobody
             checked. Starting a recording also stops any answer that is playing, so Lexi's voice is
             not recorded into the learner's question.

             TRANSCRIPTION RUNS ON THE SERVER. The mic is shown whenever the browser can record
             (getUserMedia), so Safari and Firefox get the same control as Chrome. After the
             learner stops, the mic is replaced by the chip "Đang nhận diện…" until the transcript
             lands in the input; a failed or over-quota request shows a short retry chip instead of
             losing the question. The input still does the whole job when voice is unavailable. -->
        <div class="chat__log" aria-live="polite">
            <div class="msg msg--ai">
                <span data-lexi="idle" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">Chào Minh! Tuần này bạn mạnh Listening, yếu Matching Headings. Bạn muốn luyện dạng đó hay hỏi gì khác?
                    <div class="msg-actions" role="group" aria-label="Thao tác với câu trả lời">
                        <button class="msg-act" type="button" aria-label="Sao chép" title="Sao chép">${icon('copy', 14)}</button>
                        <button class="msg-act" type="button" aria-label="Nghe" title="Nghe" data-toggle aria-pressed="false">${icon('headphones', 14)}</button>
                    </div>
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">Giải thích cho mình cách làm dạng Matching Headings nhanh hơn.</div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <strong>Ba bước:</strong>
                    <ol style="margin:8px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px">
                        <li>Đọc câu chủ đề — thường là câu đầu và câu cuối đoạn.</li>
                        <li>Gạch chân danh từ chính, bỏ qua từ nối.</li>
                        <li>So với tiêu đề: đúng khi <em>nghĩa</em> khớp, không phải khi <em>từ</em> trùng.</li>
                    </ol>
                    <span class="t-micro muted" style="display:block;margin-top:8px">Bạn hay chọn theo từ trùng — đó là lý do 3 câu sai lần trước.</span>
                    <div class="msg-actions" role="group" aria-label="Thao tác với câu trả lời">
                        <button class="msg-act" type="button" aria-label="Sao chép" title="Sao chép">${icon('copy', 14)}</button>
                        <button class="msg-act" type="button" aria-label="Nghe" title="Nghe" data-toggle aria-pressed="false">${icon('headphones', 14)}</button>
                        <button class="msg-act" type="button" aria-label="Thử lại" title="Thử lại">${icon('refresh', 14)}</button>
                    </div>
                </div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="thinking" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <span class="typing-dots" aria-hidden="true">
                        <span class="typing-dots__dot"></span>
                        <span class="typing-dots__dot"></span>
                        <span class="typing-dots__dot"></span>
                    </span>
                    <span class="sr-only">Lexi đang trả lời</span>
                </div>
            </div>
        </div>

        <div class="chat__suggest">
            ${['Làm sao để cải thiện Matching Headings?', 'Cho tôi 5 câu luyện tập ngữ pháp', 'Xem điểm yếu tuần này của tôi', 'Lên kế hoạch ôn IELTS trong 7 ngày'].map((s) => `<button class="chip chip--outline" style="flex-shrink:0;white-space:nowrap" type="button">${s}</button>`).join('')}
        </div>

        <form class="chat__input" onsubmit="return false">
            <button class="btn btn--ghost btn--icon" type="button" aria-label="Ghi âm câu hỏi">${icon('mic', 20)}</button>
            <label class="grow"><span class="sr-only">Nhập câu hỏi</span><input class="input" placeholder="Hỏi Lexi về bài của bạn…" /></label>
            <button class="btn btn--primary" type="submit">${icon('arrowRight', 18)} Gửi · 1 credit</button>
        </form>
    </div>
    <div class="chat__bar only-mobile"></div>
</div>`,
  style: `
.chat { min-height: 100vh; display: flex; flex-direction: column; background: var(--canvas); overflow-x: hidden; }
.chat__body { flex: 1; width: 100%; min-width: 0; max-width: 960px; margin-inline: auto; display: flex; flex-direction: column; padding: 16px; gap: 12px; }
.chat__log { flex: 1; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }
.chat__suggest {
    display: flex; flex-wrap: nowrap; align-items: center; gap: 8px;
    width: 100%; min-width: 0; max-width: 100%;
    overflow-x: auto; -webkit-overflow-scrolling: touch;
    scrollbar-width: none; padding: 2px 0;
}
.chat__suggest::-webkit-scrollbar { display: none; }
.msg { display: flex; gap: 10px; align-items: flex-end; }
.msg--me { justify-content: flex-end; }
.msg .bubble { max-width: min(84%, 680px); }
.chat__input { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); padding: 8px; box-shadow: 0 4px 0 0 var(--border); }
.chat__input .input { border: 0; }
.chat__input .input:focus { outline: none; }
.chat__bar { height: calc(var(--shell-tabbar) + env(safe-area-inset-bottom, 0px)); }
.asr-pop { position: fixed; right: 16px; bottom: 84px; z-index: 35; width: min(360px, calc(100vw - 24px)); padding: 14px 16px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); box-shadow: 0 6px 0 -2px var(--border), 0 16px 32px -18px color-mix(in srgb, var(--ink) 38%, transparent); }
.asr-pop__ic { width: 40px; height: 40px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
@media (max-width: 1023px) { .chat .exam__bar { display: none !important; } .asr-pop { right: 12px; left: 12px; width: auto; bottom: calc(var(--shell-tabbar) + 84px); } }
@media (min-width: 1024px) { .chat .exam__bar.only-lg { display: flex !important; } }
` },

/* =================================================================== 36 recording */
'36-ai-chat-recording': { file: '36-ai-chat-recording.html', title: 'AI Coach — đang ghi âm', subtitle: 'Ghi âm · nhận diện trực tiếp', group: 'Tài khoản',
  note: 'Cùng logic với 27c: popup nhỏ phía trên hiển thị text đang nhận diện, ô input thành sóng âm theo tần số giọng nói, bấm mic lần nữa để hủy, Gửi gửi luôn text đã nhận diện', shell: true, body: `
<div class="chat">
    <header class="exam__bar only-lg">
        <a class="btn btn--ghost btn--icon btn--sm" href="04-home.html" aria-label="Quay lại">${icon('arrowLeft', 18)}</a>
        <span data-lexi="idle" data-size="xs"></span>
        <div class="grow" style="min-width:0"><span class="t-label truncate" style="display:block">Lexi - AI Coach</span>
        <span class="t-micro muted">Biết tiến độ và điểm yếu của bạn</span></div>
        <button class="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Lịch sử">${icon('clock', 18)}</button>
    </header>

    <div class="chat__body" id="main">
        <!-- RECORDING STATE (36), same composer logic as 27c:
             the input field is replaced by a live waveform driven by the microphone's real
             frequency data; a full-width read-only popover overlaying the suggestion strip above
             the composer shows the live recognised text while speaking; the mic control becomes the cancel control and
             pressing it again aborts recording, discards the text and restores the previous
             draft; pressing "Gửi" stops recognition and sends the recognised text in one action.
             This component is shared with the floating LexiPanel (36b), so the panel inherits
             the same recording state. -->
        <div class="chat__log" aria-live="polite">
            <div class="msg msg--ai">
                <span data-lexi="idle" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">Chào Minh! Tuần này bạn mạnh Listening, yếu Matching Headings. Bạn muốn luyện dạng đó hay hỏi gì khác?
                    <div class="msg-actions" role="group" aria-label="Thao tác với câu trả lời">
                        <button class="msg-act" type="button" aria-label="Sao chép" title="Sao chép">${icon('copy', 14)}</button>
                        <button class="msg-act" type="button" aria-label="Nghe" title="Nghe">${icon('headphones', 14)}</button>
                    </div>
                </div>
            </div>
            <div class="msg msg--me">
                <div class="bubble bubble--user bubble--right">Giải thích cho mình cách làm dạng Matching Headings nhanh hơn.</div>
            </div>
            <div class="msg msg--ai">
                <span data-lexi="explain" data-size="xs"></span>
                <div class="bubble bubble--lexi bubble--left">
                    <strong>Ba bước:</strong>
                    <ol style="margin:8px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px">
                        <li>Đọc câu chủ đề - thường là câu đầu và câu cuối đoạn.</li>
                        <li>Gạch chân danh từ chính, bỏ qua từ nối.</li>
                        <li>So với tiêu đề: đúng khi <em>nghĩa</em> khớp, không phải khi <em>từ</em> trùng.</li>
                    </ol>
                    <div class="msg-actions" role="group" aria-label="Thao tác với câu trả lời">
                        <button class="msg-act" type="button" aria-label="Sao chép" title="Sao chép">${icon('copy', 14)}</button>
                        <button class="msg-act" type="button" aria-label="Nghe" title="Nghe">${icon('headphones', 14)}</button>
                        <button class="msg-act" type="button" aria-label="Thử lại" title="Thử lại">${icon('refresh', 14)}</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Suggestion chips are hidden while recording: the full-width recognition popover
             sits in their place directly above the composer, so no extra vertical space is
             taken from the chat log. -->
        <div class="rec-pop" role="status" aria-live="polite" aria-label="Text đang được nhận diện">
            <span class="t-micro muted rec-pop__label"><span class="rec-dot" aria-hidden="true"></span> Đang nhận diện</span>
            <p class="t-body rec-pop__text">Mình muốn luyện thêm dạng Matching Headings vì tuần trước mình hay chọn theo…</p>
        </div>

        <form class="chat__input chat__input--recording" onsubmit="return false">
            <button class="btn btn--icon rec-cancel" type="button" aria-label="Hủy ghi âm" title="Hủy ghi âm">${icon('micOff', 20)}</button>
            <div class="chat__wave" role="img" aria-label="Sóng âm thanh đang ghi âm">
                ${Array.from({ length: 24 }, (_, i) => {
                    const h = [26, 54, 82, 44, 68, 92, 36, 62, 74, 48, 86, 58][i % 12];
                    return `<span style="height:${h}%"></span>`;
                }).join('')}
            </div>
            <button class="btn btn--primary" type="submit">${icon('arrowRight', 18)} Gửi · 1 credit</button>
        </form>
    </div>
    <!-- First-run mandatory voice model download popup (non-blocking, ONLY Hide button, no cancel). -->
    <aside class="asr-pop" role="status" aria-live="polite" aria-label="Đang chuẩn bị micro">
        <div class="row g12">
            <span class="asr-pop__ic" aria-hidden="true">${icon('mic', 18)}</span>
            <div class="grow" style="min-width:0">
                <strong class="t-label" style="display:block">Đang chuẩn bị micro</strong>
                <span class="t-micro muted" style="display:block">Tải gói giọng nói một lần (~71 MB), lưu trên thiết bị.</span>
            </div>
            <button class="btn btn--ghost btn--sm" type="button">Ẩn</button>
        </div>
        <div class="stack g4" style="margin-top:10px">
            <div class="between t-micro muted">
                <span class="mono">34.2 / 71.0 MB</span>
                <span class="mono">48%</span>
            </div>
            <div class="bar"><span class="bar__fill" style="width:48%"></span></div>
        </div>
    </aside>
    <div class="chat__bar only-mobile"></div>
</div>`,
  style: `
.chat { height: 100dvh; display: flex; flex-direction: column; background: var(--canvas); overflow-x: hidden; }
.chat__body { flex: 1; min-height: 0; width: 100%; min-width: 0; max-width: 960px; margin-inline: auto; display: flex; flex-direction: column; padding: 16px; gap: 12px; }
.chat__log { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }
.chat__suggest {
    display: flex; flex-wrap: nowrap; align-items: center; gap: 8px;
    width: 100%; min-width: 0; max-width: 100%;
    overflow-x: auto; -webkit-overflow-scrolling: touch;
    scrollbar-width: none; padding: 2px 0;
}
.chat__suggest::-webkit-scrollbar { display: none; }
.msg { display: flex; gap: 10px; align-items: flex-end; }
.msg--me { justify-content: flex-end; }
.msg .bubble { max-width: min(84%, 680px); }
.chat__input { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); padding: 8px; box-shadow: 0 4px 0 0 var(--border); }
.chat__input .btn { flex: 0 0 auto; white-space: nowrap; }
.chat__input--recording { border-color: var(--teal); }
.rec-cancel { background: var(--wrong); color: var(--on-teal); border-color: var(--wrong); }
.rec-cancel:hover { background: var(--wrong); color: var(--on-teal); }
.chat__wave { flex: 1; min-width: 0; height: 36px; display: flex; align-items: center; justify-content: center; gap: 3px; padding-inline: 6px; }
.chat__wave span { width: 3px; min-height: 4px; border-radius: 999px; background: var(--teal); }
.rec-pop { width: 100%; max-width: 100%; padding: 8px 12px 10px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); box-shadow: 0 4px 0 0 var(--border); }
.rec-pop__label { display: flex; align-items: center; gap: 6px; }
.rec-pop__text { margin-top: 3px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rec-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--wrong); }
@media (prefers-reduced-motion: no-preference) {
    .chat__wave span { animation: recwave 1.1s ease-in-out infinite; }
    .chat__wave span:nth-child(3n) { animation-delay: .1s; }
    .chat__wave span:nth-child(4n) { animation-delay: .2s; }
    .chat__wave span:nth-child(5n) { animation-delay: .3s; }
    .rec-dot { animation: recdot 1.2s ease-in-out infinite; }
}
@keyframes recwave { 0%,100% { transform: scaleY(.55); } 50% { transform: scaleY(1); } }
@keyframes recdot { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
.chat__bar { height: calc(var(--shell-tabbar) + env(safe-area-inset-bottom, 0px)); }
.asr-pop { position: fixed; right: 16px; bottom: 84px; z-index: 35; width: min(360px, calc(100vw - 24px)); padding: 14px 16px; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-card); box-shadow: 0 6px 0 -2px var(--border), 0 16px 32px -18px color-mix(in srgb, var(--ink) 38%, transparent); }
.asr-pop__ic { width: 40px; height: 40px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); display: inline-grid; place-items: center; flex-shrink: 0; }
@media (max-width: 1023px) { .chat .exam__bar { display: none !important; } .asr-pop { right: 12px; left: 12px; width: auto; bottom: calc(var(--shell-tabbar) + 84px); } }
@media (min-width: 1024px) { .chat .exam__bar.only-lg { display: flex !important; } }
` },

};
