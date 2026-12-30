-- Rebalance AI credit costs so lightweight suggestions and multi-section Landing Page
-- generation are comfortable and predictable for users while preserving positive SaaS unit margin
-- on heavy media/GPU workloads (image/3D generation, video transcription, vision).
-- Does not touch credit_wallets, credit_transactions, orders, or subscriptions.

UPDATE "credit_feature_pricing" SET
  "name" = 'Content AI — tạo nội dung',
  "credit_cost" = 5,
  "description" = 'Trừ 1 lần trọn gói khi tạo bài viết/nội dung AI thành công; gợi ý và chỉnh sửa trong Content miễn phí',
  "updated_at" = NOW()
WHERE "feature_code" = 'content_ai.generate';

UPDATE "credit_feature_pricing" SET
  "name" = 'Content AI — gợi ý ngắn',
  "credit_cost" = 0,
  "description" = 'Miễn phí trong phần Content; không trừ credit khi bấm gợi ý',
  "updated_at" = NOW()
WHERE "feature_code" = 'content_ai.suggest';

UPDATE "credit_feature_pricing" SET
  "name" = 'Tạo ảnh & đồ họa 3D AI',
  "credit_cost" = 80,
  "description" = 'Tác vụ tạo ảnh/render 3D tốn tài nguyên GPU cao; chỉ tính trên mỗi ảnh thực tế tạo thành công',
  "updated_at" = NOW()
WHERE "feature_code" = 'content_ai.image';

UPDATE "credit_feature_pricing" SET
  "name" = 'Trợ lý AI — chat',
  "credit_cost" = 2,
  "description" = 'Mỗi lượt trao đổi với Trợ lý AI hoặc trợ lý công việc',
  "updated_at" = NOW()
WHERE "feature_code" = 'assistant.chat';

UPDATE "credit_feature_pricing" SET
  "name" = 'Trợ lý AI — soạn thảo',
  "credit_cost" = 4,
  "description" = 'Mỗi lần yêu cầu Trợ lý AI soạn thảo văn bản dài',
  "updated_at" = NOW()
WHERE "feature_code" = 'assistant.write';

UPDATE "credit_feature_pricing" SET
  "name" = 'Chatbot CSKH',
  "credit_cost" = 1,
  "description" = 'Mỗi câu trả lời tự động bằng AI; trả lời theo kịch bản/luật không tính credit',
  "updated_at" = NOW()
WHERE "feature_code" = 'chatbot.reply';

UPDATE "credit_feature_pricing" SET
  "name" = 'Phiên âm video',
  "credit_cost" = 15,
  "description" = 'Mỗi phút âm thanh; tính chính xác theo giây, làm tròn credit; không tính trùng đoạn chồng lấn',
  "updated_at" = NOW()
WHERE "feature_code" = 'video.transcribe';

UPDATE "credit_feature_pricing" SET
  "name" = 'Phễu — gợi ý AI',
  "credit_cost" = 5,
  "description" = 'Trừ 1 lần trọn gói cho mỗi lượt AI phân tích và gợi ý/thiết kế phễu',
  "updated_at" = NOW()
WHERE "feature_code" = 'funnel.ai_suggest';

UPDATE "credit_feature_pricing" SET
  "name" = 'Email — gợi ý & nội dung AI',
  "credit_cost" = 1,
  "description" = 'Mỗi lần AI gợi ý tiêu đề, viết nháp hoặc kiểm tra nội dung email',
  "updated_at" = NOW()
WHERE "feature_code" = 'email_ai.subject';

UPDATE "credit_feature_pricing" SET
  "name" = 'Quảng cáo — creative AI',
  "credit_cost" = 5,
  "description" = 'Trừ 1 lần trọn gói cho mỗi lượt AI tạo mẫu hoặc phân tích quảng cáo',
  "updated_at" = NOW()
WHERE "feature_code" = 'ads_ai.creative';

UPDATE "credit_feature_pricing" SET
  "name" = 'Knowledge Base — trả lời AI',
  "credit_cost" = 2,
  "description" = 'Mỗi lần tổng hợp câu trả lời bằng AI; tìm kiếm dữ liệu thuần túy miễn phí',
  "updated_at" = NOW()
WHERE "feature_code" = 'rag.query';

UPDATE "credit_feature_pricing" SET
  "name" = 'Phân tích AI',
  "credit_cost" = 3,
  "description" = 'Trừ 1 lần trọn gói cho mỗi lượt AI phân tích báo cáo hoặc dữ liệu',
  "updated_at" = NOW()
WHERE "feature_code" = 'ai.analysis';

UPDATE "credit_feature_pricing" SET
  "name" = 'Landing Page — gợi ý nhanh AI',
  "credit_cost" = 1,
  "description" = 'Mỗi lần bấm gợi ý ô thông tin, gợi ý dàn ý, viết lại chữ hoặc làm mới 1 Section đơn lẻ',
  "updated_at" = NOW()
WHERE "feature_code" = 'landing_page.inline_ai';

UPDATE "credit_feature_pricing" SET
  "name" = 'Landing Page — tạo nội dung toàn trang',
  "credit_cost" = 10,
  "description" = 'Trừ 1 lần trọn gói cho toàn bộ trang (không nhân theo số Section hay bước sửa nội bộ; bản mẫu dự phòng không trừ credit)',
  "updated_at" = NOW()
WHERE "feature_code" = 'landing_page.generate';

UPDATE "credit_feature_pricing" SET
  "name" = 'Phân tích ảnh bằng AI',
  "credit_cost" = 12,
  "description" = 'Mỗi ảnh phân tích/đọc nội dung bằng AI thị giác (Vision/OCR), không phải tạo ảnh',
  "updated_at" = NOW()
WHERE "feature_code" = 'ai.vision';

UPDATE "credit_feature_pricing" SET
  "name" = 'Gửi email Marketing',
  "credit_cost" = 1,
  "description" = 'Mỗi người nhận email marketing; email hệ thống, hóa đơn và OTP không tính credit',
  "updated_at" = NOW()
WHERE "feature_code" = 'email.send';
