---
name: Ôn Đề Cương
description: Hệ thống ôn tập đề cương đa dạng bài với bố cục Things 3 và kính mờ quang học
colors:
  cobalt: "#2a6ee0"
  cobalt-hover: "#1f5ac2"
  cobalt-deep: "#194aa0"
  cobalt-soft: "#eef4ff"
  cobalt-dark: "#6aa3fb"
  cobalt-dark-hover: "#89b6fc"
  cobalt-dark-soft: "#1f2e47"
  light-page: "#ffffff"
  light-sidebar: "#f5f6f8"
  light-subtle: "#f2f4f8"
  light-text: "#1a1f2b"
  light-text-secondary: "#4e5768"
  light-text-muted: "#5f687a"
  light-border: "#e6e9ef"
  light-border-strong: "#cfd5e0"
  dark-page: "#171a20"
  dark-sidebar: "#1d2129"
  dark-surface: "#20252f"
  dark-surface-elevated: "#262c38"
  dark-subtle: "#282f3c"
  dark-text: "#eef1f6"
  dark-text-secondary: "#a8b2c4"
  dark-text-muted: "#8b96aa"
  dark-border: "#2c3442"
  dark-border-strong: "#3d4759"
  today-star: "#eab308"
  status-ok: "#15803d"
  status-ok-dark: "#4ade80"
  status-warn: "#b45309"
  status-warn-dark: "#fbbf24"
  status-err: "#dc2626"
  status-err-dark: "#fb7185"
  status-warm: "#c2410c"
  status-violet: "#7c3aed"
typography:
  display:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  nav:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "0.84375rem"
    fontWeight: 500
    lineHeight: 1.35
  label:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.35
  micro:
    fontFamily: "Be Vietnam Pro, -apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.04em"
rounded:
  checkbox: "4.5px"
  nav: "7px"
  control: "8px"
  subtle: "10px"
  card: "12px"
  sheet: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
  sidebar: "256px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.light-page}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-hover}"
    textColor: "{colors.light-page}"
  button-secondary:
    backgroundColor: "{colors.light-page}"
    textColor: "{colors.light-text}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-secondary-hover:
    backgroundColor: "{colors.light-subtle}"
    textColor: "{colors.light-text}"
  card:
    backgroundColor: "{colors.light-page}"
    textColor: "{colors.light-text}"
    rounded: "{rounded.card}"
    padding: "20px 24px"
  popover:
    backgroundColor: "{colors.light-page}"
    textColor: "{colors.light-text}"
    rounded: "{rounded.card}"
    padding: "16px"
  input:
    backgroundColor: "{colors.light-page}"
    textColor: "{colors.light-text}"
    rounded: "{rounded.subtle}"
    padding: "8px 12px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.light-text-secondary}"
    rounded: "{rounded.nav}"
    padding: "7px 10px"
  checkbox:
    backgroundColor: "{colors.light-page}"
    rounded: "{rounded.checkbox}"
    size: "17px"
---

# Design System: Ôn Đề Cương

> **Mandatory Maintenance Rule for AI Agents:** Whenever a task modifies the UI — including colors, typography, spacing, layout, breakpoints, elevation, Gaussian blur tokens, motion curves, or any reusable component — you **must** update `DESIGN.md` (and `.impeccable/design.json`, then run `impeccable design-sidecar stamp`) in the same task before finishing. Keep frontmatter tokens, prose descriptions, and actual CSS/TS source values strictly synchronized.

## Overview

**Creative North Star: "Phòng học kính mờ" (The Frosted Study Room)**

Ôn Đề Cương là không gian ôn thi tập trung cho học sinh THPT, kết hợp cấu trúc danh sách tĩnh lặng kiểu Things 3 với lớp kính mờ quang học (frosted glass) nổi nhẹ kiểu macOS. Trọng tâm là độ dễ đọc của câu hỏi, công thức KaTeX và số liệu tiến độ trong thời gian học dài, đồng thời cho phép các hiệu ứng nền (Code rơi, Tuyết rơi Bundui, Emoji iOS) xuyên qua nhẹ nhàng mà không làm rối chữ.

