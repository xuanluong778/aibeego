/** Service promises need explicit business facts, including matching negation. */
export function hasUnconfirmedTemplateServiceClaim(text: string, facts: string): boolean {
  const normalize = (value: string) => value.toLocaleLowerCase('vi').replace(/\s+/g, ' ');
  const source = normalize(facts);
  const target = normalize(text);
  const patterns = [
    /\b1\s*[: -]\s*1\b/gi,
    /\bzalo\b/gi,
    /phác thảo|ướm thử|ướm dáng|đo ni|phân tích (?:tỉ|tỷ) lệ/gi,
    /(?:phản hồi|giải đáp|liên hệ|hỗ trợ) (?:nhanh|ngay|sớm)|ngay khi bạn/gi,
    /không (?:phát sinh )?phụ phí(?: ẩn)?|không phát sinh phí|báo giá minh bạch/gi,
    /bảo mật(?: thông tin(?: cá nhân)?)?|không làm phiền/gi,
    /(?:hướng dẫn|đồng hành|chăm sóc)[^.!?;\n]{0,35}(?:tại nhà|sau (?:khi|thực hiện|buổi|làm))/gi,
    /(?:ưu tiên|giữ) (?:suất|khung giờ)|không phải chờ đợi/gi,
    /quy trình chu đáo|không gian thư (?:thái|giãn)|thao tác (?:êm|nhẹ)/gi,
  ];
  const negated = (value: string, index: number) =>
    /(?:không|chưa)(?:\s+[^\s.!?;,]+){0,4}\s*$/.test(value.slice(Math.max(0, index - 65), index));
  for (const pattern of patterns) {
    for (const match of target.matchAll(pattern)) {
      let index = -1,
        found = false;
      while ((index = source.indexOf(match[0], index + 1)) !== -1) {
        if (negated(source, index) === negated(target, match.index!)) {
          found = true;
          break;
        }
      }
      if (!found) return true;
    }
  }
  return false;
}
