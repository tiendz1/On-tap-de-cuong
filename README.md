# Ôn Đề Cương - Thư viện đề chung & Hệ thống ôn tập toàn diện

Ứng dụng web học đề cương tối ưu cho **GitHub Pages** kết hợp **Firebase (Firestore + Authentication)** và **Gemini AI**:
- **Thư viện đề chung trên Database (Firestore)**: Mọi học sinh truy cập trang web đều thấy ngay toàn bộ kho đề và làm bài được luôn, không cần đăng nhập. Tiến độ học, câu sai và ghi chú cá nhân tự lưu riêng trên máy từng bạn.
- **Phân quyền Admin bảo mật thật trên Server**: Chỉ tài khoản Admin nằm trong collection `admins` của Firestore mới được tải đề lên, chỉnh sửa hoặc xóa đề (bảo vệ bằng `firestore.rules`).
- **Tự động tìm & điền đáp án cho đề thiếu đáp án**: Khi Admin tải lên file đề trắng hoặc đề thiếu đáp án (Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Tự luận), hệ thống tự động gọi Gemini AI giải chính xác từng câu, điền đáp án + giải thích + tách ý chính tự luận trước khi lưu lên Database.
- **Đầy đủ 4 dạng bài chuẩn THPT + Flashcards SM-2 + Thi thử bấm giờ + Chấm Tự luận theo độ chính xác và độ đầy đủ về ý + Pomodoro**.

## Hướng dẫn kết nối Firebase Database & cấp quyền Admin (5 phút)

### Bước 1: Tạo dự án Firebase (Miễn phí gói Spark)
1. Vào [Firebase Console](https://console.firebase.google.com/) > **Add project** (tạo dự án mới).
2. Vào **Build > Firestore Database > Create database** > chọn vùng gần nhất (ví dụ `asia-southeast1` Singapore) > chế độ Production.
3. Trong tab **Rules** của Firestore, dán toàn bộ nội dung file `firestore.rules` trong repo này rồi bấm **Publish**.
4. Vào **Build > Authentication > Get started** > bật **Google** và/hoặc **Email/Password**.
   - Vào tab **Settings > Authorized domains** > thêm tên miền GitHub Pages của bạn (ví dụ `<ten-tai-khoan>.github.io`, không ghi `https://`).

<<<<<<< HEAD
### Bước 2: Cấp quyền Admin cho tài khoản của bạn
1. Vào **Firestore Database > Data > Start collection** đặt tên là `admins`.
2. Thêm 1 Document với **Document ID** là:
   - Email Google của bạn (viết thường, ví dụ `ban@gmail.com`) — áp dụng khi đăng nhập bằng Google; **HOẶC**
   - `UID` tài khoản của bạn (xem trong **Authentication > Users** hoặc hiện ngay sau khi bấm Đăng nhập Admin trên web) — áp dụng cho cả Google và Email/Mật khẩu.
3. Thêm 1 trường bất kỳ, ví dụ `role` = `"admin"`, rồi bấm **Save**.

### Bước 3: Lấy cấu hình Firebase và gắn vào GitHub Pages
1. Trên Firebase Console, vào **Project Settings > General > Your apps > Web (`</>`)** để tạo Web App và sao chép 6 giá trị `firebaseConfig`.
2. Trên GitHub repo của bạn, vào **Settings > Secrets and variables > Actions > New repository secret**, thêm 6 secrets:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Vào **Settings > Pages > Source: GitHub Actions**, sau đó push code lên nhánh `main` (hoặc chạy lại workflow ở tab **Actions**).

### Bước 4: Tải đề & Tự động điền đáp án
1. Mở trang web đã deploy, bấm **Đăng nhập Admin** ở góc trên phải.
2. Vào mục **Cài đặt (icon bánh răng)** để nhập **Gemini API Key** (lấy miễn phí tại Google AI Studio; key chỉ lưu trên trình duyệt của Admin).
3. Vào **Quản trị đề (Admin)** > kéo thả file `.pdf`, `.docx`, `.txt`, `.md` > hệ thống sẽ tự nhận diện đáp án in đậm, tự động tìm & điền đáp án cho các câu còn thiếu, rồi xuất bản lên Database chung để mọi người cùng học ngay!
=======

## Chạy thử trên máy tính

```bash
npm install
npm run dev
```
>>>>>>> 895d390e092f066e877a2ff2b6e8786a2cde87eb
