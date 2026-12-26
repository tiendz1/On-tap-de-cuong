---
description: Quy chuẩn Versioning (SemVer/Changelog/Credits), giao diện Things 3 + kính mờ, parity Mobile, kiểm thử đa màn hình và chuyển hóa đề cương JSON cho dự án Ôn Đề Cương.
---

# Quy chuẩn dự án Ôn Đề Cương

## 1. Hệ thống Versioning (SemVer), Changelog & Credits (Bắt buộc)
- **Nguồn phiên bản duy nhất (`package.json`):** Mọi thay đổi đáng kể (tính năng mới, nâng cấp UI, sửa lỗi) trước khi hoàn tất/commit phải nâng phiên bản theo chuẩn **Semantic Versioning (`MAJOR.MINOR.PATCH`)**:
  - `PATCH` (`x.y.Z`): sửa lỗi nhỏ, chỉnh CSS/chính tả, tối ưu nội bộ → `npm run version:patch`.
  - `MINOR` (`x.Y.0`): thêm tính năng mới, cải tiến UI rõ rệt, thêm cài đặt/chế độ mới → `npm run version:minor`.
  - `MAJOR` (`X.0.0`): đại cải cách giao diện/kiến trúc hoặc thay đổi lớn không tương thích ngược → `npm run version:major`.
- **Đồng bộ `src/version.ts`:** `vite.config.ts` tự bơm `__APP_VERSION__`, `__APP_BUILD_DATE__` và `__APP_COMMIT_HASH__` từ `package.json` + Git lúc build. Mỗi lần nâng bản phải đồng bộ chuỗi fallback `APP_VERSION` trong `src/version.ts` và thêm 1 mục mới lên đầu mảng `APP_CHANGELOG` (ngày `YYYY-MM-DD`, tiêu đề súc tích, 2–4 gạch đầu dòng nêu đúng thay đổi).
- **Hiển thị & bảo toàn Credits:** Giữ badge phiên bản (`APP_VERSION_LABEL`) hiển thị rõ trên cả Desktop (đáy sidebar / menu Tiện ích) lẫn Mobile (Bottom Sheet / Cài đặt → Giới thiệu). Không tự ý xóa hoặc sửa danh sách `APP_CREDITS` (Founder: Đồng Đại Tiến 11 Tin; Dev chính: Antigravity của Đồng Đại Tiến; Tester: Đồng Đại Tiến và 11 Tin; Collaborator: Lê Đăng Hiếu) trừ khi người dùng yêu cầu.

## 2. Ngôn ngữ giao diện, Kính mờ quang học & Chuyển động mượt
- **Bố cục Things 3 sạch sẽ:** Sidebar trái `256px` trên Desktop, header mỏng + thanh dock dưới + bottom sheet trên Mobile; dùng `Be Vietnam Pro` + `tabular-nums`, tránh họa tiết trang trí thừa kiểu AI.
- **Hiệu ứng kính mờ (Gaussian blur) có cường độ:** Hỗ trợ bật/tắt `cardBlur` và chỉnh cường độ `cardBlurStrength` (`10–100`, mặc định `55`) qua `applyCardBlurStyle()` trong `src/utils/themePalettes.ts` và script trước sơn trong `index.html`. Giữ bán kính blur quang học ở vùng `2.5px–11.5px` với độ đục thấp (`16%–40%` tối / `26%–54%` sáng) + tăng `saturate`/`brightness` + viền sáng cạnh trên để các hiệu ứng nền (Code rơi, Tuyết rơi, Emoji) xuyên qua rõ mà chữ vẫn đạt tương phản AA.
- **Chuyển kích thước thẻ mượt mà:** Mọi modal/popover có các tab khác nhau về chiều cao (`SettingsModal`, `ThemePalettePicker`, `QuickSearchModal`, `PwaInstallGuideModal`) phải bọc vùng nội dung trong `SmoothHeight` (`ResizeObserver` + `transition: height 260ms cubic-bezier(0.22, 1, 0.36, 1)`) kết hợp `AnimatePresence` để không bị khựng giật khi đổi tab. Luôn tôn trọng `reduceEffects` và `@media (prefers-reduced-motion: reduce)`, cấm dùng `transition: all`.

## 3. Parity Mobile, Chống zoom iOS & Kiểm thử đa màn hình
- **Đầy đủ tính năng trên điện thoại:** Mọi tiện ích giao diện/cài đặt có trên Desktop (Sáng/Tối, Màu nhấn + ColorPicker HSV, Kính mờ + Cường độ, Hiệu ứng nền, Âm thanh, Chia sẻ trang, Phiên bản & Credits) phải truy cập được trên Mobile (`< 1024px`) qua Header, Bottom Sheet hoặc `SettingsModal`.
- **Chống tự động zoom iOS/Mobile:** Giữ quy tắc `@media (max-width: 1023px), (pointer: coarse)` ép `font-size: max(16px, 1rem)` cho mọi `<input>` nhập liệu/tìm kiếm, `<textarea>`, `<select>`, kèm `touch-action: manipulation`, không tự ép focus trên màn hình cảm ứng và gọi `blur()` trước khi đóng modal tìm kiếm.
- **Popup hướng dẫn PWA đúng đối tượng:** Chỉ tự động bật `PwaInstallGuideModal` đúng **1 lần duy nhất** khi người dùng vào web lần đầu trên thiết bị di động và chưa cài ứng dụng (kiểm tra `standalone`/display-mode, `appinstalled`, `getInstalledRelatedApps()` và `localStorage`).
- **Kiểm chứng bắt buộc sau chỉnh sửa UI:** Luôn chạy `npm run build` (`tsc -b && vite build`) sạch 0 lỗi và kiểm tra trực quan trên nhiều tỉ lệ màn hình (`360×800`, `390×844`, `768×1024`, `1280×800`, `1440×900`) đảm bảo 0 tràn ngang và 0 lỗi console.

## 4. Quy chuẩn chuyển hóa đề cương JSON & Shuffle
- Khi chuyển hóa file đề (`.docx`, `.doc`, `.pdf`) sang JSON trong `de-cuong-san-sang/`: giữ **nguyên văn 100%** câu hỏi, đáp án, tư liệu, trích nguồn; bổ sung đáp án đã kiểm chứng + giải thích tiếng Việt; chuẩn hóa công thức sang KaTeX (`$...$`), hình vẽ nhúng SVG/base64 gọn nhẹ; kiểm tra `JSON.parse` và schema khớp `src/types.ts`.
- Giữ hỗ trợ trộn (Shuffle) đầy đủ cho tất cả dạng bài (Trắc nghiệm cả câu + A/B/C/D, Đúng/Sai cả câu + a/b/c/d, Trả lời ngắn, Tự luận, Flashcards, Câu sai).
