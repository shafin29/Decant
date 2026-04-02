<?php
require_once __DIR__ . '/auth.php';

$pdo     = getDB();
$page    = max(1, (int)($_GET['page'] ?? 1));
$perPage = 20;
$offset  = ($page - 1) * $perPage;

$totalCount = (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$totalPages = (int)ceil($totalCount / $perPage);

$orders = $pdo->prepare(
    'SELECT id, order_json, total_amount, created_at FROM orders ORDER BY created_at DESC LIMIT :limit OFFSET :offset'
);
$orders->bindValue(':limit',  $perPage, PDO::PARAM_INT);
$orders->bindValue(':offset', $offset,  PDO::PARAM_INT);
$orders->execute();
$orders = $orders->fetchAll();

include __DIR__ . '/../includes/admin_header.php';
?>
<div class="page-header">
    <h1 class="page-title">Orders <span style="color:#888;font-weight:400;font-size:16px">(<?= $totalCount ?>)</span></h1>
</div>

<?php if (!$orders): ?>
    <div class="alert alert-info">No orders logged yet. Orders are recorded when customers click "Order on WhatsApp" and the message is generated.</div>
<?php else: ?>
<div class="data-table-wrapper">
    <table class="data-table">
        <thead>
            <tr>
                <th>#</th>
                <th>Items</th>
                <th>Total</th>
                <th>Date & Time</th>
                <th>Details</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($orders as $o):
                $items = json_decode($o['order_json'], true) ?: [];
            ?>
            <tr>
                <td style="color:#666"><?= $o['id'] ?></td>
                <td>
                    <?php foreach ($items as $item): ?>
                        <div style="font-size:12px;line-height:1.8">
                            <?= htmlspecialchars($item['brandName'] ?? '') ?>
                            <?= htmlspecialchars($item['perfumeName'] ?? '') ?>
                            &mdash; <?= htmlspecialchars($item['size'] ?? '') ?>
                            &times; <?= (int)($item['qty'] ?? 0) ?>
                            = <span style="color:#c9a84c">&#8377;<?= number_format(($item['price'] ?? 0) * ($item['qty'] ?? 0)) ?></span>
                        </div>
                    <?php endforeach; ?>
                </td>
                <td class="order-total" style="white-space:nowrap">&#8377;<?= number_format($o['total_amount']) ?></td>
                <td style="font-size:12px;color:#888;white-space:nowrap">
                    <?= date('d M Y', strtotime($o['created_at'])) ?><br>
                    <?= date('H:i:s', strtotime($o['created_at'])) ?>
                </td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="toggleJson(<?= $o['id'] ?>)">JSON</button>
                    <div id="json_<?= $o['id'] ?>" style="display:none;margin-top:8px">
                        <pre style="font-size:11px;background:#111;padding:8px;border-radius:4px;max-width:400px;overflow-x:auto;color:#888"><?= htmlspecialchars(json_encode(json_decode($o['order_json']), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)) ?></pre>
                    </div>
                </td>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
</div>

<?php if ($totalPages > 1): ?>
<div class="pagination">
    <?php if ($page > 1): ?>
        <a href="?page=<?= $page-1 ?>" class="page-link">&#8592; Prev</a>
    <?php endif; ?>
    <?php for ($i = max(1,$page-2); $i <= min($totalPages,$page+2); $i++): ?>
        <a href="?page=<?= $i ?>" class="page-link <?= $i==$page ? 'current' : '' ?>"><?= $i ?></a>
    <?php endfor; ?>
    <?php if ($page < $totalPages): ?>
        <a href="?page=<?= $page+1 ?>" class="page-link">Next &#8594;</a>
    <?php endif; ?>
</div>
<?php endif; ?>

<script>
function toggleJson(id) {
    var el = document.getElementById('json_' + id);
    el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
</script>
<?php endif; ?>

<?php include __DIR__ . '/../includes/admin_footer.php'; ?>
