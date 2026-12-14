<?php
/**
 * SSRF-safe URL validation and download (redirect + timeout aware).
 *
 * @package SEOAuto\SEOHelper
 */

declare(strict_types=1);

namespace SEOAuto\SEOHelper\Media;

use WP_Error;

final class Url_Safety {

	public const MAX_REDIRECTS = 3;
	public const TIMEOUT       = 15;

	/**
	 * Validate URL scheme/host and resolved IPs (no fetch yet).
	 *
	 * @return true|WP_Error
	 */
	public function assert_safe_url( string $url ): bool|WP_Error {
		$target = $this->validated_target( $url, true );
		return $target instanceof WP_Error ? $target : true;
	}

	private function validated_target( string $url, bool $https_only ): array|WP_Error {
		$url = esc_url_raw( trim( $url ) );
		if ( $url === '' ) {
			return $this->err( 'seoauto_invalid_media_url', __( 'URL media trống.', 'maz-seo' ), 400 );
		}

		$parts = wp_parse_url( $url );
		if ( ! is_array( $parts ) || empty( $parts['scheme'] ) || empty( $parts['host'] ) ) {
			return $this->err( 'seoauto_invalid_media_url', __( 'URL media không hợp lệ.', 'maz-seo' ), 400 );
		}

		$scheme = strtolower( (string) $parts['scheme'] );
		$host   = strtolower( (string) $parts['host'] );

		if ( $scheme !== 'https' && ( $https_only || $scheme !== 'http' ) ) {
			return $this->err( 'seoauto_media_https_required', __( 'Giao thức URL không được phép.', 'maz-seo' ), 400 );
		}
		if ( isset( $parts['port'] ) && (int) $parts['port'] !== ( $scheme === 'https' ? 443 : 80 ) ) {
			return $this->err( 'seoauto_media_port', __( 'Chỉ hỗ trợ cổng HTTP/HTTPS chuẩn.', 'maz-seo' ), 400 );
		}

		if ( isset( $parts['user'] ) || isset( $parts['pass'] ) ) {
			return $this->err( 'seoauto_media_ssrf', __( 'URL có userinfo bị chặn.', 'maz-seo' ), 400 );
		}

		if ( $this->is_blocked_hostname( $host ) ) {
			return $this->err( 'seoauto_media_ssrf', __( 'Host bị chặn (SSRF).', 'maz-seo' ), 400 );
		}

		$ips = $this->resolve_ips( $host );
		if ( $ips === array() ) {
			return $this->err( 'seoauto_media_dns', __( 'Không resolve được host ảnh.', 'maz-seo' ), 400 );
		}

		foreach ( $ips as $ip ) {
			if ( $this->is_blocked_ip( $ip ) ) {
				return $this->err(
					'seoauto_media_ssrf',
					sprintf(
						/* translators: %s: IP address */
						__( 'IP đích bị chặn (SSRF): %s', 'maz-seo' ),
						$ip
					),
					400
				);
			}
		}

		return array( 'host' => $host, 'ips' => $ips );
	}

