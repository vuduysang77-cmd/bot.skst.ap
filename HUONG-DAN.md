# Sức khỏe Điện Máy Xanh: đưa web lên mạng

Mọi bước làm trên trình duyệt.

1. **Vercel**: vào vercel.com, đăng nhập bằng GitHub, chọn Add New > Project, chọn kho `bot.skst.ap` rồi bấm Deploy.
2. **Kho dữ liệu**: trong project, mở Storage, tạo cơ sở dữ liệu Neon (Postgres) và nối vào project. Vercel tự thêm `DATABASE_URL`.
3. **Khóa Claude**: vào platform.claude.com, nạp số dư, tạo API key.
4. **Biến môi trường**: trong project mở Settings > Environment Variables, thêm:
   - `ADMIN_PASSWORD`: mật khẩu Quản lý cụm, tự đặt, dài và khó đoán.
   - `ANTHROPIC_API_KEY`: khóa ở bước 3.
   - `AI_DAILY_LIMIT` (tùy chọn): số lượt đọc ảnh và hỏi Claude trong 24 giờ, mặc định 200.
   - `CLAUDE_MODEL` (tùy chọn): đổi mô hình, mặc định `claude-opus-5-6`.
5. **Deployments > Redeploy** để nhận các biến mới.
6. Mở web, đăng nhập Quản lý cụm. Vào Cài đặt, nạp tệp `du-lieu-ban-dau.json`, rồi đặt mật khẩu cho từng siêu thị.

Không đưa mật khẩu, khóa API hay tệp dữ liệu vào kho mã này.

## Thử trên máy
`npm install`, rồi `DATABASE_URL=... ADMIN_PASSWORD=... npm run dev`.
`DATABASE_URL=<kho thử có chữ test> npm test` kiểm tra đăng nhập và quyền; lệnh này xóa sạch kho thử.
