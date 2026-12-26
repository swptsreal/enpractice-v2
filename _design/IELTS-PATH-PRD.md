# Hệ thống Lộ trình Học IELTS Bài bản & Cá nhân hoá (Hybrid IELTS Path) — PRD & Design/Data Contract

Đồng hành cùng [LEARNING-PATH.md](LEARNING-PATH.md) (nền tảng v1), [VOCABULARY-SYSTEM.md](VOCABULARY-SYSTEM.md) (chuẩn kiến trúc Multi-Path đã triển khai), [SCREENS-V2.md](SCREENS-V2.md) và [DESIGN-V2.md](DESIGN-V2.md).

- **Trạng thái:** PRD v1.0 đã chốt yêu cầu cùng Product Owner (2026-12-25) — sẵn sàng cho bước thiết kế Mockup, cập nhật Spec, triển khai Backend và Frontend.
- **Quy trình bắt buộc ([AGENTS.md](../AGENTS.md)):** `Mockup (_design/mockup/_src/)` → `Spec (_design/SCREENS-V2.md)` → `Backend Contract (en-practice-be)` → `Frontend Code (en-practice-v2)` → `Verify & Playwright`.

---

## 1. Bối cảnh, Vấn đề & Hiện trạng Hệ thống

### 1.1 Bài toán người học
Người học IELTS vào web hiện tại đã có đủ công cụ luyện 4 kỹ năng (Reading, Listening, Writing, Speaking), Sổ tay SRS và Lộ trình Từ vựng hoàn chỉnh. Tuy nhiên, phần **Lộ trình IELTS (`/path`)** vẫn ở phiên bản nền tảng đầu tiên ([LEARNING-PATH.md](LEARNING-PATH.md)), dẫn tới 5 điểm nghẽn lớn khiến người học **không biết mình đang ở đâu và cần đi hướng nào để tăng band**:

1. **Mù toàn cảnh hành trình:** `GET /api/learning-path` chỉ trả về đúng 1 `unit` hiện tại và 1 thẻ `nextUnit` tĩnh. Người học không nhìn thấy toàn bộ bản đồ các chặng từ trình độ hiện tại tới band mục tiêu.
2. **Thiếu khung chương trình rõ ràng:** `LearningPathPlanner` gom toàn bộ câu hỏi một kỹ năng vào duy nhất 1 unit và sắp xếp lại liên tục theo độ chính xác; Speaking gom cả 23 topic thành đúng 1 node; không phân tầng độ khó (`EASY → MEDIUM → HARD`) hay theo giai đoạn.
3. **Chưa khai thác mục tiêu cá nhân:** Hồ sơ đã lưu `targetIeltsBand`, `targetExamDate`, `dailyGoalMinutes`, `preferredSkill`, nhưng lộ trình hiện tại sinh ra giống nhau dù user đặt mục tiêu `5.5` hay `7.5`, còn `30 ngày` hay `6 tháng`.
4. **Thiếu bước học chiến thuật trước khi làm đề & ma sát credit:** Mọi node đều nhảy thẳng vào làm đề/nộp bài và tính credit (`IELTS_START`, `WRITING_START`, `SPEAKING_START`). Người mới chưa hiểu cách làm dạng bài dễ sai lặp lại hoặc hết credit giữa đường.
5. **Tách rời khỏi màn Home:** Kế hoạch ngày ở `/home` đang trộn ngẫu nhiên (`stableShuffle`) thay vì kéo trực tiếp bước tiếp theo từ Lộ trình IELTS.

### 1.2 Tài sản nội dung đã có sẵn trong hệ thống (đo trực tiếp từ PostgreSQL)

| Nguồn nội dung (`en-practice-be`) | Quy mô hiện có (published) | Phân bổ / Ghi chú |
|---|---|---|
| `ielts_tests` (Reading) | **8 đề** · 23 section · 75 passage · 285 câu | `EASY`: 1, `MEDIUM`: 7 · Phủ 9 dạng câu hỏi (`PASSAGE_COMPLETION`, `SINGLE_CHOICE`, `TRUE_FALSE_NOT_GIVEN`, `YES_NO_NOT_GIVEN`, `SENTENCE_COMPLETION`, `MULTIPLE_CHOICE`, `SUMMARY_COMPLETION`, `MAP_LABELING`, `MATCHING_HEADINGS`) |
| `ielts_tests` (Listening) | **7 đề** · 28 section · 43 passage · 265 câu | `MEDIUM`: 7 · Phủ 6 dạng câu hỏi (`PASSAGE_COMPLETION`, `SINGLE_CHOICE`, `FORM_COMPLETION`, `SENTENCE_COMPLETION`, `MULTIPLE_CHOICE`, `MAP_LABELING`) |
| `writing_tasks` | **22 đề** | Task 1: 8 (`EASY`: 6, `MEDIUM`: 2) · Task 2: 14 (`EASY`: 3, `MEDIUM`: 9, `HARD`: 2) |
| `writing_practice_sets` | **4 bộ** | Luyện viết từng câu có chấm điểm từng bước — hiện **chưa nối** vào Lộ trình IELTS |
| `speaking_topics` | **23 chủ đề** | Part 1: 12 (`EASY`) · Part 2: 6 (`MEDIUM`) · Part 3: 5 (`MEDIUM`: 2, `HARD`: 3) + hỗ trợ cả ghi âm 1 lượt và hội thoại AI (`speaking_conversations`) |
| `vocab_tracks` | **5 Track** (25 chủ đề, 100 bài, 450 từ) | Đã có sẵn `foundation-a2-b1`, `ielts-core-55-65`, `ielts-academic-70`, `academic-writing-ielts`, `workplace-b1-b2` |
| Dữ liệu đo lường thật | `ielts_answer_records`, `writing_submissions`, `speaking_attempts`, `user_profiles` | Có sẵn độ chính xác theo từng `question_type`, điểm 4 tiêu chí Writing (TR/CC/LR/GRA) & Speaking (FLU/LR/GRA/PRO), và mục tiêu học tập |

---

## 2. Bảng Quyết định Đã Chốt (Decision Log)