Mọi bề mặt nổi — popover, modal, bottom sheet và card nội dung — đều có sự tách lớp rõ ràng so với nền trang. Người dùng có thể chỉnh chế độ Sáng / Tối / Theo hệ thống, bảng màu bề mặt (`default`, `paper`, `ocean`, `forest`, `lavender`, `nord` hoặc tự chọn bằng ColorPicker HSV / JSON), bật/tắt Gaussian blur kèm thanh cường độ `10–100`, và bật **Tắt tất cả hiệu ứng** cho máy yếu.

Hệ thống tránh bevel 3D nặng, họa tiết trang trí thừa, văn bản rào đón dài dòng và chuyển động giật cục khi đổi tab.

**Key Characteristics:**
- Bố cục sidebar trái cố định `256px` trên Desktop, header mỏng + thanh dock 5 mục + bottom sheet trên Mobile.
- Một họ font `Be Vietnam Pro` đồng nhất, luôn kèm `tabular-nums` cho điểm số, đồng hồ và bộ đếm.
- Lớp kính mờ quang học có thanh cường độ (`2.5px–11.5px` cho card, `6px–18px` cho popover/modal) với `saturate` và viền sáng cạnh trên.
- Chuyển động mượt, ít nảy (spring căng `400–480` và ease `[0.22, 1, 0.36, 1]`), nội suy chiều cao modal/popover qua `SmoothHeight`.
- Parity đầy đủ giữa Desktop và Mobile, chặn auto-zoom iOS trên mọi ô nhập liệu.

## Colors

Bảng màu mặc định trung tính mát với điểm nhấn **Cobalt** duy nhất, ưu tiên tương phản WCAG AA trên cả nền **Light** và **Soft Slate Dark**.

### Primary
- **Cobalt** (`#2a6ee0` Light / `#6aa3fb` Dark): màu nhấn chính cho `.btn-primary`, link, tab active, checkbox đã chọn, thanh tiến độ và vòng focus (4.77:1 trên nền trắng).
- **Cobalt Hover** (`#1f5ac2` Light / `#89b6fc` Dark): trạng thái hover của nút chính.
- **Cobalt Deep** (`#194aa0` Light / `#3d76d4` Dark): viền chiều sâu của `BrandMark`.
- **Cobalt Soft** (`#eef4ff` Light / `#1f2e47` Dark): nền nhấn dịu cho mục đang chọn, badge nhẹ và hover option.

### Neutral
- **Light Page** (`#ffffff`) / **Soft Slate Dark Page** (`#171a20`): nền chính của toàn trang.
- **Light Sidebar** (`#f5f6f8`) / **Dark Sidebar** (`#1d2129`): nền sidebar trái desktop.
- **Dark Surface** (`#20252f`), **Dark Surface Elevated** (`#262c38`): nền card và popover/modal ở chế độ tối (Light dùng `#ffffff` tách lớp bằng viền và bóng).
- **Light Subtle** (`#f2f4f8`) / **Dark Subtle** (`#282f3c`): nền phụ cho callout, gợi ý, pill chưa chọn và hover hàng.
- **Light Text** (`#1a1f2b`) / **Dark Text** (`#eef1f6`): chữ chính.
- **Light Text Secondary** (`#4e5768`) / **Dark Text Secondary** (`#a8b2c4`): mô tả phụ, mục điều hướng chưa active.
- **Light Text Muted** (`#5f687a`) / **Dark Text Muted** (`#8b96aa`): metadata, chú thích, placeholder, phím tắt.
- **Light Border** (`#e6e9ef`) / **Dark Border** (`#2c3442`) và **Border Strong** (`#cfd5e0` Light / `#3d4759` Dark): separator, `divide-y`, viền card và popover.

### Semantic
- **Today Star** (`#eab308` Light / `#facc15` Dark): biểu tượng ngôi sao mục **Hôm nay**.
- **Status OK** (`#15803d` Light / `#4ade80` Dark): trả lời đúng, hoàn thành 100%, đã chép link, đã đồng bộ offline.
- **Status Warn** (`#b45309` Light / `#fbbf24` Dark): đánh dấu câu hỏi, cảnh báo trình duyệt in-app hoặc ngoại tuyến.
- **Status Err** (`#dc2626` Light / `#fb7185` Dark): trả lời sai, số câu làm sai, lỗi đồng bộ.
- **Status Warm** (`#c2410c` Light / `#fb923c` Dark), **Violet** (`#7c3aed` Light / `#a78bfa` Dark): nhãn phụ trợ ngữ cảnh.

