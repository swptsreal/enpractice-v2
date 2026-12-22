# Hệ thống Học Từ vựng Theo Chủ đề, Độ khó & Lộ trình (Multi-Path) — Design & Data Contract

Đồng hành cùng [SCREENS-V2.md](SCREENS-V2.md) và [DESIGN-V2.md](DESIGN-V2.md).  
Mockup: `mockup/06-path.html` (Multi-Path), `mockup/06b-vocabulary-path.html`, `mockup/06c-vocabulary-lesson.html`, `mockup/06d-vocabulary-lesson-result.html`, `mockup/08b-vocabulary-topics.html`, `mockup/08c-vocabulary-topic-detail.html`, `mockup/12-dictionary.html`.

**Trạng thái:** PRD v1.0 đã duyệt — sẵn sàng cho thiết kế Mockup, cập nhật Spec, triển khai Backend và Frontend.  
**Quy trình bắt buộc ([AGENTS.md](../AGENTS.md)):** `Mockup (_design/mockup/_src/)` → `Spec (_design/SCREENS-V2.md)` → `Backend Contract` → `Frontend Code`.

---

## 1. Bảng Quyết định Đã Chốt (Decision Log)

| # | Nhánh quyết định | Phương án chốt |
|---|---|---|
| D1 | **Phân loại & Độ khó** | Kết hợp **Track theo mục tiêu** (*Nền tảng A2–B1*, *IELTS 5.5–6.5*, *IELTS 7.0+*, mở rộng vô hạn) và **nhãn CEFR (`A1`–`C2`)** trên từng Chủ đề & từng Mục từ. |
| D2 | **Hai bề mặt tách biệt** | (1) **Lộ trình Từ vựng**: học **tuần tự, không nhảy cóc** (xong bài trước mở bài sau). (2) **Chủ đề & Ôn tập tự do (`/vocabulary/topics`)**: duyệt và ôn tập tự do theo bất kỳ chủ đề/độ khó nào. |
| D3 | **Kiến trúc Multi-Path** | Nâng cấp **`/path` thành cổng Multi-Path** (thanh chuyển: *Lộ trình IELTS* · *Lộ trình Từ vựng* · sẵn sàng mở rộng thêm Ngữ pháp, Writing, Speaking...). |
| D4 | **Điểm khởi đầu theo trình độ** | Cho người học **chọn Track khởi đầu** (gợi ý sẵn theo mục tiêu Onboarding `targetIeltsBand`), bên trong Track đi tuần tự không nhảy cóc. *Placement Test* đặt ở Phase C. |
| D5 | **Đa Track & Đồng bộ từ trùng** | Lưu tiến độ độc lập cho nhiều Track, cho chuyển đổi linh hoạt (1 Track đang ưu tiên hiển thị ở Home/Daily Plan). Từ trùng nhau giữa các Track **tự động đồng bộ trạng thái đã học** qua `canonical_word_id`. |
| D6 | **Cấu trúc phiên học (MVP)** | **Micro-loop 3–4 từ/nhóm**: Thẻ giới thiệu từ → Thực hành ngay (**Trắc nghiệm nghĩa + Điền ngữ cảnh + Nghe chọn/gõ từ**) → **Lặp lại từ sai cuối bài** (retry queue). |
| D7 | **Hành động ở màn Chủ đề** | Xem toàn bộ danh sách từ (IPA, nghĩa, phát âm, trạng thái nhớ) + **3 hành động**: (1) Ôn nhanh chủ đề (MCQ/Cloze), (2) Ôn Flashcard SRS lọc theo chủ đề, (3) Tạo bài Test từ chủ đề này. |
| D8 | **Liên thông Sổ tay & SRS** | Hoàn thành bài học trong Lộ trình → **tự động đưa từ vào vòng đời SRS** và hiển thị trong Sổ tay (`/dictionary`) kèm **nhãn nguồn** (`Từ lộ trình` vs `Tự tra cứu`) và **tag Chủ đề / CEFR**. |
| D9 | **Credit, XP & Ngưỡng đạt** | **Miễn phí 100% (0 credit)** cho học Lộ trình & Ôn theo Chủ đề. Thưởng **XP thật** khi hoàn thành bài & Checkpoint (**≥80% đạt mốc**, làm lại không giới hạn). Chỉ tốn credit khi chủ động bấm *Hỏi AI giải thích sâu* hoặc *Sinh đề AI*. |
| D10 | **Dữ liệu, Audio & Mở rộng** | **MVP**: Seed kho chuẩn qua **JSON/Migration** (~450–600 từ, 3 Track, ~15 Chủ đề) trên schema mở rộng; **Audio** dùng TTS server hiện có (`speechApi`) có **cache URL**. Trang Admin CRUD/Import trên `en-practice-admin` triển khai ở Phase B. |