| # | Trục quyết định | Phương án đã chốt |
|---|---|---|
| **D1** | **Mô hình xương sống** | **Hybrid (Khung chuẩn + Cá nhân hoá):** Tổ chức theo **Track mục tiêu Band** → các **Chặng (Stage)** cố định đi từ nền tảng đến thi thử; đồng thời chèn/gắn ưu tiên **bài củng cố (Remedial)** theo điểm yếu thật đo từ lịch sử làm bài, **không làm xáo trộn** cấu trúc tổng thể của lộ trình. |
| **D2** | **Điểm xuất phát & Diagnostic** | **2 lối vào song song:** (1) Chọn thẳng Track (gợi ý sẵn từ `targetIeltsBand` ở Onboarding), HOẶC (2) Làm **Đánh giá đầu vào IELTS (Quick Diagnostic, 0 credit)**: phần cốt lõi gồm **Mini Reading + Mini Listening** (~10 phút, chấm tức thì) + phần **Writing ngắn / Speaking Part 1 tùy chọn bỏ qua** → trả về điểm mạnh/yếu & gợi ý Track. |
| **D3** | **Cấu trúc học trong Chặng** | **Chu trình 3 bước:** (1) **Strategy Micro-Lesson** (3–4 thẻ tương tác ngắn 2–3 phút, miễn phí, seed JSON — không viết blog dài chữ) → (2) **Luyện tập phân tầng** (Drill dạng bài → Passage/Section; Writing câu → Task; Speaking Part 1 → Part 2/3 & Hội thoại) → (3) **Checkpoint cuối chặng** (bài tổng hợp đo tiến bộ). |
| **D4** | **Hệ thống Track** | **Phase A:** **3 Track tổng hợp 4 kỹ năng theo Band**: *IELTS Foundation (4.5 → 5.5)*, *IELTS Core (5.5 → 6.5)*, *IELTS Target (6.5 → 7.5+)*. **Phase B:** mở rộng thêm **Skill Booster Tracks** chuyên sâu từng kỹ năng (Writing, Speaking, Reading/Listening). **Phase C:** bổ sung **Long-Term Mastery / Marathon Tracks** (bộ bài tập lớn & chặng dài 8–16 tuần cho người luyện tập dài hạn). Cho phép lưu tiến độ nhiều Track và chuyển đổi linh hoạt. |
| **D5** | **Liên thông Từ vựng** | Các Chặng IELTS gắn **node Từ vựng trọng tâm** trỏ trực tiếp sang bài/chủ đề tương ứng trong `vocab_tracks` (`VOCAB_BRIDGE`). Tiến độ **tự động đồng bộ 2 chiều** (đã hoàn thành bên tab Từ vựng → tự động `DONE` trên Lộ trình IELTS, không bắt học lại). |
| **D6** | **Luật mở khóa** | **Mở linh hoạt bên trong Chặng hiện tại, khóa Chặng tiếp theo bằng Checkpoint:** Mọi node trong Chặng đang mở đều bấm học được ngay (hệ thống gắn nhãn **"Gợi ý tiếp theo"** theo thứ tự chuẩn) để user không bị kẹt khi đang ở chỗ ồn không nói được Speaking hoặc hết credit AI. Chặng kế tiếp mở khi hoàn thành **≥ 75% node trong Chặng hiện tại + Checkpoint cuối Chặng**. |
| **D7** | **Tiêu chuẩn hoàn thành** | **Anti-pressure & trung thực:** Strategy Micro-Lesson & Vocab Bridge hoàn thành là `DONE`; Reading/Listening Drill đạt mục tiêu câu (≥ ngưỡng chính xác cấu hình, VD 60–70%, làm lại miễn phí không giới hạn); **Writing & Speaking chỉ cần nộp & được chấm (`GRADED`) là `DONE`** — điểm thấp tạo gợi ý củng cố tự nguyện, không khóa tiến độ hay ép tốn thêm credit. |
| **D8** | **Chính sách Credit & XP** | **Miễn phí 0 credit** cho toàn bộ bước không dùng AI trong lộ trình: Quick Diagnostic (R/L), Strategy Micro-Lesson, Node Từ vựng, Reading/Listening Drill & Passage Practice, và Checkpoint R/L. **Chỉ tính credit ở bài dùng AI** (Writing grading, Speaking AI grading/conversation, Writing sentence AI, AI Coach giải thích) — luôn hiển thị giá từ `CreditConfig` trước khi bấm. Mọi node hoàn thành đều thưởng **XP thật** (idempotent). |
| **D9** | **Đồng bộ Home & Nhịp học** | Màn `/home` kéo trực tiếp bước **"Tiếp theo trên Lộ trình IELTS"** làm hành động chính (Primary CTA) kèm tiến độ Chặng hiện tại. Màn `/path` tính ước lượng thời gian hoàn thành dựa trên `dailyGoalMinutes` và so sánh với `targetExamDate` (từ Hồ sơ/Cài đặt). |
| **D10** | **Phân kỳ triển khai** | Triển khai theo **3 Phase rõ ràng**: Phase A (Core MVP Track/Stage/Micro-Lesson/Diagnostic/Home Sync/0-credit R&L) → Phase B (Adaptive Remedial Engine + Skill Booster Tracks + Admin CMS) → Phase C (Long-Term Mastery / Chặng dài & Bộ bài tập lớn + Exam Sprint theo ngày thi + Full Mock 4 kỹ năng + Band Readiness Report). |

---

## 3. Kiến trúc Lộ trình Hybrid 4 Tầng

### 3.1 Mô hình Nội dung (4 Tầng + Lớp Adaptive)

```text
IeltsTrack (VD: IELTS Core 5.5 -> 6.5)
 └── IeltsStage (4 Chặng tuần tự, khóa theo Checkpoint)
      └── IeltsModule (Nhóm mục tiêu kỹ năng trong Chặng — VD: Reading · TFNG & Matching)
           └── IeltsNode (Đơn vị học 3–25 phút, hoàn thành được trong 1 lượt ngồi)
                ├── STRATEGY_LESSON      (Thẻ chiến thuật tương tác 2–3 phút · 0 credit)
                ├── VOCAB_BRIDGE         (Liên thông bài/chủ đề trong vocab_tracks · 0 credit)
                ├── IELTS_TYPE_DRILL     (Drill 5–10 câu theo 1 question_type · 0 credit)
                ├── IELTS_SCOPED         (Luyện 1 Passage / 1 Section thật · 0 credit)
                ├── WRITING_SENTENCE     (Luyện câu qua writing_practice_sets · theo CreditConfig)
                ├── WRITING_TASK         (Viết Task 1 / Task 2 qua writing_tasks · WRITING_START)
                ├── SPEAKING_PRACTICE    (Luyện Speaking Part 1/2/3 hoặc Hội thoại · SPEAKING_START)
                └── STAGE_CHECKPOINT     (Bài kiểm tra tổng hợp cuối Chặng · 0 credit cho R/L)

+ Adaptive Overlay (Phase B, không đảo thứ tự khung trên):
   - Gắn badge "Ưu tiên sửa lỗi" lên các node trùng dạng câu hỏi/tiêu chí user đang yếu
   - Chèn tối đa 1–2 node `REMEDIAL_DRILL` (tự nguyện, 0 credit) ngay đầu Chặng khi phát hiện độ chính xác < 60% hoặc điểm tiêu chí W/S dưới mục tiêu >= 1.0 band
```