### Surface Presets
Hỗ trợ 6 bảng màu bề mặt (`default`, `paper`, `ocean`, `forest`, `lavender`, `nord`) và 6 màu nhấn (`ocean`, `aurora`, `sunset`, `iris`, `citrus`, `amber`) cùng tùy chọn `custom` qua OKLCH / ColorPicker HSV / JSON trong `src/utils/themePalettes.ts`.

### Named Rules
**The One Primary Accent Rule.** Mỗi màn hình chỉ dùng một màu nhấn đang chọn (`--accent`) cho hành động chính và trạng thái active; không pha trộn nhiều màu rực cạnh nhau ngoài các màu trạng thái ngữ nghĩa (Đúng / Sai / Đánh dấu).

**The Contrast-Safe Ink Rule.** Chữ trên nút chính (`--accent-text`) và chữ nhấn trên nền trang (`--accent-ink`) luôn được tính tự động theo độ tương phản WCAG bằng `computePaletteTokens()` trong `src/utils/themePalettes.ts`.

## Typography

**Display / Body / Label-Mono Fonts:** `Be Vietnam Pro` (Google Fonts, fallback `-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif`) dùng xuyên suốt toàn bộ giao diện, tối ưu dấu tiếng Việt. Phím tắt (`⌘K`, `Space`, `Enter`) và mã kỹ thuật dùng monospace hệ thống. Công thức Toán, Lí, Hóa dùng KaTeX.

### Hierarchy
- **Display** (`700`, `2rem` desktop / `1.75rem` mobile, line-height `1.2`, tracking `-0.02em`): tiêu đề trang chính (**Hôm nay**, tên bộ đề đang học).
- **Headline** (`700`, `1.5rem` desktop / `1.25rem` mobile, line-height `1.3`, tracking `-0.015em`): tiêu đề card chính và tên phần thi.
- **Title** (`600`, `0.9375rem`, line-height `1.4`): tên đề cương trong danh sách, tiêu đề dòng checklist và mục cài đặt.
- **Body** (`400`, `1rem`, line-height `1.55`): nội dung câu hỏi, đáp án, đoạn văn, giải thích.
- **Nav** (`500` thường / `600` active, `0.84375rem`, line-height `1.35`): mục điều hướng sidebar trái và thanh tab.
- **Label** (`600`, `0.75rem`, line-height `1.35`): số lượng, metadata inline, badge trạng thái.
- **Micro** (`600`, `0.6875rem`, line-height `1.3`, tracking `0.04em`, uppercase): tiêu đề nhóm sidebar và nhãn phím tắt.

### Named Rules
**The Tabular Numerals Rule.** Mọi bộ đếm câu hỏi (`30 / 60`), phần trăm (`47%`), đồng hồ Pomodoro / thi thử (`25:00`), mã màu hex và số thứ tự đều dùng `tabular-nums` để không giật ngang khi thay đổi.

**The Mobile No-Zoom Rule.** Trên màn hình cảm ứng (`max-width: 1023px`, `pointer: coarse`), mọi `<input>` nhập liệu/tìm kiếm, `<textarea>` và `<select>` luôn ép `font-size: max(16px, 1rem)` kèm `touch-action: manipulation` để chặn Safari iOS tự động zoom.

## Layout

App-shell cố định khung ngoài, cuộn dọc tự nhiên với `overflow-y: scroll` và thanh cuộn mảnh chỉ hiện khi cuộn (`html.is-scrolling`).

- **Desktop (`>= 1024px`):** Sidebar trái cố định `256px` (`.t3-sidebar`) chứa logo, ô tìm nhanh, smart list, danh sách kho đề cương, thanh `Pomodoro` mở rộng ngay trên đường kẻ footer, trạng thái đồng bộ và 3 nút icon (âm thanh, Sáng / Tối, bánh răng). Vùng nội dung chính (`lg:pl-[256px]`) căn giữa theo 4 độ rộng:
  - `800px`: **Hôm nay**, **Bộ đề đang học**, **Đề cương**, **Câu làm sai**.
  - `920px`: **Luyện tập** (có thanh tab 6 chế độ dạng `.practice-bar-collapse`).
  - `980px`: **Thi thử bấm giờ**, **Quản lý** (gồm 2 trang **Đề cương** và **Bài tập**).
  - `1180px`: **Bài tập về nhà** (bố cục 2 cột song song: danh sách bài tập `1.45fr` và Todo list đồng bộ sticky `1fr`).
