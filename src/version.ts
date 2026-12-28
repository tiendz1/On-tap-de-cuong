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
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.5.3';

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
    version: '2.5.3',
    date: '2026-12-28',
    title: 'Hiển thị số lượng bằng chữ mờ',
    highlights: [
      'Bỏ kiểu ngoặc đơn (...) cho số lượng trên thanh điều hướng, tab, dropdown và tiêu đề mục toàn web.',
      'Chuyển sang chữ mờ tabular-nums giúp nhãn gọn và dễ quét hơn.',
    ],
  },
  {
    version: '2.5.2',
    date: '2026-12-28',
    title: 'Làm gọn nhãn thanh quản lý',
    highlights: [
      'Bỏ số đếm trong thanh chuyển Đề cương / Bài tập và ô lọc Tất cả môn.',
      'Chuyển số lượng đề cương và bài tập xuống phần nội dung trang cho thoáng.',
    ],
  },
  {
    version: '2.5.1',
    date: '2026-12-28',
    title: 'Ẩn nút Quản lý với người dùng',
    highlights: [
      'Xóa nút Chia sẻ trên trang Bài tập về nhà cho mọi người dùng.',
      'Ẩn nút Quản lý và nút Admin ở trang Bài tập lẫn menu Thêm trên điện thoại khi chưa có quyền Admin.',
    ],
  },
  {
    version: '2.5.0',
    date: '2026-12-28',
    title: 'Gộp quản lý đề và bài tập',
    highlights: [
      'Đổi tên mục Quản trị đề / Quản lý đề thành Quản lý.',
      'Chia trang Quản lý thành hai mục riêng: Đề cương và Bài tập.',
      'Chuyển thao tác giao, sửa và xóa bài tập từ trang Bài tập sang Quản lý.',
    ],
  },
  {
    version: '2.4.8',
    date: '2026-12-28',
    title: 'Thiết kế lại popover ngày và giờ',
    highlights: [
      'Thay date picker và time picker mặc định bằng popover kính mờ đồng bộ theme.',
      'Sửa lỗi icon đồng hồ đè chữ ở ô chọn giờ trên mọi trình duyệt.',
    ],
  },
  {
    version: '2.4.7',
    date: '2026-12-28',
    title: 'Đảo màu chữ trong vùng chọn môn',
    highlights: [
      'Dùng lớp phủ cắt clip-path để tự đảo màu chữ đúng trong vùng nền đang trượt.',
      'Bỏ đổi màu từng nút riêng lẻ giúp chuyển động cắt ngang chữ liền mạch hơn.',
    ],
  },
  {
    version: '2.4.6',
    date: '2026-12-28',
    title: 'Thêm CSS chọn ngày và giờ',
    highlights: [
      'Thiết kế lại icon lịch và đồng hồ cho ô nhập hạn nộp theo theme Sáng / Tối.',
      'Thêm highlight màu nhấn khi chọn từng phần ngày, tháng, năm, giờ và phút.',
    ],
  },
  {
    version: '2.4.5',
    date: '2026-12-28',
    title: 'Làm mượt mở đóng danh sách môn',
    highlights: [
      'Thay hiệu ứng pop-in bằng chuyển động mở rộng mượt theo chiều cao bằng CSS grid.',
      'Giữ không gian gọn khi đóng và đẩy các ô nhập bên dưới mượt hơn khi mở.',
    ],
  },
  {
    version: '2.4.4',
    date: '2026-12-28',
    title: 'Hiệu ứng trượt khi chọn môn học',
    highlights: [
      'Giữ mở grid chọn môn sau khi bấm chọn, chỉ đóng khi chuyển ô nhập khác hoặc nhấn đóng.',
      'Thêm nền trượt đồng bộ với thanh chuyển dạng ở trang Luyện tập.',
    ],
  },
  {
    version: '2.4.3',
    date: '2026-12-28',
    title: 'Thêm CSS tùy biến dropdown menu',
    highlights: [
      'Thiết kế lại mũi tên và trạng thái hover, focus cho mọi ô chọn dropdown.',
      'Thêm menu thả xuống kính mờ, bo tròn và làm nổi mục đang chọn.',
    ],
  },
  {
    version: '2.4.2',
    date: '2026-12-28',
    title: 'Tinh chỉnh form giao bài tập',
    highlights: [
      'Cập nhật danh sách môn học và chuyển chọn môn sang nút grid 3 cột trong ô nhập.',
      'Thêm icon, tăng cỡ nhãn các trường nhập và bỏ dãy nút chọn nhanh hạn nộp.',
      'Cập nhật nhãn hỗ trợ LaTeX và tiêu đề Xem trước Todo list.',
    ],
  },
  {
    version: '2.4.1',
    date: '2026-12-28',
    title: 'Sửa đóng modal khi kéo chọn chữ',
    highlights: [
      'Ngăn modal tự đóng khi kéo bôi đen trong ô nhập rồi thả chuột ra ngoài.',
      'Áp dụng đồng bộ cơ chế kiểm tra thao tác nhấn giữ cho toàn bộ modal.',
    ],
  },
  {
    version: '2.4.0',
    date: '2026-12-28',
    title: 'Bài tập về nhà và Todo list',
    highlights: [
      'Thêm trang Bài tập về nhà kết nối Firebase realtime và lưu cache offline.',
      'Thêm trình giao bài chuẩn cho Admin với biểu mẫu và dán nhanh theo mẫu.',
      'Hiển thị Todo list đồng bộ song song danh sách bài tập trên máy tính.',
      'Hỗ trợ thêm việc cá nhân và theo dõi tiến độ theo hạn nộp.',
    ],
  },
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
