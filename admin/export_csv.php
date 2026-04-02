<?php
require_once __DIR__ . '/auth.php';

$pdo   = getDB();
$sizes = ['3ml','5ml','8ml','10ml','20ml','30ml'];

// Fetch all perfumes
$perfumes = $pdo->query(
    'SELECT id, brand_name, perfume_name FROM perfumes ORDER BY brand_name, perfume_name'
)->fetchAll();

if (!$perfumes) {
    header('Location: /admin/perfumes.php');
    exit;
}

$ids = array_column($perfumes, 'id');
$ph  = implode(',', array_fill(0, count($ids), '?'));
$sizeStmt = $pdo->prepare(
    "SELECT perfume_id, size, price, is_available FROM perfume_sizes WHERE perfume_id IN ($ph)"
);
$sizeStmt->execute($ids);
$sizeMap = [];
foreach ($sizeStmt->fetchAll() as $s) {
    $sizeMap[$s['perfume_id']][$s['size']] = $s;
}

// Output CSV
$filename = 'decant_perfumes_' . date('Y-m-d') . '.csv';
header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Cache-Control: no-cache, no-store');

$out = fopen('php://output', 'w');
// BOM for Excel UTF-8
fwrite($out, "\xEF\xBB\xBF");

// Header
fputcsv($out, array_merge(['Brand', 'Perfume'], $sizes));

foreach ($perfumes as $p) {
    $row = [$p['brand_name'], $p['perfume_name']];
    foreach ($sizes as $sz) {
        $sd = $sizeMap[$p['id']][$sz] ?? null;
        $row[] = ($sd && $sd['is_available']) ? $sd['price'] : '';
    }
    fputcsv($out, $row);
}

fclose($out);
exit;
