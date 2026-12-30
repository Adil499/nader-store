import {
  STORAGE_KEYS,
  loadCatalog,
  fetchRemoteCatalog,
  resolveImageUrl,
  hasVisiblePrice,
  formatMoney,
  formatArabicDate,
  generateOrderCode,
  escapeHtml,
  getSavedOrders,
  saveOrders
} from './store-core.js';

const state = {
  catalog: null,
  source: 'remote',
  loadedVersion: null,
  pendingRemoteCatalog: null,
  selectedByProduct: {}, // { [productId]: { dimension, option, qty, activeImgIdx } }
  activeTableProductId: null,
  cart: [],
  lightbox: {
    images: [],
    index: 0,
    title: '',
    touchStartX: 0
  }
};

// ===== DOM Shortcuts =====
const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('visible');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('visible'), 2800);
}

// ===== Cart Persistence =====
function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CART);
    state.cart = raw ? JSON.parse(raw) : [];
  } catch {
    state.cart = [];
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(state.cart));
  updateCartBadge();
}

function updateCartBadge() {
  const totalItems = state.cart.reduce((sum, i) => sum + Number(i.qty || 0), 0);
  $('cartBadge').textContent = totalItems;
  const mobileBadge = $('mobileCartBadge');
  if (mobileBadge) {
    mobileBadge.textContent = totalItems;
    mobileBadge.style.display = totalItems > 0 ? 'inline-flex' : 'none';
  }
}

// ===== Fullscreen Image Lightbox =====
function renderLightbox() {
  const { images, index, title } = state.lightbox;
  if (!images.length) return;
  const safeIdx = ((index % images.length) + images.length) % images.length;
  state.lightbox.index = safeIdx;

  const imgEl = $('lightboxImg');
  imgEl.src = resolveImageUrl(images[safeIdx]);
  imgEl.alt = title || 'صورة المنتج';
  $('lightboxCaption').textContent = title || '';
  $('lightboxCounter').textContent = `${safeIdx + 1} / ${images.length}`;

  const showNav = images.length > 1;
  $('btnLightboxPrev').style.display = showNav ? 'flex' : 'none';
  $('btnLightboxNext').style.display = showNav ? 'flex' : 'none';

  const thumbsEl = $('lightboxThumbs');
  if (showNav) {
    thumbsEl.style.display = 'flex';
    thumbsEl.innerHTML = images.map((src, i) => `
      <button type="button" class="lightbox-thumb ${i === safeIdx ? 'active' : ''}" data-lb-idx="${i}">
        <img src="${escapeHtml(resolveImageUrl(src))}" alt="${escapeHtml(title)} ${i + 1}" />
      </button>
    `).join('');
  } else {
    thumbsEl.style.display = 'none';
    thumbsEl.innerHTML = '';
  }
}

function openLightbox(images, startIndex = 0, title = '') {
  if (!images || !images.length) return;
  state.lightbox.images = images;
  state.lightbox.index = startIndex;
  state.lightbox.title = title;
  renderLightbox();
  $('imageLightbox').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  $('imageLightbox').classList.remove('open');
  document.body.style.overflow = '';
}

function stepLightbox(delta) {
  if (state.lightbox.images.length <= 1) return;
  state.lightbox.index += delta;
  renderLightbox();
}

// ===== Hydrate Store Identity & Meta =====
function renderStoreMeta() {
  const { store, branches, products, updatedAt, version } = state.catalog;
  document.title = `${store.name} | ${store.tagline}`;
  $('announcementText').textContent = store.announcementText || store.tagline;
  $('brandName').textContent = store.name;
  $('brandEnglish').textContent = store.englishName || 'INSULATION & BUILDING';
  $('footerBrandName').textContent = store.name;
  $('footerRightsName').textContent = store.name;
  $('footerTagline').textContent = store.tagline;
  $('footerYear').textContent = new Date().getFullYear();

  $('heroBadge').textContent = store.heroBadge || '';
  $('heroTitle').textContent = store.heroTitle || store.name;
  $('heroSubtitle').textContent = store.heroSubtitle || '';

  const phone = store.phoneDisplay || '0933969957';
  const wa = store.whatsapp || '963933969957';
  $('topPhoneLink').href = `tel:${phone}`;
  $('topPhoneLink').textContent = `📞 ${phone}`;
  $('floatingWa').href = `https://wa.me/${wa}?text=${encodeURIComponent(`مرحباً، أتواصل معكم من متجر ${store.name}`)}`;

  const activeProducts = products.filter((p) => p.active !== false);
  const totalVariants = activeProducts.reduce((sum, p) => sum + (p.variants?.length || 0), 0);
  $('metricVariantsCount').textContent = `${totalVariants}+`;
  $('metricBranchesCount').textContent = branches.length === 2 ? 'مركزان' : `${branches.length} مراكز`;

  // Hero images from first two products if available
  if (activeProducts[0]?.images?.[0]) {
    $('heroMainImg').src = resolveImageUrl(activeProducts[0].images[0]);
  }
  if (activeProducts[1]?.images?.[0]) {
    $('heroSubImg').src = resolveImageUrl(activeProducts[1].images[0]);
  }

  $('catalogVersionInfo').textContent = `آخر تحديث للكتالوج: ${formatArabicDate(updatedAt)} (الإصدار ${version || '1'})`;

  const dlMeta = $('catalogDownloadMeta');
  if (dlMeta) {
    const pricedCount = activeProducts.flatMap((p) => p.variants || []).filter((v) => hasVisiblePrice(v, store)).length;
    const priceNote = pricedCount > 0 ? `شاملاً ${pricedCount} سعراً محدثاً` : 'بنظام طلب عرض سعر';
    dlMeta.textContent = `يتضمن ${activeProducts.length} منتجات رئيسية و ${totalVariants} مقاساً وكثافة (${priceNote}) — آخر تحديث: ${formatArabicDate(updatedAt)}.`;
  }
  const pdfBtn = $('btnOpenPdfCatalog');
  if (pdfBtn && state.source === 'preview') {
    pdfBtn.href = 'catalog.html?preview=local&download=mobile';
  }
  const a4Btn = $('btnOpenA4Catalog');
  if (a4Btn && state.source === 'preview') {
    a4Btn.href = 'catalog.html?preview=local&download=a4';
  }
  const viewCatBtn = $('btnViewCatalogPage');
  if (viewCatBtn && state.source === 'preview') {
    viewCatBtn.href = 'catalog.html?preview=local';
  }

  if (state.source === 'preview') {
    $('previewStrip').classList.add('visible');
  }
}

