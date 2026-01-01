# WMS - Warehouse Management System

## Yêu Cầu

- Node.js >= 20.x
- MongoDB (Local hoặc MongoDB Atlas)
- npm

## Cài Đặt

### 1. Cài đặt dependencies

```bash
npm install
```

### 2. Cấu hình Database

Tạo file `.env` trong thư mục gốc:

```env
MONGODB_URI="mongodb://localhost:27017/warehouse_db"
JWT_SECRET="your-secret-key"
NODE_ENV="development"
```

Nếu dùng MongoDB Atlas:
```env
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/warehouse_db"
```

### 3. Khởi tạo dữ liệu mẫu

```bash
npm run seed
```

### 4. Chạy ứng dụng

```bash
npm run dev
```

Mở trình duyệt: http://localhost:3000

## Tài khoản mặc định

```
Username: admin
Password: admin123
```

## Scripts

```bash
npm run dev      # Chạy development server
npm run build    # Build production
npm start        # Chạy production server
npm run seed     # Khởi tạo dữ liệu mẫu
```


