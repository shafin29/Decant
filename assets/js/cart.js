/**
 * Decant Cart — localStorage-based cart with WhatsApp checkout
 */

const CART_KEY = 'decant_cart';
const WHATSAPP_NUMBER = '919978740471';
const DISCOUNT_THRESHOLD = 2000;
const DISCOUNT_PERCENT = 5;

/* ---- Storage ---- */
function cartLoad() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch(e) { return []; }
}

function cartSave(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function cartKey(perfumeId, size) {
    return `${perfumeId}_${size}`;
}

/* ---- Operations ---- */
function cartAdd(perfumeId, perfumeName, brandName, size, price, qty) {
    qty = parseInt(qty, 10);
    if (!qty || qty < 1) return;
    const items = cartLoad();
    const key = cartKey(perfumeId, size);
    const idx = items.findIndex(i => i.key === key);
    if (idx > -1) {
        items[idx].qty += qty;
    } else {
        items.push({ key, perfumeId, perfumeName, brandName, size, price: parseInt(price,10), qty });
    }
    cartSave(items);
    cartRender();
    cartUpdateHeader();
    showToast(`${brandName} ${perfumeName} (${size}) added!`, 'success');
}

function cartRemove(key) {
    let items = cartLoad().filter(i => i.key !== key);
    cartSave(items);
    cartRender();
    cartUpdateHeader();
}

function cartSetQty(key, qty) {
    qty = parseInt(qty, 10);
    let items = cartLoad();
    const idx = items.findIndex(i => i.key === key);
    if (idx === -1) return;
    if (!qty || qty < 1) {
        items.splice(idx, 1);
    } else {
        items[idx].qty = qty;
    }
    cartSave(items);
    cartRender();
    cartUpdateHeader();
}

function cartClear() {
    cartSave([]);
    cartRender();
    cartUpdateHeader();
    // Reset all qty inputs on main table
    document.querySelectorAll('.qty-input').forEach(inp => {
        inp.value = 0;
        inp.classList.remove('has-qty');
    });
}

/* ---- Totals ---- */
function cartSubtotal(items) {
    return items.reduce((s, i) => s + i.price * i.qty, 0);
}

function cartDiscount(subtotal) {
    if (subtotal >= DISCOUNT_THRESHOLD) {
        return Math.round(subtotal * DISCOUNT_PERCENT / 100);
    }
    return 0;
}

function cartTotal(items) {
    const sub = cartSubtotal(items);
    return sub - cartDiscount(sub);
}

function cartItemCount(items) {
    return items.reduce((s, i) => s + i.qty, 0);
}

/* ---- Render ---- */
function cartRender() {
    const items = cartLoad();
    const panel = document.getElementById('cartItems');
    if (!panel) return;

    if (!items.length) {
        panel.innerHTML = `<div class="cart-empty">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:#444;margin:0 auto;display:block"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            <p>Your cart is empty</p>
        </div>`;
        updateCartFooter(0, 0, 0);
        return;
    }

    panel.innerHTML = items.map(item => {
        const sub = item.price * item.qty;
        return `<div class="cart-item" data-key="${esc(item.key)}">
            <div class="cart-item-info">
                <div class="cart-item-name">${esc(item.brandName)} ${esc(item.perfumeName)}</div>
                <div class="cart-item-size">${esc(item.size)}</div>
                <div class="cart-item-price">&#8377;${item.price.toLocaleString('en-IN')} / unit</div>
                <div class="cart-item-qty-control" style="margin-top:6px">
                    <button class="cart-item-qty-btn" onclick="cartItemDecr('${esc(item.key)}')" aria-label="Decrease">&#8722;</button>
                    <span class="cart-item-qty">${item.qty}</span>
                    <button class="cart-item-qty-btn" onclick="cartItemIncr('${esc(item.key)}')" aria-label="Increase">+</button>
                </div>
            </div>
            <div class="cart-item-right">
                <button class="cart-item-remove" onclick="cartRemove('${esc(item.key)}')" aria-label="Remove">&#215;</button>
                <div class="cart-item-subtotal">&#8377;${sub.toLocaleString('en-IN')}</div>
            </div>
        </div>`;
    }).join('');

    const sub = cartSubtotal(items);
    const disc = cartDiscount(sub);
    const total = sub - disc;
    updateCartFooter(sub, disc, total);
}

function updateCartFooter(sub, disc, total) {
    const subEl = document.getElementById('cartSubtotal');
    const discRow = document.getElementById('cartDiscountRow');
    const discEl = document.getElementById('cartDiscount');
    const totalEl = document.getElementById('cartTotal');
    if (subEl) subEl.textContent = '₹' + sub.toLocaleString('en-IN');
    if (disc > 0) {
        if (discRow) discRow.style.display = 'flex';
        if (discEl) discEl.textContent = '-₹' + disc.toLocaleString('en-IN');
    } else {
        if (discRow) discRow.style.display = 'none';
    }
    if (totalEl) totalEl.textContent = '₹' + total.toLocaleString('en-IN');
}

function cartUpdateHeader() {
    const items = cartLoad();
    const count = cartItemCount(items);
    document.querySelectorAll('#cartCount, .cart-fab-count').forEach(el => {
        el.textContent = count;
    });
    const fab = document.getElementById('cartFab');
    if (fab) {
        fab.classList.toggle('hidden', count === 0);
        const fabTotal = fab.querySelector('.cart-fab-total');
        if (fabTotal) fabTotal.textContent = '₹' + cartTotal(items).toLocaleString('en-IN');
    }
}

function cartItemIncr(key) {
    const items = cartLoad();
    const item = items.find(i => i.key === key);
    if (item) cartSetQty(key, item.qty + 1);
}

function cartItemDecr(key) {
    const items = cartLoad();
    const item = items.find(i => i.key === key);
    if (item) cartSetQty(key, item.qty - 1);
}

/* ---- Panel open/close ---- */
function openCart() {
    document.getElementById('cartPanel').classList.add('open');
    document.getElementById('cartOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    document.getElementById('cartPanel').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('open');
    document.body.style.overflow = '';
}

/* ---- WhatsApp message ---- */
function buildWaMessage(items) {
    if (!items.length) return '';
    let msg = 'Hello, I want to order:\n\n';
    items.forEach((item, i) => {
        const sub = item.price * item.qty;
        msg += `${i+1}. ${item.brandName} ${item.perfumeName} - ${item.size} x ${item.qty} = ₹${sub.toLocaleString('en-IN')}\n`;
    });
    const sub = cartSubtotal(items);
    const disc = cartDiscount(sub);
    const total = sub - disc;
    msg += '\n';
    if (disc > 0) {
        msg += `Subtotal: ₹${sub.toLocaleString('en-IN')}\n`;
        msg += `Discount (${DISCOUNT_PERCENT}%): -₹${disc.toLocaleString('en-IN')}\n`;
    }
    msg += `Total: ₹${total.toLocaleString('en-IN')}\n\n`;
    msg += 'Name: \nAddress: ';
    return msg;
}

function openWhatsApp() {
    const items = cartLoad();
    if (!items.length) { showToast('Your cart is empty!', 'error'); return; }
    const msg = buildWaMessage(items);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener');
}

/* ---- Preview modal ---- */
function openPreviewModal() {
    const items = cartLoad();
    if (!items.length) { showToast('Your cart is empty!', 'error'); return; }
    const msg = buildWaMessage(items);
    document.getElementById('orderPreviewText').textContent = msg;
    document.getElementById('previewModal').classList.add('open');
}

function closePreviewModal() {
    document.getElementById('previewModal').classList.remove('open');
}

/* ---- Toast ---- */
let toastTimer;
function showToast(msg, type = '') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = 'toast'; }, 2800);
}

