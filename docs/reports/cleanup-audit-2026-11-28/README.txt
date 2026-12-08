AIBEEGO CLEANUP AUDIT — 28/11/2026
Mở BAO_CAO_DON_DEP.html để đọc báo cáo đầy đủ và lọc 133 mục.
BAO_CAO_DON_DEP.txt là bản văn bản.
A_CACHE_FILES.txt: từng file cache có thể dọn khi không có tác vụ đang dùng.
B*: cần điều kiện cài/build lại hoặc bảo toàn bản gốc.
C: chưa đủ cơ sở xóa. D: giữ lại.
COPY_EXCEPTIONS_KEEP.txt: 76 file không được xóa theo danh sách bản sao trùng.
Mọi đường dẫn trong TXT/JSON tính từ root source. Các tệp này chỉ là danh sách, không phải lệnh xóa.
INVENTORY.json: inventory toàn bộ file thường, thư mục, liên kết/reparse point; nhóm phân loại và kích thước.
CLEANUP_MANIFEST.json: 133 mục + điều kiện + thống kê không chồng lặp.
DUPLICATE_ANALYSIS.json: chứng cứ SHA-256 và kiểm tra ZIP; REFERENCES.json: file/dòng tham chiếu.
VERIFICATION.json: kiểm tra đầu ra và Git.
Không có source hoặc dữ liệu ứng dụng bị sửa/xóa. Chỉ có báo cáo mới trong thư mục này.