### 3.2 Cấu trúc 3 Track IELTS Tổng hợp (Phase A Seed)

Mỗi Track được thiết kế gồm **4 Chặng (Stages)** rõ ràng, tận dụng 100% kho nội dung thật đang có trong DB và kết nối trực tiếp tới `vocab_tracks`:

#### Track 1 · `ielts-foundation-45-55` — **IELTS Foundation (4.5 → 5.5)**
*Dành cho người mới làm quen IELTS, cần nắm chắc định dạng đề, dạng câu hỏi cơ bản và xây câu đúng ngữ pháp.*
- **Chặng 1 — Làm quen định dạng & Dạng điền từ (R/L + Từ vựng nền):**
  - Strategy: Đọc lướt tìm từ khoá (Skimming & Scanning) · Nghe dự đoán loại từ (Form/Sentence Completion).
  - Vocab Bridge: liên kết chủ đề nền trong `foundation-a2-b1`.
  - Practice: Reading `PASSAGE_COMPLETION` / `SENTENCE_COMPLETION` (đề `EASY`) · Listening `FORM_COMPLETION` / `SINGLE_CHOICE`.
  - Checkpoint Chặng 1: 1 Section Reading (`EASY`) + 1 Section Listening.
- **Chặng 2 — Xây câu chuẩn & Nói Part 1 tự tin (W/S):**
  - Strategy: Cấu trúc câu rõ ý cho Writing · Công thức trả lời Part 1 (Trực tiếp → Lý do → Ví dụ).
  - Practice: 1 bộ `writing_practice_sets` (viết câu) · 2 topic Speaking Part 1 (`EASY`).
  - Checkpoint Chặng 2: 1 Writing Task 1 (`EASY`) + 1 Speaking Part 1 (`EASY`).
- **Chặng 3 — Đọc & Nghe chọn đáp án (Single/Multiple Choice & TFNG cơ bản):**
  - Strategy: Phân biệt False vs Not Given · Bẫy đổi ý (Distractors) trong Listening.
  - Practice: Reading `SINGLE_CHOICE` & `TRUE_FALSE_NOT_GIVEN` · Listening `SINGLE_CHOICE` & `MULTIPLE_CHOICE`.
  - Checkpoint Chặng 3: 1 Passage Reading + 1 Section Listening.
- **Chặng 4 — Tổng hợp Foundation (Mini-Mock 4 kỹ năng cơ bản):**
  - Vocab Bridge: ôn tập chủ đề cốt lõi `foundation-a2-b1`.
  - Practice: Writing Task 2 (`EASY`) · Speaking Part 2 (`MEDIUM` có dàn ý).
  - Checkpoint cuối Track: Mini-Mock Reading + Listening (hoàn thành mở gợi ý lên Track `ielts-core-55-65`).

#### Track 2 · `ielts-core-55-65` — **IELTS Core (5.5 → 6.5)** *(Track mặc định khuyến nghị cho mục tiêu phổ biến nhất)*
*Dành cho người đã có nền cơ bản, muốn làm chủ toàn bộ dạng bài IELTS và ổn định band 6.0–6.5.*
- **Chặng 1 — Làm chủ dạng phân loại Reading & Listening:**
  - Strategy: True/False/Not Given & Yes/No/Not Given · Listening Section 2–3 (Map/Multiple Choice).
  - Vocab Bridge: chủ đề cốt lõi trong `ielts-core-55-65`.
  - Practice: Reading `TRUE_FALSE_NOT_GIVEN` + `YES_NO_NOT_GIVEN` · Listening `MULTIPLE_CHOICE` + `MAP_LABELING` / `SENTENCE_COMPLETION`.
  - Checkpoint Chặng 1: 1 Section Reading (`MEDIUM`) + 1 Section Listening (`MEDIUM`).
- **Chặng 2 — Writing Task 1 & Task 2 chuẩn 4 tiêu chí:**
  - Strategy: Viết Overview rõ xu hướng (Task 1) · Lập luận PEEL cho Body Paragraph (Task 2).
  - Vocab Bridge: chủ đề từ vựng viết học thuật trong `academic-writing-ielts`.
  - Practice: 1 bộ `writing_practice_sets` · Writing Task 1 (`MEDIUM`) · Writing Task 2 (`MEDIUM`).
  - Checkpoint Chặng 2: 1 Writing Task 2 (`MEDIUM` chấm 4 tiêu chí).
- **Chặng 3 — Speaking Part 2 (Cue Card) & Hội thoại mở rộng:**
  - Strategy: Gạch ý 1 phút cho Cue Card Part 2 · Giữ mạch nói 2 phút & tự sửa lỗi (Fluency).
  - Practice: 2 Speaking Part 2 (`MEDIUM`) + 1 Hội thoại AI theo chủ đề (`speaking_conversations`).
  - Checkpoint Chặng 3: 1 Speaking Part 2 (`MEDIUM`) chấm 4 tiêu chí.
- **Chặng 4 — Ghép tốc độ & Kiểm tra chuẩn 6.5:**
  - Practice: Reading Full Section (`MEDIUM`) · Listening Full Section (`MEDIUM`) · Writing Task 2 (`MEDIUM`) · Speaking Part 3 (`MEDIUM`).
  - Checkpoint cuối Track: Mini-Mock Reading + Listening chuẩn áp lực thời gian → gợi ý nâng lên `ielts-target-65-75`.

