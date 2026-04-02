<?php
require_once __DIR__ . '/auth.php';

$pdo    = getDB();
$action = $_GET['action'] ?? 'list';
$msg    = '';
$msgType = 'success';
$sizes  = ['3ml','5ml','8ml','10ml','20ml','30ml'];

/* ===== DELETE ===== */
if ($action === 'delete' && isset($_GET['id'])) {
    $id = (int)$_GET['id'];
    // Verify CSRF-like token
    if (isset($_GET['token']) && hash_equals($_SESSION['csrf'] ?? '', $_GET['token'])) {
        $pdo->prepare('DELETE FROM perfumes WHERE id = ?')->execute([$id]);
        header('Location: /admin/perfumes.php?deleted=1');
        exit;
    }
}

// Generate CSRF token
if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
}
$csrf = $_SESSION['csrf'];

/* ===== ADD / EDIT ===== */
if ($action === 'add' || $action === 'edit') {

    $editId   = ($action === 'edit') ? (int)($_GET['id'] ?? 0) : 0;
    $perfume  = null;
    $sizeData = [];

    if ($editId) {
        $perfume = $pdo->prepare('SELECT * FROM perfumes WHERE id = ?')->execute([$editId]) ? null : null;
        $stmt = $pdo->prepare('SELECT * FROM perfumes WHERE id = ?');
        $stmt->execute([$editId]);
        $perfume = $stmt->fetch();
        if (!$perfume) {
            header('Location: /admin/perfumes.php');
            exit;
        }
        $sStmt = $pdo->prepare('SELECT size, price, is_available FROM perfume_sizes WHERE perfume_id = ?');
        $sStmt->execute([$editId]);
        foreach ($sStmt->fetchAll() as $s) {
            $sizeData[$s['size']] = $s;
        }
    }

    /* Handle form submission */
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $brandName   = trim($_POST['brand_name'] ?? '');
        $perfumeName = trim($_POST['perfume_name'] ?? '');
        $isBest      = isset($_POST['is_best_seller']) ? 1 : 0;
        $isNew       = isset($_POST['is_new']) ? 1 : 0;

        if (!$brandName || !$perfumeName) {
            $msg = 'Brand name and perfume name are required.';
            $msgType = 'error';
        } else {
            if ($editId) {
                $pdo->prepare('UPDATE perfumes SET brand_name=?, perfume_name=?, is_best_seller=?, is_new=? WHERE id=?')
                    ->execute([$brandName, $perfumeName, $isBest, $isNew, $editId]);
                $pid = $editId;
            } else {
                $pdo->prepare('INSERT INTO perfumes (brand_name, perfume_name, is_best_seller, is_new) VALUES (?,?,?,?)')
                    ->execute([$brandName, $perfumeName, $isBest, $isNew]);
                $pid = (int)$pdo->lastInsertId();
            }

            // Upsert sizes
            $upsert = $pdo->prepare(
                'INSERT INTO perfume_sizes (perfume_id, size, price, is_available) VALUES (?,?,?,?)
                 ON DUPLICATE KEY UPDATE price=VALUES(price), is_available=VALUES(is_available)'
            );
            foreach ($sizes as $sz) {
                $price = (int)($_POST["price_$sz"] ?? 0);
                $avail = isset($_POST["avail_$sz"]) ? 1 : 0;
                $upsert->execute([$pid, $sz, $price, $avail]);
            }

            header('Location: /admin/perfumes.php?saved=1');
            exit;
        }
    }

    include __DIR__ . '/../includes/admin_header.php';
    ?>
    <div class="page-header">
        <h1 class="page-title"><?= $editId ? 'Edit Perfume' : 'Add Perfume' ?></h1>
        <a href="/admin/perfumes.php" class="btn btn-secondary">&#8592; Back</a>
    </div>

    <?php if ($msg): ?>
        <div class="alert alert-<?= $msgType ?>"><?= htmlspecialchars($msg) ?></div>
    <?php endif; ?>

    <div class="card" style="max-width:700px">
        <form method="POST">
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label" for="brand_name">Brand Name *</label>
                    <input type="text" id="brand_name" name="brand_name" class="form-input" required
                        value="<?= htmlspecialchars($perfume['brand_name'] ?? '') ?>" maxlength="100">
                </div>
                <div class="form-group">
                    <label class="form-label" for="perfume_name">Perfume Name *</label>
                    <input type="text" id="perfume_name" name="perfume_name" class="form-input" required
                        value="<?= htmlspecialchars($perfume['perfume_name'] ?? '') ?>" maxlength="150">
                </div>
            </div>
            <div class="form-row" style="margin-bottom:20px">
                <label class="form-check">
                    <input type="checkbox" name="is_best_seller" value="1" <?= !empty($perfume['is_best_seller']) ? 'checked' : '' ?>>
                    &#9733; Mark as Best Seller
                </label>
                <label class="form-check">
                    <input type="checkbox" name="is_new" value="1" <?= !empty($perfume['is_new']) ? 'checked' : '' ?>>
                    &#127381; Mark as New Arrival
                </label>
            </div>

            <div class="form-group">
                <label class="form-label">Sizes, Prices & Availability</label>
                <div class="sizes-grid">
                    <?php foreach ($sizes as $sz):
                        $sd = $sizeData[$sz] ?? ['price' => 0, 'is_available' => 1];
                    ?>
                    <div class="size-card">
                        <div class="size-card-header">
                            <span class="size-label"><?= $sz ?></span>
                            <label class="form-check" style="margin:0">
                                <input type="checkbox" name="avail_<?= $sz ?>" value="1" <?= $sd['is_available'] ? 'checked' : '' ?>>
                                Available
                            </label>
                        </div>
                        <input
                            type="number"
                            name="price_<?= $sz ?>"
                            class="size-price-input"
                            placeholder="Price (&#8377;)"
                            min="0"
                            max="99999"
                            value="<?= (int)$sd['price'] ?>"
                        >
                    </div>
                    <?php endforeach; ?>
                </div>
            </div>

            <div style="display:flex;gap:10px;margin-top:8px">
                <button type="submit" class="btn btn-primary"><?= $editId ? '&#10003; Update Perfume' : '+ Add Perfume' ?></button>
                <a href="/admin/perfumes.php" class="btn btn-secondary">Cancel</a>
            </div>
        </form>
    </div>
    <?php
    include __DIR__ . '/../includes/admin_footer.php';
    exit;
}