/* ---- Helpers ---- */
function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ---- Sync table qty inputs with cart on load ---- */
function syncTableInputs() {
    const items = cartLoad();
    items.forEach(item => {
        const inp = document.querySelector(`.qty-input[data-perfume-id="${item.perfumeId}"][data-size="${item.size}"]`);
        if (inp) {
            inp.value = item.qty;
            inp.classList.add('has-qty');
        }
    });
}

/* ---- Init ---- */
document.addEventListener('DOMContentLoaded', function() {
    cartRender();
    cartUpdateHeader();
    syncTableInputs();

    const toggle = document.getElementById('cartToggleBtn');
    if (toggle) toggle.addEventListener('click', openCart);

    const fab = document.getElementById('cartFab');
    if (fab) fab.addEventListener('click', openCart);

    const overlay = document.getElementById('cartOverlay');
    if (overlay) overlay.addEventListener('click', closeCart);

    const closeBtn = document.getElementById('cartCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeCart);

    const clearBtn = document.getElementById('clearCartBtn');
    if (clearBtn) clearBtn.addEventListener('click', function() {
        if (confirm('Clear your entire cart?')) cartClear();
    });

    const waBtn = document.getElementById('whatsappOrderBtn');
    if (waBtn) waBtn.addEventListener('click', openWhatsApp);

    const previewBtn = document.getElementById('previewOrderBtn');
    if (previewBtn) previewBtn.addEventListener('click', openPreviewModal);

    const modalClose = document.getElementById('modalCloseBtn');
    if (modalClose) modalClose.addEventListener('click', closePreviewModal);

    const modalOverlay = document.getElementById('previewModal');
    if (modalOverlay) modalOverlay.addEventListener('click', function(e) {
        if (e.target === this) closePreviewModal();
    });

    const modalWa = document.getElementById('modalWhatsappBtn');
    if (modalWa) modalWa.addEventListener('click', function() {
        closePreviewModal();
        openWhatsApp();
    });

    // Keyboard: Escape closes panels
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeCart();
            closePreviewModal();
        }
    });
});