#### Track 3 · `ielts-target-65-75` — **IELTS Target (6.5 → 7.5+)**
*Dành cho người muốn bứt phá band cao, xử lý dạng bài khó, tư duy học thuật sâu và tốc độ thi thật.*
- **Chặng 1 — Dạng bài khó & Paraphrase nâng cao (R/L):**
  - Strategy: Matching Headings (ý chính vs chi tiết) · Summary Completion & Nghe Section 4 học thuật.
  - Vocab Bridge: chủ đề học thuật trong `ielts-academic-70`.
  - Practice: Reading `MATCHING_HEADINGS`, `SUMMARY_COMPLETION`, `YES_NO_NOT_GIVEN` · Listening Section 3–4 (`PASSAGE_COMPLETION`, `SINGLE_CHOICE`).
  - Checkpoint Chặng 1: Reading Section 3 + Listening Section 4.
- **Chặng 2 — Writing học thuật Band 7.0+ (LR & GRA nâng cao):**
  - Strategy: Nâng cấp Lexical Resource & câu phức tự nhiên · Xử lý đề khó (Two-part / Discuss both views).
  - Vocab Bridge: `academic-writing-ielts` (C1).
  - Practice: 1 bộ `writing_practice_sets` nâng cao · Writing Task 1 (`MEDIUM`) · Writing Task 2 (`HARD`).
  - Checkpoint Chặng 2: 1 Writing Task 2 (`HARD`).
- **Chặng 3 — Speaking Part 3 & Phản biện tự nhiên:**
  - Strategy: Tư duy mở rộng câu trả lời trừu tượng Part 3 (So sánh quá khứ/hiện tại, nguyên nhân/hệ quả).
  - Practice: 2 Speaking Part 3 (`HARD`) + 1 Hội thoại AI nâng cao.
  - Checkpoint Chặng 3: 1 Speaking Part 3 (`HARD`).
- **Chặng 4 — Thi thử toàn phần & Rà soát trước ngày thi:**
  - Practice: Full Test Reading · Full Test Listening · Writing Task 2 (`HARD`) · Speaking Part 3 (`HARD`).
  - Checkpoint cuối Track: Full Reading hoặc Full Listening Test.

> **Lưu ý chất lượng kho đề (ghi nhận để phối hợp nội dung):** Một số dạng câu hỏi khó như `MATCHING_HEADINGS` (4 câu / 1 đề) và `SUMMARY_COMPLETION` (9 câu / 2 đề) hiện còn ít câu trong DB. Engine phải **chủ động hạ `drillQuestionTarget` theo số câu thực có** (tối thiểu 4 câu) thay vì ẩn node hoặc báo lỗi, đồng thời Admin CMS ở Phase B sẽ giúp bổ sung thêm đề mà không cần sửa code.

---

## 4. Trải nghiệm Người dùng & Quy trình Chi tiết

### 4.1 Luồng Người dùng mới (First-Run Journey)
1. User hoàn thành Onboarding (đặt `targetIeltsBand`, `dailyGoalMinutes`, `preferredSkill`) và vào `/path` (tab **Lộ trình IELTS**).
2. Nếu chưa chọn Track nào:
   - Hệ thống **tự động chọn trước Track khớp nhất với `targetIeltsBand`** (VD: `≤ 5.5` → Foundation, `6.0–6.5` → Core, `≥ 7.0` → Target; nếu chưa đặt mục tiêu → gợi ý Core) và hiện ngay **Banner đầu trang**:
     - Nút chính: **Làm Đánh giá đầu vào (~10 phút · Miễn phí)** (`/path/ielts/diagnostic`)
     - Nút phụ: **Bắt đầu ngay với Track gợi ý** (hoặc **Đổi Track**).
3. Nếu user làm **Quick Diagnostic**:
   - Bước 1: Mini Reading (1 passage ngắn ~5–6 câu, 0 credit).
   - Bước 2: Mini Listening (1 đoạn ngắn ~5–6 câu, 0 credit).
   - Bước 3 *(tùy chọn, có nút "Bỏ qua & xem kết quả ngay")*: 1 đoạn Writing ngắn (60–80 từ) hoặc 1 câu Speaking Part 1.
   - Màn Kết quả Diagnostic: hiển thị điểm chính xác R/L, dạng câu hỏi mạnh/yếu, band ước tính sơ bộ (nếu có dữ liệu), và nút **Bắt đầu Track được gợi ý**.

### 4.2 Trải nghiệm Màn `/path` (Tab Lộ trình IELTS — Bản đồ toàn cảnh)
Khắc phục hoàn toàn việc "chỉ thấy 1 unit":
- **Header ngữ cảnh (Shell Header subtitle):** `{Track Title} · Chặng {currentStage}/{totalStages}`
- **Thẻ tổng quan Track (Hero Card):**
  - Tên Track + chip dải Band (`5.5 → 6.5`) + nút **Đổi Track** (mở drawer/modal chọn giữa các Track kèm tiến độ từng Track).
  - Thanh tiến độ tổng Track (`doneNodes / totalNodes` · `%`) + **Dòng nhịp học thực tế**:
    - Nếu có `dailyGoalMinutes`: *"Còn 18 bài · ~4 tuần ở nhịp 30 phút/ngày"*
    - Nếu có thêm `targetExamDate`: hiển thị thêm số ngày còn lại tới kỳ thi (không tạo áp lực debt).
  - Nút hành động gọn: **Đánh giá đầu vào** (nếu chưa làm) hoặc **Xem kết quả đánh giá**.
- **Danh sách các Chặng (Stage Accordion / Timeline — mặc định mở Chặng hiện tại):**
  - Mỗi Chặng hiện rõ: số thứ tự Chặng, tiêu đề, 4 chip nhỏ kỹ năng có trong Chặng (`R`, `L`, `W`, `S`, `V`), tiến độ (`3 / 7 bài`), trạng thái (`Đang học` / `Hoàn thành` / `Khoá — hoàn thành Chặng trước`).
  - **Trong Chặng đang mở:**
    - Các node hiển thị theo chuỗi trực quan (giống ngôn ngữ `PathNode` của `VocabularyPathPanel`), phân nhóm ngắn theo Module kỹ năng.
    - **1 node duy nhất được gắn nhãn nổi bật "Gợi ý tiếp theo"** (node đầu tiên chưa xong theo thứ tự sư phạm), nhưng **mọi node khác trong Chặng hiện tại đều bấm mở được** (kể cả khi user muốn làm Reading trước Speaking).
    - Bấm vào 1 node mở **Action Card ngữ cảnh** ngay bên dưới (giống `VocabularyPathPanel`): tên bài, kỹ năng, thời lượng dự kiến, **nhãn `Miễn phí` hoặc giá credit thực tế từ `CreditProvider`**, trạng thái (`Chưa học` / `Đang làm` / `Đã xong · kết quả`), và nút **Bắt đầu / Làm tiếp / Ôn lại**.
  - **Chặng đã khoá:** vẫn cho bấm mở xem trước danh sách bài (trạng thái `Khoá`) để user thấy rõ đích đến phía trước và biết chính xác cần xong Checkpoint nào để mở khóa.

