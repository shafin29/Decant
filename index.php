<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
include __DIR__ . '/includes/header.php';
?>

<!-- Filters Bar -->
<div class="filters-bar">
    <div class="filters-inner">
        <input
            type="search"
            id="searchInput"
            class="search-input"
            placeholder="Search brand or perfume..."
            autocomplete="off"
            spellcheck="false"
            aria-label="Search perfumes"
        >
        <select id="brandFilter" class="brand-filter" aria-label="Filter by brand">
            <option value="">All Brands</option>
        </select>
        <div class="badge-filters">
            <button class="badge-filter active" data-filter="all">All</button>
            <button class="badge-filter" data-filter="bestseller">&#9733; Best Sellers</button>
            <button class="badge-filter" data-filter="new">New Arrivals</button>
        </div>
    </div>
</div>

<!-- Stats -->
<div class="stats-bar">
    <span class="stats-text" id="statsText">Loading...</span>
    <span class="loading-indicator" id="loadingIndicator">Loading...</span>
</div>

<!-- Perfume Table -->
<div class="table-wrapper">
    <table class="perfume-table" role="table" aria-label="Perfume catalog">
        <thead>
            <tr>
                <th>Brand</th>
                <th>Perfume</th>
                <th>3ml</th>
                <th>5ml</th>
                <th>8ml</th>
                <th>10ml</th>
                <th>20ml</th>
                <th>30ml</th>
            </tr>
        </thead>
        <tbody id="perfumeTableBody">
            <tr>
                <td colspan="8" style="text-align:center;padding:40px;color:#888;">
                    Loading perfumes...
                </td>
            </tr>
        </tbody>
    </table>
</div>

<!-- Cart FAB -->
<button class="cart-fab hidden" id="cartFab" aria-label="View cart">
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
    Cart
    <span class="cart-fab-count">0</span>
    &mdash; <span class="cart-fab-total">&#8377;0</span>
</button>

<!-- Cart Panel -->
<div class="cart-overlay" id="cartOverlay" aria-hidden="true"></div>
<aside class="cart-panel" id="cartPanel" role="dialog" aria-label="Shopping cart" aria-modal="true">
    <div class="cart-header">
        <h2>Your Cart</h2>
        <button class="cart-close" id="cartCloseBtn" aria-label="Close cart">&#215;</button>
    </div>
    <div class="cart-items" id="cartItems">
        <!-- Rendered by cart.js -->
    </div>
    <div class="cart-footer">
        <div class="cart-totals">
            <div class="cart-subtotal-row">
                <span>Subtotal</span>
                <span id="cartSubtotal">&#8377;0</span>
            </div>
            <div class="cart-discount-row" id="cartDiscountRow" style="display:none">
                <span>Discount (<?= DISCOUNT_PERCENT ?>% off above &#8377;<?= number_format(DISCOUNT_THRESHOLD) ?>)</span>
                <span id="cartDiscount"></span>
            </div>
            <div class="cart-total-row">
                <span>Total</span>
                <span id="cartTotal">&#8377;0</span>
            </div>
        </div>
        <div class="cart-actions">
            <button class="btn-preview" id="previewOrderBtn">
                &#128196; Preview Order Message
            </button>
            <button class="btn-whatsapp" id="whatsappOrderBtn">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                Order on WhatsApp
            </button>
            <button class="btn-clear-cart" id="clearCartBtn">Clear Cart</button>
        </div>
    </div>
</aside>

<!-- Order Preview Modal -->
<div class="modal-overlay" id="previewModal" role="dialog" aria-modal="true" aria-label="Order preview">
    <div class="modal">
        <div class="modal-header">
            <h3>Order Preview</h3>
            <button class="modal-close" id="modalCloseBtn" aria-label="Close preview">&#215;</button>
        </div>
        <div class="modal-body">
            <p style="font-size:12px;color:#888;margin-bottom:12px;">This is the message that will be sent via WhatsApp:</p>
            <div class="order-preview-text" id="orderPreviewText"></div>
        </div>
        <div class="modal-footer">
            <button class="btn-whatsapp" id="modalWhatsappBtn">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                Send on WhatsApp
            </button>
        </div>
    </div>
</div>

<!-- Toast -->
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<?php include __DIR__ . '/includes/footer.php'; ?>
