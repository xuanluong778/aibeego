<?php
/**
 * Safe, restartable migration from legacy plugin storage (siteauto-post / seoauto-seo-helper) to maz-seo.
 */

declare(strict_types=1);

namespace MazSeo\Plugin;

final class Legacy_Migration {

	/** @var array<string,string> plugin_basename => option/table prefix (priority order: newest legacy first) */
	public const LEGACY_PLUGINS = array(
		'siteauto-post/siteauto-post.php'           => 'siteauto_post_',
		'seoauto-seo-helper/seoauto-seo-helper.php' => 'seoauto_helper_',
	);

	/** @return list<string> */
	public static function active_legacy_plugins(): array {
		$active   = (array) get_option( 'active_plugins', array() );
		$sitewide = (array) get_site_option( 'active_sitewide_plugins', array() );
		$found    = array();
		foreach ( array_keys( self::LEGACY_PLUGINS ) as $basename ) {
			if ( in_array( $basename, $active, true ) || isset( $sitewide[ $basename ] ) ) {
				$found[] = $basename;
			}
		}
		return $found;
	}

	public static function legacy_active(): bool {
		return self::active_legacy_plugins() !== array();
	}

	public static function activate( bool $network_wide = false ): void {
		if ( ! function_exists( 'deactivate_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		$active_legacy = self::active_legacy_plugins();
		if ( is_multisite() && ! $network_wide ) {
			foreach ( $active_legacy as $legacy_file ) {
				if ( is_plugin_active_for_network( $legacy_file ) ) {
					wp_die(
						esc_html__(
							'Plugin cũ đang bật toàn mạng. Hãy kích hoạt MAZ SEO ở cấp Network để thay thế an toàn.',
							'maz-seo'
						)
					);
				}
			}
		}
		try {
			// Silent deactivation leaves old credentials/tables intact for migration and rollback.
			if ( $active_legacy !== array() ) {
				deactivate_plugins( $active_legacy, true, $network_wide );
			}
			self::migrate();
			if ( defined( 'SEOAUTO_HELPER_FILE' ) && basename( SEOAUTO_HELPER_FILE ) === 'maz-seo.php' ) {
				\SEOAuto\SEOHelper\Activator::activate_safe();
				update_option( 'maz_seo_initialized', true, false );
			}
		} catch ( \Throwable $error ) {
			foreach ( $active_legacy as $legacy_file ) {
				activate_plugin( $legacy_file, '', $network_wide, true );
			}
			wp_die(
				esc_html__(
					'Chưa chuyển được dữ liệu sang MAZ SEO. Plugin cũ được giữ lại. Hãy kiểm tra quyền database và thử lại.',
					'maz-seo'
				)
			);
		}
	}

	public static function migrate(): void {
		if ( get_option( 'maz_seo_legacy_migrated', false ) ) {
			return;
		}
		global $wpdb;
		$lock = 'maz_seo_migration_' . md5( $wpdb->prefix );
		if ( (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 10)', $lock ) ) !== '1' ) {
			throw new \RuntimeException( 'Cannot acquire migration lock' );
		}
		try {
			if ( get_option( 'maz_seo_legacy_migrated', false ) ) {
				return;
			}
			$new_prefix = 'maz_seo_';
			$tables     = array(
				'idempotency',
				'article_map',
				'media_map',
				'audit_runs',
				'audit_issues',
				'jobs',
				'content_batches',
				'content_backups',
				'content_changes',
				'content_locks',
			);
			$options_table = self::identifier( $wpdb->options );

			foreach ( array_values( self::LEGACY_PLUGINS ) as $old_prefix ) {
				foreach ( $tables as $suffix ) {
					$old = $wpdb->prefix . $old_prefix . $suffix;
					$new = $wpdb->prefix . $new_prefix . $suffix;
					if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $old ) ) ) !== $old ) {
						continue;
					}
					$old_sql = self::identifier( $old );
					$new_sql = self::identifier( $new );
					if ( false === $wpdb->query( "CREATE TABLE IF NOT EXISTS {$new_sql} LIKE {$old_sql}" ) ) {
						throw new \RuntimeException( 'Cannot create migration table' );
					}
					if ( false === $wpdb->query( "INSERT IGNORE INTO {$new_sql} SELECT * FROM {$old_sql}" ) ) {
						throw new \RuntimeException( 'Cannot copy migration table' );
					}
				}

				$sql = $wpdb->prepare(
					"INSERT IGNORE INTO {$options_table} (option_name, option_value, autoload)
					 SELECT CONCAT(%s, SUBSTRING(option_name, %d)), option_value, 'no'
					 FROM {$options_table} WHERE option_name LIKE %s",
					$new_prefix,
					strlen( $old_prefix ) + 1,
					$wpdb->esc_like( $old_prefix ) . '%'
				);
				if ( false === $wpdb->query( $sql ) ) {
					throw new \RuntimeException( 'Cannot copy migration options' );
				}
			}

			wp_cache_flush();
			delete_option( 'maz_seo_db_version' );
			foreach (
				array(
					'siteauto_post_sync_entitlement',
					'siteauto_post_process_audit_jobs',
					'siteauto_post_content_ops_purge',
					'seoauto_helper_sync_entitlement',
					'seoauto_helper_process_audit_jobs',
					'seoauto_helper_content_ops_purge',
				) as $hook
			) {
				wp_clear_scheduled_hook( $hook );
			}
			update_option( 'maz_seo_legacy_migrated', true, false );
		} finally {
			$wpdb->get_var( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) );
		}
	}

	private static function identifier( string $value ): string {
		return '`' . str_replace( '`', '``', $value ) . '`';
	}
}
