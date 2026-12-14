<?php
/**
 * Kết nối — ghép nối và cài đặt đăng bài (giao diện thân thiện).
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Admin;

use SEOAuto\SEOHelper\Connection\Connection_Manager;
use SEOAuto\SEOHelper\Entitlement\Entitlement_Manager;
use SEOAuto\SEOHelper\Post\Publishing_Settings;

final class Connect_Page {

	public function __construct(
		private Connection_Manager $connection,
		private Entitlement_Manager $entitlement,
		private Publishing_Settings $publishing
	) {}

	public function render(): void {
		$snap          = $this->connection->get_snapshot();
		$caps          = $this->entitlement->capabilities();
		$paired        = $this->connection->has_credentials();
		$connected     = $this->connection->is_connected();
		$locked        = $this->entitlement->is_locked();
		$network_grace = ! empty( $caps['network_grace_active'] );
		$allowed       = $this->publishing->allowed_post_types();
		$selectable    = $this->publishing->selectable_post_types();
		$upgrade       = (string) ( $caps['upgrade_url'] ?? $this->entitlement->upgrade_url() );

		Admin_View::wrap_start(
			__( 'Kết nối MAZ SEO', 'maz-seo' ),
			__( 'Plugin tự động tương thích với Application Password từ MAZ SEO (Cài đặt → Xuất bản → WordPress) hoặc ghép nối nhanh qua mã SA-XXXX-XXXX.', 'maz-seo' )
		);
		Admin_View::nav_tabs( 'connect', $this->entitlement );
		Admin_View::render_status_notices( $locked, $network_grace, $caps, $upgrade );
		?>
		<div class="maz-seo-card">
			<h2><?php echo esc_html__( 'MAZ SEO REST Bridge (Application Password)', 'maz-seo' ); ?></h2>
			<p>
				<span class="maz-seo-badge is-ok">
					<?php echo esc_html__( 'Đã bật — Tương thích trực tiếp với MAZ SEO Content AI', 'maz-seo' ); ?>
				</span>
			</p>
			<p class="description">
				<?php echo esc_html__( 'Khi kết nối WordPress trong MAZ SEO (Cài đặt → Xuất bản → WordPress) bằng Application Password, plugin tự động đồng bộ SEO Title, Meta Description, Focus Keyword, OpenGraph & Schema JSON-LD cho mọi bài đăng.', 'maz-seo' ); ?>
			</p>
		</div>
		<div class="maz-seo-card">
			<h2><?php echo esc_html__( 'Trạng thái ghép nối mã (SA-XXXX)', 'maz-seo' ); ?></h2>
			<p><?php Admin_View::status_badge( $network_grace, $locked, $connected ); ?></p>
			<?php if ( $paired ) : ?>
				<table class="form-table" role="presentation">
					<tr>
						<th><?php echo esc_html__( 'Website', 'maz-seo' ); ?></th>
						<td><?php echo esc_html( (string) ( $snap['domain'] ?: home_url() ) ); ?></td>
					</tr>
					<tr>
						<th><?php echo esc_html__( 'Kiểm tra gần nhất', 'maz-seo' ); ?></th>
						<td><?php echo esc_html( (string) ( $snap['last_check_at'] ?: '—' ) ); ?></td>
					</tr>
				</table>

				<div class="maz-seo-actions">
					<form method="post" class="maz-seo-inline-form">
						<?php wp_nonce_field( 'maz_seo_admin' ); ?>
						<input type="hidden" name="maz_seo_action" value="refresh_entitlement" />
						<?php submit_button( __( 'Kiểm tra lại gói', 'maz-seo' ), 'secondary', 'submit', false ); ?>
					</form>
					<form method="post" class="maz-seo-inline-form">
						<?php wp_nonce_field( 'maz_seo_admin' ); ?>
						<input type="hidden" name="maz_seo_action" value="test" />
						<?php submit_button( __( 'Kiểm tra kết nối', 'maz-seo' ), 'secondary', 'submit', false ); ?>
					</form>
					<?php if ( $upgrade !== '' ) : ?>
						<a class="button button-secondary" href="<?php echo esc_url( $upgrade ); ?>" target="_blank" rel="noopener noreferrer">
							<?php echo esc_html__( 'Nâng cấp gói', 'maz-seo' ); ?>
						</a>
					<?php endif; ?>
					<form method="post" class="maz-seo-inline-form" onsubmit="return confirm('<?php echo esc_js( __( 'Ngắt kết nối MAZ SEO trên website này?', 'maz-seo' ) ); ?>');">
						<?php wp_nonce_field( 'maz_seo_admin' ); ?>
						<input type="hidden" name="maz_seo_action" value="disconnect" />
						<?php submit_button( __( 'Ngắt kết nối', 'maz-seo' ), 'delete', 'submit', false ); ?>
					</form>
				</div>
			<?php endif; ?>
		</div>

		<div class="maz-seo-card">
			<h2><?php echo esc_html__( 'Loại nội dung được phép đăng', 'maz-seo' ); ?></h2>
			<p class="description">
				<?php echo esc_html__( 'MAZ SEO chỉ tạo hoặc cập nhật các loại nội dung bạn bật bên dưới. Mặc định chỉ Bài viết.', 'maz-seo' ); ?>
			</p>
			<form method="post">
				<?php wp_nonce_field( 'maz_seo_admin' ); ?>
				<input type="hidden" name="maz_seo_action" value="save_publishing" />
				<fieldset>
					<?php foreach ( $selectable as $slug => $label ) : ?>
						<label style="display:block;margin:6px 0;">
							<input type="checkbox" name="allowed_post_types[]" value="<?php echo esc_attr( $slug ); ?>"
								<?php checked( in_array( $slug, $allowed, true ) ); ?>
								<?php disabled( $slug === 'post' ); ?> />
							<?php echo esc_html( $label ); ?>
							<?php if ( $slug === 'post' ) : ?>
								<input type="hidden" name="allowed_post_types[]" value="post" />
							<?php endif; ?>
						</label>
					<?php endforeach; ?>
				</fieldset>
				<?php submit_button( __( 'Lưu cài đặt', 'maz-seo' ) ); ?>
			</form>
		</div>

		<?php if ( ! $paired ) : ?>
			<div class="maz-seo-card">
				<h2><?php echo esc_html__( 'Ghép nối website bằng mã (Tùy chọn)', 'maz-seo' ); ?></h2>
				<p class="description">
					<?php echo esc_html__( 'Lấy mã ghép nối trong MAZ SEO (Cài đặt → WordPress Plugin, dạng SA-XXXX-XXXX) rồi dán vào ô bên dưới.', 'maz-seo' ); ?>
				</p>
				<form method="post">
					<?php wp_nonce_field( 'maz_seo_admin' ); ?>
					<input type="hidden" name="maz_seo_action" value="pair" />
					<table class="form-table" role="presentation">
						<tr>
							<th scope="row"><label for="seoauto_api_base"><?php echo esc_html__( 'URL máy chủ MAZ SEO API', 'maz-seo' ); ?></label></th>
							<td>
								<input type="url" class="regular-text" id="seoauto_api_base" name="api_base" value="<?php echo esc_attr( $this->connection->api_base() ); ?>" placeholder="https://marketingautoaz.com" />
							</td>
						</tr>
						<tr>
							<th scope="row"><label for="seoauto_pairing_code"><?php echo esc_html__( 'Mã ghép nối', 'maz-seo' ); ?></label></th>
							<td>
								<input type="text" class="regular-text" id="seoauto_pairing_code" name="pairing_code" autocomplete="off" placeholder="SA-XXXX-XXXX" />
							</td>
						</tr>
					</table>
					<?php submit_button( __( 'Ghép nối', 'maz-seo' ), 'primary' ); ?>
				</form>
			</div>
		<?php endif; ?>
		<?php
		Admin_View::wrap_end();
	}
}
