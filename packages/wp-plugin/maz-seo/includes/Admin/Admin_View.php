<?php
/**
 * Shared admin layout helpers.
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Admin;

use SEOAuto\SEOHelper\ContentOps\ContentOps_Service;
use SEOAuto\SEOHelper\Entitlement\Entitlement_Manager;

final class Admin_View {

	public static function wrap_start( string $title, string $description = '' ): void {
		echo '<div class="wrap maz-seo-wrap">';
		echo '<h1>' . esc_html( $title ) . '</h1>';
		if ( $description !== '' ) {
			echo '<p class="description">' . esc_html( $description ) . '</p>';
		}
		settings_errors( 'seoauto_helper' );
	}

	public static function wrap_end(): void {
		echo '</div>';
	}

	/**
	 * @param array<string,mixed> $caps
	 */
	public static function render_status_notices(
		bool $locked,
		bool $network_grace,
		array $caps,
		string $upgrade_url
	): void {
		$firewall_block = \SEOAuto\SEOHelper\Security\Firewall_Guidance::get_recorded_block();
		if ( null !== $firewall_block ) {
			\SEOAuto\SEOHelper\Security\Firewall_Guidance::render_notice( $firewall_block );
		}
		if ( $network_grace ) {
			echo '<div class="notice notice-info inline maz-seo-network-notice"><p>';
			echo '<strong>' . esc_html__( 'Tạm thời mất kết nối MAZ SEO', 'maz-seo' ) . '</strong>';
			echo ' — ' . esc_html__( 'Plugin vẫn hoạt động trong thời gian chờ kết nối lại. Hãy thử “Kiểm tra kết nối” sau vài phút.', 'maz-seo' );
			echo '</p></div>';
		}
		if ( $locked ) {
			echo '<div class="notice notice-error inline maz-seo-lock-notice"><p>';
			$expired = ( $caps['lock_reason'] ?? '' ) === 'expired';
			echo '<strong>' . esc_html( $expired ? __( 'Gói đã hết hạn', 'maz-seo' ) : __( 'Cần xác minh quyền sử dụng', 'maz-seo' ) ) . '</strong>';
			echo ' — ' . esc_html( $expired ? __( 'Gia hạn gói trên Marketing Auto AZ để tiếp tục sử dụng.', 'maz-seo' ) : __( 'Kiểm tra kết nối hoặc ghép nối lại với Marketing Auto AZ. Chưa đủ thông tin để xác nhận gói đã hết hạn.', 'maz-seo' ) );
			if ( $upgrade_url !== '' ) {
				echo ' <a href="' . esc_url( $upgrade_url ) . '" target="_blank" rel="noopener noreferrer">';
				echo esc_html__( 'Gia hạn / nâng cấp gói', 'maz-seo' ) . '</a>';
			}
			echo '</p></div>';
		}
	}

	public static function status_badge(
		bool $network_grace,
		bool $locked,
		bool $connected
	): void {
		if ( $network_grace ) {
			echo '<span class="maz-seo-badge is-degraded">' . esc_html__( 'Mất kết nối tạm thời', 'maz-seo' ) . '</span>';
		} elseif ( $locked ) {
			echo '<span class="maz-seo-badge is-locked">' . esc_html__( 'Cần xác minh quyền', 'maz-seo' ) . '</span>';
		} elseif ( $connected ) {
			echo '<span class="maz-seo-badge is-ok">' . esc_html__( 'Đã kết nối', 'maz-seo' ) . '</span>';
		} else {
			echo '<span class="maz-seo-badge is-off">' . esc_html__( 'Chưa kết nối', 'maz-seo' ) . '</span>';
		}
	}

	public static function nav_tabs( string $active, ?Entitlement_Manager $entitlement = null ): void {
		$pages = array(
			'overview' => array(
				'slug'  => Admin_Menu::SLUG_OVERVIEW,
				'label' => __( 'Tổng quan', 'maz-seo' ),
			),
			'connect'  => array(
				'slug'  => Admin_Menu::SLUG_CONNECT,
				'label' => __( 'Kết nối', 'maz-seo' ),
			),
			'audit'    => array(
				'slug'  => Admin_Menu::SLUG_AUDIT,
				'label' => __( 'SEO Audit', 'maz-seo' ),
			),
			'jobs'     => array(
				'slug'  => Admin_Menu::SLUG_JOBS,
				'label' => __( 'Công việc quét', 'maz-seo' ),
			),
			'logs'     => array(
				'slug'  => Admin_Menu::SLUG_LOGS,
				'label' => __( 'Nhật ký', 'maz-seo' ),
			),
		);

		if ( $entitlement instanceof Entitlement_Manager
			&& $entitlement->has_feature( ContentOps_Service::FEATURE ) ) {
			$pages = array_merge(
				array_slice( $pages, 0, 2, true ),
				array(
					'content_ops' => array(
						'slug'  => Admin_Menu::SLUG_CONTENT_OPS,
						'label' => __( 'Sửa SEO & Khôi phục', 'maz-seo' ),
					),
				),
				array_slice( $pages, 2, null, true )
			);
		}

		echo '<nav class="nav-tab-wrapper maz-seo-tabs">';
		foreach ( $pages as $key => $page ) {
			$class = $key === $active ? 'nav-tab nav-tab-active' : 'nav-tab';
			echo '<a class="' . esc_attr( $class ) . '" href="' . esc_url( admin_url( 'admin.php?page=' . $page['slug'] ) ) . '">';
			echo esc_html( $page['label'] ) . '</a>';
		}
		echo '</nav>';
	}
}
