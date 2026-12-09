# FILE HUB - Hệ thống quản lý và chia sẻ tài liệu

FILE HUB là nền tảng quản lý, lưu trữ và chia sẻ tài liệu trực tuyến chuyên nghiệp, được xây dựng với Next.js 14, TypeScript, Tailwind CSS, Supabase PostgreSQL và Cloudflare R2.

## Tính năng chính

### Cho Người Dùng (User)
- Truy cập website mà không cần đăng ký/đăng nhập
- Tìm kiếm tài liệu (hỗ trợ tiếng Việt có dấu/không dấu)
- Xem trước tài liệu (PDF, hình ảnh, ...)
- Tải xuống tài liệu công khai
- Lọc theo danh mục, loại file, ngày cập nhật
- Sao chép liên kết chia sẻ

### Cho Quản Trị (Admin)
- Đăng nhập bảo mật qua Supabase Auth
- Upload file (đa file, kéo thả,進度 barra)
- Quản lý danh mục và thư mục nhiều cấp
- Quản lý phiên bản tài liệu
- Thùng rác, khôi phục và xóa vĩnh viễn
- Thống kê và nhật ký hoạt động
- Phân quyền công khai/riêng tư

## Kiến trúc công nghệ

| Layer | Công nghệ |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons |
| Backend | Next.js API Routes, Server Actions |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth (Admin only) |
| Storage | Cloudflare R2 (qua Supabase Storage S3-compatible) |
| Triển khai | Vercel |

## Cấu trúc thư mục

```
file-hub/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/             # API Routes
│   │   ├── admin/           # Trang quản trị
│   │   ├── auth/            # Xác thực
│   │   └── files/           # Trang công khai
│   ├── components/          # React components
│   ├── lib/                 # Supabase client, constants
│   ├── services/            # Business logic services
│   ├── types/               # TypeScript types
│   ├── validations/         # Zod schemas
│   ├── hooks/               # Custom hooks
│   └── utils/               # Helper functions
├── database/
│   └── migrations/          # SQL migrations
├── public/                  # Static assets
├── tests/                   # Test files
├── .env.example             # Biến môi trường mẫu
├── next.config.js           # Cấu hình Next.js
├── tailwind.config.js       # Cấu hình Tailwind CSS
├── tsconfig.json            # Cấu hình TypeScript
└── package.json             # Dependencies
```

## Hướng dẫn cài đặt và chạy local

### 1. Yêu cầu hệ thống

- Node.js 18+ và npm
- Tài khoản Supabase
- Tài khoản Cloudflare (cho R2, nếu không dùng Supabase Storage)

### 2. Clone và cài đặt dependencies

```bash
cd /Users/t/file-hub
npm install
```

### 3. Cấu hình biến môi trường

Sao chép file `.env.example` thành `.env.local` và điền thông tin:

```bash
cp .env.example .env.local
```

Chỉnh sửa `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Thiết lập Supabase

#### Tạo 프로젝т Supabase
1. Truy cập [supabase.com](https://supabase.com)
2. Tạo project mới
3. Lấy URL và API keys từ Settings → API

#### Chạy migration database
1. Truy cập Supabase Dashboard → SQL Editor
2. Copy toàn bộ nội dung file `database/migrations/001_initial.sql`
3. Paste và chạy (Run)

#### Tạo bucket storage
1. Truy cập Supabase Dashboard → Storage
2. Tạo bucket tên `files`
3. Cấu hình quyền public cho bucket (nếu cần cho file công khai)

#### Tạo admin đầu tiên
1. Truy cập Supabase Dashboard → Authentication → Users
2. Thêm user mới với email và mật khẩu
3. Truy cập SQL Editor, chèn bản ghi vào bảng `admins`:

```sql
INSERT INTO public.admins (id, email, role, full_name)
VALUES (
  'user-id-từ-auth',
  'admin@filehub.com',
  'super_admin',
  'Quản trị viên'
);
```

### 5. Chạy dự án local

```bash
npm run dev
```

Truy cập: `http://localhost:3000`

