<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin — <?= htmlspecialchars(APP_NAME) ?></title>
    <link rel="stylesheet" href="/assets/css/admin.css">
</head>
<body class="admin-body">
<nav class="admin-nav">
    <div class="admin-nav-inner">
        <a href="/admin/" class="admin-brand"><?= htmlspecialchars(APP_NAME) ?> Admin</a>
        <div class="admin-nav-links">
            <a href="/admin/" class="<?= basename($_SERVER['PHP_SELF']) === 'index.php' ? 'active' : '' ?>">Dashboard</a>
            <a href="/admin/perfumes.php" class="<?= basename($_SERVER['PHP_SELF']) === 'perfumes.php' ? 'active' : '' ?>">Perfumes</a>
            <a href="/admin/orders.php" class="<?= basename($_SERVER['PHP_SELF']) === 'orders.php' ? 'active' : '' ?>">Orders</a>
            <a href="/admin/export_csv.php" class="btn-export">Export CSV</a>
            <a href="/admin/logout.php" class="btn-logout">Logout</a>
        </div>
    </div>
</nav>
<main class="admin-main">