### 4.3 Màn Strategy Micro-Lesson (`/path/ielts/lesson/:lessonId`)
Thiết kế theo tinh thần **gọn text, tương tác từng bước, học xong trong 2–3 phút** (mượn trực tiếp layout `Take` chrome-free giống `06c-vocabulary-lesson.html`):
- **Thanh trên cùng:** Nút thoát + Thanh tiến độ (`Bước 2 / 4`) + Nhãn kỹ năng/dạng bài.
- **Nội dung 3–4 thẻ tuần tự (mỗi màn chỉ 1 ý trọng tâm):**
  1. **Thẻ Quy tắc cốt lõi:** 1 công thức ngắn / 3 bước làm bài trực quan (icon + bullet ngắn ≤ 12 từ/ý).
  2. **Thẻ Ví dụ & Bẫy thường gặp:** 1 đoạn ví dụ ngắn có highlight đúng/sai (so sánh trực quan *Tại sao chọn A mà không chọn B*).
  3. **Thẻ Thực hành nhanh (1–2 câu Mini-Check):** Câu hỏi trắc nghiệm / điền nhanh ngay trên thẻ, bấm chọn nhận phản hồi tức thì + giải thích 1 câu.
- **Hoàn thành:** Tự động đánh dấu node `DONE`, cộng XP (idempotent), hiện màn tóm tắt gọn kèm nút chính **Sang bài luyện tiếp theo** (trỏ thẳng vào node Drill/Practice kế tiếp trong Chặng!).

### 4.4 Đồng bộ Màn Home (`/home`)
- Trên `/home`, khối hành động chính (Primary Hero Action) đọc bước **"Gợi ý tiếp theo"** từ `GET /api/ielts-path/active` (hoặc trường `nextIeltsPathNode` tích hợp vào Home summary):
  - Hiển thị: tên Track · Chặng hiện tại (`Chặng 2/4`) · tên bài tiếp theo · thời lượng · nhãn `Miễn phí` / giá credit.
  - 2 nút rõ ràng: **Học tiếp ngay** (vào thẳng bài) và **Xem toàn bộ lộ trình** (`/path`).
- Các khối phụ khác trên Home (ôn từ vựng SRS đến hạn, hoạt động gần đây, thử thách tuần) giữ nguyên vai trò bổ trợ.

---

## 5. Bản đồ Route & Mockup Dự kiến

Tuân thủ quy trình `Mockup → SCREENS-V2.md → Code`:

| Route | Mockup Frame | Layout | Chrome | Phase |
|---|---|---|---|---|
| `/path` (tab IELTS) | `06-path.html` *(nâng cấp toàn diện)* | Focus/Wide | App Shell | Phase A |
| `/path/ielts/lesson/:lessonId` | `06g-ielts-strategy-lesson.html` *(mới)* | Take | ProviderLayout (không shell) | Phase A |
| `/path/ielts/diagnostic` | `06h-ielts-diagnostic.html` *(mới)* | Take | ProviderLayout (không shell) | Phase A |
| `/path/ielts/diagnostic/result/:attemptId` | `06i-ielts-diagnostic-result.html` *(mới)* | Focus | App Shell | Phase A |
| `/home` *(khối Primary CTA nối lộ trình)* | `04-home.html` *(cập nhật)* | Focus | App Shell | Phase A |
| Các màn luyện hiện có (`/ielts/take`, `/writing/task/:id`, `/speaking/practice/:id`, `/speaking/conversation/:id`, `/vocabulary/lessons/:id`, `/writing-practice/...`) | Tái sử dụng hoàn toàn, thêm tham số ngữ cảnh `?fromPathNode=<nodeId>` để nút quay về trỏ đúng `/path` | Hiện có | Hiện có | Phase A |

---

## 6. Hợp đồng Dữ liệu & API Backend (`en-practice-be`)

### 6.1 Lược đồ Database mới (PostgreSQL)

> **Quy tắc bắt buộc từ [LEARNING-PATH.md](LEARNING-PATH.md) §2.5:** `en-practice-be` dùng `ddl-auto: none` (không có Flyway/Liquibase) và chạy migration thủ công. Mọi file SQL mới trong `migration/` sau khi apply **phải xác minh lại bằng query `information_schema`**.

1. **`ielts_tracks`** — Danh mục Track lộ trình IELTS
   - `id` (UUID PK), `slug` (UNIQUE), `title`, `subtitle`, `track_type` (`BAND_COMPREHENSIVE` | `SKILL_BOOSTER` | `LONG_TERM_MARATHON`), `target_band_min` (NUMERIC(2,1)), `target_band_max` (NUMERIC(2,1)), `focus_skill` (nullable: `READING` | `LISTENING` | `WRITING` | `SPEAKING`), `estimated_weeks`, `sort_order`, `status` (`PUBLISHED` | `DRAFT`), `version`, `created_at`, `updated_at`.
2. **`ielts_stages`** — Các Chặng trong 1 Track
   - `id` (UUID PK), `track_id` (FK → `ielts_tracks`), `stage_order` (INT), `code`, `title`, `goal_summary`, `unlock_completion_ratio` (NUMERIC(3,2), mặc định `0.75`), `requires_checkpoint` (BOOLEAN, mặc định `true`), `xp_reward` (INT).
3. **`ielts_modules`** — Nhóm mục tiêu bên trong Chặng (để gom node rõ ràng)
   - `id` (UUID PK), `stage_id` (FK → `ielts_stages`), `module_order` (INT), `skill` (`READING` | `LISTENING` | `WRITING` | `SPEAKING` | `VOCABULARY` | `MIXED`), `title`, `focus_code` (VD: `TRUE_FALSE_NOT_GIVEN`, `TASK_2_OPINION`, `PART_2_CUE_CARD`).