	/**
	 * Download URL to a temp file with redirect re-validation and size limit.
	 *
	 * @return string|WP_Error Absolute temp path.
	 */
	public function download_to_temp( string $url, int $max_bytes ): string|WP_Error {
		$current = esc_url_raw( trim( $url ) );
		$hops    = 0;

		while ( $hops <= self::MAX_REDIRECTS ) {
			$safe = $this->validated_target( $current, true );
			if ( $safe instanceof WP_Error ) {
				return $safe;
			}

			$parts  = wp_parse_url( $current );
			$host   = $safe['host'];
			$ips    = $safe['ips'];
			$pin_ip = $ips[0] ?? '';

			$request_args = array(
				'timeout'               => self::TIMEOUT,
				'redirection'           => 0,
				'limit_response_size'   => $max_bytes + 1,
				'sslverify'             => true,
				'headers'               => array(
					'Accept'     => 'image/*,*/*;q=0.8',
					'User-Agent' => 'MAZ-SEO/' . SEOAUTO_HELPER_VERSION,
				),
			);

			$response = $this->remote_get_pinned( $current, $host, $pin_ip, $request_args );

			if ( is_wp_error( $response ) ) {
				return new WP_Error(
					'seoauto_media_fetch_failed',
					$response->get_error_message(),
					array( 'status' => 502, 'code' => 'seoauto_media_fetch_failed' )
				);
			}

			$code = (int) wp_remote_retrieve_response_code( $response );
			if ( $code >= 300 && $code < 400 ) {
				$location = (string) wp_remote_retrieve_header( $response, 'location' );
				if ( $location === '' ) {
					return $this->err( 'seoauto_media_redirect', __( 'Redirect thiếu Location.', 'maz-seo' ), 400 );
				}
				$location = $this->absolutize_redirect( $current, $location );
				++$hops;
				$current = $location;
				continue;
			}

			if ( $code < 200 || $code >= 300 ) {
				return $this->err(
					'seoauto_media_fetch_failed',
					sprintf(
						/* translators: %d: HTTP status */
						__( 'Tải ảnh thất bại (HTTP %d).', 'maz-seo' ),
						$code
					),
					502
				);
			}

			$body = wp_remote_retrieve_body( $response );
			if ( ! is_string( $body ) || $body === '' ) {
				return $this->err( 'seoauto_media_empty', __( 'Nội dung ảnh trống.', 'maz-seo' ), 400 );
			}
			if ( strlen( $body ) > $max_bytes ) {
				return $this->err( 'seoauto_media_too_large', __( 'Ảnh vượt giới hạn dung lượng.', 'maz-seo' ), 413 );
			}

			$tmp = wp_tempnam( 'seoauto-media-' );
			if ( ! is_string( $tmp ) || $tmp === '' ) {
				return $this->err( 'seoauto_media_temp', __( 'Không tạo được file tạm.', 'maz-seo' ), 500 );
			}
			// wp_tempnam creates an empty file; overwrite with body.
			$written = file_put_contents( $tmp, $body );
			if ( false === $written ) {
				@unlink( $tmp ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
				return $this->err( 'seoauto_media_temp', __( 'Không ghi được file tạm.', 'maz-seo' ), 500 );
			}

			return $tmp;
		}

		return $this->err( 'seoauto_media_redirect', __( 'Quá nhiều redirect khi tải ảnh.', 'maz-seo' ), 400 );
	}

	public function is_blocked_hostname( string $host ): bool {
		$host = strtolower( trim( $host, '[]' ) );
		$blocked = array(
			'localhost',
			'metadata.google.internal',
			'metadata.google',
			'kubernetes.default',
			'kubernetes.default.svc',
		);
		if ( in_array( $host, $blocked, true ) ) {
			return true;
		}
		if ( str_ends_with( $host, '.localhost' ) || str_ends_with( $host, '.local' ) || str_ends_with( $host, '.internal' ) ) {
			return true;
		}
		return false;
	}

	public function is_blocked_ip( string $ip ): bool {
		$ip = strtolower( trim( $ip ) );
		if ( $ip === '' ) {
			return true;
		}

		// IPv4 mapped IPv6.
		if ( str_starts_with( $ip, '::ffff:' ) ) {
			$ip = substr( $ip, 7 );
		}

		if ( filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 ) ) {
			$long = ip2long( $ip );
			if ( false === $long ) {
				return true;
			}
			$long = sprintf( '%u', $long );

			$ranges = array(
				array( '0.0.0.0', '0.255.255.255' ),           // "this" network
				array( '10.0.0.0', '10.255.255.255' ),         // private
				array( '100.64.0.0', '100.127.255.255' ),      // CGNAT
				array( '127.0.0.0', '127.255.255.255' ),       // loopback
				array( '169.254.0.0', '169.254.255.255' ),     // link-local + cloud metadata
				array( '172.16.0.0', '172.31.255.255' ),       // private
				array( '192.0.0.0', '192.0.0.255' ),           // IETF protocol
				array( '192.168.0.0', '192.168.255.255' ),     // private
				array( '198.18.0.0', '198.19.255.255' ),       // benchmark
				array( '224.0.0.0', '255.255.255.255' ),       // multicast / reserved
			);

			$ip_long = (int) sprintf( '%u', ip2long( $ip ) );
			foreach ( $ranges as $range ) {
				$start = (int) sprintf( '%u', ip2long( $range[0] ) );
				$end   = (int) sprintf( '%u', ip2long( $range[1] ) );
				if ( $ip_long >= $start && $ip_long <= $end ) {
					return true;
				}
			}
			return false;
		}

		if ( filter_var( $ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6 ) ) {
			// ::1 loopback
			if ( $ip === '::1' ) {
				return true;
			}
			// Unique local fc00::/7, link-local fe80::/10, multicast ff00::/8
			$bin = @inet_pton( $ip ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
			if ( false === $bin || strlen( $bin ) !== 16 ) {
				return true;
			}
			$first = ord( $bin[0] );
			$second = ord( $bin[1] );
			if ( ( $first & 0xfe ) === 0xfc ) { // fc00::/7
				return true;
			}
			if ( $first === 0xfe && ( $second & 0xc0 ) === 0x80 ) { // fe80::/10
				return true;
			}
			if ( $first === 0xff ) { // multicast
				return true;
			}
			// Unspecified ::
			if ( $bin === str_repeat( "\0", 16 ) ) {
				return true;
			}
			return false;
		}

		return true;
	}

	/**
	 * @return list<string>
	 */
	private function resolve_ips( string $host ): array {
		if ( filter_var( $host, FILTER_VALIDATE_IP ) ) {
			return array( $host );
		}

		$ips = array();
		$a   = @gethostbynamel( $host ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
		if ( is_array( $a ) ) {
			foreach ( $a as $ip ) {
				$ips[] = (string) $ip;
			}
		}

		if ( function_exists( 'dns_get_record' ) ) {
			$aaaa = @dns_get_record( $host, DNS_AAAA ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
			if ( is_array( $aaaa ) ) {
				foreach ( $aaaa as $row ) {
					if ( ! empty( $row['ipv6'] ) ) {
						$ips[] = (string) $row['ipv6'];
					}
				}
			}
		}

		return array_values( array_unique( $ips ) );
	}

	private function absolutize_redirect( string $from, string $location ): string {
		$location = trim( $location );
		if ( preg_match( '#^https?://#i', $location ) ) {
			return esc_url_raw( $location );
		}
		$base = wp_parse_url( $from );
		if ( ! is_array( $base ) || empty( $base['scheme'] ) || empty( $base['host'] ) ) {
			return esc_url_raw( $location );
		}
		if ( str_starts_with( $location, '//' ) ) {
			return esc_url_raw( $base['scheme'] . ':' . $location );
		}
		$origin = $base['scheme'] . '://' . $base['host'];
		if ( ! empty( $base['port'] ) ) {
			$origin .= ':' . $base['port'];
		}
		if ( str_starts_with( $location, '/' ) ) {
			return esc_url_raw( $origin . $location );
		}
		$path = (string) ( $base['path'] ?? '/' );
		$dir  = rtrim( str_replace( '\\', '/', dirname( $path ) ), '/' );
		return esc_url_raw( $origin . $dir . '/' . $location );
	}

	/** Shared bounded public HTTP transport for audit links; revalidates every redirect. */
	public function request_public( string $url, string $method = 'GET', int $max_bytes = 65536, bool $https_only = false ): array|WP_Error {
		if ( ! in_array( $method, array( 'GET', 'HEAD' ), true ) ) {
			return $this->err( 'seoauto_http_method', 'Unsupported method.', 400 );
		}
		for ( $hop = 0; $hop <= self::MAX_REDIRECTS; ++$hop ) {
			$target = $this->validated_target( $url, $https_only );
			if ( $target instanceof WP_Error ) { return $target; }
			$response = $this->remote_get_pinned( $url, $target['host'], $target['ips'][0], array(
				'method' => $method, 'limit_response_size' => max( 1, min( $max_bytes, 16777216 ) ),
				'timeout' => self::TIMEOUT,
			) );
			if ( $response instanceof WP_Error ) { return $response; }
			$code = (int) $response['response']['code'];
			if ( $code < 300 || $code >= 400 ) {
				$response['headers']['x-final-location'] = $url;
				return $response;
			}
			$location = (string) ( $response['headers']['location'] ?? '' );
			if ( $location === '' ) { return $this->err( 'seoauto_redirect', 'Missing redirect location.', 502 ); }
			$url = $this->absolutize_redirect( $url, $location );
		}
		return $this->err( 'seoauto_redirect', 'Redirect limit exceeded.', 502 );
	}

	private function remote_get_pinned( string $url, string $host, string $pin_ip, array $args ): array|WP_Error {
		if ( ! function_exists( 'curl_init' ) || $host === '' || $pin_ip === '' || $this->is_blocked_ip( $pin_ip ) ) {
			return $this->err( 'seoauto_safe_transport_unavailable', __( 'Cần PHP cURL để kết nối an toàn.', 'maz-seo' ), 503 );
		}
		$parts = wp_parse_url( $url );
		$port = (int) ( $parts['port'] ?? ( $parts['scheme'] === 'https' ? 443 : 80 ) );
		$address = str_contains( $pin_ip, ':' ) ? '[' . $pin_ip . ']' : $pin_ip;
		$body = ''; $headers = array(); $header_bytes = 0; $too_large = false;
		$limit = max( 1, (int) ( $args['limit_response_size'] ?? 65536 ) );
		$handle = curl_init( $url );
		if ( false === $handle ) { return $this->err( 'seoauto_transport', 'Cannot initialize cURL.', 503 ); }
		try {
			curl_setopt_array( $handle, array(
				CURLOPT_RESOLVE => array( $host . ':' . $port . ':' . $address ),
				CURLOPT_PROXY => '', CURLOPT_FOLLOWLOCATION => false,
				CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
				CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
				CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => min( 30, (int) ( $args['timeout'] ?? 15 ) ),
				CURLOPT_NOBODY => ( $args['method'] ?? 'GET' ) === 'HEAD',
				CURLOPT_USERAGENT => 'MAZ-SEO/' . SEOAUTO_HELPER_VERSION,
				CURLOPT_HEADERFUNCTION => static function ( $curl, string $line ) use ( &$headers, &$header_bytes ): int {
					$header_bytes += strlen( $line );
					if ( $header_bytes > 65536 ) { return 0; }
					if ( str_starts_with( $line, 'HTTP/' ) ) { $headers = array(); }
					if ( str_contains( $line, ':' ) ) {
						list( $key, $value ) = explode( ':', $line, 2 );
						$headers[ strtolower( trim( $key ) ) ] = trim( $value );
					}
					return strlen( $line );
				},
				CURLOPT_WRITEFUNCTION => static function ( $curl, string $chunk ) use ( &$body, &$too_large, $limit ): int {
					if ( strlen( $body ) + strlen( $chunk ) > $limit ) { $too_large = true; return 0; }
					$body .= $chunk; return strlen( $chunk );
				},
			) );
			$ca = defined( 'ABSPATH' ) && defined( 'WPINC' ) ? ABSPATH . WPINC . '/certificates/ca-bundle.crt' : '';
			if ( $ca !== '' && is_readable( $ca ) ) { curl_setopt( $handle, CURLOPT_CAINFO, $ca ); }
			if ( curl_exec( $handle ) === false ) {
				return $this->err( $too_large ? 'seoauto_response_too_large' : 'seoauto_transport',
					$too_large ? 'Response exceeds limit.' : 'Public HTTP request failed.', $too_large ? 413 : 502 );
			}
			return array( 'headers' => $headers, 'body' => $body, 'response' => array( 'code' => (int) curl_getinfo( $handle, CURLINFO_RESPONSE_CODE ) ) );
		} finally { curl_close( $handle ); }
	}

	private function err( string $code, string $message, int $status ): WP_Error {
		return new WP_Error( $code, $message, array( 'status' => $status, 'code' => $code ) );
	}
}
