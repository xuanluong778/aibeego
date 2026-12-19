/** Đầu vào tên miền → kết quả chuẩn hóa/hợp lệ thực tế của normalizeLandingCustomDomain (normalizeWebDomain) + isValidLandingCustomDomain. */
export const DOMAIN_INPUTS: Array<{ in: string; normalized: string; valid: boolean; note?: string }> = [
  { in: 'shop.example.com', normalized: 'shop.example.com', valid: true },
  { in: '  HTTPS://Shop.Example.COM/  ', normalized: 'shop.example.com', valid: true, note: 'bỏ khoảng trắng, giao thức, đường dẫn gốc, viết thường' },
  { in: 'www.example.vn', normalized: 'www.example.vn', valid: true, note: 'giữ nguyên tiền tố www. theo normalizeWebDomain' },
  { in: 'sub.domain.example.co.uk.', normalized: 'sub.domain.example.co.uk', valid: true, note: 'bỏ dấu chấm cuối' },
  { in: 'Shop.Example.com:8080/abc', normalized: '', valid: false, note: 'từ chối cổng và đường dẫn' },
  { in: 'https://shop.example.com:8443/duong/dan/', normalized: '', valid: false, note: 'từ chối URL có cổng hoặc đường dẫn' },
  { in: 'localhost', normalized: '', valid: false },
  { in: 'a.b', normalized: '', valid: false, note: 'TLD 1 ký tự' },
  { in: 'khong hop le', normalized: '', valid: false },
  { in: 'a..b.com', normalized: '', valid: false },
  { in: '-bad.example.com', normalized: '', valid: false },
  { in: `${'x'.repeat(64)}.com`, normalized: '', valid: false, note: 'nhãn 64 ký tự' },
  { in: 'xn--e1afmkfd.xn--p1ai', normalized: '', valid: false, note: 'GHI NHẬN: TLD punycode (xn--...) bị từ chối bởi biểu thức [a-z]{2,63}' },
];
/** Các tên miền nội bộ mà service chặn (SSRF): chứa "localhost" hoặc đuôi ".local" ... */
export const INTERNAL_DOMAINS = ['localhost.example.com', 'my.server.local', 'localhost'];