- **Mobile (`< 1024px`):** Header dính mỏng `48px` (logo, nút `Tìm đề`, icon cài đặt), padding ngang `16px`, padding đáy chừa chỗ dock (`calc(6.75rem + env(safe-area-inset-bottom))`). Dock 5 nút (**Hôm nay**, **Bộ đề**, **Luyện tập**, **Đề cương**, **Thêm**); nút **Thêm** mở bottom sheet chứa `Pomodoro` và các chế độ học phụ.
- **Breakpoints:** `sm` `640px`, `md` `768px`, `lg` `1024px`, `xl` `1280px`.
- **Spacing rhythm:** bội số `4px`–`8px`; khoảng cách giữa các card là `20px` (`space-y-5`), padding card `20px` mobile / `24px` desktop (`p-5 sm:p-6`), modal tối đa `680px` (Cài đặt), `512px` (Tìm nhanh), `460px` (Hướng dẫn PWA).

## Elevation & Depth

Hệ thống theo hướng **nổi nhẹ kiểu macOS** (lifted frosted glass): phân tầng rõ ràng bằng kính mờ, viền sáng cạnh trên (`inset 0 1px 0`) và bóng đổ mềm tăng dần từ card lên popover/modal.

### Shadow Vocabulary
- **Shadow Subtle** (`0 1px 2px rgba(15, 23, 42, 0.04)` Light / `0 1px 2px rgba(0, 0, 0, 0.28)` Dark): elevation tối thiểu khi tắt blur.
- **Shadow Card** (`inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 8px 24px -12px rgba(15, 23, 42, 0.12)` Light / `inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 10px 30px -14px rgba(0, 0, 0, 0.52)` Dark khi bật blur; `0 1px 2px` / `0 1px 3px` khi tắt blur): card nội dung chính nổi nhẹ khỏi nền.
- **Shadow Lift** (`0 6px 20px -10px rgba(15, 23, 42, 0.12)` Light / `0 8px 24px -10px rgba(0, 0, 0, 0.45)` Dark): thẻ tương tác hoặc thành phần nổi tạm.
- **Shadow Popover** (`0 12px 32px -8px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06)` Light / `0 16px 38px -8px rgba(0, 0, 0, 0.6), 0 2px 8px rgba(0, 0, 0, 0.4)` Dark): popover tiện ích, modal Cài đặt, Tìm nhanh, Hướng dẫn PWA và bottom sheet.

### Optical Frosted Glass Scale (`cardBlurStrength`: `10–100`, mặc định `55`)
Điều khiển động bởi `applyCardBlurStyle()` trong `src/utils/themePalettes.ts` và script chống nháy trước first paint trong `index.html`:
- **Card (`.surface-card`):** blur `2.5px–11.5px`, độ đục nền `54%–26%` (Light) / `40%–16%` (Dark), `saturate(155%–250%)`, `brightness(1.02–1.07` Light / `1.08–1.24` Dark).
- **Popover / Modal (`.surface-popover`):** blur `6px–18px`, độ đục nền `80%–58%` (Light) / `72%–48%` (Dark), `saturate(145%–220%)`.
- **Sidebar / Header (`.t3-sidebar`, `.solid-bar`):** độ đục nền `84%–64%` (Light) / `78%–56%` (Dark).
- **Exam Sticky Bar:** blur `7px–18px`, độ đục `86%–68%` (Light) / `82%–64%` (Dark).

### Named Rules
**The Direct-Blur Backdrop Rule.** Khi mở modal hoặc popover có kính mờ, lớp nền tối (`bg-black/35`) luôn là thẻ sibling độc lập (không bọc quanh `.surface-popover` và không thêm `backdrop-blur` lên nền ngoài), để `.surface-popover` lấy mẫu trực tiếp từ trang phía sau mà không bị chặn bởi Backdrop Root.

**The Flashcard Solid Face Rule.** Các mặt lật 3D của Flashcard (`.flashcard-face.surface-card`) luôn giữ nền đặc và tắt `backdrop-filter` để không lỗi `backface-visibility`.

**The Staggered Defer-Blur Rule.** Khi modal/popover mới bật, hỗ trợ `data-blur-ready="false"` để giữ nền đặc trong nhịp animation mở và bật blur sau khi ổn định nhằm giữ 60FPS.

## Shapes