4. **`ielts_strategy_lessons`** — Nội dung thẻ chiến thuật tương tác (2–3 phút)
   - `id` (UUID PK), `slug` (UNIQUE), `skill`, `focus_code`, `title`, `estimated_minutes` (INT, mặc định 3), `cards_json` (JSONB: danh sách thẻ `RULE` / `EXAMPLE` / `QUICK_CHECK`), `xp_reward` (INT), `status`, `updated_at`.
5. **`ielts_nodes`** — Từng bước học cụ thể trong Module
   - `id` (UUID PK), `module_id` (FK → `ielts_modules`), `stage_id` (FK → `ielts_stages`), `node_order` (INT), `node_kind` (`STRATEGY_LESSON` | `VOCAB_BRIDGE` | `IELTS_TYPE_DRILL` | `IELTS_SCOPED` | `WRITING_SENTENCE` | `WRITING_TASK` | `SPEAKING_PRACTICE` | `STAGE_CHECKPOINT`), `title`, `skill`, `estimated_minutes` (INT), `xp_reward` (INT), `is_checkpoint` (BOOLEAN), `is_free_in_path` (BOOLEAN), `reference_type` (`STRATEGY_LESSON` | `VOCAB_TOPIC` | `VOCAB_LESSON` | `IELTS_TEST` | `IELTS_SECTION` | `IELTS_PASSAGE` | `QUESTION_TYPE` | `WRITING_PRACTICE_SET` | `WRITING_TASK` | `SPEAKING_TOPIC`), `reference_id` (UUID nullable), `config_json` (JSONB: VD `{ "questionType": "TRUE_FALSE_NOT_GIVEN", "targetQuestions": 8, "minAccuracy": 0.65, "speakingMode": "PRACTICE" }`).
6. **`user_ielts_tracks`** — Track người dùng đã chọn / đang hoạt động
   - `id` (UUID PK), `user_id` (FK → `users`), `track_id` (FK → `ielts_tracks`), `is_active` (BOOLEAN), `started_at`, `last_studied_at`, `completed_at`, UNIQUE `(user_id, track_id)`.
7. **`user_ielts_node_progress`** — Tiến độ hoàn thành từng node
   - `id` (UUID PK), `user_id`, `node_id` (FK → `ielts_nodes`), `status` (`NOT_STARTED` | `IN_PROGRESS` | `DONE`), `best_score` (NUMERIC(5,2) nullable — accuracy % hoặc band), `attempts_count` (INT), `source_attempt_id` (UUID nullable — liên kết attempt thật đã giúp hoàn thành), `xp_awarded` (BOOLEAN), `completed_at`, `updated_at`, UNIQUE `(user_id, node_id)`.
8. **`user_ielts_diagnostic_attempts`** — Lịch sử bài Đánh giá đầu vào IELTS
   - `id` (UUID PK), `user_id`, `status` (`IN_PROGRESS` | `COMPLETED`), `reading_attempt_id` (UUID nullable), `listening_attempt_id` (UUID nullable), `writing_submission_id` (UUID nullable), `speaking_attempt_id` (UUID nullable), `reading_accuracy`, `listening_accuracy`, `estimated_band` (NUMERIC(2,1) nullable), `weak_question_types_json` (JSONB), `recommended_track_id` (UUID FK → `ielts_tracks`), `created_at`, `completed_at`.

### 6.2 Quy tắc miễn phí 0 credit cho bài không AI trong Lộ trình
- Khi user khởi chạy một bài Reading/Listening (`IELTS_TYPE_DRILL`, `IELTS_SCOPED`, `STAGE_CHECKPOINT`, hoặc `DIAGNOSTIC`) **từ một `pathNodeId` hoặc `diagnosticAttemptId` hợp lệ trên server**:
  - `StartIeltsSessionRequest` nhận thêm `pathNodeId` (UUID optional) hoặc `diagnosticAttemptId` (UUID optional).
  - `IeltsTestServiceImpl` xác thực `pathNodeId` thuộc `ielts_nodes` với `is_free_in_path = true` (hoặc `diagnosticAttemptId` thuộc chính `userId` và đang `IN_PROGRESS`) → **bỏ qua bước trừ `IELTS_START` credit** (miễn phí 0 credit), đồng thời gắn `path_node_id` vào attempt để khi nộp bài (`submit`) tự động đồng bộ `user_ielts_node_progress` và cộng XP!
  - Các bài Writing (`WRITING_START`), Speaking (`SPEAKING_START`) và Writing Practice (`WRITING_PRACTICE_START`) **vẫn đi qua `CreditService` bình thường** và FE luôn hiển thị giá thực tế từ `CreditProvider` trước khi bấm.
  - Làm bài IELTS tự do ngoài lộ trình (`/ielts`) giữ nguyên chính sách credit hiện có (không phá vỡ luồng cũ).

### 6.3 Bộ REST API Endpoints (`/api/ielts-path`)

Giữ tương thích ngược với `GET /api/learning-path` trong giai đoạn chuyển tiếp, đồng thời bổ sung bộ API có cấu trúc đầy đủ (đồng nhất phong cách với `/api/vocab/*`):

| Method & Endpoint | Mục đích | Ghi chú |
|---|---|---|
| `GET /api/ielts-path/tracks` | Danh sách Track IELTS kèm tiến độ của user + `recommendedTrackId` (từ Diagnostic mới nhất hoặc `targetIeltsBand`) | Cho phép chọn/đổi Track |
| `PUT /api/ielts-path/tracks/{trackId}/activate` | Đặt Track ưu tiên (bảo lưu tiến độ các Track khác) | Evict cache lộ trình + Home |
| `GET /api/ielts-path/active` | Toàn cảnh Track đang học: thông tin Track, nhịp học (`estimatedWeeksRemaining`, `daysUntilExam`), danh sách đầy đủ **tất cả các Chặng → Module → Node** kèm `state`, `recommendedNext`, `progress`, `costActionCode`, `actionUrl` | Một request duy nhất cho màn `/path` tab IELTS |
| `GET /api/ielts-path/next-step` | Trả về đúng 1 bước **"Gợi ý tiếp theo"** của Track đang học (dùng cho màn `/home`) | Nhẹ, cache theo user |
| `GET /api/ielts-path/strategy-lessons/{lessonId}` | Lấy nội dung thẻ tương tác của 1 Strategy Micro-Lesson | 0 credit |
| `POST /api/ielts-path/strategy-lessons/{lessonId}/complete` | Ghi nhận hoàn thành Strategy Lesson (`{ nodeId, quickCheckCorrect, quickCheckTotal, durationSeconds }`), đánh dấu `DONE`, cộng XP idempotent, trả `nextNode` | 0 credit |
| `POST /api/ielts-path/diagnostic/start` | Khởi tạo bài Quick Diagnostic (chọn sẵn 1 passage Reading ngắn + 1 đoạn Listening ngắn, 0 credit) | Có thể làm lại sau 7 ngày hoặc bất kỳ lúc nào |
| `POST /api/ielts-path/diagnostic/{attemptId}/complete` | Tổng hợp kết quả R/L (+ W/S nếu user không bỏ qua), tính điểm mạnh/yếu theo dạng câu hỏi & đề xuất `recommendedTrack` | Lưu vào `user_ielts_diagnostic_attempts` |
| `GET /api/ielts-path/diagnostic/latest` | Lấy kết quả Diagnostic mới nhất của user (nếu có) | Hiện banner hoặc nút xem lại kết quả |

