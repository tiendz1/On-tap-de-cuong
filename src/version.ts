export interface AppCreditItem {
  role: string;
  name: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.2.0';

export const APP_VERSION_LABEL = `v${APP_VERSION}`;

export const APP_BUILD_DATE: string =
  typeof __APP_BUILD_DATE__ !== 'undefined' ? __APP_BUILD_DATE__ : '';

export const APP_COMMIT_HASH: string =
  typeof __APP_COMMIT_HASH__ !== 'undefined' ? __APP_COMMIT_HASH__ : 'local';

export const APP_CREDITS: AppCreditItem[] = [
  { role: 'Founder', name: 'Đồng Đại Tiến (11 Tin)' },
  { role: 'Dev chính', name: 'Antigravity của Đồng Đại Tiến' },
  { role: 'Tester', name: 'Đồng Đại Tiến và 11 Tin' },
  { role: 'Collaborator', name: 'Lê Đăng Hiếu' },
];

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '2.2.0',
    date: '2026-12-26',
    title: 'Hệ thống Version, Cường độ kính mờ & Đầy đủ tiện ích Mobile',
    highlights: [
      'Bổ sung hệ thống quản lý phiên bản (SemVer + build/commit) và trang Giới thiệu & Credits ngay trong web.',
      'Thêm thanh trượt chỉnh cường độ hiệu ứng kính mờ (Gaussian blur) theo thời gian thực cùng các mức nhanh Nhẹ / Vừa / Mạnh.',
      'Hoàn thiện đầy đủ tính năng Giao diện (Sáng/Tối, Màu nhấn, Bộ chọn màu HSV, Hiệu ứng nền) và Chia sẻ trang ngay trên điện thoại.',
    ],
  },
  {
    version: '2.1.0',
    date: '2026-12-25',
    title: 'Kính mờ Gaussian blur, Bộ chọn màu tùy chỉnh & Hiệu ứng mới',
    highlights: [
      'Thêm hiệu ứng kính mờ Gaussian blur cho card/popover và tùy chọn Tắt tất cả hiệu ứng để tối ưu mượt mà.',
      'Tích hợp bộ chọn màu HSV tùy chỉnh, emoji phong cách Apple và hiệu ứng tuyết rơi Giáng sinh.',
      'Cải tiến trình cắt ảnh PDF, hộp thoại Cài đặt phân mục và responsive di động.',
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-25',
    title: 'Đại cải cách giao diện Things 3 & Chế độ Làm cả đề',
    highlights: [
      'Thiết kế lại toàn bộ trang theo bố cục sidebar Things 3, tìm nhanh Command Palette (⌘K) và biểu đồ tròn tiến độ từng đề.',
      'Ra mắt chế độ Làm cả đề gộp Trắc nghiệm, Đúng/Sai, Trả lời ngắn và Tự luận trong một luồng thống nhất.',
      'Chuyển đổi mượt mà với Framer Motion và đồng bộ thanh điều hướng di động.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-23',
    title: 'Định tuyến URL chia sẻ, Học Offline & Hướng dẫn PWA',
    highlights: [
      'Tách đường dẫn riêng cho từng đề và từng câu hỏi kèm nút chia sẻ 1 chạm.',
      'Lưu bộ nhớ đề cục bộ IndexedDB hỗ trợ ôn thi mượt kể cả khi ngoại tuyến.',
      'Thêm popup hướng dẫn cài ứng dụng PWA đa hệ điều hành.',
    ],
  },
];
