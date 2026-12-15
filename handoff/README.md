# HotelInsight · Bàn giao dữ liệu v1

Gửi trước 5–10 dòng đã bỏ tên người đánh giá, tài khoản, số điện thoại và thông tin cá nhân. Nếu schema hiện tại khác mẫu, gửi tên cột, nhãn và bảng ánh xạ trước khi chuyển đổi. Giữ bản gốc trong Drive riêng của nhóm.

## Đợt 1

Ba CSV trong sample là dữ liệu giả. CSV UTF-8, dấu phẩy, số thập phân dùng dấu chấm. Bao nội dung có dấu phẩy hoặc xuống dòng trong dấu ngoặc kép. Giữ ID ở dạng chuỗi.

- hotels.csv. Mỗi khách sạn một hotel_id thống nhất trên ba nguồn. Tên có thể dùng bí danh.
- reviews.csv. Mỗi review một review_id duy nhất toàn bộ dữ liệu. Nếu nguồn trùng mã hãy thêm tiền tố nguồn. platform nhận Google Maps, Agoda, Booking.com. review_date dạng YYYY-MM-DD. normalized_text giống original_text nếu không thay đổi. original_rating là điểm gốc, rating_scale là điểm tối đa, normalized_rating trên thang 10. Mô tả công thức quy đổi và thang gốc tối thiểu trong ghi chú. overall_sentiment là nhãn toàn review, ghi cách sinh nhãn. Nếu chưa có thì báo thiếu, không tự điền.
- absa_results.csv. Một hàng cho mỗi cặp review_id và aspect. Các nhãn cảm xúc dùng positive, negative, neutral. Một review có thể khen và chê các khía cạnh khác nhau. evidence_text là đoạn trích liên tục từ câu gốc. confidence có thể trống, nếu có dùng 0–1. Nhóm demo gồm Vệ sinh, Wifi, Cách âm, Nhân viên, Vị trí, Ăn sáng. Nếu nhiều nhãn trên cùng một khía cạnh thì giữ file chi tiết riêng và thống nhất cách gộp trước khi chuyển đổi. Báo số review không trích được khía cạnh.

## Đợt 2

Bốn CSV trong templates chỉ có tiêu đề, điền khi đã có kết quả. run_id liên kết với phiên bản dữ liệu, mã mô hình và cấu hình. date_from và date_to tính cả hai đầu. platform_scope dùng tên nguồn hoặc ALL. Mỗi phạm vi cần kết quả riêng, không áp hệ số toàn tập cho bộ lọc con. Ghi cách xử lý trường hợp thiếu mẫu, quy tắc phá hòa, trọng số, thang đo và phương pháp tính khoảng tin cậy. CI trong mẫu dành cho hệ số penalty. Không có kết quả thì để trống.

- asymmetric_results lưu hai hệ số có dấu, chỉ số IA và mức thực hiện theo phương pháp nhóm thống nhất.
- priority_results lưu điểm, hạng và khuyến nghị nếu có. Phân biệt mức tin cậy quyết định với confidence của ABSA.
- experiment_results mỗi dòng là một chỉ số. Dùng cùng split_id khi so sánh văn bản gốc và sau chuẩn hóa. Precision, Recall, Macro-F1 dùng 0–1. MAE, RMSE theo đơn vị điểm. Để phân tích lỗi cần thêm nhãn thủ công và dự đoán theo review_id cho cả hai phiên bản, tách rõ train/dev/test.
- stability_results ghi k, tần suất trong 0–1, số lần hợp lệ và seed. Gửi kèm thông tin nguồn bị bỏ hoặc trọng số thay đổi.

## Kiểm tra

Mở terminal tại thư mục có check.py và chạy Python 3.10 trở lên.

    py check.py sample
    py check.py D:\incoming D:\incoming\joined.json

Tham số thứ hai tùy chọn, tạo JSON đối chiếu và không ghi đè file có sẵn. Script chỉ kiểm tra ba CSV đợt 1, chưa đánh giá chất lượng nhãn hay đưa dữ liệu lên web. Giữ file thật ngoài Git, public và gói demo.
