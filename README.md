# Ôn Đề Cương - Thư viện đề chung & Hệ thống ôn tập toàn diện

Ứng dụng web học đề cương tối ưu cho **GitHub Pages** kết hợp **Firebase (Firestore + Authentication)** và **Gemini AI**:
- **Thư viện đề chung trên Database (Firestore)**: Mọi học sinh truy cập trang web đều thấy ngay toàn bộ kho đề và làm bài được luôn, không cần đăng nhập. Tiến độ học, câu sai và ghi chú cá nhân tự lưu riêng trên máy từng bạn.
- **Phân quyền Admin bảo mật thật trên Server**: Chỉ tài khoản Admin nằm trong collection `admins` của Firestore mới được tải đề lên, chỉnh sửa hoặc xóa đề (bảo vệ bằng `firestore.rules`).
- **Tự động tìm & điền đáp án cho đề thiếu đáp án**: Khi Admin tải lên file đề trắng hoặc đề thiếu đáp án (Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Tự luận), hệ thống tự động gọi Gemini AI giải chính xác từng câu, điền đáp án + giải thích + tách ý chính tự luận trước khi lưu lên Database.
- **Đầy đủ 4 dạng bài chuẩn THPT + Flashcards SM-2 + Thi thử bấm giờ + Chấm Tự luận theo độ chính xác và độ đầy đủ về ý + Pomodoro**.

## Chạy thử trên máy tính

```bash
npm install
npm run dev
```
>>>>>>> 895d390e092f066e877a2ff2b6e8786a2cde87eb
