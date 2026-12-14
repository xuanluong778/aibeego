<?php
/** Fixed-window counter shared atomically by all PHP workers. */
declare(strict_types=1);
namespace SEOAuto\SEOHelper\Auth;
final class Rate_Limiter {
    public function __construct( private int $limit = 60, private int $window = 60 ) {
        $this->limit = max( 1, $limit ); $this->window = max( 10, $window );
    }
    public function attempt( string $bucket_key ): bool|\WP_Error {
        global $wpdb;
        if ( ! isset( $wpdb ) ) { return new \WP_Error( 'seoauto_rate_unavailable', 'Rate store unavailable.', array( 'status' => 503 ) ); }
        $window = (int) floor( time() / $this->window );
        $prefix = SEOAUTO_HELPER_PREFIX . 'rl_';
        $key = $prefix . hash( 'sha256', $bucket_key ) . '_' . $window;
        $saved = $wpdb->query( $wpdb->prepare(
            "INSERT INTO {$wpdb->options} (option_name,option_value,autoload) VALUES (%s,'1','no') ON DUPLICATE KEY UPDATE option_value=CAST(option_value AS UNSIGNED)+1", $key
        ) );
        $count = false === $saved ? null : $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name=%s", $key ) );
        $wpdb->query( $wpdb->prepare(
            "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s AND CAST(SUBSTRING_INDEX(option_name,'_',-1) AS UNSIGNED) < %d LIMIT 200",
            $wpdb->esc_like( $prefix ) . '%', $window - 2
        ) );
        if ( null === $count ) { return new \WP_Error( 'seoauto_rate_unavailable', 'Rate store unavailable.', array( 'status' => 503 ) ); }
        if ( (int) $count > $this->limit ) { return new \WP_Error( 'seoauto_rate_limited', 'Quá nhiều yêu cầu. Vui lòng thử lại sau.', array( 'status' => 429 ) ); }
        return true;
    }
}
