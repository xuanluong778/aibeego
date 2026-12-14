<?php
/**
 * Admin UI for private updates — check now, upgrade now, friendly notices.
 *
 * Does not change Update_Manager verification logic.
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Updater;

final class Update_Admin {

	public function __construct( private Update_Manager $manager ) {}

	public function register(): void {
		add_action( 'admin_notices', array( $this, 'maybe_notice' ) );
		add_action( 'admin_init', array( $this, 'handle_check_now' ) );
		add_action( 'admin_init', array( $this, 'handle_upgrade_now' ) );
		add_filter( 'plugin_row_meta', array( $this, 'row_meta' ), 10, 2 );
	}

	public function handle_check_now(): void {
		if ( ! is_admin() || ! current_user_can( 'update_plugins' ) ) {
			return;
		}
		if ( empty( $_POST['maz_seo_action'] ) || 'check_plugin_update' !== $_POST['maz_seo_action'] ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing
			return;
		}
		check_admin_referer( 'maz_seo_admin' );

		$result = $this->manager->force_check();
		if ( is_wp_error( $result ) ) {
			$code = $result->get_error_code();
			$message = 'seoauto_update_not_paired' === $code
				? __( 'Website chưa ghép nối MAZ SEO. Hãy ghép nối trước khi kiểm tra cập nhật.', 'maz-seo' )
				: __( 'Không kiểm tra được cập nhật ngay lúc này. Vui lòng thử lại sau.', 'maz-seo' );
			add_settings_error(
				'seoauto_helper',
				'update_check_fail',
				$message,
				'error'
			);
			return;
		}
		if ( $result->update_available ) {
			add_settings_error(
				'seoauto_helper',
				'update_available',
				sprintf(
					/* translators: %s: new version */
					__( 'Có phiên bản mới (%s). Bấm “Nâng cấp ngay” bên dưới hoặc cập nhật tại trang Plugins.', 'maz-seo' ),
					$result->version
				),
				'updated'
			);
		} else {
			add_settings_error(
				'seoauto_helper',
				'update_none',
				__( 'Bạn đang dùng bản mới nhất.', 'maz-seo' ),
				'updated'
			);
		}
	}

	public function handle_upgrade_now(): void {
		if ( ! is_admin() || ! current_user_can( 'update_plugins' ) ) {
			return;
		}
		if ( empty( $_POST['maz_seo_action'] ) || 'upgrade_plugin_now' !== $_POST['maz_seo_action'] ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing
			return;
		}
		check_admin_referer( 'maz_seo_admin' );

		$result = $this->manager->force_check();
		if ( is_wp_error( $result ) ) {
			add_settings_error(
				'seoauto_helper',
				'upgrade_fail',
				__( 'Không nâng cấp được. Vui lòng thử lại hoặc cập nhật tại trang Plugins.', 'maz-seo' ),
				'error'
			);
			return;
		}
		if ( ! $result->update_available || $result->package === '' ) {
			add_settings_error(
				'seoauto_helper',
				'upgrade_none',
				__( 'Không có bản mới để nâng cấp.', 'maz-seo' ),
				'updated'
			);
			return;
		}

		require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/misc.php';
		require_once ABSPATH . 'wp-admin/includes/plugin.php';

		$skin     = new \Automatic_Upgrader_Skin();
		$upgrader = new \Plugin_Upgrader( $skin );
		$done     = $upgrader->run(
			array(
				'package'           => $result->package,
				'destination'       => WP_PLUGIN_DIR . '/maz-seo',
				'clear_destination' => true,
				'clear_working'     => true,
				'hook_extra'        => array(
					'plugin' => SEOAUTO_HELPER_BASENAME,
					'type'   => 'plugin',
					'action' => 'update',
				),
			)
		);

		if ( is_wp_error( $done ) || false === $done ) {
			add_settings_error(
				'seoauto_helper',
				'upgrade_fail',
				__( 'Nâng cấp thất bại. Hãy thử lại tại Plugins → Plugin đã cài đặt.', 'maz-seo' ),
				'error'
			);
			return;
		}

		activate_plugin( SEOAUTO_HELPER_BASENAME );
		add_settings_error(
			'seoauto_helper',
			'upgrade_ok',
			sprintf(
				/* translators: %s: new version */
				__( 'Đã nâng cấp thành công lên bản %s.', 'maz-seo' ),
				$result->version
			),
			'updated'
		);
	}

	public function maybe_notice(): void {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return;
		}
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( $screen && ! in_array( $screen->id, array( 'plugins', 'update-core', 'toplevel_page_maz-seo', 'maz-seo_page_maz-seo-connect' ), true ) ) {
			return;
		}

		$cached = $this->manager->available_update();
		if ( ! $cached instanceof Update_Response ) {
			return;
		}

		$plugins_url = self_admin_url( 'plugins.php' );
		$helper_url  = admin_url( 'admin.php?page=maz-seo' );

		echo '<div class="notice notice-warning is-dismissible"><p>';
		echo '<strong>' . esc_html__( 'Có phiên bản mới của maz-seo', 'maz-seo' ) . '</strong>';
		echo ' — ';
		echo esc_html(
			sprintf(
				/* translators: %s: version */
				__( 'Bản %s đã sẵn sàng.', 'maz-seo' ),
				$cached->version
			)
		);
		echo ' <a href="' . esc_url( $helper_url ) . '">' . esc_html__( 'Nâng cấp ngay', 'maz-seo' ) . '</a>';
		echo ' · <a href="' . esc_url( $plugins_url ) . '">' . esc_html__( 'Trang Plugins', 'maz-seo' ) . '</a>';
		echo '</p></div>';
	}

	/**
	 * @param list<string> $links
	 * @return list<string>
	 */
	public function row_meta( array $links, string $file ): array {
		if ( $file !== SEOAUTO_HELPER_BASENAME ) {
			return $links;
		}
		$links[] = '<a href="' . esc_url( admin_url( 'admin.php?page=maz-seo' ) ) . '">' . esc_html__( 'Tổng quan', 'maz-seo' ) . '</a>';
		return $links;
	}

	public static function render_check_form(): void {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return;
		}
		echo '<form method="post" class="maz-seo-inline-form">';
		wp_nonce_field( 'maz_seo_admin' );
		echo '<input type="hidden" name="maz_seo_action" value="check_plugin_update" />';
		submit_button( __( 'Kiểm tra cập nhật', 'maz-seo' ), 'secondary', 'submit', false );
		echo '</form>';
	}

	public static function render_upgrade_form( string $version = '' ): void {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return;
		}
		$label = $version !== ''
			? sprintf(
				/* translators: %s: version */
				__( 'Nâng cấp ngay (%s)', 'maz-seo' ),
				$version
			)
			: __( 'Nâng cấp ngay', 'maz-seo' );
		echo '<form method="post" class="maz-seo-inline-form">';
		wp_nonce_field( 'maz_seo_admin' );
		echo '<input type="hidden" name="maz_seo_action" value="upgrade_plugin_now" />';
		submit_button( $label, 'primary', 'submit', false );
		echo '</form>';
	}
}
