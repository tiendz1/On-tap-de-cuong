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
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.3.0';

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
    version: '2.3.0',
    date: '2026-12-26',
    title: 'Tối ưu hiệu năng',
    highlights: [
      'Bật lazy loading cho màn hình phụ và trình đọc PDF/DOCX.',
      'Giảm tải CPU và pin cho hiệu ứng nền, tự dừng khi ẩn tab.',
      'Thêm cache KaTeX và chỉ bật blur sau khi mở modal xong.',
    ],
  },
  {
    version: '2.2.0',
    date: '2026-12-26',
    title: 'Chủ đề, cường độ kính mờ và thông tin bản',
    highlights: [
      'Thêm chế độ Sáng, Tối, Hệ thống và 6 chủ đề đổi màu toàn trang.',
      'Thêm tùy chỉnh từng phần màu trên trang, nhập và xuất theme.',
      'Thêm thanh trượt cường độ kính mờ với 3 mức Nhẹ, Vừa, Mạnh.',
    ],
  },
  {
    version: '2.1.0',
    date: '2026-12-25',
    title: 'Kính mờ và bộ chọn màu mới',
    highlights: [
      'Thêm hiệu ứng Gaussian blur cho card và chế độ giảm hiệu ứng.',
      'Thêm bộ chọn màu HSV, emoji Apple và tuyết rơi.',
      'Cải thiện trình cắt ảnh PDF và giao diện trên điện thoại.',
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-25',
    title: 'Làm mới giao diện và chế độ Làm cả đề',
    highlights: [
      'Thiết kế lại sidebar, tìm nhanh và biểu đồ tiến độ đề.',
      'Gộp Trắc nghiệm, Đúng / Sai, Trả lời ngắn và Tự luận vào một luồng.',
      'Đồng bộ chuyển trang và thanh điều hướng trên điện thoại.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-23',
    title: 'Link chia sẻ và học offline',
    highlights: [
      'Tách đường dẫn riêng cho từng đề và từng câu kèm nút chia sẻ.',
      'Lưu đề trên máy để ôn khi mất mạng.',
      'Thêm hướng dẫn cài ứng dụng trên điện thoại và máy tính.',
    ],
  },
];
