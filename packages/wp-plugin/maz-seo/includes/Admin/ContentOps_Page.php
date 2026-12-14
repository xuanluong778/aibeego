<?php
/**
 * Sửa SEO & Khôi phục — batch ContentOps (UI thân thiện).
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Admin;

use SEOAuto\SEOHelper\ContentOps\ContentOps_Service;
use SEOAuto\SEOHelper\Entitlement\Entitlement_Manager;

final class ContentOps_Page {

	public function __construct(
		private ContentOps_Service $ops,
		private Entitlement_Manager $entitlement
	) {}

	public function render(): void {
		$batches = $this->ops->recent_batches( 25 );

		Admin_View::wrap_start(
			__( 'Sửa SEO & Khôi phục', 'maz-seo' ),
			__( 'Xem các lần chỉnh sửa SEO từ MAZ SEO và khôi phục khi cần.', 'maz-seo' )
		);
		Admin_View::nav_tabs( 'content_ops', $this->entitlement );

		if ( ! $this->entitlement->has_feature( ContentOps_Service::FEATURE ) ) {
			echo '<div class="notice notice-warning"><p>';
			echo esc_html__( 'Tính năng này chưa được cấp cho website của bạn. Liên hệ SEOAuto để mở quyền Sửa SEO & Khôi phục.', 'maz-seo' );
			echo '</p></div>';
			Admin_View::wrap_end();
			return;
		}

		echo '<div class="maz-seo-card maz-seo-card-wide">';
		echo '<h2>' . esc_html__( 'Lịch sử chỉnh sửa gần đây', 'maz-seo' ) . '</h2>';
		echo '<table class="widefat striped"><thead><tr>';
		echo '<th>' . esc_html__( 'Mã', 'maz-seo' ) . '</th>';
		echo '<th>' . esc_html__( 'Trạng thái', 'maz-seo' ) . '</th>';
		echo '<th>' . esc_html__( 'Số mục', 'maz-seo' ) . '</th>';
		echo '<th>' . esc_html__( 'Đã xử lý', 'maz-seo' ) . '</th>';
		echo '<th>' . esc_html__( 'Lỗi', 'maz-seo' ) . '</th>';
		echo '<th>' . esc_html__( 'Cập nhật', 'maz-seo' ) . '</th>';
		echo '<th></th>';
		echo '</tr></thead><tbody>';

		if ( $batches === array() ) {
			echo '<tr><td colspan="7">' . esc_html__( 'Chưa có chỉnh sửa nào.', 'maz-seo' ) . '</td></tr>';
		}

		foreach ( $batches as $b ) {
			echo '<tr>';
			echo '<td>' . (int) $b['id'] . '</td>';
			echo '<td>' . esc_html( self::status_label( (string) $b['status'] ) ) . '</td>';
			echo '<td>' . (int) $b['total_items'] . '</td>';
			echo '<td>' . (int) $b['processed_items'] . '</td>';
			echo '<td>' . (int) $b['failed_items'] . '</td>';
			echo '<td>' . esc_html( (string) $b['updated_gmt'] ) . '</td>';
			echo '<td>';
			if ( current_user_can( 'manage_options' ) && in_array( (string) $b['status'], array( 'applied', 'rechecked', 'partial', 'recheck_failed' ), true ) ) {
				echo '<form method="post" style="display:inline" onsubmit="return confirm(\'' . esc_js( __( 'Khôi phục lại nội dung trước khi chỉnh sửa?', 'maz-seo' ) ) . '\');">';
				wp_nonce_field( 'maz_seo_admin' );
				echo '<input type="hidden" name="maz_seo_action" value="content_ops_rollback" />';
				echo '<input type="hidden" name="batch_id" value="' . (int) $b['id'] . '" />';
				submit_button( __( 'Khôi phục', 'maz-seo' ), 'secondary small', 'submit', false );
				echo '</form>';
			}
			echo '</td>';
			echo '</tr>';
		}
		echo '</tbody></table>';
		echo '<p class="description">' . esc_html__( 'Bản sao lưu được giữ khoảng 30 ngày, sau đó hệ thống tự dọn.', 'maz-seo' ) . '</p>';
		echo '</div>';
		Admin_View::wrap_end();
	}

	private static function status_label( string $status ): string {
		$map = array(
			'previewed'      => __( 'Đã xem trước', 'maz-seo' ),
			'backed_up'      => __( 'Đã sao lưu', 'maz-seo' ),
			'applied'        => __( 'Đã áp dụng', 'maz-seo' ),
			'rechecked'      => __( 'Đã kiểm tra lại', 'maz-seo' ),
			'partial'        => __( 'Một phần', 'maz-seo' ),
			'recheck_failed' => __( 'Kiểm tra lại lỗi', 'maz-seo' ),
			'rolled_back'    => __( 'Đã khôi phục', 'maz-seo' ),
			'failed'         => __( 'Thất bại', 'maz-seo' ),
		);
		return $map[ $status ] ?? $status;
	}
}