### 6.4 Tự động Đồng bộ Tiến độ (Event / Hook Rules)
Để user **không bao giờ phải bấm "đánh dấu đã xong" bằng tay**:
1. **Nộp bài Reading/Listening (`IeltsTestServiceImpl.submit`):** Nếu attempt gắn `pathNodeId` (hoặc trùng phạm vi `testId`/`scopeId`/`questionType` của node trong Chặng đang mở) → tự động cập nhật `user_ielts_node_progress` + đánh dấu `DONE` khi đạt tiêu chuẩn + evict cache.
2. **Chấm xong Writing (`WritingSubmission` → `GRADED`):** Tìm mọi node `WRITING_TASK` khớp `taskId` → tự động đánh dấu `DONE` + ghi `best_score = overallBandScore` + cộng XP node.
3. **Chấm xong Speaking (`SpeakingAttempt` / `SpeakingConversation` → `GRADED`):** Tìm mọi node `SPEAKING_PRACTICE` khớp `topicId` → tự động đánh dấu `DONE` + ghi `best_score`.
4. **Hoàn thành `WritingPracticeAttempt`:** Tự động đánh dấu `DONE` node `WRITING_SENTENCE` khớp `setId`.
5. **Hoàn thành bài Từ vựng (`user_vocab_lesson_progress` / topic mastery):** Khi tải `GET /api/ielts-path/active`, mọi node `VOCAB_BRIDGE` đọc trực tiếp trạng thái từ `user_vocab_lesson_progress` / `user_dictionary` → **đồng bộ 2 chiều theo thời gian thực**, không trùng lặp dữ liệu.

---

## 7. Chính sách Mở khóa, Hoàn thành, Credit & XP (Tóm tắt đối chiếu)

| Loại Node | Credit | Điều kiện `DONE` | Làm lại | Thưởng XP |
|---|---|---|---|---|
| `STRATEGY_LESSON` | **0 credit** | Xem đủ thẻ & hoàn thành Quick Check | Không giới hạn | +15 XP (1 lần) |
| `VOCAB_BRIDGE` | **0 credit** | Hoàn thành bài/chủ đề tương ứng bên Từ vựng | Không giới hạn | Từ hệ thống Vocab |
| `IELTS_TYPE_DRILL` | **0 credit** *(trong lộ trình)* | Hoàn thành drill & đạt ≥ 60–70% (cấu hình) | Không giới hạn, 0 credit | +25 XP (1 lần) |
| `IELTS_SCOPED` (Passage/Section) | **0 credit** *(trong lộ trình)* | Hoàn thành 1 lượt `COMPLETED` | Không giới hạn, 0 credit | +35 XP (1 lần) |
| `WRITING_SENTENCE` | Theo `WRITING_PRACTICE_START` | Hoàn thành bộ câu | Tự do | +30 XP (1 lần) |
| `WRITING_TASK` | Theo `WRITING_START` | Có bài nộp ở trạng thái `GRADED` | Tự do (không bắt buộc) | +45 XP (1 lần) |
| `SPEAKING_PRACTICE` | Theo `SPEAKING_START` | Có lượt nói/hội thoại `GRADED` | Tự do (không bắt buộc) | +40 XP (1 lần) |
| `STAGE_CHECKPOINT` | **0 credit** *(R/L)* / theo AI *(nếu có W/S)* | Hoàn thành bài Checkpoint | Không giới hạn | +80 XP (1 lần) |

**Luật mở Chặng (`Stage N+1`):**
- `Stage 1` luôn ở trạng thái `UNLOCKED` ngay khi kích hoạt Track.
- `Stage N+1` mở khóa khi ở `Stage N`:
  - Tỉ lệ node hoàn thành trong `Stage N` (không tính Checkpoint) `≥ unlock_completion_ratio` (mặc định **75%**, giúp user không bị kẹt nếu chưa muốn/chưa đủ credit làm 1 node AI), **VÀ**
  - `STAGE_CHECKPOINT` của `Stage N` đạt `DONE`.

---

## 8. Phân kỳ Triển khai (Roadmap)

### Phase A — Core Structured IELTS Path (MVP)
- **Backend (`en-practice-be`):**
  - Migration tạo 8 bảng `ielts_tracks`, `ielts_stages`, `ielts_modules`, `ielts_strategy_lessons`, `ielts_nodes`, `user_ielts_tracks`, `user_ielts_node_progress`, `user_ielts_diagnostic_attempts` (xác minh qua `information_schema`).
  - Seed dữ liệu chuẩn cho **3 Track tổng hợp** (`4.5–5.5`, `5.5–6.5`, `6.5–7.5+`) với **12 Chặng**, **~12–16 Strategy Micro-Lessons** (JSON seed), ánh xạ tới kho đề R/L/W/S, `writing_practice_sets` và `vocab_tracks` hiện có.
  - Bộ REST API `/api/ielts-path/*` + đồng bộ tiến độ tự động khi nộp bài R/L/W/S & liên thông Vocab.
  - Hỗ trợ `is_free_in_path = true` (0 credit) trong `IeltsTestServiceImpl` khi start R/L từ `pathNodeId` / `diagnosticAttemptId`.
  - Quick Diagnostic R/L (bắt buộc) + W/S (tùy chọn bỏ qua).
