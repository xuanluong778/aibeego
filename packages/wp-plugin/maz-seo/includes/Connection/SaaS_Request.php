<?php
/**
 * Outbound HMAC requests to MAZ SEO (reuse connection credentials).
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Connection;

use SEOAuto\SEOHelper\Auth\Hmac_Signer;
use WP_Error;

final class SaaS_Request {

	public function __construct( private Connection_Manager $connection ) {}

	/**
	 * @param array<string,string> $extra_headers
	 * @return array{code:int,body:array<string,mixed>,raw:string}|WP_Error
	 */
	public function request( string $method, string $api_path, string $body = '', array $extra_headers = array(), int $timeout = 15 ): array|WP_Error {
		if ( ! $this->connection->has_credentials() ) {
			return new WP_Error( 'seoauto_not_paired', __( 'Site chưa ghép nối MAZ SEO.', 'maz-seo' ), array( 'status' => 401 ) );
		}
		$secret = $this->connection->site_secret();
		if ( $secret === '' ) {
			return new WP_Error( 'seoauto_missing_secret', __( 'Thiếu site secret.', 'maz-seo' ), array( 'status' => 401 ) );
		}

		$path    = Hmac_Signer::normalize_path( $api_path );
		$base = $this->connection->assert_https_api_base( $this->connection->api_base() );
		if ( $base instanceof WP_Error ) { return $base; }
		$url = $base . $path;
		$headers = Hmac_Signer::build_headers(
			$this->connection->site_id(),
			(int) $this->connection->option( 'connection_id', 0 ),
			$secret,
			strtoupper( $method ),
			$path,
			$body
		);
		$secret = '';

		$args = array(
			'timeout'   => max( 5, min( 60, $timeout ) ),
			'redirection' => 0,
			'limit_response_size' => 1048576,
			'sslverify' => ! str_starts_with( $url, 'http://' ),
			'headers'   => array_merge(
				$headers,
				array( 'Content-Type' => 'application/json', 'Accept' => 'application/json' ),
				$extra_headers
			),
			'method'    => strtoupper( $method ),
		);
		if ( $body !== '' && strtoupper( $method ) !== 'GET' ) {
			$args['body'] = $body;
		}

		$response = wp_remote_request( $url, $args );
		if ( is_wp_error( $response ) ) {
			return $response;
		}
		$code = (int) wp_remote_retrieve_response_code( $response );
		$raw  = (string) wp_remote_retrieve_body( $response );
		$data = json_decode( $raw, true );
		if ( ! is_array( $data ) || $code < 200 || ( $code >= 300 && $code < 400 ) ) {
			return new WP_Error( 'seoauto_saas_response', 'Máy chủ trả về phản hồi không hợp lệ.', array( 'status' => 502 ) );
		}
		if ( $code >= 400 ) {
			$msg = $data['message'] ?? $data['detail'] ?? ( 'HTTP ' . $code );
			if ( is_array( $msg ) ) {
				$msg = wp_json_encode( $msg );
			}
			return new WP_Error(
				'seoauto_saas_http_' . $code,
				$msg,
				array(
					'status' => $code,
					'body'   => $data,
				)
			);
		}
		return array(
			'code' => $code,
			'body' => $data,
			'raw'  => $raw,
		);
	}
}