/* ===== UPLOAD CSV ===== */
if ($action === 'upload') {
    include __DIR__ . '/upload_csv.php';
    exit;
}

/* ===== LIST ===== */
$search  = trim($_GET['search'] ?? '');
$page    = max(1, (int)($_GET['page'] ?? 1));
$perPage = 20;
$offset  = ($page - 1) * $perPage;

$whereClause = '';
$params = [];
if ($search !== '') {
    $whereClause = 'WHERE brand_name LIKE :s OR perfume_name LIKE :s';
    $params[':s'] = "%$search%";
}

$totalCount = (int)$pdo->prepare("SELECT COUNT(*) FROM perfumes $whereClause")->execute($params) ?
    $pdo->prepare("SELECT COUNT(*) FROM perfumes $whereClause")->execute($params) ? 0 : 0 : 0;

// Fix: proper count
$countStmt = $pdo->prepare("SELECT COUNT(*) FROM perfumes $whereClause");
$countStmt->execute($params);
$totalCount = (int)$countStmt->fetchColumn();
$totalPages = (int)ceil($totalCount / $perPage);

$listStmt = $pdo->prepare(
    "SELECT id, brand_name, perfume_name, is_best_seller, is_new, created_at
     FROM perfumes $whereClause
     ORDER BY brand_name, perfume_name
     LIMIT :limit OFFSET :offset"
);
foreach ($params as $k => $v) $listStmt->bindValue($k, $v);
$listStmt->bindValue(':limit',  $perPage, PDO::PARAM_INT);
$listStmt->bindValue(':offset', $offset,  PDO::PARAM_INT);
$listStmt->execute();
$perfumes = $listStmt->fetchAll();

// Get available sizes count per perfume
$ids = array_column($perfumes, 'id');
$sizeCountMap = [];
if ($ids) {
    $ph = implode(',', array_fill(0, count($ids), '?'));
    $scStmt = $pdo->prepare("SELECT perfume_id, COUNT(*) as cnt FROM perfume_sizes WHERE perfume_id IN ($ph) AND is_available=1 GROUP BY perfume_id");
    $scStmt->execute($ids);
    foreach ($scStmt->fetchAll() as $r) {
        $sizeCountMap[$r['perfume_id']] = $r['cnt'];
    }
}

include __DIR__ . '/../includes/admin_header.php';
?>