- **Frontend (`en-practice-v2`):**
  - Mockup mới & cập nhật `SCREENS-V2.md`: `06-path.html`, `06g-ielts-strategy-lesson.html`, `06h-ielts-diagnostic.html`, `06i-ielts-diagnostic-result.html`, `04-home.html`.
  - Màn `/path` tab IELTS: Bản đồ toàn cảnh đủ các Chặng, chuyển Track, hiển thị nhịp học theo `dailyGoalMinutes` & `targetExamDate`, Action Card inline, deep-link tới mọi bài học/luyện.
  - Màn Strategy Micro-Lesson tương tác 2–3 phút & luồng Quick Diagnostic + trang Kết quả.
  - Đồng bộ khối Primary CTA trên `/home` kéo trực tiếp bước tiếp theo từ Track IELTS đang hoạt động.
  - Unit tests + Playwright E2E đầy đủ (desktop + mobile).

### Phase B — Adaptive Remedial Engine, Skill Boosters & Admin CMS
- **Adaptive Overlay:**
  - Phân tích lỗi sai từ `ielts_answer_records` (11 dạng câu hỏi) và điểm 4 tiêu chí `writing_submissions` (TR/CC/LR/GRA) / `speaking_attempts` (FLU/LR/GRA/PRO).
  - Tự động gắn nhãn **"Ưu tiên sửa lỗi"** cho các node liên quan trong Chặng và đề xuất 1–2 node `REMEDIAL_DRILL` tự nguyện (0 credit) khi độ chính xác < 60%.
- **Skill Booster Tracks:**
  - Seed thêm 3–4 Track chuyên sâu: *Writing Booster 6.5+*, *Speaking Fluency & Part 2/3*, *Reading/Listening Speed & Precision*.
- **Admin CMS (`en-practice-admin` + BE Admin APIs):**
  - CRUD + sắp xếp kéo-thả Track / Stage / Module / Node / Strategy Lesson, xem thống kê tỉ lệ hoàn thành và điểm nghẽn từng Chặng.
  - Công cụ kiểm tra chất lượng gán nhãn `question_type` (xử lý việc câu hỏi Listening bị gắn nhãn `PASSAGE_COMPLETION`).

### Phase C — Long-Term Mastery (Bộ bài tập lớn / Chặng dài), Exam Readiness & Deep Analytics
- **Bộ bài tập lớn & Chặng dài hạn (`track_type = LONG_TERM_MARATHON`):**
  - Thiết kế dành riêng cho người học muốn luyện tập dài hạn bền bỉ (8–16 tuần, **60–120+ bài học/luyện tập** chia thành **8–12 Chặng lớn** theo mô hình xoắn ốc — lặp lại đủ 4 kỹ năng với độ khó tăng dần từ `EASY → MEDIUM → HARD` và mở rộng theo chu kỳ tuần).
  - Mỗi Chặng dài kết thúc bằng **Bộ bài tập lớn tổng hợp (Capstone Assignment / Mini-Mock đa kỹ năng)**: chuỗi bài Reading + Listening nhiều section, Writing Task 1 + Task 2 theo chủ đề học thuật lớn, Speaking Full Part 1–2–3 liên mạch, và bài tổng ôn Từ vựng theo chủ đề.
  - Hỗ trợ **đóng băng / chuyển đổi linh hoạt** giữa Chặng dài hạn và các Track ngắn hạn (Band Track / Skill Booster) mà vẫn bảo lưu và đồng bộ tiến độ các bài đã làm.
  - Tự động gợi ý chuyển tiếp sang Track dài hạn (hoặc vòng nâng cao tiếp theo) ngay khi user hoàn thành Track 4 Chặng ở Phase A để không bao giờ bị "hụt bài" sau khi hoàn thành 1 lộ trình.
- **Chế độ Nước rút theo ngày thi (`targetExamDate`):** Khi còn ≤ 21 ngày tới kỳ thi, gợi ý bật chế độ *Exam Sprint* (rút gọn ưu tiên Checkpoint, Mini/Full Mock và sửa lỗi sai thường gặp).
- **Full Mock Simulation 4 kỹ năng:** Chuỗi bài thi thử chuẩn thời gian thực gắn vào mốc cuối Track & cuối Chặng dài.
- **Báo cáo tiến bộ theo Chặng (Stage Before/After & Band Readiness):** So sánh độ chính xác từng dạng bài và 4 tiêu chí Writing/Speaking giữa Chặng đầu và Chặng hiện tại, kết hợp nhận xét tổng kết định kỳ từ AI Coach.

---

## 9. Tiêu chí Nghiệm thu & Chỉ số Đo lường (Phase A)

- **Tiêu chí nghiệm thu (Acceptance Criteria):**
  1. Tài khoản mới vào `/path` nhìn thấy ngay Track gợi ý kèm bản đồ đầy đủ 4 Chặng và 2 lối đi rõ ràng (Làm Diagnostic 0 credit hoặc Bắt đầu ngay).
  2. Mọi node trong Chặng đang mở đều bấm học được; node `STRATEGY_LESSON`, `VOCAB_BRIDGE`, `IELTS_TYPE_DRILL`, `IELTS_SCOPED` và `STAGE_CHECKPOINT` (R/L) tiêu tốn đúng **0 credit**; node Writing/Speaking hiển thị đúng giá từ `CreditConfig` trước khi bấm.
  3. Hoàn thành bài luyện ở bất kỳ màn nào (R/L, Writing, Speaking, Vocab) tự động cập nhật trạng thái `DONE` trên `/path` và chuyển bước gợi ý tiếp theo trên `/home` mà không cần thao tác thủ công.
  4. User đổi `dailyGoalMinutes` hoặc `targetExamDate` ở `/settings?tab=learning` → nhịp học dự kiến trên `/path` cập nhật tương ứng.
  5. Toàn bộ màn mới tuân thủ chuẩn `DESIGN-V2.md`: 0 màu hex cứng, 0 card lồng card, đạt WCAG 2.1 contrast, 0 tràn ngang tại `320px`/`390px`, đầy đủ i18n `vi`/`en`, pass `npm run verify` và Playwright E2E.
- **Chỉ số theo dõi (Success Metrics):**
  - Tỉ lệ user mới chọn Track hoặc hoàn thành Quick Diagnostic trong ngày đầu (`D1 Path Activation`).
  - Tỉ lệ hoàn thành ít nhất 1 bài từ khối Primary CTA trên `/home` nối sang Lộ trình IELTS.
  - Tỉ lệ hoàn thành Chặng 1 (`Stage 1 Completion Rate`) và quay lại học ngày thứ 7 (`D7 Retention`).
