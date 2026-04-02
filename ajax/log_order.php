<?php
require_once __DIR__ . '/../db.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!$data || empty($data['items']) || !is_array($data['items'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid payload']);
    exit;
}

// Sanitize & validate items
$items = [];
$total = 0;
foreach ($data['items'] as $item) {
    $perfumeId   = (int)($item['perfumeId'] ?? 0);
    $perfumeName = substr(trim($item['perfumeName'] ?? ''), 0, 200);
    $brandName   = substr(trim($item['brandName'] ?? ''), 0, 100);
    $size        = $item['size'] ?? '';
    $price       = (int)($item['price'] ?? 0);
    $qty         = (int)($item['qty'] ?? 0);

    $allowedSizes = ['3ml','5ml','8ml','10ml','20ml','30ml'];
    if (!in_array($size, $allowedSizes, true)) continue;
    if ($qty < 1 || $qty > 99) continue;
    if ($price < 0 || $perfumeId < 1) continue;

    $items[] = compact('perfumeId','perfumeName','brandName','size','price','qty');
    $total += $price * $qty;
}

if (!$items) {
    http_response_code(400);
    echo json_encode(['error' => 'No valid items']);
    exit;
}

$pdo = getDB();
$stmt = $pdo->prepare('INSERT INTO orders (order_json, total_amount) VALUES (:json, :total)');
$stmt->execute([
    ':json'  => json_encode($items, JSON_UNESCAPED_UNICODE),
    ':total' => $total,
]);

echo json_encode(['success' => true, 'order_id' => $pdo->lastInsertId()]);
