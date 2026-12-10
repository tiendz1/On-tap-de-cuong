# Ôn Đề Cương - Hệ thống ôn tập kiến thức toàn diện

Ứng dụng web học đề cương 100% chạy phía trình duyệt (không cần backend), tối ưu để host miễn phí trên **GitHub Pages**.

## Tính năng nổi bật

- **Tải file đề cương trực tiếp trên trình duyệt**: hỗ trợ `.pdf`, `.docx`, `.txt`, `.md` và `.json`. Tự động nhận diện các đáp án được in đậm (như **A.** hoặc **a)**) trong file Word/PDF của trường học.
- **Đầy đủ 4 dạng bài chuẩn kiểm tra THPT**:
  1. **Trắc nghiệm nhiều phương án lựa chọn**: chế độ từng câu / danh sách, trộn câu, phím tắt `1-4`, đánh dấu câu khó.
  2. **Trắc nghiệm Đúng / Sai theo đoạn tư liệu**: tự chấm theo thang điểm chuẩn `0.1 - 0.25 - 0.5 - 1.0`.
  3. **Trả lời ngắn**: so khớp thông minh không phân biệt hoa thường, bỏ dấu tiếng Việt và các biến thể đồng nghĩa.
  4. **Tự luận (Chấm độ chính xác & đầy đủ về ý)**: tách đáp án mẫu thành từng ý trọng tâm, tính `% độ đầy đủ về ý`, `% độ chính xác nội dung`, cảnh báo sai lệch mốc năm, chỉ rõ từng ý đạt/thiếu và hỗ trợ gắn **Gemini API Key (tùy chọn)** để chấm sâu hơn bằng AI.
- **Công cụ hỗ trợ học tập toàn diện**:
  - **Đọc đề cương & Che đáp án** để tự nhẩm lại, kèm khung Ghi chú cá nhân.
  - **Flashcards lặp lại ngắt quãng (SM-2)** chống quên.
  - **Thi thử tổng hợp có bấm giờ** và lưu lịch sử điểm số.
  - **Sổ tay câu sai** tự động gom câu làm sai để ôn dứt điểm.
  - **Đồng hồ Pomodoro**, chuỗi ngày học, giao diện Sáng / Tối, xuất/nhập file `.json` để chia sẻ cho bạn cùng lớp.

## Cách đưa lên GitHub Pages (miễn phí trong 2 phút)

Dự án đã cấu hình sẵn `base: './'` trong `vite.config.ts` và workflow tự động tại `.github/workflows/deploy.yml`.

1. Tạo một repository mới trên GitHub (ví dụ `on-de-cuong`).
2. Chạy các lệnh sau trong thư mục dự án:

```bash
git init
git add .
git commit -m "Khoi tao ung dung On De Cuong"
git branch -M main
git remote add origin https://github.com/<TEN_TAI_KHOAN>/<TEN_REPO>.git
git push -u origin main
```

3. Trên GitHub, vào **Settings > Pages > Build and deployment**, chọn **Source: GitHub Actions**.
4. Chờ khoảng 1 phút để Action build xong, trang web sẽ hoạt động tại `https://<TEN_TAI_KHOAN>.github.io/<TEN_REPO>/`.

## Chạy thử trên máy tính

```bash
npm install
npm run dev
```
