/* Screens 00–03 — Brand Kit, Marketing & Auth. */
import { shell, icon, bar, SHELL_CSS } from '../assets/shell.js';
import { lexi, art } from '../assets/lexi.js';

export const screens = {

/* ==================================================================== 00 */
'00-brand-kit': {
    file: '00-brand-kit.html',
    title: 'Bộ nhận diện · Illustrated Study Journal',
    subtitle: 'Visual Style Guide · 5 màu kỹ năng · 14 Lexi · 8 Artwork mới',
    group: 'Marketing & Auth',
    note: 'Bảng tổng hợp hệ nhận diện Illustrated Study Journal (Lexi’s Flight Path) · 5 cặp màu kỹ năng kết hợp icon nét chuẩn Lucide đạt WCAG AA cả Light & Dark · 25 sticker Lexi (10 cơ bản + 10+1 mở rộng + 4 cấp Band) · tem hộ chiếu IELTS & đèn nhịp học · bộ nhân vật dự trữ Lexi & Friends (Sylla mèo + Lingo chó, tạm chưa dùng trên màn chính cho tới khi có tính năng bạn bè)',
    body: `
<div class="landing">
    <header class="landing__nav">
        <div class="container row g12">
            <a class="row g8" href="01-landing.html" style="color:inherit">
                ${lexi({ mood: 'hi', size: 'xs' })}
                <strong class="t-h3">EN Practice · Study Journal Kit</strong>
            </a>
            <div class="grow"></div>
            <a class="btn btn--ghost btn--sm" href="01-landing.html">01 Landing</a>
            <a class="btn btn--ghost btn--sm" href="04-home.html">04 Home</a>
            <a class="btn btn--ghost btn--sm" href="06-path.html">06 Path</a>
            <a class="btn btn--ghost btn--sm" href="19-ielts-result.html">19 Result</a>
            <a class="btn btn--ghost btn--sm" href="31-rewards.html">31 Rewards</a>
            <a class="btn btn--primary btn--sm" href="33-profile.html">33 Profile</a>
        </div>
    </header>

    <main id="main" class="container stack g24" style="padding-block:32px 64px">
        <section class="card card--hero card--edge journal-paper pad-x bk-hero">
            <button type="button" class="lexi-tap" data-lexi-tap data-lexi-bubble="bk-bubble"
                data-lexi-msgs="Chạm vào Lexi để thử phản hồi!|Sổ tay hành trình IELTS đã sẵn sàng!|Mỗi ngày một bước, không vội vàng.|Xong chặng là đóng dấu tem hộ chiếu!"
                aria-label="Chạm vào Lexi để đổi lời chào">
                ${lexi({ mood: 'hi', size: 'lg' })}
            </button>
            <div class="grow" style="min-width:0">
                <span class="chip chip--teal">${icon('sparkle', 14)} Illustrated Study Journal · Lexi’s Flight Path</span>
                <h1 class="t-h1" style="margin-top:8px">Sổ tay Du hành cùng Lexi</h1>
                <p class="bubble bubble--lexi bubble--left" id="bk-bubble" style="margin-top:12px;display:inline-block">Chạm vào Lexi để thử phản hồi!</p>
            </div>
            <div class="bk-scene">${art({ name: 'sceneJournal', size: 'scene', label: 'Minh họa bàn học Study Journal' })}</div>
        </section>

        <section class="card card--edge pad-x">
            <h2 class="t-h2">1. 5 Mã màu Kỹ năng · Icon nét chuẩn đồng bộ (WCAG AA ≥ 4.5:1)</h2>
            <div class="grid g-auto" style="margin-top:16px">
                ${[
                    ['reading',   'book',       'Reading',    'Pine Teal',     'Đọc &amp; Phân tích'],
                    ['listening', 'headphones', 'Listening',  'Lexi Cobalt',   'Nghe &amp; Ghi chú'],
                    ['writing',   'pen',        'Writing',    'Fountain Plum', 'Viết luận &amp; Tiêu chí'],
                    ['speaking',  'mic',        'Speaking',   'Terracotta',    'Nói &amp; Phát âm'],
                    ['vocab',     'target',     'Vocabulary', 'Study Ochre',   'Từ vựng &amp; Ôn tập'],
                ].map(([tone, ic, title, inkName, sub]) => `
                    <div class="rowbox rowbox--center g12">
                        <span class="skill-ic skill-ic--${tone}">${icon(ic, 24)}</span>
                        <span class="grow" style="min-width:0">
                            <span class="chip chip--${tone}">${title}</span>
                            <strong class="t-label" style="display:block;margin-top:6px">${inkName}</strong>
                            <span class="t-micro muted">${sub}</span>
                        </span>
                    </div>`).join('')}
            </div>
        </section>

        <section class="card card--edge pad-x">
            <h2 class="t-h2">2. Tem Hộ chiếu, Huy hiệu &amp; Motif Sổ tay</h2>
            <div class="grid g-3" style="margin-top:16px">
                <div class="rowbox rowbox--center g12">
                    <span class="passport-stamp">${art({ name: 'stampPassport', size: 'sm' })}<span><strong class="t-label" style="display:block">Chặng 1 · Đã đạt</strong><span class="t-micro">IELTS Passport Stamp</span></span></span>
                </div>
                <div class="rowbox rowbox--center g12">
                    <span class="art-badge art-badge--amber">${art({ name: 'badgeLantern', size: 'md' })}</span>
                    <span><strong class="t-label" style="display:block">Đèn học giữ nhịp</strong><span class="t-micro muted">Streak &amp; Mốc thưởng</span></span>
                </div>
                <div class="rowbox rowbox--center g12">
                    <span class="art-badge art-badge--teal">${art({ name: 'stampPassport', size: 'md' })}</span>
                    <span><strong class="t-label" style="display:block">Huy chương Chặng</strong><span class="t-micro muted">Capstone &amp; Checkpoint</span></span>
                </div>
            </div>
        </section>

        <section class="card card--edge pad-x">
            <div class="between wrap g8">
                <h2 class="t-h2">3. Bộ 10+1 Sticker Lexi Mở rộng (đang tích hợp vào UI)</h2>
                <span class="chip chip--teal">Mới bổ sung</span>
            </div>
            <div class="grid g-auto" style="margin-top:16px;grid-template-columns:repeat(auto-fit,minmax(145px,1fr))">
                ${[
                    ['hi',         'Chào đón',     'Home · Landing'],
                    ['studyChill', 'Học cùng nhạc','Active Node Path'],
                    ['reading',    'Đọc sách',     'Vocab · Diagnostic'],
                    ['think',      'Gợi ý / AI',   'AI Review · Điểm yếu'],
                    ['congrats',   'Chúc mừng',    'Kết quả · Hoàn thành'],
                    ['wow',        'Bứt phá',      'Nhận thưởng · Tăng band'],
                    ['ok',         'Sẵn sàng',     'Readiness · Xác nhận'],
                    ['cheerful',   'Vui vẻ',       'Chuỗi ngày · Reaction'],
                    ['haha',       'Cười tươi',    'Ăn mừng ngắn'],
                    ['sadSoft',    'An ủi nhẹ',    'Khi làm sai'],
                    ['sleepySoft', 'Ngủ gật',      'Empty · Lâu chưa học'],
                ].map(([mood, name, place]) => `
                    <div class="rowbox stack center g4" style="text-align:center;padding:12px 8px">
                        ${lexi({ mood, size: 'md', label: name })}
                        <strong class="t-label">${name}</strong>
                        <span class="t-micro muted">${place}</span>
                    </div>`).join('')}
            </div>
        </section>

        <section class="card card--edge pad-x">
            <h2 class="t-h2">4. 4 Cấp độ Band Lexi (Hồ sơ &amp; Lộ trình)</h2>
            <div class="grid g-4" style="margin-top:16px">
                ${[
                    ['rankBeginner',  'Band 3.0–4.5', 'Khởi hành',  'Foundation'],
                    ['rankTryhard',   'Band 4.5–6.5', 'Tăng tốc',   'Core &amp; Marathon'],
                    ['rankAdvanced',  'Band 6.5–7.5', 'Bứt phá',    'Target'],
                    ['rankGraduated', 'Band 7.5–9.0', 'Chinh phục', 'Mastery'],
                ].map(([mood, band, rank, track]) => `
                    <div class="rowbox stack center g8" style="text-align:center;padding:16px">
                        ${lexi({ mood, size: 'lg', label: band })}
                        <span class="chip chip--teal">${band}</span>
                        <strong class="t-label">${rank}</strong>
                        <span class="t-micro muted">${track}</span>
                    </div>`).join('')}
            </div>
        </section>

        <section class="card card--edge pad-x" style="border-style:dashed;border-color:var(--border-strong)">
            <div class="between wrap g8">
                <div>
                    <h2 class="t-h2">5. Lexi &amp; Friends · Sylla (Mèo) &amp; Lingo (Chó)</h2>
                    <p class="t-micro muted" style="margin-top:4px">Kho nhân vật dự trữ cho tính năng Bạn bè / Nhóm học tương lai — tạm chưa hiển thị trên các màn hiện tại.</p>
                </div>
                <span class="chip chip--outline">Dự trữ · Chưa kích hoạt</span>
            </div>
            <div class="grid g-auto" style="margin-top:16px;grid-template-columns:repeat(auto-fit,minmax(175px,1fr))">
                ${[
                    ['trioStudy',      'Cả nhóm cùng học', 'Lexi · Sylla · Lingo'],
                    ['trioGraduated',  'Cùng tốt nghiệp',  'Sự kiện cộng đồng'],
                    ['lexiSyllaStudy', 'Học đôi cùng Sylla','Study buddy'],
                    ['lexiLingoYeah',  'High-five Lingo',  'Hoàn thành thử thách'],
                    ['syllaWorking',   'Sylla (Mèo)',      'Cẩn thận · Học thuật'],
                    ['lingoIdea',      'Lingo (Chó)',      'Năng động · Ý tưởng'],
                ].map(([name, title, sub]) => `
                    <div class="rowbox stack center g8" style="text-align:center;padding:14px 10px">
                        ${art({ name, size: 'lg', label: title })}
                        <strong class="t-label">${title}</strong>
                        <span class="t-micro muted">${sub}</span>
                    </div>`).join('')}
            </div>
        </section>
    </main>
</div>`,
    style: `
.landing__nav { position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 2px solid var(--border); }
.landing__nav .container { min-height: 68px; }
.bk-hero { display: flex; align-items: center; gap: 24px; }
.bk-scene { flex: 0 0 240px; }
@media (max-width: 900px) { .bk-hero { flex-direction: column; text-align: center; } .bk-scene { flex: 0 1 auto; max-width: 240px; } }
`,
},

/* ==================================================================== 01 */
'01-landing': {
    file: '01-landing.html',
    title: 'Landing',
    subtitle: 'Persuade · chưa đăng nhập',
    group: 'Marketing & Auth',
    note: 'Hero + 6 section · variance cao nhất trong hệ',
    body: `
<div class="landing">
    <header class="landing__nav">
        <div class="container row g12">
            <a class="row g8" href="01-landing.html" style="color:inherit">
                ${lexi({ mood: 'idle', size: 'xs' })}
                <strong class="t-h3">EN Practice</strong>
            </a>
            <nav class="row g24 hide-lg" style="margin-left:24px" aria-label="Trong trang">
                <a class="t-label soft" href="#skills">Kỹ năng</a>
                <a class="t-label soft" href="#how">Cách học</a>
                <a class="t-label soft" href="#free">Miễn phí</a>
                <a class="t-label soft" href="#faq">Hỏi đáp</a>
            </nav>
            <div class="grow"></div>
            <a class="btn btn--ghost btn--sm" href="02-login.html">Đăng nhập</a>
            <a class="btn btn--primary btn--sm" href="02-login.html">Bắt đầu miễn phí</a>
        </div>
    </header>

    <!-- HERO: asymmetric split, not a centred stack. Fits one viewport. -->
    <section class="hero-wash journal-paper">
        <div class="container hero">
            <div class="hero__copy">
                <span class="chip chip--teal">${icon('sparkle', 14)} AI chấm Writing &amp; Speaking</span>
                <h1 class="t-display-xl">Luyện IELTS<br/>mỗi ngày một bước.</h1>
                <p class="t-body-lg soft" style="max-width:44ch">
                    Từ vựng, Listening, Reading, Writing, Speaking. Chấm điểm theo tiêu chí
                    IELTS và chỉ ra lỗi trên chính bài của bạn. Phần học cốt lõi miễn phí.
                </p>
                <div class="row g12 wrap">
                    <a class="btn btn--primary btn--lg" href="02-login.html">Bắt đầu miễn phí ${icon('arrowRight', 18)}</a>
                    <a class="btn btn--ghost btn--lg" href="#how">Xem cách hoạt động</a>
                </div>
                <p class="t-micro muted">Không cần thẻ. Không cam kết điểm số.</p>
            </div>

            <!-- Product mock: real UI, labelled as illustration in the caption. -->
            <figure class="hero__mock" aria-label="Minh hoạ giao diện bài chấm Writing">
                <div class="mock__chrome">
                    <span class="mock__dot"></span><span class="mock__dot"></span><span class="mock__dot"></span>
                    <span class="t-micro muted" style="margin-left:8px">enpractice.site/writing/submission</span>
                </div>
                <div class="mock__body">
                    <div class="between">
                        <span class="row g8">
                            <span class="skill-ic skill-ic--sm skill-ic--writing">${icon('pen', 18)}</span>
                            <span class="t-label">Writing Task 2</span>
                        </span>
                        <span class="band">6.5</span>
                    </div>
                    <div class="stack g8" style="margin-top:12px">
                        ${['Task Response', 'Coherence & Cohesion', 'Lexical Resource', 'Grammar'].map((c, i) => `
                            <div>
                                <div class="between"><span class="t-micro soft">${c}</span><span class="t-micro mono">${[6.5, 7, 6, 6.5][i]}</span></div>
                                ${bar([72, 78, 66, 72][i])}
                            </div>`).join('')}
                    </div>
                    <div class="verdict" style="margin-top:14px;padding:10px 12px">
                        ${lexi({ mood: 'think', size: 'xs' })}
                        <span class="t-micro">Đoạn 2 lặp "important" 3 lần — thử "crucial", "vital".</span>
                    </div>
                </div>
                <figcaption class="t-micro muted" style="padding:8px 12px;border-top:2px solid var(--border)">
                    Minh hoạ sản phẩm, không phải bài làm của người dùng thật.
                </figcaption>
            </figure>
        </div>
    </section>

    <!-- Four skills: unified crisp line icons + WCAG skill ink accents -->
    <section class="container section" id="skills">
        <div class="between wrap g16">
            <div>
                <h2 class="t-display">Bốn kỹ năng, một vòng lặp</h2>
                <p class="t-body soft" style="max-width:56ch;margin-top:8px">
                    Làm bài → nhận phản hồi có căn cứ → được gợi ý bài tiếp theo. Không phải bốn công cụ rời.
                </p>
            </div>
            <div class="hide-lg" style="width:170px">${art({ name: 'sceneJournal', size: 'scene' })}</div>
        </div>
        <div class="grid g-auto" style="margin-top:24px">
            ${[
                ['headphones', 'listening', 'Listening', 'Nghe theo section, xem transcript sau khi nộp.'],
                ['book',       'reading',   'Reading',   'Đọc bài và trả lời song song, có điều hướng câu hỏi.'],
                ['pen',        'writing',   'Writing',   'AI chấm theo 4 tiêu chí và sửa lỗi ngay trên bài.'],
                ['mic',        'speaking',  'Speaking',  'Ghi âm theo cue card, phân tích phát âm và độ trôi chảy.'],
            ].map(([ic, tone, t, d]) => `
                <article class="card card--edge pad-x">
                    <div class="between">
                        <span class="skill-ic skill-ic--${tone}">${icon(ic, 24)}</span>
                        <span class="chip chip--${tone}">${t}</span>
                    </div>
                    <h3 class="t-h3" style="margin-top:14px">${t}</h3>
                    <p class="t-body muted" style="margin-top:4px">${d}</p>
                </article>`).join('')}
        </div>
    </section>

    <!-- Vocabulary band: the second half of the product, asymmetric -->
    <section class="container section">
        <div class="band-split">
            <div class="card card--hero journal-paper pad-x" style="border-color:var(--teal)">
                <div class="between wrap g12">
                    <span class="chip chip--vocab">${icon('book', 14)} Từ vựng</span>
                    ${lexi({ mood: 'reading', size: 'md', label: 'Lexi đọc sổ từ vựng' })}
                </div>
                <h2 class="t-h2" style="margin-top:10px">Sổ tay từ vựng biết bạn quên từ nào</h2>
                <p class="t-body soft" style="margin-top:8px">
                    Lưu từ khi đang đọc, gắn thẻ, và ôn lại theo lịch ngắt quãng.
                    Từ hay sai sẽ tự quay lại nhiều hơn.
                </p>
                <div class="row g8 wrap" style="margin-top:16px">
                    <span class="chip chip--teal">Ôn ngắt quãng</span>
                    <span class="chip chip--vocab">Tra từ bằng AI</span>
                    <span class="chip chip--listening">Test do AI tạo</span>
                </div>
            </div>
            <div class="stack g16">
                ${[
                    ['07-vocabulary-check.html', 'search', 'Tra từ &amp; hỏi AI', 'Giải thích theo ngữ cảnh bài bạn đang đọc.'],
                    ['12-dictionary.html', 'book', 'Sổ tay cá nhân', 'Lưu, gắn thẻ, ghi chú, theo dõi mức độ nhớ.'],
                    ['13-dictionary-review.html', 'target', 'Ôn flashcard', 'Thẻ lật, 4 mức nhớ, lặp lại ngắt quãng.'],
                ].map(([h, ic, t, d]) => `
                    <a class="card card--edge pad row g16" href="${h}" style="color:inherit">
                        <span class="row" style="width:44px;height:44px;display:grid;place-items:center;border-radius:var(--r-control);background:var(--surface-alt);color:var(--teal)">${icon(ic, 22)}</span>
                        <span class="grow"><strong class="t-h3" style="display:block">${t}</strong><span class="t-micro muted">${d}</span></span>
                        ${icon('arrowRight', 18)}
                    </a>`).join('')}
            </div>
        </div>
    </section>

    <!-- How it works: 3 steps, numbered by real sequence -->
    <section class="container section" id="how">
        <h2 class="t-display">Cách hoạt động</h2>
        <ol class="steps" style="margin-top:24px">
            ${[
                ['Làm một bài ngắn', 'Chọn kỹ năng hoặc để hệ thống gợi ý theo mục tiêu band của bạn.'],
                ['Nhận phản hồi có căn cứ', 'Writing và Speaking được chấm theo tiêu chí IELTS, kèm lý do cụ thể.'],
                ['Theo lộ trình', 'Điểm yếu được đưa vào kế hoạch ngày. XP và báo cáo tuần giữ nhịp.'],
            ].map(([t, d], i) => `
                <li class="step">
                    <span class="step__num mono">${i + 1}</span>
                    <div><h3 class="t-h3">${t}</h3><p class="t-body muted" style="margin-top:4px">${d}</p></div>
                </li>`).join('')}
        </ol>
    </section>

    <!-- Free boundary: must be honest, per PRODUCT.md -->
    <section class="container section" id="free">
        <div class="card card--hero pad-x" style="border-color:var(--border-strong)">
            <div class="free-split">
                <div>
                    <h2 class="t-h2">Học cốt lõi miễn phí</h2>
                    <p class="t-body soft" style="margin-top:8px;max-width:52ch">
                        Bạn được cấp credit miễn phí đủ cho phần học cốt lõi. Credit chỉ dùng cho
                        các hành động AI tốn chi phí thật, và bảng phí được công khai trong ví.
                    </p>
                </div>
                <ul class="stack g12" style="min-width:260px">
                    ${[
                        ['check', 'Làm đề Listening &amp; Reading'],
                        ['check', 'Sổ tay từ vựng &amp; ôn ngắt quãng'],
                        ['check', 'Báo cáo tiến độ hằng tuần'],
                        ['coin', 'Hành động AI tốn credit (có bảng phí)'],
                    ].map(([ic, t]) => `<li class="row g12"><span style="color:var(--teal)">${icon(ic, 18)}</span><span class="t-body">${t}</span></li>`).join('')}
                </ul>
            </div>
        </div>
    </section>

    <!-- FAQ: 4 real questions, answers open by default on the first -->
    <section class="container section" id="faq">
        <h2 class="t-display">Câu hỏi thường gặp</h2>
        <div class="stack g12" style="margin-top:20px;max-width:820px">
            ${[
                ['Trải nghiệm học cốt lõi có thật sự miễn phí không?', 'Có. Bạn được cấp đủ credit miễn phí cho phần học cốt lõi để bắt đầu.'],
                ['AI chấm Writing có đáng tin không?', 'Bài được chấm theo 4 tiêu chí IELTS và luôn kèm lý do cùng đoạn cụ thể. Bạn nên xem đây là phản hồi luyện tập, không phải điểm thi chính thức.'],
                ['Có cần cài app không?', 'Không. Đây là web app, có thể thêm vào màn hình chính để nhận nhắc học. Speaking cần micro và kết nối HTTPS.'],
                ['Tôi tự học, không có giáo viên — có phù hợp không?', 'Đây chính là nhóm người dùng sản phẩm được làm cho: phản hồi trên bài của bạn và một lý do cụ thể để quay lại ngày mai.'],
            ].map(([q, a], i) => `
                <details class="faq" ${i === 0 ? 'open' : ''}>
                    <summary class="t-h3">${q}</summary>
                    <p class="t-body muted" style="margin-top:8px">${a}</p>
                </details>`).join('')}
        </div>
    </section>

    <section class="container section">
        <div class="cta-band journal-paper">
            ${lexi({ mood: 'congrats', size: 'lg', label: 'Lexi cổ vũ' })}
            <div class="grow">
                <h2 class="t-display" style="font-size:2rem">Bắt đầu bài đầu tiên hôm nay</h2>
                <p class="t-body soft">Mất khoảng 10 phút. Không cần thẻ.</p>
            </div>
            <span class="passport-stamp passport-stamp--teal hide-lg">${art({ name: 'stampPassport', size: 'xs' })}<strong class="t-micro">Hành trình mới</strong></span>
            <a class="btn btn--primary btn--lg" href="02-login.html">Bắt đầu miễn phí</a>
        </div>
    </section>

    <footer class="landing__foot">
        <div class="container row g24 wrap between">
            <div class="row g8">${lexi({ mood: 'idle', size: 'xs' })}<strong class="t-label">EN Practice</strong></div>
            <nav class="row g24 wrap" aria-label="Chân trang">
                <a class="t-micro muted" href="01-landing.html">Giới thiệu</a>
                <a class="t-micro muted" href="#faq">Hỏi đáp</a>
                <a class="t-micro muted" href="35-settings.html">Cài đặt</a>
            </nav>
            <span class="t-micro muted">© 2026 enpractice.site</span>
        </div>
    </footer>
</div>`,
    style: `
.landing__nav { position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 2px solid var(--border); }
.landing__nav .container { min-height: 68px; }
.hero { display: grid; grid-template-columns: 1.05fr .95fr; gap: 48px; align-items: center; padding: 56px 0 72px; }
@media (max-width: 1023px) { .hero { grid-template-columns: 1fr; gap: 32px; padding: 32px 0 40px; } }
.hero__copy { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
.hero__mock { margin: 0; background: var(--surface); border: 2px solid var(--border-strong); border-radius: var(--r-hero); overflow: hidden; box-shadow: 0 6px 0 -2px var(--border), 0 28px 48px -28px rgb(20 35 43 / .4); }
.mock__chrome { display: flex; align-items: center; gap: 6px; padding: 10px 12px; border-bottom: 2px solid var(--border); background: var(--surface-alt); }
.mock__dot { width: 10px; height: 10px; border-radius: 999px; background: var(--border-strong); }
.mock__body { padding: 16px; }
.section { padding: 64px 0; }
@media (max-width: 767px) { .section { padding: 40px 0; } }
.skill__icon { display: grid; place-items: center; width: 52px; height: 52px; border-radius: var(--r-control); background: var(--teal-soft); color: var(--teal); }
.band-split { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 1023px) { .band-split { grid-template-columns: 1fr; } }
.steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 0; list-style: none; }
@media (max-width: 767px) { .steps { grid-template-columns: 1fr; } }
.step { display: flex; gap: 14px; }
.step__num { flex: 0 0 auto; width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--r-chip); background: var(--amber); color: var(--on-amber); font-weight: 700; }
.free-split { display: flex; gap: 32px; justify-content: space-between; flex-wrap: wrap; }
.faq { background: var(--surface); border: 2px solid var(--border); border-radius: var(--r-card); padding: 16px 18px; box-shadow: 0 4px 0 0 var(--border); }
.faq summary { cursor: pointer; list-style: none; }
.faq summary::-webkit-details-marker { display: none; }
.faq[open] summary { color: var(--teal); }
.cta-band { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; padding: 28px; border-radius: var(--r-hero); background: var(--teal-soft); border: 2px solid var(--teal); }
.landing__foot { border-top: 2px solid var(--border); background: var(--surface); padding: 24px 0; }
`,
},

/* ==================================================================== 02 */
'02-login': {
    file: '02-login.html',
    title: 'Đăng nhập / Đăng ký',
    subtitle: 'Auth · có guest trial',
    group: 'Marketing & Auth',
    note: 'Split panel · 1 cột dưới 1024px',
    body: `
<div class="auth">
    <aside class="auth__side hero-wash journal-paper">
        <a class="row g8" href="01-landing.html" style="color:inherit">
            ${lexi({ mood: 'hi', size: 'xs' })}<strong class="t-h3">EN Practice</strong>
        </a>
        <div class="grow" style="display:flex;flex-direction:column;justify-content:center;gap:20px">
            ${lexi({ mood: 'hi', size: 'lg', label: 'Lexi chào bạn' })}
            <h2 class="t-display" style="font-size:2rem">Chào bạn, mình là Lexi.</h2>
            <p class="t-body-lg soft" style="max-width:36ch">
                Mình sẽ giữ nhịp học cho bạn và chỉ ra lỗi trên chính bài bạn làm.
            </p>
            <ul class="stack g12">
                ${[
                    'Phản hồi theo tiêu chí chấm IELTS',
                    'Sổ tay từ vựng biết bạn quên từ nào',
                    'Kế hoạch ngày gọn trong 10 phút',
                ].map((t) => `<li class="row g12"><span style="color:var(--teal)">${icon('check', 18)}</span><span class="t-body">${t}</span></li>`).join('')}
            </ul>
        </div>
        <p class="t-micro muted">Đây là minh hoạ giao diện. Không có số liệu người dùng thật.</p>
    </aside>

    <main class="auth__main" id="main">
        <div class="card card--raised pad-x auth__card">
            <div class="segmented" style="width:100%" role="tablist" aria-label="Chế độ">
                <button role="tab" aria-selected="true" data-act="toggle" style="flex:1">Đăng nhập</button>
                <button role="tab" aria-selected="false" data-act="toggle" style="flex:1">Đăng ký</button>
            </div>

            <h1 class="t-h1" style="margin-top:20px">Đăng nhập</h1>
            <p class="t-body muted" style="margin-top:4px">Tiếp tục lộ trình học của bạn.</p>

            <form class="stack g16" style="margin-top:20px" onsubmit="return false">
                <label class="field">
                    <span class="field__label">Email</span>
                    <input class="input" type="email" placeholder="ban@email.com" autocomplete="email" />
                </label>
                <label class="field">
                    <span class="field__label">Mật khẩu</span>
                    <input class="input" type="password" placeholder="Ít nhất 8 ký tự" autocomplete="current-password" />
                </label>
                <div class="between">
                    <label class="row g8 t-micro soft"><input type="checkbox" /> Ghi nhớ đăng nhập</label>
                    <a class="t-micro" href="02b-forgot-password.html">Quên mật khẩu?</a>
                </div>
                <button class="btn btn--primary btn--block btn--lg" type="submit">Đăng nhập</button>
            </form>

            <div class="or"><span>hoặc</span></div>

            <div class="stack g12">
                <button class="btn btn--ghost btn--block" type="button">${icon('search', 18)} Tiếp tục với Google</button>
                <a class="btn btn--ghost btn--block" href="04-home.html">Học thử không cần tài khoản</a>
            </div>
            <p class="t-micro muted" style="margin-top:12px;text-align:center">
                Chế độ học thử dùng AI trong hạn mức mỗi ngày và không lưu tiến độ.
            </p>
        </div>
    </main>
</div>`,
    style: `
.auth { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
.auth__side { padding: 40px; display: flex; flex-direction: column; gap: 20px; border-right: 2px solid var(--border); }
.auth__main { display: grid; place-items: center; padding: 32px 20px; background: var(--canvas); }
.auth__card { width: 100%; max-width: 460px; }
@media (max-width: 1023px) {
    .auth { grid-template-columns: 1fr; }
    .auth__side { display: none; }
}
.or { position: relative; text-align: center; margin: 20px 0; }
.or::before { content: ''; position: absolute; inset: 50% 0 auto; height: 2px; background: var(--border); }
.or span { position: relative; background: var(--surface); padding: 0 10px; font-size: .8125rem; color: var(--ink-muted); }
`,
},

/* =================================================================== 02b */
'02b-forgot-password': {
    file: '02b-forgot-password.html',
    title: 'Quên mật khẩu',
    subtitle: 'Nhập email → nhận liên kết',
    group: 'Marketing & Auth',
    note: 'Một ô, một hành động · trạng thái "đã gửi" giữ nguyên câu trả lời cho mọi email',
    body: `
<div class="auth">
    <aside class="auth__side hero-wash">
        <a class="row g8" href="01-landing.html" style="color:inherit">
            ${lexi({ mood: 'idle', size: 'xs' })}<strong class="t-h3">EN Practice</strong>
        </a>
        <div class="grow" style="display:flex;flex-direction:column;justify-content:center;gap:20px">
            ${lexi({ mood: 'idle', size: 'lg', label: 'Lexi' })}
            <h2 class="t-display" style="font-size:2rem">Không vào được cũng không mất gì.</h2>
            <p class="t-body-lg soft" style="max-width:36ch">
                Tiến độ học nằm trong tài khoản, nên việc cần làm chỉ là lấy lại đường vào — không phải học lại.
            </p>
        </div>
        <p class="t-micro muted">Đây là minh hoạ giao diện. Không có số liệu người dùng thật.</p>
    </aside>

    <main class="auth__main" id="main">
        <div class="card card--raised pad-x auth__card">
            <a class="row g8 t-micro soft" href="02-login.html">${icon('arrowLeft', 16)} Quay lại đăng nhập</a>

            <h1 class="t-h1" style="margin-top:16px">Quên mật khẩu</h1>
            <p class="t-body muted" style="margin-top:4px">
                Nhập email bạn đã đăng ký. Chúng tôi gửi một liên kết để bạn đặt mật khẩu mới.
            </p>

            <form class="stack g16" style="margin-top:20px" onsubmit="return false">
                <label class="field">
                    <span class="field__label">Email</span>
                    <input class="input" type="email" placeholder="ban@email.com" autocomplete="email" />
                </label>
                <button class="btn btn--primary btn--block btn--lg" type="submit">Gửi liên kết</button>
            </form>

            <div class="verdict" style="margin-top:16px;border-color:var(--info);background:color-mix(in srgb,var(--info) 10%,var(--surface));box-shadow:0 4px 0 0 var(--info)">
                <span style="color:var(--info)">${icon('info', 18)}</span>
                <span class="t-micro">Liên kết có hiệu lực 30 phút và chỉ dùng được một lần.</span>
            </div>
        </div>
    </main>
</div>`,
    style: `
.auth { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
.auth__side { padding: 40px; display: flex; flex-direction: column; gap: 20px; border-right: 2px solid var(--border); }
.auth__main { display: grid; place-items: center; padding: 32px 20px; background: var(--canvas); }
.auth__card { width: 100%; max-width: 460px; }
@media (max-width: 1023px) {
    .auth { grid-template-columns: 1fr; }
    .auth__side { display: none; }
}
`,
},

/* =================================================================== 02c */
'02c-reset-password': {
    file: '02c-reset-password.html',
    title: 'Đặt mật khẩu mới',
    subtitle: 'Từ liên kết trong email',
    group: 'Marketing & Auth',
    note: 'Nói rõ hậu quả: đổi xong mọi thiết bị khác bị đăng xuất',
    body: `
<div class="auth">
    <aside class="auth__side hero-wash">
        <a class="row g8" href="01-landing.html" style="color:inherit">
            ${lexi({ mood: 'idle', size: 'xs' })}<strong class="t-h3">EN Practice</strong>
        </a>
        <div class="grow" style="display:flex;flex-direction:column;justify-content:center;gap:20px">
            ${lexi({ mood: 'explain', size: 'lg', label: 'Lexi' })}
            <h2 class="t-display" style="font-size:2rem">Mật khẩu mới, phiên cũ đóng lại.</h2>
            <p class="t-body-lg soft" style="max-width:36ch">
                Nếu ai đó đang dùng tài khoản của bạn, bước này chấm dứt việc đó ngay — không phải chờ thiết bị kia tự hết phiên.
            </p>
        </div>
        <p class="t-micro muted">Đây là minh hoạ giao diện. Không có số liệu người dùng thật.</p>
    </aside>

    <main class="auth__main" id="main">
        <div class="card card--raised pad-x auth__card">
            <h1 class="t-h1">Đặt mật khẩu mới</h1>
            <p class="t-body muted" style="margin-top:4px">Tối thiểu 8 ký tự.</p>

            <form class="stack g16" style="margin-top:20px" onsubmit="return false">
                <label class="field">
                    <span class="field__label">Mật khẩu mới</span>
                    <input class="input" type="password" placeholder="Ít nhất 8 ký tự" autocomplete="new-password" />
                </label>
                <label class="field">
                    <span class="field__label">Nhập lại mật khẩu mới</span>
                    <input class="input" type="password" autocomplete="new-password" />
                </label>
                <button class="btn btn--primary btn--block btn--lg" type="submit">Lưu mật khẩu mới</button>
            </form>

            <div class="verdict" style="margin-top:16px">
                <span style="color:var(--teal)">${icon('shield', 18)}</span>
                <span class="t-micro">Lưu xong, mọi thiết bị khác sẽ được đăng xuất. Liên kết này cũng hết hiệu lực.</span>
            </div>
        </div>
    </main>
</div>`,
    style: `
.auth { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
.auth__side { padding: 40px; display: flex; flex-direction: column; gap: 20px; border-right: 2px solid var(--border); }
.auth__main { display: grid; place-items: center; padding: 32px 20px; background: var(--canvas); }
.auth__card { width: 100%; max-width: 460px; }
@media (max-width: 1023px) {
    .auth { grid-template-columns: 1fr; }
    .auth__side { display: none; }
}
`,
},

/* =================================================================== 02d */
'02d-verify-email': {
    file: '02d-verify-email.html',
    title: 'Xác thực email',
    subtitle: 'Sau đăng ký — chờ xác nhận',
    group: 'Marketing & Auth',
    note: 'Email hiển thị đã che một phần · gửi lại có cooldown 60 giây',
    body: `
<div class="auth">
    <aside class="auth__side hero-wash">
        <a class="row g8" href="01-landing.html" style="color:inherit">
            ${lexi({ mood: 'idle', size: 'xs' })}<strong class="t-h3">EN Practice</strong>
        </a>
        <div class="grow" style="display:flex;flex-direction:column;justify-content:center;gap:20px">
            ${lexi({ mood: 'curious', size: 'lg', label: 'Lexi' })}
            <h2 class="t-display" style="font-size:2rem">Một bước nữa thôi.</h2>
            <p class="t-body-lg soft" style="max-width:36ch">
                Xác thực email để chúng tôi biết địa chỉ này là của bạn — đó cũng là đường duy nhất để lấy lại mật khẩu sau này.
            </p>
        </div>
        <p class="t-micro muted">Đây là minh hoạ giao diện. Không có số liệu người dùng thật.</p>
    </aside>

    <main class="auth__main" id="main">
        <div class="card card--raised auth__card" style="padding:28px;text-align:center">
            <span style="display:inline-flex;color:var(--teal)">${icon('user', 40)}</span>
            <h1 class="t-h1" style="margin-top:12px">Kiểm tra hộp thư</h1>
            <p class="t-body muted" style="margin-top:6px">
                Chúng tôi đã gửi liên kết xác nhận tới <strong>mi***@example.com</strong>.
            </p>

            <div class="stack g12" style="margin-top:20px">
                <button class="btn btn--ghost btn--block" type="button">${icon('refresh', 18)} Gửi lại email</button>
            </div>

            <p class="t-micro muted" style="margin-top:14px">
                Chưa thấy email? Kiểm tra mục Spam. Có thể gửi lại sau 60 giây.
            </p>
            <p class="t-micro muted" style="margin-top:6px">
                <a href="02-login.html">Đăng nhập bằng tài khoản khác</a>
            </p>
        </div>
    </main>
</div>`,
    style: `
.auth { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
.auth__side { padding: 40px; display: flex; flex-direction: column; gap: 20px; border-right: 2px solid var(--border); }
.auth__main { display: grid; place-items: center; padding: 32px 20px; background: var(--canvas); }
.auth__card { width: 100%; max-width: 460px; }
@media (max-width: 1023px) {
    .auth { grid-template-columns: 1fr; }
    .auth__side { display: none; }
}
`,
},

/* ==================================================================== 03 */
'03-onboarding': {
    file: '03-onboarding.html',
    title: 'Onboarding lần đầu',
    subtitle: '4 bước · Lexi dẫn dắt',
    group: 'Marketing & Auth',
    note: 'Không có nav · 1 quyết định mỗi bước',
    body: `
<div class="onb">
    <header class="onb__bar">
        <div class="row g12" style="width:100%;max-width:760px;margin-inline:auto">
            <span class="t-micro muted">Bước 1 / 4</span>
            <div class="grow">${bar(25)}</div>
            <a class="t-micro muted" href="04-home.html">Bỏ qua</a>
        </div>
    </header>

    <main class="onb__main journal-paper" id="main">
        <div class="row g16" style="align-items:flex-end;justify-content:center;margin-bottom:8px">
            ${lexi({ mood: 'hi', size: 'xl', label: 'Lexi chào bạn' })}
            <div class="bubble bubble--lexi bubble--left" style="max-width:280px">
                Mục tiêu band của bạn là bao nhiêu? Mình sẽ chọn bài vừa sức.
            </div>
        </div>

        <h1 class="t-display" style="text-align:center">Bạn đang nhắm band nào?</h1>
        <p class="t-body muted" style="text-align:center;max-width:48ch;margin:8px auto 0">
            Chọn một mục tiêu. Bạn đổi được bất cứ lúc nào trong phần Cá nhân.
        </p>

        <div class="onb__options" data-group>
            ${[
                ['5.0 – 5.5', 'Nền tảng · xây thói quen học'],
                ['6.0 – 6.5', 'Mục tiêu phổ biến nhất'],
                ['7.0 – 7.5', 'Cần độ chính xác cao'],
                ['Chưa xác định', 'Để Lexi gợi ý sau bài đầu tiên'],
            ].map(([b, d], i) => `
                <button class="onb__opt" type="button" data-act="select" aria-pressed="${i === 1}">
                    <span class="band">${b}</span>
                    <span class="grow"><strong class="t-h3" style="display:block">${b}</strong><span class="t-micro muted">${d}</span></span>
                    <span class="onb__radio" aria-hidden="true">${i === 1 ? icon('check', 16) : ''}</span>
                </button>`).join('')}
        </div>
    </main>

    <footer class="onb__foot">
        <div class="row g12" style="width:100%;max-width:760px;margin-inline:auto">
            <button class="btn btn--ghost" type="button" disabled>Quay lại</button>
            <div class="grow"></div>
            <a class="btn btn--primary btn--lg" href="04-home.html">Tiếp tục ${icon('arrowRight', 18)}</a>
        </div>
    </footer>
</div>`,
    style: `
.onb { min-height: 100vh; display: flex; flex-direction: column; }
.onb__bar { padding: 16px 20px; border-bottom: 2px solid var(--border); }
.onb__main { flex: 1; padding: 40px 20px; display: flex; flex-direction: column; align-items: center; }
.onb__options { width: 100%; max-width: 560px; margin-top: 28px; display: flex; flex-direction: column; gap: 12px; }
.onb__opt {
    display: flex; align-items: center; gap: 14px; width: 100%; min-height: 76px; padding: 14px 16px;
    border: 2px solid var(--border-strong); border-radius: var(--r-card); background: var(--surface);
    color: inherit; text-align: left; cursor: pointer; box-shadow: 0 4px 0 0 var(--border-strong);
    transition: transform 90ms var(--ease-out), box-shadow 90ms var(--ease-out);
}
.onb__opt:active { transform: translateY(4px); box-shadow: 0 0 0 0 var(--border-strong); }
.onb__opt[aria-pressed='true'] { border-color: var(--teal); background: var(--teal-soft); box-shadow: 0 4px 0 0 var(--teal-strong); }
.onb__radio { width: 26px; height: 26px; border-radius: 999px; border: 2px solid var(--border-strong); display: grid; place-items: center; color: var(--teal); }
.onb__opt[aria-pressed='true'] .onb__radio { border-color: var(--teal); background: var(--teal); color: var(--on-teal); }
.onb__foot { padding: 16px 20px; border-top: 2px solid var(--border); background: var(--surface); }
`,
},

};