// ===== Helpers for Product Variants =====
function getDimensionsForProduct(product) {
  const seen = new Set();
  const dims = [];
  for (const v of product.variants || []) {
    if (!seen.has(v.dimension)) {
      seen.add(v.dimension);
      dims.push(v.dimension);
    }
  }
  return dims;
}

function getOptionsForDimension(product, dimension) {
  return (product.variants || []).filter((v) => v.dimension === dimension);
}

function ensureProductSelection(product) {
  const dims = getDimensionsForProduct(product);
  if (!dims.length) return null;
  let sel = state.selectedByProduct[product.id];
  if (!sel || !dims.includes(sel.dimension)) {
    const firstDim = dims[0];
    const opts = getOptionsForDimension(product, firstDim);
    sel = {
      dimension: firstDim,
      option: opts[0]?.option || '',
      qty: 10,
      activeImgIdx: 0
    };
    state.selectedByProduct[product.id] = sel;
  } else {
    const opts = getOptionsForDimension(product, sel.dimension);
    if (!opts.some((o) => o.option === sel.option)) {
      sel.option = opts[0]?.option || '';
    }
  }
  return sel;
}

function findVariant(product, dimension, option) {
  return (product.variants || []).find((v) => v.dimension === dimension && v.option === option) || null;
}

