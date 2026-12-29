# Tăng vùng đọc Xem lớn Content

Expected trước sửa:giới hạn2component ContentPreviewDialog vàContentHistoryModal. Không đổi shared ui/dialog.tsx,globalCSS/callback/API/storage. Shared preview được dùng bởi Personal(Brand/Opinion),Ads,Advanced;history modal dùng ở thư viện. Giữ màu/chiều rộng desktop80vw,nội dung vàchức năng hiện có.

Dialog cao viewport trừ16px,cách mép màn hình ít nhất8px;mobile rộng viewport trừ16px. Header/footer không bị kéo cuộn theo bài,không có padding ngoài từDialog mặc định. Vùng giữa dùng hết phần còn lại;đọc dài cuộn được tới cuối,editor chiếm hết vùng giữa thay vì giới hạn50vh. Không tràn ngang với từ/URL dài.

Viewport:320x568,390x844,1024x768,1366x768,1917x1080,844x390,667x320. Dialog cao>=h-18px,vẫn nằm trong viewport;body>=65%h nếuh>=768 vàw>=1024,>=55%h với portrait568+,>=30%h cho landscape nhỏ. Copy/Sửa/Đóng vànútX nằm trong viewport,không tràn khỏiDialog.

CPH01:Shared preview bốn category(Brand,Opinion,Ads,Advanced),nội dung dài24đoạn,bảyviewport;đúng geometry,scroll cuối,màu/copytext giữ contract.
CPH02:Bài ngắn vẫn có vùng đọc lớn;editor đầy vùng nội dung,nhậptext chuẩn,copiedraw chính xác,toggle đọc vẫn cótext;readonly không cóSửa.
CPH03:History ba tab types,bảyviewport,nội dung cuối đọc được,Copy/Edit/AutoPost giữpayload/callback; không thực gửi.
CPH04:Escape/nútĐóng/nútX,reopen resetediting;focus vànội dung không bị mất. SharedDialog đối chứng vẫn layout cũ (không mở rộng mọi modal).
CPH05:Source ngoài2file hash giữ nguyên;kiểm callsites dùngsharedPreview,các form/API/auth/Facebook không sửa,không JSerror/outside writes.

Source5nhóm quaTestLab4410 vàadapter. Production3nhóm trênwebsite8080:geometry Brand/Opinion quaXem lớn thật,copy/edit/close,reopen/readonly +scope(runtime/source). Các modalcategory khác xác nhận qua sharedsource vàcallsite;không giả định kiểm hết từngluồngsinhAI/History thật. API/auth/browserstorage fixture cô lập,khôngDB/LLM/Meta thật. Setup/teardown finally;cleanup/baseline riêng,sai cleanup khôngnhậnPASS. Fullbuild riêngkhông tínhcase nghiệp vụ. Không quy đổi618/688case.
