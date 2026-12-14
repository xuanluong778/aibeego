<?php
/**
 * Tổng quan — kết nối, phiên bản và cập nhật (giao diện đơn giản).
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Admin;

use SEOAuto\SEOHelper\Connection\Connection_Manager;
use SEOAuto\SEOHelper\Entitlement\Entitlement_Manager;
use SEOAuto\SEOHelper\Updater\Update_Admin;
use SEOAuto\SEOHelper\Updater\Update_Manager;
use SEOAuto\SEOHelper\Updater\Update_Response;

final class Overview_Page {

	public function __construct(
		private Connection_Manager $connection,
		private Entitlement_Manager $entitlement,
		private ?Update_Manager $updater = null
	) {}

	public function render(): void {
		$caps          = $this->entitlement->capabilities();
		$connected     = $this->connection->is_connected();
		$paired        = $this->connection->has_credentials();
		$locked        = $this->entitlement->is_locked();
		$network_grace = ! empty( $caps['network_grace_active'] );
		$upgrade       = (string) ( $caps['upgrade_url'] ?? $this->entitlement->upgrade_url() );
		$available     = $this->updater instanceof Update_Manager ? $this->updater->available_update() : null;
		$cached        = $this->updater instanceof Update_Manager ? $this->updater->read_cache() : null;
		$has_update    = $available instanceof Update_Response;
		$cached        = $has_update ? $available : $cached;

		Admin_View::wrap_start(
			__( 'MAZ SEO', 'maz-seo' ),
			__( 'Kết nối WordPress với MAZ SEO — tự động tối ưu Open Graph, Schema và đồng bộ Rank Math / Yoast / AIOSEO.', 'maz-seo' )
		);
		Admin_View::nav_tabs( 'overview', $this->entitlement );
		Admin_View::render_status_notices( $locked, $network_grace, $caps, $upgrade );
		if ( $this->connection->option( 'service_repair_required', false ) ) {
			echo '<div class="notice notice-info inline"><p>' . esc_html__( 'MAZ SEO đã tách khỏi dịch vụ cũ. Mở tab Kết nối và dùng mã mới từ marketingautoaz.com (web chính) hoặc aibeego.com (web test). Bài viết và thiết lập SEO được giữ nguyên.', 'maz-seo' ) . '</p></div>';
		}
		?>
		<div class="maz-seo-dashboard maz-seo-dashboard-simple">
			<div class="maz-seo-card maz-seo-card-primary">
				<h2><?php echo esc_html__( 'Trạng thái', 'maz-seo' ); ?></h2>
				<table class="form-table" role="presentation">
					<tr><th scope="row"><?php echo esc_html__( 'Máy chủ dịch vụ', 'maz-seo' ); ?></th><td><?php echo esc_html( $this->connection->api_base() ); ?></td></tr>
					<tr><th scope="row"><?php echo esc_html__( 'Hạn mức viết bài SEO', 'maz-seo' ); ?></th><td>
					<?php $quota = $caps['article_quota'] ?? null;
					if ( is_array( $quota ) && ! empty( $quota['admin'] ) ) {
						echo esc_html__( 'Admin — đầy đủ quyền, không giới hạn bài viết', 'maz-seo' );
					} elseif ( is_array( $quota ) && ! empty( $quota['allowed'] ) ) {
						echo esc_html( sprintf( '%s · %d / %d bài đã dùng trong tháng', (string) ( $quota['plan'] ?? '' ), (int) ( $quota['used'] ?? 0 ), (int) ( $quota['limit'] ?? 0 ) ) );
					} else { echo esc_html__( 'Ghép nối để xem gói và hạn mức hiện tại.', 'maz-seo' ); }
					?>
					<p class="description"><?php echo esc_html__( 'Basic: 30 · Pro: 120 · VIP: 500 bài/tháng. Dùng chung cho các website trong tài khoản, đặt lại đầu tháng theo giờ Việt Nam. Bài lỗi không tính; viết lại toàn bài tính một lượt.', 'maz-seo' ); ?></p>
					</td></tr>
					<tr>
						<th scope="row"><?php echo esc_html__( 'Application Password Bridge', 'maz-seo' ); ?></th>
						<td>
							<span class="maz-seo-badge is-ok">
								<?php echo esc_html__( 'Plugin OK — Sẵn sàng nhận bài từ MAZ SEO', 'maz-seo' ); ?>
							</span>
							<p class="description">
								<?php
								echo esc_html(
									sprintf(
										/* translators: %s: active SEO adapter */
										__( 'SEO Adapter đang kích hoạt: %s', 'maz-seo' ),
										strtoupper( $this->connection->detect_seo_plugin() )
									)
								);
								?>
							</p>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php echo esc_html__( 'Ghép nối mã (Tùy chọn)', 'maz-seo' ); ?></th>
						<td>
							<?php Admin_View::status_badge( $network_grace, $locked, $connected ); ?>
							<?php if ( ! $paired ) : ?>
								<p class="description">
									<a href="<?php echo esc_url( admin_url( 'admin.php?page=' . Admin_Menu::SLUG_CONNECT ) ); ?>">
										<?php echo esc_html__( 'Ghép nối website với MAZ SEO', 'maz-seo' ); ?>
									</a>
								</p>
							<?php endif; ?>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php echo esc_html__( 'Phiên bản plugin', 'maz-seo' ); ?></th>
						<td>
							<strong><?php echo esc_html( SEOAUTO_HELPER_VERSION ); ?></strong>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php echo esc_html__( 'Trạng thái cập nhật', 'maz-seo' ); ?></th>
						<td>
							<?php if ( ! $paired ) : ?>
								<span class="maz-seo-badge is-warn">
									<?php echo esc_html__( 'Cần ghép nối để kiểm tra cập nhật', 'maz-seo' ); ?>
								</span>
								<p class="description">
									<?php echo esc_html__( 'Cập nhật riêng tư chỉ hoạt động sau khi website đã ghép nối với MAZ SEO.', 'maz-seo' ); ?>
								</p>
							<?php elseif ( $has_update ) : ?>
								<span class="maz-seo-badge is-warn">
									<?php
									echo esc_html(
										sprintf(
											/* translators: %s: new version */
											__( 'Có bản mới: %s', 'maz-seo' ),
											$cached->version
										)
									);
									?>
								</span>
								<p class="description">
									<?php echo esc_html__( 'Bạn cũng có thể cập nhật tại Plugins → Plugin đã cài đặt hoặc Bảng tin → Cập nhật.', 'maz-seo' ); ?>
								</p>
							<?php elseif ( $cached instanceof Update_Response ) : ?>
								<span class="maz-seo-badge is-ok">
									<?php echo esc_html__( 'Đang dùng bản mới nhất', 'maz-seo' ); ?>
								</span>
								<p class="description">
									<?php echo esc_html__( 'Bạn cũng có thể cập nhật tại Plugins → Plugin đã cài đặt hoặc Bảng tin → Cập nhật.', 'maz-seo' ); ?>
								</p>
							<?php else : ?>
								<span class="maz-seo-badge">
									<?php echo esc_html__( 'Chưa kiểm tra cập nhật', 'maz-seo' ); ?>
								</span>
								<p class="description">
									<?php echo esc_html__( 'Nhấn “Kiểm tra cập nhật” để hỏi MAZ SEO có bản mới hay không.', 'maz-seo' ); ?>
								</p>
							<?php endif; ?>
						</td>
					</tr>
				</table>

				<div class="maz-seo-actions maz-seo-update-actions">
					<?php Update_Admin::render_check_form(); ?>
					<?php if ( $has_update ) : ?>
						<?php Update_Admin::render_upgrade_form( $cached->version ); ?>
					<?php endif; ?>
				</div>
			</div>
		</div>
		<?php
		Admin_View::wrap_end();
	}
}
