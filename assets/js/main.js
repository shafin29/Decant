/**
 * Decant Main JS — Search, Filter, Qty controls, AJAX perfume loading
 */

let searchTimeout;
let currentSearch = '';
let currentBrand = '';
let currentFilter = 'all'; // all | bestseller | new

/* ---- AJAX fetch perfumes ---- */
function fetchPerfumes() {
    const params = new URLSearchParams({
        search: currentSearch,
        brand: currentBrand,
        filter: currentFilter
    });

    const loader = document.getElementById('loadingIndicator');
    const stats = document.getElementById('statsText');
    if (loader) loader.classList.add('show');

    fetch('/ajax/get_perfumes.php?' + params.toString())
        .then(r => r.json())
        .then(data => {
            if (loader) loader.classList.remove('show');
            if (data.error) { console.error(data.error); return; }
            renderPerfumeTable(data.perfumes);
            if (stats) stats.textContent = `Showing ${data.perfumes.length} perfume${data.perfumes.length !== 1 ? 's' : ''}`;
            syncTableInputs(); // restore cart qty
        })
        .catch(err => {
            if (loader) loader.classList.remove('show');
            console.error('Failed to load perfumes:', err);
        });
}

/* ---- Render table rows ---- */
function renderPerfumeTable(perfumes) {
    const tbody = document.getElementById('perfumeTableBody');
    if (!tbody) return;

    if (!perfumes.length) {
        tbody.innerHTML = `<tr><td colspan="8" class="no-results">
            <h3>No perfumes found</h3>
            <p>Try a different search or filter</p>
        </td></tr>`;
        return;
    }

    const sizes = ['3ml','5ml','8ml','10ml','20ml','30ml'];

    tbody.innerHTML = perfumes.map(p => {
        const badges = [];
        if (p.is_best_seller == 1) badges.push('<span class="badge badge-best">Best Seller</span>');
        if (p.is_new == 1) badges.push('<span class="badge badge-new">New</span>');

        const sizeCells = sizes.map(size => {
            const sd = p.sizes[size];
            if (!sd || !sd.is_available) {
                return `<td class="size-cell"><span class="na-label">N/A</span></td>`;
            }
            const price = parseInt(sd.price, 10);
            const cartItem = getCartItem(p.id, size);
            const currentQty = cartItem ? cartItem.qty : 0;
            return `<td class="size-cell">
                <div class="size-price has-price">&#8377;${price.toLocaleString('en-IN')}</div>
                <div class="qty-control">
                    <button class="qty-btn" onclick="qtyDecr(this)" data-perfume-id="${p.id}" data-size="${escHtml(size)}" aria-label="Decrease">&#8722;</button>
                    <input
                        type="number"
                        class="qty-input${currentQty > 0 ? ' has-qty' : ''}"
                        value="${currentQty}"
                        min="0"
                        max="99"
                        data-perfume-id="${p.id}"
                        data-size="${escHtml(size)}"
                        data-price="${price}"
                        data-perfume-name="${escHtml(p.perfume_name)}"
                        data-brand-name="${escHtml(p.brand_name)}"
                        onchange="qtyChange(this)"
                        oninput="qtyInput(this)"
                        aria-label="${escHtml(size)} quantity"
                    >
                    <button class="qty-btn" onclick="qtyIncr(this)" data-perfume-id="${p.id}" data-size="${escHtml(size)}" aria-label="Increase">+</button>
                </div>
            </td>`;
        }).join('');

        return `<tr>
            <td class="col-brand">${escHtml(p.brand_name)}</td>
            <td class="col-name">
                <div class="perfume-name-cell">
                    <span class="perfume-name">${escHtml(p.perfume_name)}</span>
                    ${badges.length ? `<div class="perfume-badges">${badges.join('')}</div>` : ''}
                </div>
            </td>
            ${sizeCells}
        </tr>`;
    }).join('');
}

/* ---- Qty control helpers ---- */
function getCartItem(perfumeId, size) {
    try {
        const cart = JSON.parse(localStorage.getItem('decant_cart')) || [];
        return cart.find(i => i.perfumeId == perfumeId && i.size === size) || null;
    } catch(e) { return null; }
}

function qtyIncr(btn) {
    const inp = btn.previousElementSibling;
    inp.value = Math.min(99, parseInt(inp.value || 0, 10) + 1);
    applyQtyChange(inp);
}

function qtyDecr(btn) {
    const inp = btn.nextElementSibling;
    inp.value = Math.max(0, parseInt(inp.value || 0, 10) - 1);
    applyQtyChange(inp);
}

function qtyInput(inp) {
    let v = parseInt(inp.value, 10);
    if (isNaN(v) || v < 0) inp.value = 0;
    if (v > 99) inp.value = 99;
}

function qtyChange(inp) {
    applyQtyChange(inp);
}

function applyQtyChange(inp) {
    const qty = Math.max(0, parseInt(inp.value || 0, 10));
    inp.value = qty;
    inp.classList.toggle('has-qty', qty > 0);

    const perfumeId = inp.dataset.perfumeId;
    const size = inp.dataset.size;
    const price = parseInt(inp.dataset.price, 10);
    const perfumeName = inp.dataset.perfumeName;
    const brandName = inp.dataset.brandName;
    const key = `${perfumeId}_${size}`;

    // Update cart directly
    let items = cartLoad();
    const idx = items.findIndex(i => i.key === key);
    if (qty === 0) {
        if (idx > -1) items.splice(idx, 1);
    } else {
        if (idx > -1) {
            items[idx].qty = qty;
        } else {
            items.push({ key, perfumeId, perfumeName, brandName, size, price, qty });
        }
    }
    cartSave(items);
    cartRender();
    cartUpdateHeader();
}

/* ---- Brand filter dropdown ---- */
function loadBrands() {
    fetch('/ajax/get_perfumes.php?brands=1')
        .then(r => r.json())
        .then(data => {
            const sel = document.getElementById('brandFilter');
            if (!sel || !data.brands) return;
            sel.innerHTML = '<option value="">All Brands</option>' +
                data.brands.map(b => `<option value="${escHtml(b)}">${escHtml(b)}</option>`).join('');
        });
}

/* ---- Event bindings ---- */
document.addEventListener('DOMContentLoaded', function() {
    fetchPerfumes();
    loadBrands();

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            currentSearch = this.value.trim();
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(fetchPerfumes, 300);
        });
    }

    const brandSel = document.getElementById('brandFilter');
    if (brandSel) {
        brandSel.addEventListener('change', function() {
            currentBrand = this.value;
            fetchPerfumes();
        });
    }

    document.querySelectorAll('.badge-filter').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.badge-filter').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.dataset.filter;
            fetchPerfumes();
        });
    });
});

/* ---- Escape HTML ---- */
function escHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
