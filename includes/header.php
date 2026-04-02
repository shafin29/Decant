<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars(APP_NAME) ?> — <?= htmlspecialchars(APP_TAGLINE) ?></title>
    <meta name="description" content="Order premium perfume samples. Fast delivery. WhatsApp ordering.">
    <link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
<header class="site-header">
    <div class="header-inner">
        <div class="brand">
            <span class="brand-name"><?= htmlspecialchars(APP_NAME) ?></span>
            <span class="brand-tag"><?= htmlspecialchars(APP_TAGLINE) ?></span>
        </div>
        <button class="cart-toggle-btn" id="cartToggleBtn" aria-label="Open cart">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            <span class="cart-count" id="cartCount">0</span>
        </button>
    </div>
</header>
