<?php
require_once __DIR__ . '/../db.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

// Return brands list
if (isset($_GET['brands'])) {
    $pdo = getDB();
    $stmt = $pdo->query('SELECT DISTINCT brand_name FROM perfumes ORDER BY brand_name ASC');
    echo json_encode(['brands' => $stmt->fetchAll(PDO::FETCH_COLUMN)]);
    exit;
}

$search = trim($_GET['search'] ?? '');
$brand  = trim($_GET['brand']  ?? '');
$filter = trim($_GET['filter'] ?? 'all');

$pdo = getDB();

$where  = [];
$params = [];

if ($search !== '') {
    $where[]  = '(p.brand_name LIKE :search OR p.perfume_name LIKE :search)';
    $params[':search'] = '%' . $search . '%';
}

if ($brand !== '') {
    $where[]      = 'p.brand_name = :brand';
    $params[':brand'] = $brand;
}

if ($filter === 'bestseller') {
    $where[] = 'p.is_best_seller = 1';
} elseif ($filter === 'new') {
    $where[] = 'p.is_new = 1';
}

$sql = 'SELECT p.id, p.brand_name, p.perfume_name, p.is_best_seller, p.is_new
        FROM perfumes p';

if ($where) {
    $sql .= ' WHERE ' . implode(' AND ', $where);
}
$sql .= ' ORDER BY p.brand_name ASC, p.perfume_name ASC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$perfumes = $stmt->fetchAll();

if (!$perfumes) {
    echo json_encode(['perfumes' => []]);
    exit;
}

// Fetch all sizes for these perfumes in one query
$ids = array_column($perfumes, 'id');
$placeholders = implode(',', array_fill(0, count($ids), '?'));
$sizeStmt = $pdo->prepare(
    "SELECT perfume_id, size, price, is_available
     FROM perfume_sizes
     WHERE perfume_id IN ($placeholders)
     ORDER BY FIELD(size,'3ml','5ml','8ml','10ml','20ml','30ml')"
);
$sizeStmt->execute($ids);
$sizesRaw = $sizeStmt->fetchAll();

// Index sizes by perfume_id
$sizeMap = [];
foreach ($sizesRaw as $s) {
    $sizeMap[$s['perfume_id']][$s['size']] = [
        'price'        => (int)$s['price'],
        'is_available' => (bool)$s['is_available'],
    ];
}

// Build response
$result = [];
foreach ($perfumes as $p) {
    $result[] = [
        'id'            => (int)$p['id'],
        'brand_name'    => $p['brand_name'],
        'perfume_name'  => $p['perfume_name'],
        'is_best_seller'=> (bool)$p['is_best_seller'],
        'is_new'        => (bool)$p['is_new'],
        'sizes'         => $sizeMap[$p['id']] ?? [],
    ];
}

echo json_encode(['perfumes' => $result], JSON_UNESCAPED_UNICODE);
