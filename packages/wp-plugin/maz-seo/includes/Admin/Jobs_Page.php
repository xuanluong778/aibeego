<?php
/**
 * Admin — background jobs list (cancel / resume).
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Admin;

use SEOAuto\SEOHelper\Entitlement\Entitlement_Manager;
use SEOAuto\SEOHelper\SeoAudit\Audit_Job_Runner;

final class Jobs_Page {

	public function __construct(
		private Audit_Job_Runner $runner,
		private Entitlement_Manager $entitlement
	) {}

	public function render(): void {
		Admin_View::wrap_start(
			__( 'Công việc quét', 'maz-seo' ),
			__( 'Theo dõi các lần quét SEO đang chạy. Có thể hủy hoặc tiếp tục.', 'maz-seo' )
		);
		Admin_View::nav_tabs( 'jobs', $this->entitlement );

		$caps = $this->entitlement->capabilities();
		Admin_View::render_status_notices(
			$this->entitlement->is_locked(),
			(bool) ( $caps['network_grace_active'] ?? false ),
			$caps,
			(string) ( $caps['upgrade_url'] ?? '' )
		);

		$active = $this->runner->jobs()->find_active();
		$cron   = $this->runner->cron_status();
		if ( null !== $active ) {
			echo '<div class="notice notice-info inline" style="margin:0 0 12px;padding:8px 12px;">';
			echo '<p>' . esc_html(
				sprintf(
					/* translators: 1: job id 2: status */
					__( 'Job hiện tại #%1$d đang %2$s. Làm mới trang để xem tiến độ.', 'maz-seo' ),
					(int) $active['id'],
					(string) $active['status']
				)
			) . '</p>';
			if ( ! empty( $cron['wp_cron_disabled'] ) ) {
				echo '<p>' . esc_html__(
					'DISABLE_WP_CRON đang bật — cần system cron gọi wp-cron.php.',
					'maz-seo'
				) . '</p>';
			} elseif ( in_array( (string) $active['status'], array( 'queued', 'retrying' ), true ) ) {
				echo '<p>' . esc_html__(
					'Job đang chờ WP-Cron. Nếu đứng lâu, kiểm tra cron của hosting.',
					'maz-seo'
				) . '</p>';
			}
			echo '</div>';
		}

		$jobs = $this->runner->jobs()->recent( 30 );
		echo '<div class="maz-seo-card">';
		if ( $jobs === array() ) {
			echo '<p>' . esc_html__( 'Chưa có job.', 'maz-seo' ) . '</p>';
		} else {
			echo '<table class="widefat striped"><thead><tr>';
			echo '<th>ID</th><th>' . esc_html__( 'Type', 'maz-seo' ) . '</th>';
			echo '<th>' . esc_html__( 'Status', 'maz-seo' ) . '</th>';
			echo '<th>Run</th><th>' . esc_html__( 'Cursor', 'maz-seo' ) . '</th>';
			echo '<th>' . esc_html__( 'Attempts', 'maz-seo' ) . '</th>';
			echo '<th>' . esc_html__( 'Thao tác', 'maz-seo' ) . '</th>';
			echo '</tr></thead><tbody>';
			foreach ( $jobs as $job ) {
				echo '<tr>';
				echo '<td>' . (int) $job['id'] . '</td>';
				echo '<td>' . esc_html( (string) $job['job_type'] ) . '</td>';
				echo '<td>' . esc_html( (string) $job['status'] ) . '</td>';
				echo '<td>' . (int) $job['run_id'] . '</td>';
				echo '<td>' . (int) $job['cursor_id'] . '</td>';
				echo '<td>' . (int) $job['attempts'] . '/' . (int) $job['max_attempts'] . '</td>';
				echo '<td>';
				if ( ! in_array( $job['status'], array( 'completed', 'cancelled' ), true ) ) {
					echo '<form method="post" style="display:inline">';
					wp_nonce_field( 'maz_seo_admin' );
					echo '<input type="hidden" name="maz_seo_action" value="audit_cancel_job" />';
					echo '<input type="hidden" name="job_id" value="' . (int) $job['id'] . '" />';
					submit_button( __( 'Hủy', 'maz-seo' ), 'small', 'submit', false );
					echo '</form> ';
				}
				if ( in_array( $job['status'], array( 'cancelled', 'retrying', 'failed', 'paused' ), true )
					|| $this->is_run_paused( (int) $job['run_id'] )
				) {
					echo '<form method="post" style="display:inline">';
					wp_nonce_field( 'maz_seo_admin' );
					echo '<input type="hidden" name="maz_seo_action" value="audit_resume_job" />';
					echo '<input type="hidden" name="job_id" value="' . (int) $job['id'] . '" />';
					submit_button( __( 'Tiếp tục', 'maz-seo' ), 'small', 'submit', false );
					echo '</form>';
				}
				echo '</td></tr>';
			}
			echo '</tbody></table>';
		}
		echo '</div>';

		echo '<p class="description">' . esc_html__( 'Hook cron:', 'maz-seo' ) . ' <code>';
		echo esc_html( Audit_Job_Runner::HOOK_PROCESS );
		echo '</code></p>';

		Admin_View::wrap_end();
	}

	private function is_run_paused( int $run_id ): bool {
		if ( $run_id <= 0 ) {
			return false;
		}
		$run = $this->runner->runs()->get( $run_id );
		return null !== $run && ( $run['status'] ?? '' ) === 'paused';
	}
}
