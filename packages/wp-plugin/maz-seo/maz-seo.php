<?php
/**
 * Plugin Name:       MAZ SEO
 * Plugin URI:        https://marketingautoaz.com
 * Description:       Kết nối WordPress với Marketing Auto AZ (MAZ SEO) — tự động tối ưu Open Graph, Schema JSON-LD, đồng bộ Rank Math/Yoast/AIOSEO, hỗ trợ Application Password & mã ghép nối HMAC.
 * Version:           1.5.2
 * Requires at least: 6.0
 * Requires PHP:      8.0
 * Author:            Marketing Auto AZ
 * Author URI:        https://marketingautoaz.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       maz-seo
 * Domain Path:       /languages
 * Update URI:        https://marketingautoaz.com/plugin/maz-seo
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/includes/Legacy_Migration.php';
register_activation_hook( __FILE__, array( \MazSeo\Plugin\Legacy_Migration::class, 'activate' ) );

// Installing maz-seo alongside a legacy slug (seoauto-seo-helper / siteauto-post) can load both files.
// Defer boot until activation redirect finishes instead of redefining classes or constants.
if ( defined( 'SEOAUTO_HELPER_FILE' ) || \MazSeo\Plugin\Legacy_Migration::legacy_active() ) {
	add_action(
		'admin_notices',
		static function (): void {
			echo '<div class="notice notice-info"><p>';
			echo esc_html__(
				'MAZ SEO: kích hoạt plugin mới để chuyển kết nối và dữ liệu từ plugin cũ sang MAZ SEO. Kết nối từ dịch vụ khác cần dùng mã ghép nối mới.',
				'maz-seo'
			);
			echo '</p></div>';
		}
	);
	return;
}

define( 'MAZ_SEO_VERSION', '1.5.2' );
define( 'MAZ_SEO_SLUG', 'maz-seo' );
define( 'MAZ_SEO_PREFIX', 'maz_seo_' );
define( 'MAZ_SEO_FILE', __FILE__ );

// Internal compatibility constants used by shared modules.
define( 'SEOAUTO_HELPER_VERSION', MAZ_SEO_VERSION );
define( 'SEOAUTO_HELPER_FILE', __FILE__ );
define( 'SEOAUTO_HELPER_PATH', plugin_dir_path( __FILE__ ) );
define( 'SEOAUTO_HELPER_URL', plugin_dir_url( __FILE__ ) );
define( 'SEOAUTO_HELPER_BASENAME', plugin_basename( __FILE__ ) );
define( 'SEOAUTO_HELPER_PREFIX', MAZ_SEO_PREFIX );

if ( ! is_readable( SEOAUTO_HELPER_PATH . 'includes/Plugin.php' ) ) {
	add_action(
		'admin_notices',
		static function (): void {
			echo '<div class="notice notice-error"><p>';
			echo esc_html__(
				'MAZ SEO: thiếu thư mục includes/. Hãy xóa plugin và upload lại file maz-seo.zip chuẩn từ Cài đặt → Website xuất bản.',
				'maz-seo'
			);
			echo '</p></div>';
		}
	);
	return;
}

/**
 * PSR-4 autoload for SEOAuto\SEOHelper\* (includes/ only).
 */
spl_autoload_register(
	static function ( string $class ): void {
		$prefix = 'SEOAuto\\SEOHelper\\';
		if ( strncmp( $prefix, $class, strlen( $prefix ) ) !== 0 ) {
			return;
		}
		$relative = substr( $class, strlen( $prefix ) );
		$relative = str_replace( '\\', DIRECTORY_SEPARATOR, $relative );
		$file     = SEOAUTO_HELPER_PATH . 'includes' . DIRECTORY_SEPARATOR . $relative . '.php';
		if ( is_readable( $file ) ) {
			require_once $file;
		}
	}
);

register_deactivation_hook( __FILE__, array( SEOAuto\SEOHelper\Deactivator::class, 'deactivate' ) );

add_action(
	'plugins_loaded',
	static function (): void {
		if ( version_compare( PHP_VERSION, '8.0', '<' ) ) {
			add_action(
				'admin_notices',
				static function (): void {
					echo '<div class="notice notice-error"><p>';
					echo esc_html__( 'MAZ SEO yêu cầu PHP 8.0 trở lên.', 'maz-seo' );
					echo '</p></div>';
				}
			);
			return;
		}

		if ( ! extension_loaded( 'openssl' ) ) {
			add_action(
				'admin_notices',
				static function (): void {
					echo '<div class="notice notice-error"><p>';
					echo esc_html__( 'MAZ SEO yêu cầu PHP extension OpenSSL.', 'maz-seo' );
					echo '</p></div>';
				}
			);
			return;
		}

		if ( ! class_exists( SEOAuto\SEOHelper\Plugin::class, false ) && ! is_readable( SEOAUTO_HELPER_PATH . 'includes/Plugin.php' ) ) {
			return;
		}

		try {
			\MazSeo\Plugin\Legacy_Migration::migrate();
			if ( ! get_option( 'maz_seo_initialized', false ) ) {
				SEOAuto\SEOHelper\Activator::activate_safe();
				update_option( 'maz_seo_initialized', true, false );
			}
			SEOAuto\SEOHelper\Plugin::instance()->boot();
		} catch ( \Throwable $e ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
				error_log( 'maz-seo boot failed: ' . $e->getMessage() );
			}
			add_action(
				'admin_notices',
				static function (): void {
					echo '<div class="notice notice-error"><p>';
					echo esc_html__(
						'MAZ SEO không khởi động được. Vui lòng xóa plugin, upload lại file maz-seo.zip chuẩn, hoặc xem debug.log.',
						'maz-seo'
					);
					echo '</p></div>';
				}
			);
		}
	},
	5
);