Bo tròn mềm mại, nhất quán theo kích thước phần tử — không góc nhọn thô, không bo dạng pill cho card lớn.

- **Checkbox / Tick box (`4.5px`):** ô vuông bo nhẹ dùng chung cho `.t3-checkbox` và `input[type='checkbox']`.
- **Nav row (`7px`):** mục sidebar trái và pill active `.t3-nav-pill`.
- **Buttons / Controls (`8px`):** nút chính, nút phụ, segmented control và nút icon `34×34px`.
- **Subtle panels / Inputs (`10px`):** `.surface-subtle`, `.input-field`, ô gợi ý đáp án.
- **Cards / Popovers (`12px`):** `.surface-card`, `.surface-popover`, `.surface-card-interactive`.
- **Mobile Bottom Sheet (`16px`):** bo hai góc trên (`rounded-t-2xl`), phẳng hai góc dưới.
- **Full Pill (`9999px`):** chấm trạng thái, thanh tiến độ, badge số đếm và thanh cuộn.
- **Borders:** `1px` cho card, sidebar, button và divider (`divide-y` đồng bộ `--border`); `1.5px` cho input focusable; `1.6px` cho checkbox.

## Components

### Buttons
Nút gọn, nhãn `1–3` từ, phản hồi nhấn `scale(0.98)`.
- **Primary (`.btn-primary`):** nền `--accent`, chữ `--accent-text`, font-weight `600`, bo `8px`, padding `8px 16px`, viền `1px solid transparent`. Hover đổi `--accent-hover`; disabled nền `--bg-subtle`, chữ `--text-muted`, viền `--border`.
- **Secondary (`.btn-secondary`):** nền `--bg-surface`, chữ `--text-primary`, font-weight `500`, bo `8px`, viền `1px solid var(--border)`, padding `8px 14px`. Hover đổi nền `--bg-subtle`, viền `--border-strong`; disabled `opacity: 0.45`.
- **Icon Tooltip Button (`IconTooltipButton`):** nút vuông `34×34px`, tooltip nổi nền `--text-primary` chữ `--bg-surface`. Hỗ trợ nhấn giữ (`onHold`, mặc định `1500ms`) với thanh tiến độ dâng từ dưới lên bằng `scaleY`.

### Cards / Surfaces
- **Content Card (`.surface-card`):** bo `12px`, viền `1px solid var(--border)`, padding `20px–24px`, hỗ trợ kính mờ quang học và viền sáng cạnh trên.
- **Interactive Card (`.surface-card-interactive`):** hover viền `--border-strong`, nền `--bg-subtle`, active `scale(0.995)`.
- **Popover / Modal (`.surface-popover`):** bo `12px`, viền `1px solid var(--border-strong)`, bóng `--shadow-popover`, dùng `SmoothHeight` để chuyển chiều cao mượt `260ms cubic-bezier(0.22, 1, 0.36, 1)`.

### Inputs / Checkboxes
- **Input / Select / Textarea (`.input-field`):** nền `--bg-surface`, chữ `--text-primary`, viền `1.5px solid var(--border)`, bo `10px`, hover viền `--border-strong`, focus hiện viền `--accent` kèm `0 0 0 3px var(--accent-ring)`. Với `<select>`, dùng mũi tên chevron tùy biến đồng bộ Sáng / Tối và nâng cấp progressive `appearance: base-select` (`::picker(select)` kính mờ bo `12px`, bóng `--shadow-popover`, mục active nền `--accent-soft`). Với **Hạn nộp**, dùng `DatePickerPopover` và `TimePickerPopover` portal `.surface-popover` đồng bộ phong cách `ColorPickerPopover` (kính mờ, `tabular-nums`, đóng/mở mượt theo theme).
- **Checkbox (`input[type='checkbox']`, `.t3-checkbox`):** `17×17px`, bo `4.5px`, viền `1.6px solid var(--border-strong)`, nền `--bg-surface`; checked tô `--accent` kèm dấu tick vẽ bằng CSS border xoay `45deg`.
- **Color Swatch (`input[type='color']`):** bỏ viền chrome trình duyệt, bo `6px`, hover `scale(1.06)`.