// ===== Render Product Configurator Cards =====
function renderProducts() {
  const container = $('productsContainer');
  const activeProducts = (state.catalog.products || []).filter((p) => p.active !== false);

  if (!activeProducts.length) {
    container.innerHTML = `<div class="product-card" style="padding:40px; text-align:center; display:block;">لا توجد منتجات مفعّلة حالياً.</div>`;
    return;
  }

  container.innerHTML = activeProducts.map((product) => {
    const sel = ensureProductSelection(product);
    const dims = getDimensionsForProduct(product);
    const opts = sel ? getOptionsForDimension(product, sel.dimension) : [];
    const variant = sel ? findVariant(product, sel.dimension, sel.option) : null;
    const images = (product.images && product.images.length) ? product.images : ['assets/products/styropor-perforated-1.jpg'];
    const activeImg = resolveImageUrl(images[sel?.activeImgIdx || 0] || images[0]);
    const store = state.catalog.store;
    const priced = hasVisiblePrice(variant, store);
    const areaPerPiece = Number(variant?.areaM2 || 1);
    const qty = Number(sel?.qty || 1);
    const totalArea = (areaPerPiece * qty).toFixed(2);
    const inStock = variant ? variant.inStock !== false : true;

    return `
      <article class="product-card" data-product-id="${escapeHtml(product.id)}">
        <div class="product-media">
          <div class="product-main-photo-wrap clickable-photo" data-action="zoom" data-pid="${escapeHtml(product.id)}" role="button" tabindex="0" aria-label="اضغط لتكبير صورة ${escapeHtml(product.name)}">
            <img src="${escapeHtml(activeImg)}" alt="${escapeHtml(product.name)}" class="product-main-photo" />
            ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
            <span class="photo-zoom-hint">🔍 اضغط للتكبير</span>
          </div>
          ${images.length > 1 ? `
            <div class="product-thumbs">
              ${images.map((img, idx) => `
                <button type="button" class="thumb-btn ${idx === (sel?.activeImgIdx || 0) ? 'active' : ''}" data-action="thumb" data-pid="${escapeHtml(product.id)}" data-idx="${idx}">
                  <img src="${escapeHtml(resolveImageUrl(img))}" alt="${escapeHtml(product.name)} ${idx + 1}" />
                </button>
              `).join('')}
            </div>
          ` : ''}
          ${(product.features && product.features.length) ? `
            <ul class="product-features-list">
              ${product.features.map((f) => `<li><span class="feature-check">✓</span><span>${escapeHtml(f)}</span></li>`).join('')}
            </ul>
          ` : ''}
        </div>

        <div class="product-body">
          <div class="product-header">
            <div>
              <span class="product-category">${escapeHtml(product.category || 'مواد عزل وبناء')}</span>
              <h3 class="product-title">${escapeHtml(product.name)}</h3>
              ${product.subtitle ? `<p class="product-subtitle">${escapeHtml(product.subtitle)}</p>` : ''}
            </div>
          </div>

          <p class="product-description">${escapeHtml(product.description || '')}</p>

          ${dims.length ? `
            <div class="variant-group">
              <div class="variant-label">
                <span>1. ${escapeHtml(product.primaryAttrLabel || 'المقاس (سم)')}</span>
                <span style="color:var(--slate-500); font-size:0.8rem">${dims.length} مقاسات</span>
              </div>
              <div class="pills-grid">
                ${dims.map((dim) => `
                  <button type="button" class="pill-btn ${sel.dimension === dim ? 'active' : ''}" data-action="dim" data-pid="${escapeHtml(product.id)}" data-dim="${escapeHtml(dim)}">
                    ${escapeHtml(dim)}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="variant-group">
              <div class="variant-label">
                <span>2. ${escapeHtml(product.secondaryAttrLabel || 'الكثافة / السماكة')}</span>
                <span style="color:var(--slate-500); font-size:0.8rem">${opts.length} خيارات</span>
              </div>
              <div class="pills-grid">
                ${opts.map((v) => `
                  <button type="button" class="pill-btn rtl-pill ${sel.option === v.option ? 'active' : ''} ${v.inStock === false ? 'out-of-stock' : ''}" data-action="opt" data-pid="${escapeHtml(product.id)}" data-opt="${escapeHtml(v.option)}">
                    ${escapeHtml(v.option)}
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${variant ? `
            <div class="selection-box">
              <div class="selection-top">
                <div class="spec-tags">
                  <span class="spec-tag ${inStock ? 'stock-ok' : 'stock-no'}">${inStock ? '● متوفر للتوريد' : '● غير متوفر مؤقتاً'}</span>
                  <span class="spec-tag">التغطية: ${areaPerPiece} م² / ${escapeHtml(product.unitLabel || 'قطعة')}</span>
                </div>
                <div class="price-display">
                  ${priced
                    ? `<div class="price-value">${escapeHtml(formatMoney(variant.price, store))}</div><div class="price-unit">لكل ${escapeHtml(product.unitLabel || 'قطعة')}</div>`
                    : `<div class="price-quote-pill">💬 ${escapeHtml(store.priceHiddenLabel || 'اطلب عرض سعر')}</div>`
                  }
                </div>
              </div>

              <div class="selection-controls">
                <div class="qty-control">
                  <button type="button" class="qty-btn" data-action="qty-dec" data-pid="${escapeHtml(product.id)}" aria-label="إنقاص">−</button>
                  <input type="number" class="qty-input" min="1" value="${qty}" data-action="qty-input" data-pid="${escapeHtml(product.id)}" aria-label="الكمية" />
                  <button type="button" class="qty-btn" data-action="qty-inc" data-pid="${escapeHtml(product.id)}" aria-label="زيادة">+</button>
                </div>

                <button type="button" class="btn btn-primary btn-add-order" data-action="add-cart" data-pid="${escapeHtml(product.id)}" ${!inStock ? 'disabled style="opacity:0.55; cursor:not-allowed;"' : ''}>
                  + أضف إلى قائمة الطلب
                </button>
              </div>

              <div class="coverage-hint">
                المساحة التقديرية لـ <strong>${qty} ${escapeHtml(product.unitLabel || 'قطعة')}</strong>: حوالي <strong>${totalArea} م²</strong>
                ${priced ? ` • الإجمالي: <strong>${escapeHtml(formatMoney(variant.price * qty, store))}</strong>` : ''}
              </div>
            </div>
          ` : ''}
        </div>
      </article>
    `;
  }).join('');
}

// ===== Render Specs Quick Matrix Table =====
function renderSpecsMatrix() {
  const activeProducts = (state.catalog.products || []).filter((p) => p.active !== false);
  if (!activeProducts.length) return;
  if (!state.activeTableProductId || !activeProducts.some((p) => p.id === state.activeTableProductId)) {
    state.activeTableProductId = activeProducts[0].id;
  }

  $('tableTabs').innerHTML = activeProducts.map((p) => `
    <button type="button" class="tab-btn ${p.id === state.activeTableProductId ? 'active' : ''}" data-table-pid="${escapeHtml(p.id)}">
      ${escapeHtml(p.name)} (${p.variants?.length || 0})
    </button>
  `).join('');

  const product = activeProducts.find((p) => p.id === state.activeTableProductId);
  const store = state.catalog.store;
  $('tableOptionHeader').textContent = product.secondaryAttrLabel || 'الكثافة / السماكة';

  $('specsTableBody').innerHTML = (product.variants || []).map((v) => {
    const priced = hasVisiblePrice(v, store);
    const inStock = v.inStock !== false;
    return `
      <tr>
        <td><span class="ltr-cell">${escapeHtml(v.dimension)}</span></td>
        <td>${escapeHtml(v.option)}</td>
        <td>${Number(v.areaM2 || 1)} م²</td>
        <td><span class="spec-tag ${inStock ? 'stock-ok' : 'stock-no'}">${inStock ? 'متوفر' : 'غير متوفر'}</span></td>
        <td>${priced ? `<strong>${escapeHtml(formatMoney(v.price, store))}</strong>` : `<span style="color:var(--amber-600)">اطلب عرض سعر</span>`}</td>
        <td>
          <button type="button" class="btn-table-add" data-quick-add-pid="${escapeHtml(product.id)}" data-quick-add-vid="${escapeHtml(v.id)}" ${!inStock ? 'disabled style="opacity:0.45"' : ''}>
            + إضافة (10)
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// ===== Smart Area Calculator =====
function initCalculatorOptions() {
  const activeProducts = (state.catalog.products || []).filter((p) => p.active !== false && p.variants?.length);
  const prodSel = $('calcProduct');
  const prevPid = prodSel.value;

  prodSel.innerHTML = activeProducts.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('');
  if (prevPid && activeProducts.some((p) => p.id === prevPid)) {
    prodSel.value = prevPid;
  }
  populateCalcDimensions();
}

function populateCalcDimensions() {
  const pid = $('calcProduct').value;
  const product = (state.catalog.products || []).find((p) => p.id === pid);
  const dimSel = $('calcDimension');
  if (!product) {
    dimSel.innerHTML = '';
    $('calcOption').innerHTML = '';
    return;
  }
  const dims = getDimensionsForProduct(product);
  dimSel.innerHTML = dims.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)} سم</option>`).join('');
  populateCalcSecondary();
}

function populateCalcSecondary() {
  const pid = $('calcProduct').value;
  const dim = $('calcDimension').value;
  const product = (state.catalog.products || []).find((p) => p.id === pid);
  const optSel = $('calcOption');
  if (!product) return;
  const opts = getOptionsForDimension(product, dim);
  optSel.innerHTML = opts.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.option)}</option>`).join('');
  recalculateArea();
}

function recalculateArea() {
  const pid = $('calcProduct').value;
  const vid = $('calcOption').value;
  const area = Math.max(1, Number($('calcArea').value) || 0);
  const wastePct = Number($('calcWaste').value) || 0;
  const product = (state.catalog.products || []).find((p) => p.id === pid);
  const variant = product?.variants?.find((v) => v.id === vid);
  if (!product || !variant) return;

  const pieceArea = Math.max(0.05, Number(variant.areaM2 || 1));
  const targetArea = area * (1 + wastePct / 100);
  const pieces = Math.ceil(targetArea / pieceArea);
  const actualCovered = (pieces * pieceArea).toFixed(1);
  const store = state.catalog.store;
  const priced = hasVisiblePrice(variant, store);

  $('calcPiecesResult').textContent = pieces.toLocaleString('en-US');
  $('calcUnitLabel').textContent = product.unitLabel || 'قطعة';
  $('calcPieceArea').textContent = `${pieceArea} م²`;
  $('calcCoveredArea').textContent = `${actualCovered} م²`;
  $('calcTotalCost').textContent = priced ? formatMoney(pieces * Number(variant.price), store) : 'تواصل لعرض سعر الكمية';

  $('btnAddCalcToCart').dataset.pid = product.id;
  $('btnAddCalcToCart').dataset.vid = variant.id;
  $('btnAddCalcToCart').dataset.qty = pieces;
}

// ===== Render Branches =====
function renderBranches() {
  const branches = state.catalog.branches || [];
  const store = state.catalog.store;
  $('branchesGrid').innerHTML = branches.map((b) => {
    const wa = b.whatsapp || store.whatsapp || '963933969957';
    const phone = b.phone || store.phoneDisplay || '0933969957';
    const waText = encodeURIComponent(`مرحباً، أستفسر عن المنتجات المتوفرة في ${b.name}`);
    return `
      <article class="branch-card">
        <span class="branch-region">📍 ${escapeHtml(b.region || b.name)}</span>
        <h3>${escapeHtml(b.name)}</h3>
        <div class="branch-detail"><span>🏢</span><span>${escapeHtml(b.address)}</span></div>
        <div class="branch-detail"><span>📞</span><span dir="ltr">${escapeHtml(phone)}</span></div>
        ${b.hours ? `<div class="branch-detail"><span>🕒</span><span>${escapeHtml(b.hours)}</span></div>` : ''}
        <div class="branch-actions">
          <a class="btn btn-whatsapp" href="https://wa.me/${escapeHtml(wa)}?text=${waText}" target="_blank" rel="noopener">واتساب الفرع</a>
          <a class="btn btn-dark" href="tel:${escapeHtml(phone)}">اتصال مباشر</a>
        </div>
      </article>
    `;
  }).join('');

  $('custBranch').innerHTML = branches.map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)} — ${escapeHtml(b.region)}</option>`).join('');
}

// ===== Cart Actions & Drawer =====
function addToCart(productId, variantId, qty = 1) {
  const product = (state.catalog.products || []).find((p) => p.id === productId);
  const variant = product?.variants?.find((v) => v.id === variantId);
  if (!product || !variant) return;

  const cleanQty = Math.max(1, Math.round(Number(qty) || 1));
  const existing = state.cart.find((c) => c.productId === productId && c.variantId === variantId);
  if (existing) {
    existing.qty += cleanQty;
  } else {
    state.cart.push({
      productId,
      variantId,
      productName: product.name,
      unitLabel: product.unitLabel || 'قطعة',
      dimension: variant.dimension,
      option: variant.option,
      areaM2: Number(variant.areaM2 || 1),
      qty: cleanQty
    });
  }
  saveCart();
  renderCartDrawer();
  showToast(`تمت إضافة ${cleanQty} ${product.unitLabel || 'قطعة'} (${variant.dimension} - ${variant.option}) إلى قائمة الطلب`);
}

function getLiveVariantPrice(cartItem) {
  const product = (state.catalog.products || []).find((p) => p.id === cartItem.productId);
  const variant = product?.variants?.find((v) => v.id === cartItem.variantId);
  if (!variant) return null;
  return hasVisiblePrice(variant, state.catalog.store) ? Number(variant.price) : null;
}

function renderCartDrawer() {
  const body = $('cartItemsContainer');
  const summaryEl = $('checkoutSummary');
  const form = $('checkoutForm');
  const store = state.catalog.store;

  if (!state.cart.length) {
    body.innerHTML = `
      <div class="cart-empty">
        <div style="font-size:2.4rem; margin-bottom:10px;">📋</div>
        <strong>قائمة الطلب فارغة حالياً</strong>
        <p style="font-size:0.88rem; margin-top:6px;">اختر المقاسات المطلوبة من الكتالوج أو استخدم حاسبة الكميات لإضافتها هنا.</p>
      </div>
    `;
    form.style.display = 'none';
    return;
  }

  form.style.display = 'grid';

  let totalArea = 0;
  let totalPieces = 0;
  let totalPricedAmount = 0;
  let hasQuoteOnlyItems = false;

  body.innerHTML = state.cart.map((item, idx) => {
    const unitPrice = getLiveVariantPrice(item);
    const lineArea = (Number(item.areaM2 || 1) * item.qty).toFixed(1);
    totalArea += Number(item.areaM2 || 1) * item.qty;
    totalPieces += item.qty;
    if (unitPrice !== null) {
      totalPricedAmount += unitPrice * item.qty;
    } else {
      hasQuoteOnlyItems = true;
    }

    return `
      <div class="cart-item">
        <div class="cart-item-top">
          <div>
            <div class="cart-item-title">${escapeHtml(item.productName)}</div>
            <div class="cart-item-meta">المقاس: <span dir="ltr">${escapeHtml(item.dimension)}</span> • ${escapeHtml(item.option)}</div>
            <div class="cart-item-meta">التغطية: ${lineArea} م²</div>
          </div>
          <button type="button" class="btn-remove-item" data-cart-remove="${idx}" aria-label="حذف">✕</button>
        </div>
        <div class="cart-item-bottom">
          <div class="mini-qty">
            <button type="button" data-cart-dec="${idx}">−</button>
            <span>${item.qty}</span>
            <button type="button" data-cart-inc="${idx}">+</button>
          </div>
          <div style="font-weight:800; font-size:0.9rem; color:var(--slate-900)">
            ${unitPrice !== null ? escapeHtml(formatMoney(unitPrice * item.qty, store)) : '<span style="color:var(--amber-600)">عند الطلب</span>'}
          </div>
        </div>
      </div>
    `;
  }).join('');

  summaryEl.innerHTML = `
    <div class="checkout-summary-row"><span>إجمالي القطع:</span><span>${totalPieces} قطعة/لوح</span></div>
    <div class="checkout-summary-row"><span>إجمالي التغطية التقديرية:</span><span>${totalArea.toFixed(1)} م²</span></div>
    <div class="checkout-summary-row" style="color:var(--amber-600); border-top:1px solid var(--slate-100); padding-top:4px; margin-top:2px;">
      <span>الإجمالي:</span>
      <span>${totalPricedAmount > 0 ? `${escapeHtml(formatMoney(totalPricedAmount, store))}${hasQuoteOnlyItems ? ' + أصناف بعرض سعر' : ''}` : 'طلب عرض سعر عبر واتساب'}</span>
    </div>
  `;
}

function buildOrderMessage(orderCode) {
  const store = state.catalog.store;
  const custName = $('custName').value.trim() || 'عميل المتجر';
  const custPhone = $('custPhone').value.trim() || 'غير محدد';
  const branchId = $('custBranch').value;
  const branch = (state.catalog.branches || []).find((b) => b.id === branchId);
  const notes = $('custNotes').value.trim();

  let totalArea = 0;
  let totalPriced = 0;
  let hasUnpriced = false;

  const lines = state.cart.map((item, i) => {
    const unitPrice = getLiveVariantPrice(item);
    const area = (Number(item.areaM2 || 1) * item.qty).toFixed(1);
    totalArea += Number(item.areaM2 || 1) * item.qty;
    let pricePart = 'عرض سعر';
    if (unitPrice !== null) {
      totalPriced += unitPrice * item.qty;
      pricePart = `${formatMoney(unitPrice * item.qty, store)} (${formatMoney(unitPrice, store)}/قطعة)`;
    } else {
      hasUnpriced = true;
    }
    return `${i + 1}. ${item.productName}\n   • المقاس: ${item.dimension} | ${item.option}\n   • الكمية: ${item.qty} ${item.unitLabel} (~${area} م²)\n   • السعر: ${pricePart}`;
  });

  const summaryTotal = totalPriced > 0
    ? `${formatMoney(totalPriced, store)}${hasUnpriced ? ' (بالإضافة لأصناف بعرض سعر)' : ''}`
    : 'بانتظار التسعير';

  return [
    `🏗 *طلب جديد من متجر ${store.name}*`,
    `رقم الطلب: *#${orderCode}*`,
    `━━━━━━━━━━━━━━━`,
    `👤 الاسم: ${custName}`,
    `📞 الهاتف: ${custPhone}`,
    `📍 الفرع المختار: ${branch ? `${branch.name} (${branch.region})` : 'غير محدد'}`,
    notes ? `📝 ملاحظات: ${notes}` : null,
    `━━━━━━━━━━━━━━━`,
    `*تفاصيل الأصناف:*`,
    ...lines,
    `━━━━━━━━━━━━━━━`,
    `📐 إجمالي المساحة التقديرية: ${totalArea.toFixed(1)} م²`,
    `💰 المجموع: ${summaryTotal}`
  ].filter(Boolean).join('\n');
}

