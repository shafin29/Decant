<?php
require_once __DIR__ . '/auth.php';

$pdo = getDB();

$totalPerfumes = (int)$pdo->query('SELECT COUNT(*) FROM perfumes')->fetchColumn();
$totalBrands   = (int)$pdo->query('SELECT COUNT(DISTINCT brand_name) FROM perfumes')->fetchColumn();
$totalOrders   = (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$revenueRow    = $pdo->query('SELECT COALESCE(SUM(total_amount),0) FROM orders')->fetchColumn();
$totalRevenue  = (int)$revenueRow;

// Recent orders
$recentOrders = $pdo->query(
    'SELECT id, order_json, total_amount, created_at FROM orders ORDER BY created_at DESC LIMIT 5'
)->fetchAll();

// Recently added perfumes
$recentPerfumes = $pdo->query(
    'SELECT brand_name, perfume_name, created_at FROM perfumes ORDER BY created_at DESC LIMIT 5'
)->fetchAll();

include __DIR__ . '/../includes/admin_header.php';
?>

<div class="page-header">
    <h1 class="page-title">Dashboard</h1>
    <div class="page-actions">
        <a href="/admin/perfumes.php?action=add" class="btn btn-primary">+ Add Perfume</a>
    </div>
</div>

<div class="stats-grid">
    <div class="card">
        <div class="card-title">Total Perfumes</div>
        <div class="card-value"><?= $totalPerfumes ?></div>
    </div>
    <div class="card">
        <div class="card-title">Brands</div>
        <div class="card-value"><?= $totalBrands ?></div>
    </div>
    <div class="card">
        <div class="card-title">Orders Logged</div>
        <div class="card-value"><?= $totalOrders ?></div>
    </div>
    <div class="card">
        <div class="card-title">Revenue (Logged)</div>
        <div class="card-value">&#8377;<?= number_format($totalRevenue) ?></div>
    </div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:8px">
    <!-- Recent Orders -->
    <div class="card">
        <div class="card-title" style="margin-bottom:12px">Recent Orders</div>
        <?php if (!$recentOrders): ?>
            <p style="color:#666;font-size:13px">No orders yet.</p>
        <?php else: ?>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($recentOrders as $o):
                        $items = json_decode($o['order_json'], true) ?: [];
                        $preview = array_map(fn($i) => "{$i['brandName']} {$i['perfumeName']} ({$i['size']})", array_slice($items, 0, 2));
                        $preview = implode(', ', $preview) . (count($items) > 2 ? '...' : '');
                    ?>
                    <tr>
                        <td>#<?= $o['id'] ?></td>
                        <td class="order-items-preview"><?= htmlspecialchars($preview) ?></td>
                        <td class="order-total">&#8377;<?= number_format($o['total_amount']) ?></td>
                        <td style="white-space:nowrap;font-size:12px;color:#888"><?= date('d M, H:i', strtotime($o['created_at'])) ?></td>
                    </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
            <a href="/admin/orders.php" class="btn btn-secondary btn-sm" style="margin-top:12px">View All Orders</a>
        <?php endif; ?>
    </div>

    <!-- Recently Added Perfumes -->
    <div class="card">
        <div class="card-title" style="margin-bottom:12px">Recently Added</div>
        <?php if (!$recentPerfumes): ?>
            <p style="color:#666;font-size:13px">No perfumes yet.</p>
        <?php else: ?>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Brand</th>
                        <th>Perfume</th>
                        <th>Added</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($recentPerfumes as $p): ?>
                    <tr>
                        <td><?= htmlspecialchars($p['brand_name']) ?></td>
                        <td><?= htmlspecialchars($p['perfume_name']) ?></td>
                        <td style="white-space:nowrap;font-size:12px;color:#888"><?= date('d M', strtotime($p['created_at'])) ?></td>
                    </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
            <a href="/admin/perfumes.php" class="btn btn-secondary btn-sm" style="margin-top:12px">Manage Perfumes</a>
        <?php endif; ?>
    </div>
</div>

<?php include __DIR__ . '/../includes/admin_footer.php'; ?>