### Navigation
- **Sidebar Nav Item (`.t3-nav-item`):** padding `7px 10px`, bo `7px`, font `13.5px`; active dùng `.t3-nav-pill` trượt mượt (`layoutId`).
- **Sliding Segmented Control (`SlidingSegmentedControl`):** chọn 2–3 mục gọn, dùng `useSlidingIndicator` trượt `translate3d` thuần GPU.
- **Question Quick-Jump Bar (`QuestionNavBar`):** dải ô số cuộn ngang với khung trượt active đổi màu theo trạng thái.
- **Practice Mode Bar (`.practice-bar-collapse`):** thanh 6 chế độ luyện tập dùng CSS `grid-template-rows: 0fr ↔ 1fr` đồng bộ với `max-width` mượt.

### Signature Components
- **Pomodoro Control (`PomodoroControl`):** đặt ngay trên đường kẻ footer sidebar (desktop) và đầu bottom sheet **Thêm** (mobile). Đóng là thanh dẹt `Pomodoro`; mở ra đẩy header lên trên và hiện đồng hồ **Học / Nghỉ** bên dưới.
- **Spoiler Answer (`.spoiler-answer`, `.spoiler-hidden`):** che đáp án ở trang Đề cương với hitbox `inline-block max-w-full` ôm sát vùng text đáp án.
- **Brand Mark (`BrandMark`):** icon bo `9px` (nhỏ) hoặc `16px` (`>= 48px`).
- **Apple Emoji (`AppleEmoji`):** emoji phong cách iOS qua `emoji-datasource-apple@15.1.2` CDN kèm fallback tự nhiên khi offline.
- **SmoothHeight (`SmoothHeight`):** `ResizeObserver` nội suy chiều cao container (`260ms cubic-bezier(0.22, 1, 0.36, 1)`) khi đổi tab trong `SettingsModal`, `ThemePalettePicker`, `QuickSearchModal`, `PwaInstallGuideModal`.

## Do's and Don'ts

### Do:
- **Do** cập nhật `DESIGN.md` và `.impeccable/design.json` (kèm chạy `impeccable design-sidecar stamp`) trong cùng tác vụ mỗi khi thay đổi bất kỳ token, màu, font, bố cục, kính mờ, motion hoặc component UI nào.
- **Do** giữ độ nổi và tách lớp kính mờ rõ ràng cho `.surface-popover`, modal và `.surface-card` theo thang `cardBlurStrength` (`10–100`, mặc định `55`).
- **Do** đặt lớp nền mờ tối của modal (`bg-black/35`) làm thẻ sibling độc lập thay vì bọc ngoài `.surface-popover`.
- **Do** dùng `Be Vietnam Pro` kèm `tabular-nums` cho mọi con số động, điểm số, bộ đếm và đồng hồ.
- **Do** bọc nội dung thay đổi chiều cao của modal/popover bằng `SmoothHeight` và dùng `transition` theo từng thuộc tính cụ thể.
- **Do** giữ parity đầy đủ giữa Desktop và Mobile (`< 1024px`) và ép `font-size: max(16px, 1rem)` cho ô nhập liệu trên thiết bị cảm ứng.
- **Do** dùng quy tắc `divide-y > :not(:last-child) { border-color: var(--border); }` để separator luôn đúng màu theme ở dark mode.
- **Do** tôn trọng `data-reduce-effects="true"` (`MotionGlobalConfig.skipAnimations`) và `@media (prefers-reduced-motion: reduce)`.
- **Do** tuân thủ `.agents/rules/ui-text-and-changelog.md` cho toàn bộ văn bản UI và `APP_CHANGELOG`.

### Don't:
- **Don't** để lệch giữa code UI thực tế và `DESIGN.md` / `.impeccable/design.json` sau khi chỉnh giao diện.
- **Don't** dùng `transition: all` hoặc animation JS đo `height`/`width` mỗi frame cho thanh dài hoặc danh sách lớn.
- **Don't** đặt `opacity: 0` ở trạng thái mở (`initial`) hoặc `backdrop-blur` trên container bọc ngoài `.surface-popover` vì sẽ tạo Backdrop Root chặn Gaussian blur thật.
- **Don't** bật `backdrop-filter` trên mặt lật 3D `.flashcard-face.surface-card`.
- **Don't** dùng bevel 3D nặng, họa tiết trang trí thừa hoặc màu trắng `currentColor` cho đường kẻ `divide-y` trong dark mode.
- **Don't** tạo component hay popup mới chỉ cho Desktop mà bỏ quên truy cập trên Mobile (`Header` / `Bottom Sheet` / `SettingsModal`).