Trang quản trị: `http://localhost:3000/admin/login`

### 6. Build cho sản xuất

```bash
npm run build
npm start
```

## Triển khai lên Vercel

### 1. Push code lên GitHub
```bash
git init
git add .
git commit -m "Initial commit: FILE HUB"
git remote add origin https://github.com/your-username/file-hub.git
git push -u origin main
```

### 2. Kết nối với Vercel
1. Truy cập [vercel.com](https://vercel.com)
2. Import project từ GitHub
3. Cài đặt các biến môi trường tương tự `.env.local`
4. Deploy

### 3. Cấu hình domain (tùy chọn)
Trong Vercel Dashboard → Settings → Domains, thêm domain tuỳ chỉnh.

## Bảo mật

- Admin xác thực qua Supabase Auth (không hardcode mật khẩu)
- Service Role Key chỉ lưu ở server-side, không để lộ ra frontend
- Row Level Security (RLS) bật trên tất cả bảng
- Kiểm tra MIME type và phần mở rộng file ở backend
- Giới hạn dung lượng upload (100MB)
- Presigned URL có thời gian ngắn (15 phút) cho download file riêng tư
- Rate limiting và validation server-side cho tất cả API nhạy cảm

## API Routes công khai

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/public/files` | Danh sách tài liệu công khai |
| GET | `/api/public/search` | Tìm kiếm tài liệu |
| GET | `/api/public/downloads/[id]` | Lấy URL tải xuống |

## API Routes admin (yêu cầu xác thực)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/admin/files` | Danh sách tất cả tài liệu |
| POST | `/api/admin/files` | Tạo metadata tài liệu |
| POST | `/api/admin/files/upload` | Upload file |
| GET | `/api/admin/files/[id]` | Chi tiết tài liệu |
| PATCH | `/api/admin/files/[id]` | Cập nhật tài liệu |
| DELETE | `/api/admin/files/[id]` | Xóa (thùng rác) |
| GET | `/api/admin/categories` | Danh sách danh mục |
| POST | `/api/admin/categories` | Tạo danh mục |
| GET | `/api/admin/folders` | Danh sách thư mục |
| POST | `/api/admin/folders` | Tạo thư mục |
| GET | `/api/admin/versions` | Lịch sử phiên bản |
| POST | `/api/admin/versions` | Tạo phiên bản mới |
| GET | `/api/admin/stats` | Thống kê dashboard |
| GET | `/api/admin/activity-logs` | Nhật ký hoạt động |
| GET/POST | `/api/admin/system-settings` | Cài đặt hệ thống |
| POST | `/api/auth/login` | Đăng nhập admin |

## Cơ sở dữ liệu

Xem chi tiết tại: `database/migrations/001_initial.sql`

Các bảng chính:
- `admins` - Quản trị viên
- `categories` - Danh mục tài liệu
- `folders` - Thư mục (nhiều cấp)
- `files` - Tài liệu (metadata)
- `file_versions` - Lịch sử phiên bản
- `download_logs` - Nhật ký tải xuống
- `activity_logs` - Nhật ký hành động admin
- `system_settings` - Cài đặt hệ thống

## Kiểm thử

Các trường hợp kiểm thử chính:
1. Admin đăng nhập/đăng nhập sai
2. User truy cập không cần đăng nhập
3. Upload file đơn lẻ và đa file
4. Upload file vượt dung lượng / sai định dạng
5. Tải file công khai vs riêng tư
6. Cập nhật phiên bản và khôi phục
7. Xóa và khôi phục từ thùng rác
8. Tìm kiếm tiếng Việt
9. Kiểm tra responsive trên mobile/desktop
10. Kiểm tra phân quyền API

## Giấy phép

Vnitř use - Hệ thống quản lý tài liệu nội bộ.

## Hỗ trợ

Liên hệ équipe phát triển để được hỗ trợ triển khai và vận hành.
