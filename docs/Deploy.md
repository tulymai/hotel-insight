# Đưa bản demo lên GitHub và Vercel

Bản này chưa được đưa lên dịch vụ bên ngoài. Dùng một thư mục mới. Nếu đã có repository của nhóm, tích hợp thay đổi qua nhánh riêng trong repo đó. Không ghi đè lịch sử hiện có.

## Khôi phục lịch sử Git từ bundle

Giải nén gói Git, mở PowerShell tại thư mục có file bundle rồi chạy

    git clone HotelInsight.bundle hotel-insight
    cd hotel-insight
    npm.cmd ci
    npm.cmd test
    npm.cmd run build

## Tạo repo riêng tư mới

Nếu chọn repo mới và đã cài GitHub CLI, kiểm tra đúng tài khoản đăng nhập. Lệnh cuối sẽ tạo repo và đẩy mã nguồn.

    gh auth login
    gh auth status
    git status --short
    gh repo create hotel-insight --private --source=. --remote=origin --push

## Vercel

Trong tài khoản Vercel chọn Add New → Project, nhập repo vừa tạo, chọn Next.js, thư mục gốc chứa package.json. Kiểm tra phạm vi truy cập và chọn Deploy. Không cần token trong mã. Xác nhận bản chạy có nhãn Dữ liệu mô phỏng, chuyển được 7 trang, xuất CSV và tải lại trang. Tránh đưa dữ liệu thật vào Git hoặc thư mục public.