---

## 2. Kiến trúc Nội dung & Multi-Path

### 2.1 Cổng Multi-Path (`/path`)
`/path` mở rộng thành bề mặt chứa nhiều lộ trình song song thông qua **Path Switcher** ở đầu trang:
- **Lộ trình IELTS** (`/path` hoặc `/path?tab=ielts`) — giữ nguyên toàn bộ cơ chế từ [LEARNING-PATH.md](LEARNING-PATH.md).
- **Lộ trình Từ vựng** (`/path?tab=vocabulary`) — chọn Track mục tiêu và học tuần tự theo chuỗi bài.
- Các lộ trình tương lai (Ngữ pháp, Writing, Speaking...) cắm vào cùng switcher mà không làm phình thanh điều hướng.

### 2.2 Mô hình Kho Từ vựng 4 Tầng
1. **Track (`vocab_tracks`)**: Lộ trình theo mục tiêu (VD: `Nền tảng A2–B1`, `IELTS 5.5–6.5`, `IELTS 7.0+`).
2. **Topic (`vocab_topics` + `vocab_track_topics`)**: Chủ đề gắn nhãn CEFR (`A2`, `B1`, `B2`, `C1`), quan hệ N-N với Track kèm `order_index` riêng cho từng Track.
3. **Lesson (`vocab_lessons`)**: Đơn vị hoàn thành nhỏ (`5–8 từ`, `3–5 phút`, `lesson_type = LEARN | CHECKPOINT`).
4. **Canonical Word (`vocab_words` + `vocab_lesson_words`)**: Nguồn sự thật duy nhất cho mỗi mục từ chuẩn (`normalized_word` unique), tách hoàn toàn khỏi bảng tiến độ cá nhân để sửa/mở rộng kho từ không mất lịch sử SRS.

---

## 3. Bản đồ Route & Mockup

| Route | Frame Mockup | Layout | Chrome |
|---|---|---|---|
| `/path` (tab IELTS) | `06-path.html` *(cập nhật)* | Focus | App Shell |
| `/path?tab=vocabulary` | `06b-vocabulary-path.html` *(mới)* | Focus | App Shell |
| `/vocabulary/lessons/:lessonId` | `06c-vocabulary-lesson.html` *(mới)* | Take | ProviderLayout (không shell) |
| `/vocabulary/lessons/:lessonId/result` | `06d-vocabulary-lesson-result.html` *(mới)* | Focus | App Shell |
| `/vocabulary/topics` | `08b-vocabulary-topics.html` *(mới)* | List | App Shell |
| `/vocabulary/topics/:topicSlug` | `08c-vocabulary-topic-detail.html` *(mới)* | Focus | App Shell |
| `/vocabulary/topics/:topicSlug/practice` | Dùng chung layout `06c` (chế độ ôn nhanh) | Take | ProviderLayout (không shell) |
| `/dictionary` *(cập nhật)* | `12-dictionary.html` *(cập nhật)* | List + Aside | App Shell |
| `/dictionary/review?topicId=...` | `13-dictionary-review.html` *(hiện có)* | Take | Không shell |
| `/vocabulary` *(cập nhật nguồn chủ đề)* | `08-vocabulary-list.html` *(hiện có)* | List | App Shell |

---

## 4. Hợp đồng Dữ liệu & API Backend (`en-practice-be`)

