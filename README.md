# HotelInsight V3

Dùng Node.js 22 LTS hoặc 24. Mở thư mục có package.json trong VS Code và chạy PowerShell

    npm.cmd ci
    npm.cmd run dev

Mở http://localhost:3000 hoặc địa chỉ Local trong terminal. Ctrl+C để dừng. Lần đầu cài cần Internet. Kiểm tra bản production bằng npm.cmd run build rồi npm.cmd start.

## Demo
Chọn khách sạn, tháng và nguồn. Bấm Vệ sinh trong bảng ưu tiên để xem tỷ lệ, đề xuất và đánh giá tiêu cực. Trên điện thoại vuốt ngang thanh điều hướng. Trang so sánh dùng tất cả nguồn. Biểu đồ nhóm theo 3 ngày, nhóm cuối bao gồm ngày 31 nếu có.

## Kết nối dữ liệu
data/service.ts định nghĩa Review và sinh mẫu cho 3 khách sạn, tháng 9–11/2026. Mỗi đánh giá có một nhãn tổng thể và mảng mentions gồm khía cạnh, cảm xúc, câu bằng chứng. KPI đếm đánh giá, bảng ưu tiên đếm lượt đề cập. Nội dung có lặp, dùng chung ảnh minh họa. Thay getReviews bằng adapter theo schema đã thống nhất. Nếu dùng API bất đồng bộ cần thay useMemo ở app/page.tsx bằng hook truy vấn có xử lý tải, lỗi và dữ liệu rỗng. Với ABSA đa khía cạnh, tách bảng review và lượt đề cập, đếm KPI theo ID review duy nhất.
Thay analyze bằng kết quả mô hình theo đúng phạm vi lọc, cập nhật nhãn, đơn vị và độ tin cậy. Hiện ưu tiên chỉ là tỷ lệ tiêu cực làm tròn, tác động là chênh lệch trung bình so với trung lập, gợi ý viết sẵn. Thực nghiệm chỉ so sánh văn bản, chưa có chỉ số mô hình.
