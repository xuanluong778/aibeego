<?php
// Offline syntax, method availability and valid-message interoperability only.
// Never boots WordPress, calls a plugin REST/AJAX handler, or performs network I/O.
declare(strict_types=1);
$mode = $argv[1] ?? '';
$root = '/package/maz-seo';
if ($mode === 'lint') {
    $count = 0; $errors = [];
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root)) as $file) {
        if (!$file->isFile() || $file->getExtension() !== 'php') continue;
        ++$count;
        $proc = proc_open([PHP_BINARY, '-l', $file->getPathname()], [1=>['pipe','w'],2=>['pipe','w']], $pipes);
        $output = stream_get_contents($pipes[1]) . stream_get_contents($pipes[2]);
        fclose($pipes[1]); fclose($pipes[2]);
        if (proc_close($proc) !== 0) $errors[] = ['file'=>substr($file->getPathname(),strlen('/package/')),'error'=>$output];
    }
    echo json_encode(['phpFiles'=>$count,'syntaxErrors'=>$errors]);
} elseif ($mode === 'methods') {
    require $root . '/includes/Security/Content_Sanitizer.php';
    $bridge = file_get_contents($root . '/includes/Rest/MazSeo_Bridge_Controller.php');
    preg_match_all('/Content_Sanitizer::([A-Za-z_][A-Za-z0-9_]*)\s*\(/', $bridge, $matches);
    $missing = [];
    foreach (array_unique($matches[1]) as $name) {
        if (!method_exists(\SEOAuto\SEOHelper\Security\Content_Sanitizer::class, $name)) $missing[]='Content_Sanitizer::'.$name;
    }
    echo json_encode(['missingMethods'=>$missing]);
} elseif ($mode === 'crypto') {
    function wp_json_encode($value) { return json_encode($value, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); }
    require $root . '/includes/Auth/Hmac_Signer.php';
    require $root . '/includes/Entitlement/Entitlement_Verifier.php';
    $fixture=json_decode(file_get_contents('/package/crypto-fixture.json'),true,512,JSON_THROW_ON_ERROR);
    $actual=\SEOAuto\SEOHelper\Auth\Hmac_Signer::sign($fixture['secret'],$fixture['method'],$fixture['path'],$fixture['timestamp'],$fixture['nonce'],$fixture['requestId'],$fixture['body']);
    echo json_encode(['requestHmacMatches'=>hash_equals($fixture['expectedRequestHmac'],$actual),'entitlementHmacMatches'=>\SEOAuto\SEOHelper\Entitlement\Entitlement_Verifier::verify($fixture['entitlement'],$fixture['secret'])]);
} else { fwrite(STDERR,'Unknown check'); exit(2); }