### 4.1 Lược đồ DB mới / mở rộng
- `vocab_tracks(id, slug, title, description, category, cefr_min, cefr_max, target_band_min, target_band_max, sort_order, status, version)`
- `vocab_topics(id, slug, title, subtitle, cefr_level, icon_key, tags_json, status)`
- `vocab_track_topics(track_id, topic_id, order_index)`
- `vocab_lessons(id, topic_id, title, lesson_type, order_index, estimated_minutes, xp_reward)`
- `vocab_words(id, word, normalized_word, phonetic, part_of_speech, cefr_level, meaning_vi, meaning_en, explanation_vi, example_sentence, example_vi, collocations_json, synonyms_json, audio_url, distractor_pool_json)`
- `vocab_lesson_words(lesson_id, word_id, order_index, cloze_sentence, cloze_answer)`
- `user_vocab_tracks(user_id, track_id, is_active, started_at, last_studied_at)`
- `user_vocab_lesson_progress(user_id, lesson_id, status, best_accuracy, attempts_count, completed_at, xp_awarded)`
- `user_dictionary` *(mở rộng)*: `canonical_word_id` (nullable FK), `source_type` (`MANUAL` | `CURRICULUM`), `topic_id` (nullable FK), `cefr_level`.

### 4.2 Endpoints REST chính
1. `GET /api/vocab/tracks` — Danh sách Track kèm tiến độ thật của người dùng và `recommended` suy từ `targetIeltsBand` (Onboarding).
2. `PUT /api/vocab/tracks/{trackId}/activate` — Đổi Track ưu tiên (bảo lưu tiến độ mọi Track khác).
3. `GET /api/vocab/tracks/{trackId}/path` — Cây `topics[] → lessons[]` kèm `state` (`DONE | CURRENT | LOCKED`) do server tính toán theo luật tuần tự không nhảy cóc.
4. `POST /api/vocab/lessons/{lessonId}/start` — Kiểm tra quyền mở khóa (trả `403` nếu bài đang khóa), trả payload micro-loop (Intro + MCQ + Cloze + Audio).
5. `POST /api/vocab/lessons/{lessonId}/complete` — Nhận `{ wordResults: [{ wordId, wrongCount, audioSkipped }], durationSeconds }`:
   - Kiểm tra ngưỡng Checkpoint `>= 80%` (làm lại không giới hạn lượt, 0 credit).
   - Cập nhật `user_vocab_lesson_progress` & cộng XP (idempotent).
   - Upsert toàn bộ từ vào `user_dictionary` theo `(user_id, normalized_word)`: giữ nguyên `proficiencyLevel` cao hơn và ghi chú cá nhân nếu từ đã tồn tại; từ trả lời đúng ngay khởi tạo `level 1`, từ từng sai khởi tạo `level 0` (ôn sớm sau 4 giờ).
   - Trả về summary + `syncedWords[]` + `nextLessonId`.
6. `GET /api/vocab/topics` — Danh sách chủ đề lọc theo `trackId`, `cefrLevel`, `status`, `keyword` (phân trang `PageResponse`).
7. `GET /api/vocab/topics/{slug}` — Chi tiết chủ đề + thống kê thật (`newCount`, `learningCount`, `masteredCount`) + danh sách từ kèm trạng thái nhớ cá nhân.
8. `POST /api/vocab/topics/{slug}/quick-practice` — Tạo bộ câu hỏi ôn nhanh (MCQ/Cloze, 0 credit), không ảnh hưởng trạng thái khóa node lộ trình.
9. `POST /api/vocab/topics/{slug}/save-word/{wordId}` — Lưu lẻ 1 từ vào Sổ tay.
10. Mở rộng hiện có: `GET /api/dictionary` và `GET /api/dictionary/due-review` hỗ trợ `sourceType`, `topicId`, `cefrLevel`; `POST /api/vocabulary-tests/generate` hỗ trợ `topicIds[]`.

---

## 5. Phân kỳ Triển khai

- **Phase A (MVP)**: Seed 3 Track (~15 Chủ đề, ~450–600 từ + audio cache) + Multi-Path (`/path`, `/path?tab=vocabulary`) + Micro-loop Lesson + Checkpoint + Thư viện Chủ đề & Ôn nhanh (`/vocabulary/topics`, `/vocabulary/topics/:slug`) + Đồng bộ Sổ tay/SRS + Bộ lọc nguồn ở `/dictionary` + Gợi ý Daily Plan ở `/home`.
- **Phase B**: Vocabulary CMS trên `en-practice-admin` (CRUD + Bulk Import JSON/CSV) + Dạng bài Collocation/Word Family + Gợi ý dùng từ mới học trong Writing/Speaking.
- **Phase C**: Vocabulary Placement Test đầu vào + Mở rộng thêm Track & Path mới (Ngữ pháp, Giao tiếp, IELTS 7.5–8.5) + AI tạo đoạn đọc hiểu chứa từ vừa học (minh bạch credit).