<div class="page-header">
    <h1 class="page-title">Perfumes <span style="color:#888;font-weight:400;font-size:16px">(<?= $totalCount ?>)</span></h1>
    <div class="page-actions">
        <a href="/admin/perfumes.php?action=upload" class="btn btn-secondary">&#8679; Import CSV</a>
        <a href="/admin/export_csv.php" class="btn btn-secondary">&#8681; Export CSV</a>
        <a href="/admin/perfumes.php?action=add" class="btn btn-primary">+ Add Perfume</a>
    </div>
</div>

<?php if (isset($_GET['saved'])): ?>
    <div class="alert alert-success">Perfume saved successfully!</div>
<?php elseif (isset($_GET['deleted'])): ?>
    <div class="alert alert-success">Perfume deleted.</div>
<?php elseif (isset($_GET['imported'])): ?>
    <div class="alert alert-success">CSV imported: <?= (int)$_GET['imported'] ?> perfumes added/updated.</div>
<?php endif; ?>

<div class="table-controls">
    <form method="GET" action="/admin/perfumes.php" style="flex:1;display:flex;gap:8px">
        <input type="search" name="search" class="table-search" placeholder="Search perfumes..."
               value="<?= htmlspecialchars($search) ?>" autocomplete="off">
        <button type="submit" class="btn btn-secondary btn-sm">Search</button>
        <?php if ($search): ?>
            <a href="/admin/perfumes.php" class="btn btn-secondary btn-sm">Clear</a>
        <?php endif; ?>
    </form>
</div>

<div class="data-table-wrapper">
    <table class="data-table">
        <thead>
            <tr>
                <th>#</th>
                <th>Brand</th>
                <th>Perfume</th>
                <th>Badges</th>
                <th>Sizes Available</th>
                <th>Added</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            <?php if (!$perfumes): ?>
                <tr><td colspan="7" style="text-align:center;padding:30px;color:#666">No perfumes found.</td></tr>
            <?php else: ?>
                <?php foreach ($perfumes as $p): ?>
                <tr>
                    <td style="color:#666"><?= $p['id'] ?></td>
                    <td><?= htmlspecialchars($p['brand_name']) ?></td>
                    <td style="font-weight:600"><?= htmlspecialchars($p['perfume_name']) ?></td>
                    <td>
                        <?php if ($p['is_best_seller']): ?><span class="badge badge-gold">Best Seller</span>&nbsp;<?php endif; ?>
                        <?php if ($p['is_new']): ?><span class="badge badge-new">New</span><?php endif; ?>
                    </td>
                    <td><?= $sizeCountMap[$p['id']] ?? 0 ?> / 6</td>
                    <td style="font-size:12px;color:#666;white-space:nowrap"><?= date('d M Y', strtotime($p['created_at'])) ?></td>
                    <td>
                        <div class="td-actions">
                            <a href="/admin/perfumes.php?action=edit&id=<?= $p['id'] ?>" class="btn btn-secondary btn-sm">Edit</a>
                            <a href="/admin/perfumes.php?action=delete&id=<?= $p['id'] ?>&token=<?= $csrf ?>"
                               class="btn btn-danger btn-sm"
                               onclick="return confirm('Delete <?= htmlspecialchars(addslashes($p['brand_name'] . ' ' . $p['perfume_name'])) ?>?')">Delete</a>
                        </div>
                    </td>
                </tr>
                <?php endforeach; ?>
            <?php endif; ?>
        </tbody>
    </table>
</div>

<?php if ($totalPages > 1): ?>
<div class="pagination">
    <?php if ($page > 1): ?>
        <a href="?page=<?= $page-1 ?>&search=<?= urlencode($search) ?>" class="page-link">&#8592;</a>
    <?php endif; ?>
    <?php for ($i = max(1,$page-2); $i <= min($totalPages,$page+2); $i++): ?>
        <a href="?page=<?= $i ?>&search=<?= urlencode($search) ?>" class="page-link <?= $i==$page ? 'current' : '' ?>"><?= $i ?></a>
    <?php endfor; ?>
    <?php if ($page < $totalPages): ?>
        <a href="?page=<?= $page+1 ?>&search=<?= urlencode($search) ?>" class="page-link">&#8594;</a>
    <?php endif; ?>
</div>
<?php endif; ?>

<?php include __DIR__ . '/../includes/admin_footer.php'; ?>