function recordLocalOrder(orderCode) {
  const branchId = $('custBranch').value;
  const branch = (state.catalog.branches || []).find((b) => b.id === branchId);
  const store = state.catalog.store;
  let totalPriced = 0;
  const items = state.cart.map((item) => {
    const unitPrice = getLiveVariantPrice(item);
    if (unitPrice !== null) totalPriced += unitPrice * item.qty;
    return { ...item, unitPrice };
  });
  const orders = getSavedOrders();
  orders.unshift({
    id: orderCode,
    createdAt: new Date().toISOString(),
    customerName: $('custName').value.trim() || 'عميل المتجر',
    customerPhone: $('custPhone').value.trim() || '',
    branchName: branch ? branch.name : '',
    notes: $('custNotes').value.trim(),
    status: 'new',
    currency: store.currency || 'USD',
    totalAmount: totalPriced > 0 ? totalPriced : null,
    items
  });
  saveOrders(orders);
}

function openCart() {
  renderCartDrawer();
  $('drawerBackdrop').classList.add('open');
  $('cartDrawer').classList.add('open');
}

function closeCart() {
  $('drawerBackdrop').classList.remove('open');
  $('cartDrawer').classList.remove('open');
}

// ===== Live GitHub Update Watcher =====
function startCatalogUpdateWatcher() {
  if (state.source !== 'remote') return;

  const check = async () => {
    try {
      const latest = await fetchRemoteCatalog();
      if (latest?.version && state.loadedVersion && latest.version !== state.loadedVersion) {
        state.pendingRemoteCatalog = latest;
        $('updateBanner').classList.add('visible');
      }
    } catch {
      // Ignore transient network errors silently
    }
  };

  setInterval(check, 45000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
}

function applyAllRenders() {
  renderStoreMeta();
  renderProducts();
  renderSpecsMatrix();
  initCalculatorOptions();
  renderBranches();
  updateCartBadge();
}

// ===== Event Bindings =====
function bindEvents() {
  // Product Configurator delegation
  $('productsContainer').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const pid = btn.dataset.pid;
    const product = (state.catalog.products || []).find((p) => p.id === pid);
    if (!product) return;
    const sel = ensureProductSelection(product);

    if (action === 'zoom') {
      const images = (product.images && product.images.length) ? product.images : ['assets/products/styropor-perforated-1.jpg'];
      openLightbox(images, sel?.activeImgIdx || 0, product.name);
    } else if (action === 'thumb') {
      sel.activeImgIdx = Number(btn.dataset.idx) || 0;
      renderProducts();
    } else if (action === 'dim') {
      sel.dimension = btn.dataset.dim;
      const opts = getOptionsForDimension(product, sel.dimension);
      if (!opts.some((o) => o.option === sel.option)) {
        sel.option = opts[0]?.option || '';
      }
      renderProducts();
    } else if (action === 'opt') {
      sel.option = btn.dataset.opt;
      renderProducts();
    } else if (action === 'qty-inc') {
      sel.qty = (Number(sel.qty) || 1) + 1;
      renderProducts();
    } else if (action === 'qty-dec') {
      sel.qty = Math.max(1, (Number(sel.qty) || 1) - 1);
      renderProducts();
    } else if (action === 'add-cart') {
      const variant = findVariant(product, sel.dimension, sel.option);
      if (variant && variant.inStock !== false) {
        addToCart(product.id, variant.id, sel.qty);
      }
    }
  });

  $('productsContainer').addEventListener('change', (e) => {
    const input = e.target.closest('[data-action="qty-input"]');
    if (!input) return;
    const pid = input.dataset.pid;
    const sel = state.selectedByProduct[pid];
    if (sel) {
      sel.qty = Math.max(1, Math.round(Number(input.value) || 1));
      renderProducts();
    }
  });

  // Specs Table delegation
  $('tableTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-table-pid]');
    if (!btn) return;
    state.activeTableProductId = btn.dataset.tablePid;
    renderSpecsMatrix();
  });

  $('specsTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-quick-add-vid]');
    if (!btn) return;
    addToCart(btn.dataset.quickAddPid, btn.dataset.quickAddVid, 10);
  });

  // Download Store Catalog as Excel CSV
  const btnCsv = $('btnDownloadCsvCatalog');
  if (btnCsv) {
    btnCsv.addEventListener('click', () => {
      const { store, products, version } = state.catalog;
      const headers = ['المنتج', 'التصنيف', 'المقاس (سم)', 'الكثافة / السماكة', 'التغطية (م²)', 'الحالة', 'السعر'];
      const rows = [];
      for (const p of (products || []).filter((x) => x.active !== false)) {
        for (const v of p.variants || []) {
          const priced = hasVisiblePrice(v, store);
          rows.push([
            p.name,
            p.category || '',
            v.dimension,
            v.option,
            v.areaM2 ?? 1,
            v.inStock !== false ? 'متوفر' : 'غير متوفر',
            priced ? formatMoney(v.price, store) : (store.priceHiddenLabel || 'اطلب عرض سعر')
          ]);
        }
      }
      const csv = '\uFEFF' + [headers, ...rows]
        .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `alnader-catalog-${version || 'latest'}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast('تم تحميل جدول المقاسات والأسعار (Excel / CSV) ✓');
    });
  }

  // Calculator bindings
  $('calcProduct').addEventListener('change', populateCalcDimensions);
  $('calcDimension').addEventListener('change', populateCalcSecondary);
  $('calcOption').addEventListener('change', recalculateArea);
  $('calcArea').addEventListener('input', recalculateArea);
  $('calcWaste').addEventListener('change', recalculateArea);
  $('btnAddCalcToCart').addEventListener('click', (e) => {
    const { pid, vid, qty } = e.currentTarget.dataset;
    if (pid && vid) {
      addToCart(pid, vid, Number(qty) || 1);
      openCart();
    }
  });

  // Cart drawer bindings
  $('btnOpenCart').addEventListener('click', openCart);
  const mobileCartBtn = $('mobileCartTrigger');
  if (mobileCartBtn) mobileCartBtn.addEventListener('click', openCart);
  $('btnCloseCart').addEventListener('click', closeCart);
  $('drawerBackdrop').addEventListener('click', closeCart);

  // Hero showcase images zoom
  document.querySelectorAll('[data-hero-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.heroZoom) || 0;
      const activeProducts = (state.catalog.products || []).filter((p) => p.active !== false);
      const prod = activeProducts[idx] || activeProducts[0];
      if (prod && prod.images?.length) {
        openLightbox(prod.images, 0, prod.name);
      } else {
        const imgEl = btn.querySelector('img');
        if (imgEl?.src) openLightbox([imgEl.src], 0, imgEl.alt || state.catalog.store.name);
      }
    });
  });

  // Lightbox controls & touch swipe
  $('btnCloseLightbox').addEventListener('click', closeLightbox);
  $('btnLightboxPrev').addEventListener('click', () => stepLightbox(-1));
  $('btnLightboxNext').addEventListener('click', () => stepLightbox(1));
  $('lightboxStage').addEventListener('click', (e) => {
    if (e.target === $('lightboxStage')) closeLightbox();
  });
  $('lightboxThumbs').addEventListener('click', (e) => {
    const t = e.target.closest('[data-lb-idx]');
    if (!t) return;
    state.lightbox.index = Number(t.dataset.lbIdx) || 0;
    renderLightbox();
  });
  $('lightboxStage').addEventListener('touchstart', (e) => {
    state.lightbox.touchStartX = e.changedTouches[0]?.clientX || 0;
  }, { passive: true });
  $('lightboxStage').addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.clientX || 0) - state.lightbox.touchStartX;
    if (Math.abs(dx) > 45) {
      stepLightbox(dx > 0 ? -1 : 1);
    }
  }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (!$('imageLightbox').classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') stepLightbox(-1);
    if (e.key === 'ArrowLeft') stepLightbox(1);
  });

  $('cartItemsContainer').addEventListener('click', (e) => {
    const rm = e.target.closest('[data-cart-remove]');
    const inc = e.target.closest('[data-cart-inc]');
    const dec = e.target.closest('[data-cart-dec]');
    if (rm) {
      state.cart.splice(Number(rm.dataset.cartRemove), 1);
      saveCart();
      renderCartDrawer();
    } else if (inc) {
      const idx = Number(inc.dataset.cartInc);
      state.cart[idx].qty += 1;
      saveCart();
      renderCartDrawer();
    } else if (dec) {
      const idx = Number(dec.dataset.cartDec);
      state.cart[idx].qty = Math.max(1, state.cart[idx].qty - 1);
      saveCart();
      renderCartDrawer();
    }
  });

  // Checkout submit -> WhatsApp
  $('checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.cart.length) return;
    const orderCode = generateOrderCode();
    const branchId = $('custBranch').value;
    const branch = (state.catalog.branches || []).find((b) => b.id === branchId);
    const waNumber = branch?.whatsapp || state.catalog.store.whatsapp || '963933969957';
    const msg = buildOrderMessage(orderCode);
    recordLocalOrder(orderCode);
    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener');
    showToast(`تم تجهيز الطلب #${orderCode} وإرساله إلى واتساب`);
  });

  $('btnCopyOrder').addEventListener('click', async () => {
    if (!state.cart.length) return;
    const orderCode = generateOrderCode();
    const msg = buildOrderMessage(orderCode);
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`تم نسخ تفاصيل الطلب #${orderCode} للحافظة`);
    } catch {
      showToast('تعذر النسخ التلقائي، يمكنك استخدام زر واتساب مباشرة');
    }
  });

  // Hidden 2-Stage Admin Entry Gate
  const openSecretGate = () => {
    $('secretGateModal').classList.add('open');
  };
  const closeSecretGate = () => {
    $('secretGateModal').classList.remove('open');
  };

  // Stage 1A: Tap brand logo 5 times within 2.5 seconds
  let logoTapCount = 0;
  let logoTapTimer = null;
  const brandTrigger = $('brandSecretTrigger');
  if (brandTrigger) {
    brandTrigger.addEventListener('click', (e) => {
      logoTapCount += 1;
      clearTimeout(logoTapTimer);
      if (logoTapCount >= 5) {
        e.preventDefault();
        logoTapCount = 0;
        openSecretGate();
        return;
      }
      if (logoTapCount > 1) e.preventDefault();
      logoTapTimer = setTimeout(() => { logoTapCount = 0; }, 2200);
    });
  }

  // Stage 1B: Tap the copyright symbol © in the footer 3 times
  let dotTapCount = 0;
  let dotTapTimer = null;
  const footerDot = $('footerSecretDot');
  if (footerDot) {
    footerDot.addEventListener('click', () => {
      dotTapCount += 1;
      clearTimeout(dotTapTimer);
      if (dotTapCount >= 3) {
        dotTapCount = 0;
        openSecretGate();
        return;
      }
      dotTapTimer = setTimeout(() => { dotTapCount = 0; }, 2000);
    });
  }

  // Stage 2: Decoy modal — "رجوع" closes it, clicking the hidden phrase "لا تضغط" enters admin.html
  $('btnCloseSecretGate').addEventListener('click', closeSecretGate);
  $('secretGateModal').addEventListener('click', (e) => {
    if (e.target === $('secretGateModal')) closeSecretGate();
  });
  $('secretAdminWord').addEventListener('click', () => {
    window.location.href = 'admin.html';
  });

  // Spam-protected developer contact link (assembled at runtime, not plain in HTML)
  const devLink = $('devContactLink');
  if (devLink) {
    const devUser = ['adel', 'homs', '49'].join('');
    const devHost = ['gmail', 'com'].join('.');
    const devAddr = `${devUser}@${devHost}`;
    const subject = encodeURIComponent('استفسار عن تصميم وتطوير متجر إلكتروني');
    devLink.href = `mailto:${devAddr}?subject=${subject}`;
    devLink.title = devAddr;
  }

  // Live Update Refresh Button
  $('btnRefreshNow').addEventListener('click', () => {
    if (state.pendingRemoteCatalog) {
      state.catalog = state.pendingRemoteCatalog;
      state.loadedVersion = state.pendingRemoteCatalog.version;
      state.pendingRemoteCatalog = null;
      $('updateBanner').classList.remove('visible');
      applyAllRenders();
      renderCartDrawer();
      showToast('تم تحديث الأسعار والمنتجات بنجاح ✓');
    } else {
      window.location.reload();
    }
  });
}

// ===== Init =====
async function init() {
  loadCart();
  const { catalog, source } = await loadCatalog({ allowLocalPreview: true });
  state.catalog = catalog;
  state.source = source;
  state.loadedVersion = catalog.version || null;

  applyAllRenders();
  bindEvents();
  startCatalogUpdateWatcher();
}

init();
