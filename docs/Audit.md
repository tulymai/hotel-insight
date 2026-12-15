# HotelInsight V3.8 · Biên bản kiểm tra demo

Phạm vi là bản V3.7 đã bàn giao, không gồm những thay đổi riêng trên máy cá nhân. Bản mới dùng chung hàm analyze cho các bảng xếp hạng, sắp theo tỷ lệ tiêu cực chưa làm tròn, số lượt đề cập rồi thứ tự dịch vụ. Số hiển thị có thể trùng do làm tròn. Khi chọn riêng chế độ Số lượt chê, trang ưu tiên chủ động chuyển tiêu chí.

| Màn hình | Đã kiểm tra | Giới hạn khi bảo vệ |
|---|---|---|
| Tổng quan | Lọc nguồn, đặt lại phạm vi và mở ưu tiên | KPI tính theo review, cảm xúc toàn bài có thể khác cảm xúc dịch vụ |
| Đánh giá | Nhận đúng bộ lọc từ các trang khác | Chỉ có ba quy tắc mẫu NV, KS và ko |
| Khía cạnh | Tổng lượt khớp với ABSA, liên kết tới ưu tiên | Một review có nhiều khía cạnh |
| Nền tảng | Thống nhất phá hòa với trang thực nghiệm, mở đúng nguồn | Gộp trực tiếp, chưa điều chỉnh độ tin cậy của nguồn |
| Phi đối xứng | Kiểm tra khả năng ước lượng và chuyển về ưu tiên | Mộc Lan, tháng 10/2026, Booking.com thiếu thông tin để ước lượng đủ hệ số. PRCA mô phỏng chỉ phản ánh liên hệ |
| Ưu tiên | Liên kết đến review và PRCA | Xếp theo tỷ lệ hoặc số lượt chê. Chưa xếp theo AIPA chính thức. Kế hoạch lưu tại trình duyệt |
| Thực nghiệm | Đối chiếu thứ tự, tính lặp lại của bootstrap và chuyển sang bằng chứng gộp | Chưa có nhãn thủ công, kết quả ABSA thật, đánh giá độc lập hoặc kiểm định ngoài dữ liệu mô phỏng |

## Kết quả kỹ thuật

- Build production và kiểm tra TypeScript thành công. npm test kiểm tra 3 khách sạn × 3 tháng × 4 phạm vi nguồn, tổng 36. Có 35 trường hợp trả về hệ số và một trường hợp không đủ điều kiện. Đây không phải số đo độ chính xác.
- Chromium, độ rộng 1480, 1024, 390 và 360 px. Cả 7 màn hình đều hiển thị, không tràn ngang toàn trang. Bảng rộng có thể cuộn nội bộ. Đã thử luồng chuyển trang và đặt lại phạm vi. Chưa thử trực tiếp trên Safari hoặc điện thoại vật lý.
- Bộ kiểm tra CSV đọc được 1 khách sạn, 5 review và 6 cặp mẫu. Chưa xác thực dữ liệu từ partner.
- Không đưa dữ liệu nhận dạng cá nhân lên giao diện công khai. Cần thống nhất quyền sử dụng và ẩn danh trước khi triển khai dữ liệu thật.

## Kịch bản demo 3 phút

1. Giữ An Nhiên, tháng 11 và ba nguồn. Phân biệt điểm toàn bài với lời chê về riêng một dịch vụ.
2. Từ Khía cạnh chọn Nhân viên và mở các review tiêu cực. Chỉ ra một review khen vị trí nhưng chê nhân viên.
3. So sánh các nguồn rồi mở PRCA. Giải thích mốc tham chiếu và giới hạn của dữ liệu giả.
4. Mở Ưu tiên, so sánh hai tiêu chí và đánh dấu một việc. Sang Thực nghiệm để thử bỏ một nguồn và đổi Top K.
5. Kết thúc bằng các phần đang chờ xác nhận. Không sử dụng MAE, RMSE hoặc hệ số mô phỏng để kết luận hiệu quả thật.
