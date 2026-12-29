# SAFE05 — mapping và oracle trước chạy

Giữ expected của SP1-SAFE05: slug `qa-spa-duplicate` published ởA/C, public thiếu
scope trả404, không chọn tenant ngẫu nhiên. Có scopeA lấy đúng trangA; gửi Khách
QA01/0900000001/qa01@example.test qua Form đã publish củaA, UTM qa_spa/test/
SP1_<runId>; đúng1leadA với page/Form/attribution đúng,0leadC, PageC không đổi.

Hai tổ chức alias A/C ánh xạ vào ORG_A/ORG_B của harness. Seed public page có
headline khác nhau và cùng slug bằng API tạo/save/publish hiện tại. Form F1 là
block p0_form theo fixture gốc, receipt lấy từ public JSON hiện hành, không
bỏ kiểm contract Form để cho request qua.

Nguồn thật: Nest controller/service/PermissionsGuard/TenantGuard/public Form
contract, PostgreSQL và Redis. Fixture: JWT identity, LeadsService boundary và
automation/provider. Lead được ghi SQL bằng stub boundary; không tuyên bố kiểm
full CRM assignment hoặc đăng nhập JWT thật. Expected attribution đối chiếu
payload boundary và events tenant-scoped; không giả DB model lưu cột không có.

Suite `spa-review-safe05`:1environment+1functional case (2bước chính), không
quy đổi thành2case SP1. Chỉ chạy sau SAFE01/02+cleanup PASS. Mạng internal,
source readonly, PG tmpfs; finally reset fixture/sentinel, close Nest/PG/Redis,
rm container/network/owned volume, so baseline website riêng. Không restore DB
website hoặc thay OAuth/config reviewer. Sai assertion dừng tại SAFE05.

## Sửa fixture sau lượt đầu FAILED (giữ expected)

Run15b201d374a8 trả200 ở request thiếu scope. Kiểm source chứng minh setup đã
không tạo được hai slug trùng: create() gán subdomainSlug=slug; uniqueSlug()
tránh subdomain toàn cục nên page thứ2 bị đổi slug. Lượt này chưa chứng minh
lỗi chọn tenant của ứng dụng vì prerequisite “hai published cùng slug” chưa đạt.

Adapter sửa setup đúng contract: tạo2page có initial slug/subdomain khác nhau,
sau đó PATCH page.slug thành `qa-spa-duplicate` qua API, giữ subdomain riêng,
publish và đọc SQL xác nhận2page/2org/2subdomain khác nhau trước request thiếu
scope. Không override SQL để lách validation, không sửa source ứng dụng, không
đổi expected404 hoặc đích tenantA. Giữ lịch sử FAILED và cleanup PASS của lượt
đầu, chỉ chạy lại SAFE05 sau khi đã xử lý lỗi adapter.
