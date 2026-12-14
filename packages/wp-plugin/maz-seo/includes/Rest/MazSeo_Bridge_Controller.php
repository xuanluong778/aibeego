<?php
/**
 * MAZ SEO WordPress REST Bridge (Application Password / Admin Cookie Auth).
 *
 * Allows Marketing Auto AZ / Aibeego (`Cài đặt -> Website xuất bản` & `Content SEO`) to:
 * 1. Detect that MAZ SEO is active and which SEO adapter is enabled (`Plugin OK`).
 * 2. Sync Rank Math / Yoast / AIOSEO / Native OpenGraph + Schema when publishing via `wp/v2/posts`.
 * 3. Accept atomic `/maz-seo/v1/*` (and legacy `/seoauto/v1/siteauto/*`) calls using WordPress Application Passwords.
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Rest;

use SEOAuto\SEOHelper\Audit\Audit_Logger;
use SEOAuto\SEOHelper\Connection\Connection_Manager;
use SEOAuto\SEOHelper\Media\Media_Service;
use SEOAuto\SEOHelper\Post\Publishing_Settings;
use SEOAuto\SEOHelper\Security\Content_Sanitizer;
use SEOAuto\SEOHelper\Seo\Seo_Facade;
use WP_Error;
use WP_Post;
use WP_REST_Request;
use WP_REST_Response;

final class MazSeo_Bridge_Controller {

	public const MAZ_REST_NAMESPACE = 'maz-seo/v1';

	public function __construct(
		private Connection_Manager $connection,
		private Publishing_Settings $publishing,
		private Seo_Facade $seo,
		private Media_Service $media,
		private Audit_Logger $audit
	) {}

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		add_filter( 'rest_post_dispatch', array( $this, 'append_helper_headers' ), 10, 3 );

		foreach ( array( 'post', 'page' ) as $type ) {
			add_action( "rest_after_insert_{$type}", array( $this, 'sync_on_wp_rest_insert' ), 20, 3 );
		}
	}

	public function register_routes(): void {
		// Primary MAZ SEO namespace (`maz-seo/v1/*`)
		register_rest_route(
			self::MAZ_REST_NAMESPACE,
			'/info',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'info' ),
				'permission_callback' => array( $this, 'can_edit_posts' ),
			)
		);

		register_rest_route(
			self::MAZ_REST_NAMESPACE,
			'/seo-meta',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'sync_seo_meta' ),
				'permission_callback' => array( $this, 'can_edit_target_post' ),
			)
		);

		register_rest_route(
			self::MAZ_REST_NAMESPACE,
			'/publish',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'publish_post' ),
				'permission_callback' => array( $this, 'can_publish_or_draft' ),
			)
		);

		// Backward-compatible legacy bridge routes (`seoauto/v1/siteauto/*`)
		register_rest_route(
			Rest_Controller::REST_NAMESPACE,
			'/siteauto/info',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'info' ),
				'permission_callback' => array( $this, 'can_edit_posts' ),
			)
		);

		register_rest_route(
			Rest_Controller::REST_NAMESPACE,
			'/siteauto/seo-meta',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'sync_seo_meta' ),
				'permission_callback' => array( $this, 'can_edit_target_post' ),
			)
		);

		register_rest_route(
			Rest_Controller::REST_NAMESPACE,
			'/siteauto/publish',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'publish_post' ),
				'permission_callback' => array( $this, 'can_publish_or_draft' ),
			)
		);
	}

	public function can_edit_posts(): bool|WP_Error {
		if ( ! is_user_logged_in() || ! current_user_can( 'edit_posts' ) ) {
			return new WP_Error(
				'maz_seo_rest_forbidden',
				__( 'Cần đăng nhập WordPress (Application Password) với quyền edit_posts.', 'maz-seo' ),
				array( 'status' => is_user_logged_in() ? 403 : 401 )
			);
		}
		return true;
	}

	public function can_edit_target_post( WP_REST_Request $request ): bool|WP_Error {
		$base_check = $this->can_edit_posts();
		if ( is_wp_error( $base_check ) ) {
			return $base_check;
		}
		$body    = $this->json_body( $request );
		$post_id = (int) ( $body['post_id'] ?? $request->get_param( 'post_id' ) ?? 0 );
		if ( $post_id <= 0 || ! current_user_can( 'edit_post', $post_id ) ) {
			return new WP_Error(
				'maz_seo_post_forbidden',
				__( 'Không có quyền chỉnh sửa bài viết này.', 'maz-seo' ),
				array( 'status' => 403 )
			);
		}
		return true;
	}

	public function can_publish_or_draft( WP_REST_Request $request ): bool|WP_Error {
		$base_check = $this->can_edit_posts();
		if ( is_wp_error( $base_check ) ) {
			return $base_check;
		}
		$body   = $this->json_body( $request );
		$status = sanitize_key( (string) ( $body['status'] ?? 'publish' ) );
		if ( ! in_array( $status, array( 'draft', 'publish', 'future', 'pending', 'private' ), true ) ) {
			$status = 'publish';
		}
		$post_id = (int) ( $body['wp_post_id'] ?? $body['post_id'] ?? 0 );
		$target = $post_id > 0 ? get_post( $post_id ) : null;
		$type = sanitize_key( (string) ( $body['post_type'] ?? ( $target->post_type ?? 'post' ) ) );
		$type_object = get_post_type_object( $type );
		if ( ! $type_object || ! $this->publishing->is_post_type_allowed( $type )
			|| ( $post_id > 0 && ( ! $target || $target->post_type !== $type || ! current_user_can( 'edit_post', $post_id ) ) )
			|| ( $post_id <= 0 && ! current_user_can( $type_object->cap->create_posts ) ) ) {
			return new WP_Error( 'maz_seo_post_forbidden', __( 'Không có quyền với loại bài viết này.', 'maz-seo' ), array( 'status' => 403 ) );
		}
		if ( in_array( $status, array( 'publish', 'future', 'private' ), true ) && ! current_user_can( $type_object->cap->publish_posts ) ) {
			return new WP_Error(
				'maz_seo_publish_forbidden',
				__( 'Tài khoản WordPress thiếu quyền publish_posts.', 'maz-seo' ),
				array( 'status' => 403 )
			);
		}
		return true;
	}

	/**
	 * Append lightweight MAZ SEO detection headers to authenticated WP REST calls.
	 *
	 * @param WP_REST_Response|\WP_HTTP_Response $response
	 * @param \WP_REST_Server                    $server
	 * @param WP_REST_Request                    $request
	 * @return WP_REST_Response|\WP_HTTP_Response
	 */
	public function append_helper_headers( $response, $server, WP_REST_Request $request ) {
		if ( is_user_logged_in() && current_user_can( 'edit_posts' ) && method_exists( $response, 'header' ) ) {
			$route = (string) $request->get_route();
			if (
				str_starts_with( $route, '/wp/v2/' )
				|| str_starts_with( $route, '/' . self::MAZ_REST_NAMESPACE . '/' )
				|| str_starts_with( $route, '/' . Rest_Controller::REST_NAMESPACE . '/' )
			) {
				$adapter = $this->seo->active_id();
				$response->header( 'X-MAZ-SEO-Helper', SEOAUTO_HELPER_VERSION );
				$response->header( 'X-MAZ-SEO-Adapter', $adapter );
				// Legacy headers retained for backward compatibility with older clients.
				$response->header( 'X-SiteAuto-Helper', SEOAUTO_HELPER_VERSION );
				$response->header( 'X-SiteAuto-SEO-Adapter', $adapter );
			}
		}
		return $response;
	}

	public function info(): WP_REST_Response {
		$adapter = $this->seo->active_id();
		return new WP_REST_Response(
			array(
				'ok'                 => true,
				'plugin'             => 'maz-seo',
				'name'               => 'MAZ SEO',
				'version'            => SEOAUTO_HELPER_VERSION,
				'wp'                 => get_bloginfo( 'version' ),
				'php'                => PHP_VERSION,
				'seo_plugin'         => $this->connection->detect_seo_plugin(),
				'seo_adapter'        => $adapter,
				'paired'             => $this->connection->has_credentials(),
				'connected'          => $this->connection->is_connected(),
				'allowed_post_types' => $this->publishing->allowed_post_types(),
				'capabilities'       => array(
					'application_password_bridge' => true,
					'seo_meta_sync'               => true,
					'rankmath_sync'               => true,
					'yoast_sync'                  => true,
					'aioseo_sync'                 => true,
					'native_og_schema'            => true,
					'media_sideload'              => true,
				),
			),
			200
		);
	}

	public function sync_seo_meta( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$payload = $this->json_body( $request );
		$post_id = (int) ( $payload['post_id'] ?? $request->get_param( 'post_id' ) ?? 0 );
		if ( $post_id <= 0 || ! get_post( $post_id ) ) {
			return new WP_Error( 'maz_seo_invalid_post', __( 'post_id không hợp lệ.', 'maz-seo' ), array( 'status' => 400 ) );
		}

		$seo_input = $this->extract_seo_payload( $payload );
		if ( $seo_input !== array() ) {
			$this->seo->sync_post_meta( $post_id, $seo_input );
		}

		$featured_id  = 0;
		$featured_url = $this->extract_featured_image_url( $payload );
		if ( $featured_url !== '' ) {
			$media_res = $this->media->ingest(
				array(
					'url'          => $featured_url,
					'post_id'      => $post_id,
					'set_featured' => true,
					'alt'          => (string) ( $seo_input['focus_keyword'] ?? $seo_input['title'] ?? '' ),
					'title'        => (string) ( $seo_input['title'] ?? '' ),
				)
			);
			if ( is_array( $media_res ) && ! empty( $media_res['attachment_id'] ) ) {
				$featured_id = (int) $media_res['attachment_id'];
			}
		}

		$this->audit->log(
			'maz_seo_meta',
			array(
				'post_id'     => $post_id,
				'adapter'     => $this->seo->active_id(),
				'featured_id' => $featured_id,
			)
		);

		return new WP_REST_Response(
			array(
				'ok'          => true,
				'post_id'     => $post_id,
				'adapter'     => $this->seo->active_id(),
				'featured_id' => $featured_id,
			),
			200
		);
	}

	public function publish_post( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$payload = $this->json_body( $request );
		$title   = sanitize_text_field( (string) ( $payload['title'] ?? '' ) );
		$content = Content_Sanitizer::sanitize_content( (string) ( $payload['content'] ?? '' ) );

		if ( $title === '' || $content === '' ) {
			return new WP_Error( 'maz_seo_invalid_post', __( 'Thiếu title hoặc content.', 'maz-seo' ), array( 'status' => 400 ) );
		}

		$existing_post = get_post( (int) ( $payload['wp_post_id'] ?? $payload['post_id'] ?? 0 ) );
		$post_type = sanitize_key( (string) ( $payload['post_type'] ?? ( $existing_post->post_type ?? 'post' ) ) );
		if ( ! $this->publishing->is_post_type_allowed( $post_type ) ) {
			$post_type = 'post';
		}

		$status = sanitize_key( (string) ( $payload['status'] ?? 'publish' ) );
		if ( ! in_array( $status, array( 'draft', 'publish', 'future', 'pending', 'private' ), true ) ) {
			$status = 'publish';
		}

		$post_arr = array(
			'post_type'    => $post_type,
			'post_title'   => $title,
			'post_content' => $content,
			'post_status'  => $status,
			'post_author'  => get_current_user_id(),
		);
		if ( ! empty( $payload['slug'] ) ) {
			$post_arr['post_name'] = sanitize_title( (string) $payload['slug'] );
		}
		if ( ! empty( $payload['excerpt'] ) ) {
			$post_arr['post_excerpt'] = sanitize_textarea_field( (string) $payload['excerpt'] );
		}
		if ( $post_type === 'post' && ! empty( $payload['categories'] ) && is_array( $payload['categories'] ) ) {
			$post_arr['post_category'] = array_values( array_filter( array_map( 'absint', $payload['categories'] ) ) );
		}

		$target_id = (int) ( $payload['wp_post_id'] ?? $payload['post_id'] ?? 0 );
		if ( $target_id > 0 ) {
			if ( ! get_post( $target_id ) || ! current_user_can( 'edit_post', $target_id ) ) {
				return new WP_Error( 'maz_seo_post_forbidden', __( 'Không thể cập nhật bài viết được chỉ định.', 'maz-seo' ), array( 'status' => 403 ) );
			}
			$post_arr['ID'] = $target_id;
			$saved          = wp_update_post( $post_arr, true );
		} else {
			$saved = wp_insert_post( $post_arr, true );
		}

		if ( is_wp_error( $saved ) ) {
			return $saved;
		}
		$post_id = (int) $saved;

		$seo_input = $this->extract_seo_payload( $payload );
		if ( $seo_input !== array() ) {
			$this->seo->sync_post_meta( $post_id, $seo_input );
		}

		$featured_id  = 0;
		$featured_url = $this->extract_featured_image_url( $payload );
		if ( $featured_url !== '' ) {
			$media_res = $this->media->ingest(
				array(
					'url'          => $featured_url,
					'post_id'      => $post_id,
					'set_featured' => true,
					'alt'          => (string) ( $seo_input['focus_keyword'] ?? $title ),
					'title'        => $title,
				)
			);
			if ( is_array( $media_res ) && ! empty( $media_res['attachment_id'] ) ) {
				$featured_id = (int) $media_res['attachment_id'];
			}
		}

		$this->audit->log(
			'maz_seo_publish',
			array(
				'post_id'     => $post_id,
				'status'      => get_post_status( $post_id ),
				'adapter'     => $this->seo->active_id(),
				'featured_id' => $featured_id,
			)
		);

		return new WP_REST_Response(
			array(
				'ok'          => true,
				'id'          => $post_id,
				'post_id'     => $post_id,
				'link'        => (string) get_permalink( $post_id ),
				'edit_url'    => (string) get_edit_post_link( $post_id, 'raw' ),
				'status'      => (string) get_post_status( $post_id ),
				'adapter'     => $this->seo->active_id(),
				'featured_id' => $featured_id,
			),
			$target_id > 0 ? 200 : 201
		);
	}

	/**
	 * Auto-sync SEO meta + featured image whenever Content SEO posts via native `/wp/v2/posts`.
	 *
	 * @param WP_Post         $post
	 * @param WP_REST_Request $request
	 * @param bool            $creating
	 */
	public function sync_on_wp_rest_insert( WP_Post $post, WP_REST_Request $request, bool $creating ): void {
		$body = $this->json_body( $request );
		if ( $body === array() ) {
			$body = $request->get_params();
		}
		if ( ! is_array( $body ) ) {
			return;
		}

		$seo_input = $this->extract_seo_payload( $body );
		if ( $seo_input !== array() ) {
			$this->seo->sync_post_meta( (int) $post->ID, $seo_input );
		}

		$featured_url = $this->extract_featured_image_url( $body );
		if ( $featured_url !== '' && ! has_post_thumbnail( $post->ID ) ) {
			$this->media->ingest(
				array(
					'url'          => $featured_url,
					'post_id'      => (int) $post->ID,
					'set_featured' => true,
					'alt'          => (string) ( $seo_input['focus_keyword'] ?? $post->post_title ),
					'title'        => (string) $post->post_title,
				)
			);
		}
	}

	/**
	 * @param array<string,mixed> $payload
	 */
	private function extract_featured_image_url( array $payload ): string {
		foreach ( array( 'maz_seo_featured_image_url', 'siteauto_featured_image_url', 'featured_image_url' ) as $key ) {
			if ( ! empty( $payload[ $key ] ) && is_string( $payload[ $key ] ) ) {
				$clean = esc_url_raw( $payload[ $key ] );
				if ( $clean !== '' ) {
					return $clean;
				}
			}
		}
		return '';
	}

	/**
	 * @param array<string,mixed> $payload
	 * @return array<string,mixed>
	 */
	private function extract_seo_payload( array $payload ): array {
		foreach ( array( 'maz_seo', 'seoauto_seo', 'seo' ) as $key ) {
			if ( ! empty( $payload[ $key ] ) && is_array( $payload[ $key ] ) ) {
				return $payload[ $key ];
			}
		}

		$mapped = array();
		$keys   = array(
			'seo_title'          => 'title',
			'meta_description'   => 'description',
			'focus_keyword'      => 'focus_keyword',
			'canonical'          => 'canonical',
			'robots'             => 'robots',
			'schema_type'        => 'schema_type',
			'social_title'       => 'social_title',
			'social_description' => 'social_description',
			'social_image'       => 'social_image',
			'og_title'           => 'social_title',
			'og_description'     => 'social_description',
			'og_image'           => 'social_image',
		);
		foreach ( $keys as $src => $dst ) {
			if ( ! empty( $payload[ $src ] ) ) {
				$mapped[ $dst ] = $payload[ $src ];
			}
		}
		return $mapped;
	}

	/**
	 * @return array<string,mixed>
	 */
	private function json_body( WP_REST_Request $request ): array {
		$params = $request->get_json_params();
		if ( is_array( $params ) ) {
			return $params;
		}
		$body = $request->get_body_params();
		return is_array( $body ) ? $body : array();
	}
}
