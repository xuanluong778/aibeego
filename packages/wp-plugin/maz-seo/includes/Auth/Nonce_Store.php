<?php
/** Atomic one-time nonce claims; live entries are never evicted for capacity. */
declare(strict_types=1);
namespace SEOAuto\SEOHelper\Auth;
final class Nonce_Store {
    private const TTL = 660;
    public function claim( string $nonce ): bool {
        if ( strlen( $nonce ) < 8 || strlen( $nonce ) > 128 ) { return false; }
        global $wpdb;
        if ( ! isset( $wpdb ) ) { return false; }
        $prefix = SEOAUTO_HELPER_PREFIX . 'n_';
        // SQL expiry predicate is checked at deletion time, not from a stale option cache.
        $wpdb->query( $wpdb->prepare(
            "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s AND CAST(option_value AS UNSIGNED) < %d LIMIT 200",
            $wpdb->esc_like( $prefix ) . '%', time()
        ) );
        return add_option( $prefix . hash( 'sha256', $nonce ), time() + self::TTL, '', false );
    }
}
