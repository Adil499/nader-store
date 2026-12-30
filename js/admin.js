import {
  STORAGE_KEYS,
  loadCatalog,
  fetchRemoteCatalog,
  cloneData,
  getPendingImagesMap,
  resolveImageUrl,
  formatArabicDate,
  parseDimensionAreaM2,
  generateVersionStamp,
  generateOrderCode,
  escapeHtml,
  sha256Hex,
  getSavedOrders,
  saveOrders
} from './store-core.js';

import {
  getGitHubConfig,
  saveGitHubConfig,
  isGitHubConfigured,
  testGitHubConnection,
  publishToGitHub
} from './github-sync.js';

const $ = (id) => document.getElementById(id);

const state = {
  catalog: null,
  remoteVersion: null,
  dirty: false,
  orders: [],
  orderFilter: 'all',
  editingProduct: null
};

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('visible');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('visible'), 3000);
}

function saveDraft() {
  state.catalog.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEYS.DRAFT_CATALOG, JSON.stringify(state.catalog));
  state.dirty = true;
  updatePublishBadge();
  renderOverview();
}

function updatePublishBadge() {
  const pill = $('publishStatusPill');
  if (state.dirty) {
    pill.className = 'status-pill dirty';
    pill.textContent = '● تعديلات محلية بانتظار النشر';
  } else {
    pill.className = 'status-pill clean';
    pill.textContent = '● متطابق مع المنشور';
  }
}

// ===== Image Compression Helper =====
function compressImageFile(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function savePendingImage(path, dataUrl) {
  const map = getPendingImagesMap();
  map[path] = dataUrl;
  localStorage.setItem(STORAGE_KEYS.PENDING_IMAGES, JSON.stringify(map));
}

// ===== Authentication =====
async function checkLogin() {
  const authed = sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === '1';
  if (authed) {
    $('loginScreen').style.display = 'none';
    $('adminApp').classList.add('visible');
    renderAll();
  } else {
    $('loginScreen').style.display = 'flex';
    $('adminApp').classList.remove('visible');
  }
}

// ===== Render Overview =====
function renderOverview() {
  const products = state.catalog.products || [];
  const activeProducts = products.filter((p) => p.active !== false);
  const allVariants = products.flatMap((p) => p.variants || []);
  const pricedVariants = allVariants.filter((v) => v.price !== null && v.price !== '' && Number(v.price) > 0);
  const newOrders = state.orders.filter((o) => o.status === 'new');

  $('adminStoreName').textContent = state.catalog.store.name;
  $('statProducts').textContent = activeProducts.length;
  $('statVariants').textContent = `${allVariants.length} مقاس وكثافة إجمالاً`;
  $('statPriced').textContent = `${pricedVariants.length} / ${allVariants.length}`;
  $('statPriceMode').textContent = state.catalog.store.showPrices !== false ? 'عرض الأسعار مفعّل' : 'الأسعار مخفية (عرض سعر فقط)';
  $('statOrders').textContent = state.orders.length;
  $('statNewOrders').textContent = `${newOrders.length} طلبات جديدة`;

  const ghCfg = getGitHubConfig();
  $('statGhState').textContent = isGitHubConfigured(ghCfg) ? `متصل (${ghCfg.repo})` : 'غير مربوط بعد';
  $('statVersion').textContent = `الإصدار ${state.catalog.version || '1'} • ${formatArabicDate(state.catalog.updatedAt)}`;

  const showPrices = state.catalog.store.showPrices !== false;
  $('quickTogglePrices').checked = showPrices;
  $('matrixTogglePrices').checked = showPrices;
  $('priceCurrencySelect').value = state.catalog.store.currency || 'USD';
}

// ===== Render Products Grid =====
function renderProductsTab() {
  const list = $('adminProductsList');
  const products = state.catalog.products || [];

  if (!products.length) {
    list.innerHTML = `<div class="alert-box alert-warn">لا توجد منتجات بعد. اضغط «+ إضافة منتج جديد».</div>`;
    return;
  }

  list.innerHTML = products.map((p) => {
    const thumb = resolveImageUrl(p.images?.[0]);
    const vCount = p.variants?.length || 0;
    const pricedCount = (p.variants || []).filter((v) => v.price !== null && v.price !== '' && Number(v.price) > 0).length;
    return `
      <article class="admin-prod-card">
        <img src="${escapeHtml(thumb)}" alt="${escapeHtml(p.name)}" class="admin-prod-img" />
        <div class="admin-prod-body">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span class="badge ${p.active !== false ? 'badge-green' : 'badge-slate'}">${p.active !== false ? 'مفعّل' : 'مخفي'}</span>
            <span class="badge badge-amber">${vCount} مقاس/خيار</span>
          </div>
          <h3 style="font-size:1.05rem; font-weight:900;">${escapeHtml(p.name)}</h3>
          <p class="card-sub">${escapeHtml(p.subtitle || p.category || '')}</p>
          <div style="font-size:0.82rem; color:var(--slate-600); font-weight:700;">
            المسعّرة: ${pricedCount} من ${vCount} • الصور: ${p.images?.length || 0}
          </div>
          <div style="display:flex; gap:8px; margin-top:auto; padding-top:8px;">
            <button type="button" class="btn btn-dark btn-sm" style="flex:1" data-edit-prod="${escapeHtml(p.id)}">✏️ تعديل والمقاسات</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-prod="${escapeHtml(p.id)}">حذف</button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

// ===== Render Price Matrix =====
function renderPriceMatrix() {
  const container = $('priceMatrixContainer');
  const products = state.catalog.products || [];
  const sym = state.catalog.store.currency === 'SYP' ? 'ل.س' : '$';

  container.innerHTML = products.map((p) => `
    <div style="margin-bottom:24px;">
      <h3 style="font-size:1.02rem; font-weight:900; margin-bottom:10px; color:var(--slate-900);">
        🧱 ${escapeHtml(p.name)} <span style="font-size:0.82rem; color:var(--slate-500);">(${p.variants?.length || 0} أصناف)</span>
      </h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>المقاس (سم)</th>
              <th>${escapeHtml(p.secondaryAttrLabel || 'الكثافة / السماكة')}</th>
              <th>التغطية</th>
              <th>السعر (${sym}) — اتركه فارغاً لـ «عرض سعر»</th>
              <th>متوفر؟</th>
            </tr>
          </thead>
          <tbody>
            ${(p.variants || []).map((v) => `
              <tr>
                <td dir="ltr" style="font-weight:800;">${escapeHtml(v.dimension)}</td>
                <td>${escapeHtml(v.option)}</td>
                <td>${Number(v.areaM2 || 1)} م²</td>
                <td>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    class="price-cell-input"
                    value="${v.price ?? ''}"
                    placeholder="عرض سعر"
                    data-matrix-price
                    data-pid="${escapeHtml(p.id)}"
                    data-vid="${escapeHtml(v.id)}"
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    style="width:18px; height:18px; accent-color:var(--green-600); cursor:pointer;"
                    ${v.inStock !== false ? 'checked' : ''}
                    data-matrix-stock
                    data-pid="${escapeHtml(p.id)}"
                    data-vid="${escapeHtml(v.id)}"
                  />
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `).join('');
}

// ===== Render Orders Tab =====
function renderOrdersTab() {
  const tbody = $('ordersTableBody');
  const filtered = state.orderFilter === 'all'
    ? state.orders
    : state.orders.filter((o) => o.status === state.orderFilter);

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--slate-500);">لا توجد طلبات في هذا التصنيف حالياً. يمكنك لصق أي طلب وارد من واتساب بالزر أعلاه.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((o) => {
    const itemsSummary = (o.items || []).map((it) => `${it.productName} (${it.dimension} - ${it.option}) × ${it.qty}`).join('<br/>');
    const cleanPhone = String(o.customerPhone || '').replace(/[^\d]/g, '');
    const waHref = cleanPhone ? `https://wa.me/${cleanPhone.startsWith('0') ? '963' + cleanPhone.slice(1) : cleanPhone}` : '';

    return `
      <tr>
        <td dir="ltr" style="font-weight:900; color:var(--amber-600);">#${escapeHtml(o.id)}</td>
        <td>
          <strong>${escapeHtml(o.customerName)}</strong><br/>
          <span dir="ltr" style="font-size:0.8rem; color:var(--slate-500);">${escapeHtml(o.customerPhone || '—')}</span>
        </td>
        <td>${escapeHtml(o.branchName || '—')}</td>
        <td style="font-size:0.82rem; max-width:280px;">${itemsSummary || escapeHtml(o.notes || '—')}</td>
        <td style="font-size:0.8rem; color:var(--slate-500);">${formatArabicDate(o.createdAt)}</td>
        <td>
          <select class="select" style="padding:6px 8px; font-size:0.82rem;" data-order-status="${escapeHtml(o.id)}">
            <option value="new" ${o.status === 'new' ? 'selected' : ''}>🟡 جديد</option>
            <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>🔵 قيد التجهيز</option>
            <option value="done" ${o.status === 'done' ? 'selected' : ''}>🟢 تم التسليم</option>
            <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>🔴 ملغي</option>
          </select>
        </td>
        <td>
          <div style="display:flex; gap:6px;">
            ${waHref ? `<a href="${waHref}" target="_blank" rel="noopener" class="btn btn-green btn-sm">واتساب</a>` : ''}
            <button type="button" class="btn btn-danger btn-sm" data-del-order="${escapeHtml(o.id)}">حذف</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ===== Render Settings & Branches =====
function renderSettingsTab() {
  const s = state.catalog.store;
  $('setStoreName').value = s.name || '';
  $('setEnglishName').value = s.englishName || '';
  $('setTagline').value = s.tagline || '';
  $('setHeroBadge').value = s.heroBadge || '';
  $('setHeroTitle').value = s.heroTitle || '';
  $('setHeroSubtitle').value = s.heroSubtitle || '';
  $('setAnnouncement').value = s.announcementText || '';
  $('setPhone').value = s.phoneDisplay || '';
  $('setWhatsapp').value = s.whatsapp || '';
  $('setPriceHiddenLabel').value = s.priceHiddenLabel || '';

  const gh = getGitHubConfig();
  let defaultOwner = gh.owner || '';
  let defaultRepo = gh.repo || '';
  if (!defaultOwner && window.location.hostname.endsWith('.github.io')) {
    defaultOwner = window.location.hostname.replace('.github.io', '');
    const seg = window.location.pathname.split('/').filter(Boolean)[0];
    if (!defaultRepo && seg) defaultRepo = seg;
  }
  $('ghOwner').value = defaultOwner;
  $('ghRepo').value = defaultRepo;
  $('ghBranch').value = gh.branch || 'main';
  $('ghToken').value = gh.token || '';

  const branchesList = $('branchesEditorList');
  branchesList.innerHTML = (state.catalog.branches || []).map((b, idx) => `
    <div style="background:var(--slate-50); border:1px solid var(--slate-200); border-radius:14px; padding:14px;" data-branch-idx="${idx}">
      <div class="form-grid-3">
        <div class="field">
          <label>اسم المركز</label>
          <input class="input" data-bf="name" value="${escapeHtml(b.name)}" />
        </div>
        <div class="field">
          <label>المنطقة</label>
          <input class="input" data-bf="region" value="${escapeHtml(b.region)}" />
        </div>
        <div class="field">
          <label>رقم الهاتف</label>
          <input class="input" dir="ltr" data-bf="phone" value="${escapeHtml(b.phone)}" />
        </div>
        <div class="field" style="grid-column: span 2;">
          <label>العنوان التفصيلي</label>
          <input class="input" data-bf="address" value="${escapeHtml(b.address)}" />
        </div>
        <div class="field">
          <label>رقم واتساب دولي</label>
          <input class="input" dir="ltr" data-bf="whatsapp" value="${escapeHtml(b.whatsapp)}" />
        </div>
      </div>
      <div style="display:flex; justify-content:flex-end; margin-top:10px;">
        <button type="button" class="btn btn-danger btn-sm" data-del-branch="${idx}">حذف هذا الفرع</button>
      </div>
    </div>
  `).join('');
}

function renderAll() {
  renderOverview();
  renderProductsTab();
  renderPriceMatrix();
  renderOrdersTab();
  renderSettingsTab();
  updatePublishBadge();
}

// ===== Product Modal Editor =====
function openProductModal(productId = null) {
  let prod;
  if (productId) {
    const found = (state.catalog.products || []).find((p) => p.id === productId);
    prod = cloneData(found);
    $('productModalTitle').textContent = `تعديل المنتج: ${prod.name}`;
  } else {
    prod = {
      id: 'prod-' + Date.now(),
      name: '',
      subtitle: '',
      badge: '',
      category: 'ألواح عزل',
      unitLabel: 'لوح',
      primaryAttrLabel: 'المقاس (سم)',
      secondaryAttrLabel: 'السماكة / الكثافة',
      description: '',
      features: [],
      images: [],
      active: true,
      variants: []
    };
    $('productModalTitle').textContent = 'إضافة منتج جديد';
  }
  state.editingProduct = prod;

  $('editProdId').value = prod.id;
  $('editProdName').value = prod.name || '';
  $('editProdSubtitle').value = prod.subtitle || '';
  $('editProdCategory').value = prod.category || '';
  $('editProdBadge').value = prod.badge || '';
  $('editProdUnit').value = prod.unitLabel || 'قطعة';
  $('editProdActive').value = prod.active !== false ? 'true' : 'false';
  $('editProdPrimaryLabel').value = prod.primaryAttrLabel || 'المقاس (سم)';
  $('editProdSecondaryLabel').value = prod.secondaryAttrLabel || 'الكثافة / السماكة';
  $('editProdDesc').value = prod.description || '';
  $('editProdFeatures').value = (prod.features || []).join('\n');

  renderModalImages();
  renderModalVariants();
  $('productModal').classList.add('open');
}

function closeProductModal() {
  $('productModal').classList.remove('open');
  state.editingProduct = null;
}

function renderModalImages() {
  const row = $('editProdImagesRow');
  const imgs = state.editingProduct?.images || [];
  if (!imgs.length) {
    row.innerHTML = `<span class="card-sub">لم تُضف صور بعد — اضغط «إضافة صورة من الجهاز».</span>`;
    return;
  }
  row.innerHTML = imgs.map((img, idx) => `
    <div class="editor-img-item">
      <img src="${escapeHtml(resolveImageUrl(img))}" alt="صورة ${idx + 1}" />
      <button type="button" class="editor-img-remove" data-rm-img="${idx}" title="حذف الصورة">✕</button>
    </div>
  `).join('');
}

function renderModalVariants() {
  const tbody = $('editVariantsBody');
  const variants = state.editingProduct?.variants || [];
  if (!variants.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:18px; color:var(--slate-500);">أضف مقاسات عبر المولّد السريع أعلاه أو زر «إضافة صف».</td></tr>`;
    return;
  }
  tbody.innerHTML = variants.map((v, idx) => `
    <tr data-v-idx="${idx}">
      <td><input class="input" dir="ltr" data-vf="dimension" value="${escapeHtml(v.dimension)}" placeholder="200×100" /></td>
      <td><input class="input" data-vf="option" value="${escapeHtml(v.option)}" placeholder="كثافة 10 / ارتفاع 3 سم" /></td>
      <td><input class="input" dir="ltr" type="number" step="0.01" data-vf="areaM2" value="${v.areaM2 ?? 1}" style="width:85px;" /></td>
      <td><input class="input" dir="ltr" type="number" step="0.01" data-vf="price" value="${v.price ?? ''}" placeholder="اختياري" style="width:100px;" /></td>
      <td style="text-align:center;"><input type="checkbox" data-vf="inStock" ${v.inStock !== false ? 'checked' : ''} style="width:18px; height:18px;" /></td>
      <td><button type="button" class="btn btn-danger btn-sm" data-rm-var="${idx}">✕</button></td>
    </tr>
  `).join('');
}

function syncModalVariantsFromDom() {
  if (!state.editingProduct) return;
  const rows = $('editVariantsBody').querySelectorAll('tr[data-v-idx]');
  const updated = [];
  rows.forEach((tr) => {
    const idx = Number(tr.dataset.vIdx);
    const old = state.editingProduct.variants[idx] || {};
    const dim = tr.querySelector('[data-vf="dimension"]').value.trim();
    const opt = tr.querySelector('[data-vf="option"]').value.trim();
    const areaVal = parseFloat(tr.querySelector('[data-vf="areaM2"]').value);
    const priceRaw = tr.querySelector('[data-vf="price"]').value.trim();
    const inStock = tr.querySelector('[data-vf="inStock"]').checked;
    if (dim || opt) {
      updated.push({
        id: old.id || `v-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
        dimension: dim || 'قياسي',
        option: opt || 'قياسي',
        areaM2: Number.isFinite(areaVal) && areaVal > 0 ? areaVal : parseDimensionAreaM2(dim),
        price: priceRaw === '' ? null : Number(priceRaw),
        inStock
      });
    }
  });
  state.editingProduct.variants = updated;
}

// ===== WhatsApp Order Parser =====
function parseWhatsAppOrderText(text) {
  const clean = text.trim();
  const codeMatch = clean.match(/#(ND-\d+)/i);
  const nameMatch = clean.match(/الاسم:\s*(.+)/);
  const phoneMatch = clean.match(/الهاتف:\s*(.+)/);
  const branchMatch = clean.match(/الفرع المختار:\s*(.+)/);
  const notesMatch = clean.match(/ملاحظات:\s*(.+)/);

  const items = [];
  const itemBlocks = clean.split(/\n(?=\d+\.\s)/);
  for (const block of itemBlocks) {
    const titleM = block.match(/^\d+\.\s*(.+)/);
    if (!titleM) continue;
    const dimM = block.match(/المقاس:\s*([^|\n]+)\|?\s*([^\n]*)/);
    const qtyM = block.match(/الكمية:\s*(\d+)/);
    items.push({
      productName: titleM[1].trim(),
      dimension: dimM ? dimM[1].trim() : '—',
      option: dimM && dimM[2] ? dimM[2].trim() : '—',
      qty: qtyM ? Number(qtyM[1]) : 1
    });
  }

  return {
    id: codeMatch ? codeMatch[1].toUpperCase() : generateOrderCode(),
    createdAt: new Date().toISOString(),
    customerName: nameMatch ? nameMatch[1].trim() : 'عميل واتساب',
    customerPhone: phoneMatch ? phoneMatch[1].trim() : '',
    branchName: branchMatch ? branchMatch[1].trim() : '',
    notes: notesMatch ? notesMatch[1].trim() : (!items.length ? clean.slice(0, 200) : ''),
    status: 'new',
    items
  };
}

// ===== Export Orders to Excel CSV =====
function exportOrdersCsv() {
  if (!state.orders.length) {
    showToast('لا توجد طلبات لتصديرها');
    return;
  }
  const headers = ['رقم الطلب', 'التاريخ', 'اسم الزبون', 'الهاتف', 'الفرع', 'الحالة', 'الأصناف', 'ملاحظات'];
  const statusMap = { new: 'جديد', processing: 'قيد التجهيز', done: 'تم التسليم', cancelled: 'ملغي' };
  const rows = state.orders.map((o) => [
    o.id,
    formatArabicDate(o.createdAt),
    o.customerName,
    o.customerPhone,
    o.branchName,
    statusMap[o.status] || o.status,
    (o.items || []).map((i) => `${i.productName} (${i.dimension} ${i.option}) x${i.qty}`).join(' | '),
    o.notes || ''
  ]);

  const csv = '\uFEFF' + [headers, ...rows]
    .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ===== Bind All Events =====
function bindEvents() {
  // Login
  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const entered = $('pinInput').value.trim();
    const hashed = await sha256Hex(entered);
    const expected = state.catalog.store.adminPinHash || '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
    if (hashed === expected || (entered === '1234' && expected === '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4')) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, '1');
      $('loginError').textContent = '';
      checkLogin();
    } else {
      $('loginError').textContent = 'رمز الدخول غير صحيح، حاول مرة أخرى.';
    }
  });

  $('btnLogout').addEventListener('click', () => {
    sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    $('pinInput').value = '';
    checkLogin();
  });

  // Tabs
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      $(`tab-${tab.dataset.tab}`).classList.add('active');
    });
  });

  // Price Show/Hide Switches
  const handleTogglePrices = (checked) => {
    state.catalog.store.showPrices = checked;
    saveDraft();
    showToast(checked ? 'تم تفعيل عرض الأسعار في المتجر' : 'تم إخفاء الأسعار (وضع طلب عرض سعر)');
  };
  $('quickTogglePrices').addEventListener('change', (e) => handleTogglePrices(e.target.checked));
  $('matrixTogglePrices').addEventListener('change', (e) => handleTogglePrices(e.target.checked));

  $('priceCurrencySelect').addEventListener('change', (e) => {
    state.catalog.store.currency = e.target.value;
    state.catalog.store.currencySymbol = e.target.value === 'SYP' ? 'ل.س' : '$';
    saveDraft();
    renderPriceMatrix();
    showToast('تم تغيير العملة بنجاح');
  });

  // Price Matrix Inline Edits
  $('priceMatrixContainer').addEventListener('change', (e) => {
    const priceInput = e.target.closest('[data-matrix-price]');
    const stockCheck = e.target.closest('[data-matrix-stock]');
    if (priceInput) {
      const p = state.catalog.products.find((x) => x.id === priceInput.dataset.pid);
      const v = p?.variants?.find((x) => x.id === priceInput.dataset.vid);
      if (v) {
        const val = priceInput.value.trim();
        v.price = val === '' ? null : Number(val);
        saveDraft();
      }
    }
    if (stockCheck) {
      const p = state.catalog.products.find((x) => x.id === stockCheck.dataset.pid);
      const v = p?.variants?.find((x) => x.id === stockCheck.dataset.vid);
      if (v) {
        v.inStock = stockCheck.checked;
        saveDraft();
      }
    }
  });

  $('btnBulkPriceAdjust').addEventListener('click', () => {
    const pctStr = prompt('أدخل نسبة التعديل المئوية لجميع الأسعار المسجّلة (مثال: 10 لزيادة 10% أو -5 لتخفيض 5%):');
    if (pctStr === null || pctStr.trim() === '') return;
    const pct = Number(pctStr);
    if (Number.isNaN(pct)) return showToast('أدخل رقماً صحيحاً');
    let count = 0;
    for (const p of state.catalog.products || []) {
      for (const v of p.variants || []) {
        if (v.price !== null && v.price !== '' && Number(v.price) > 0) {
          v.price = Math.round(Number(v.price) * (1 + pct / 100) * 100) / 100;
          count++;
        }
      }
    }
    saveDraft();
    renderPriceMatrix();
    showToast(`تم تعديل ${count} سعراً بنسبة ${pct}%`);
  });

  $('btnClearAllPrices').addEventListener('click', () => {
    if (!confirm('هل تريد مسح جميع الأسعار لتظهر كل الأصناف كـ «اطلب عرض سعر»؟')) return;
    for (const p of state.catalog.products || []) {
      for (const v of p.variants || []) v.price = null;
    }
    saveDraft();
    renderPriceMatrix();
    showToast('تم مسح جميع الأسعار');
  });

  // Products CRUD
  $('btnNewProduct').addEventListener('click', () => openProductModal(null));
  $('adminProductsList').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-prod]');
    const delBtn = e.target.closest('[data-del-prod]');
    if (editBtn) openProductModal(editBtn.dataset.editProd);
    if (delBtn) {
      if (!confirm('هل أنت متأكد من حذف هذا المنتج وكل مقاساته؟')) return;
      state.catalog.products = state.catalog.products.filter((p) => p.id !== delBtn.dataset.delProd);
      saveDraft();
      renderProductsTab();
      renderPriceMatrix();
      showToast('تم حذف المنتج');
    }
  });

  // Product Modal Controls
  $('btnCloseProductModal').addEventListener('click', closeProductModal);
  $('btnCancelProductModal').addEventListener('click', closeProductModal);

  $('editProdImageUpload').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !state.editingProduct) return;
    for (const file of files) {
      try {
        const dataUrl = await compressImageFile(file);
        const safeName = `prod-${Date.now()}-${Math.floor(Math.random() * 999)}.jpg`;
        const relPath = `assets/products/${safeName}`;
        savePendingImage(relPath, dataUrl);
        state.editingProduct.images.push(relPath);
      } catch (err) {
        showToast('تعذر معالجة إحدى الصور');
      }
    }
    e.target.value = '';
    renderModalImages();
    showToast('تمت إضافة الصورة بنجاح (ستُرفع لـ GitHub عند النشر)');
  });

  $('editProdImagesRow').addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm-img]');
    if (!rm || !state.editingProduct) return;
    state.editingProduct.images.splice(Number(rm.dataset.rmImg), 1);
    renderModalImages();
  });

  $('btnRunBatchVariants').addEventListener('click', () => {
    syncModalVariantsFromDom();
    const dim = $('batchDim').value.trim();
    const optsRaw = $('batchOptions').value.trim();
    if (!dim || !optsRaw) {
      return showToast('أدخل المقاس والخيارات مفصولة بفاصلة');
    }
    const opts = optsRaw.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
    const area = parseDimensionAreaM2(dim);
    for (const opt of opts) {
      state.editingProduct.variants.push({
        id: `v-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
        dimension: dim,
        option: opt,
        areaM2: area,
        price: null,
        inStock: true
      });
    }
    $('batchDim').value = '';
    $('batchOptions').value = '';
    renderModalVariants();
    showToast(`تمت إضافة ${opts.length} خيارات للمقاس ${dim}`);
  });

  $('btnAddSingleVariant').addEventListener('click', () => {
    syncModalVariantsFromDom();
    state.editingProduct.variants.push({
      id: `v-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      dimension: '',
      option: '',
      areaM2: 1,
      price: null,
      inStock: true
    });
    renderModalVariants();
  });

  $('editVariantsBody').addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm-var]');
    if (!rm) return;
    syncModalVariantsFromDom();
    state.editingProduct.variants.splice(Number(rm.dataset.rmVar), 1);
    renderModalVariants();
  });

  $('btnSaveProductModal').addEventListener('click', () => {
    const name = $('editProdName').value.trim();
    if (!name) return showToast('يرجى إدخال اسم المنتج');
    syncModalVariantsFromDom();

    const prod = state.editingProduct;
    prod.name = name;
    prod.subtitle = $('editProdSubtitle').value.trim();
    prod.category = $('editProdCategory').value.trim() || 'مواد عزل وبناء';
    prod.badge = $('editProdBadge').value.trim();
    prod.unitLabel = $('editProdUnit').value.trim() || 'قطعة';
    prod.active = $('editProdActive').value === 'true';
    prod.primaryAttrLabel = $('editProdPrimaryLabel').value.trim() || 'المقاس (سم)';
    prod.secondaryAttrLabel = $('editProdSecondaryLabel').value.trim() || 'الكثافة / السماكة';
    prod.description = $('editProdDesc').value.trim();
    prod.features = $('editProdFeatures').value.split('\n').map((s) => s.trim()).filter(Boolean);

    const existingIdx = state.catalog.products.findIndex((p) => p.id === prod.id);
    if (existingIdx >= 0) {
      state.catalog.products[existingIdx] = prod;
    } else {
      state.catalog.products.push(prod);
    }

    saveDraft();
    renderProductsTab();
    renderPriceMatrix();
    closeProductModal();
    showToast('تم حفظ المنتج — اضغط «نشر التحديثات على GitHub» ليظهر للزبائن');
  });

  // Orders Actions
  document.querySelectorAll('.order-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.order-filter').forEach((b) => {
        b.classList.remove('active', 'btn-dark');
        b.classList.add('btn-outline');
      });
      btn.classList.add('active', 'btn-dark');
      btn.classList.remove('btn-outline');
      state.orderFilter = btn.dataset.filter;
      renderOrdersTab();
    });
  });

  $('ordersTableBody').addEventListener('change', (e) => {
    const sel = e.target.closest('[data-order-status]');
    if (!sel) return;
    const order = state.orders.find((o) => o.id === sel.dataset.orderStatus);
    if (order) {
      order.status = sel.value;
      saveOrders(state.orders);
      renderOverview();
      showToast(`تم تحديث حالة الطلب #${order.id}`);
    }
  });

  $('ordersTableBody').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-order]');
    if (!del) return;
    if (!confirm('هل تريد حذف هذا الطلب من السجل؟')) return;
    state.orders = state.orders.filter((o) => o.id !== del.dataset.delOrder);
    saveOrders(state.orders);
    renderOrdersTab();
    renderOverview();
  });

  $('btnPasteWaOrder').addEventListener('click', () => {
    $('waOrderPasteText').value = '';
    $('waOrderModal').classList.add('open');
  });
  $('btnCloseWaModal').addEventListener('click', () => $('waOrderModal').classList.remove('open'));
  $('btnCancelWaModal').addEventListener('click', () => $('waOrderModal').classList.remove('open'));
  $('btnConfirmWaPaste').addEventListener('click', () => {
    const txt = $('waOrderPasteText').value.trim();
    if (!txt) return showToast('الصق نص الرسالة أولاً');
    const order = parseWhatsAppOrderText(txt);
    state.orders.unshift(order);
    saveOrders(state.orders);
    $('waOrderModal').classList.remove('open');
    renderOrdersTab();
    renderOverview();
    showToast(`تم حفظ الطلب #${order.id} في السجل`);
  });

  $('btnExportOrdersCsv').addEventListener('click', exportOrdersCsv);

  // Settings Actions
  $('btnSaveStoreSettings').addEventListener('click', () => {
    const s = state.catalog.store;
    s.name = $('setStoreName').value.trim() || s.name;
    s.englishName = $('setEnglishName').value.trim();
    s.tagline = $('setTagline').value.trim();
    s.heroBadge = $('setHeroBadge').value.trim();
    s.heroTitle = $('setHeroTitle').value.trim();
    s.heroSubtitle = $('setHeroSubtitle').value.trim();
    s.announcementText = $('setAnnouncement').value.trim();
    s.phoneDisplay = $('setPhone').value.trim();
    s.whatsapp = $('setWhatsapp').value.trim().replace(/[^\d]/g, '');
    s.priceHiddenLabel = $('setPriceHiddenLabel').value.trim();
    saveDraft();
    showToast('تم حفظ بيانات المتجر');
  });

  $('branchesEditorList').addEventListener('change', (e) => {
    const box = e.target.closest('[data-branch-idx]');
    const field = e.target.dataset.bf;
    if (!box || !field) return;
    const idx = Number(box.dataset.branchIdx);
    state.catalog.branches[idx][field] = e.target.value.trim();
    saveDraft();
  });

  $('branchesEditorList').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-branch]');
    if (!del) return;
    state.catalog.branches.splice(Number(del.dataset.delBranch), 1);
    saveDraft();
    renderSettingsTab();
  });

  $('btnAddBranch').addEventListener('click', () => {
    state.catalog.branches.push({
      id: 'branch-' + Date.now(),
      name: 'مركز وكيل جديد',
      region: 'المدينة',
      address: 'العنوان التفصيلي',
      phone: state.catalog.store.phoneDisplay || '0933969957',
      whatsapp: state.catalog.store.whatsapp || '963933969957',
      hours: 'السبت – الخميس: 8:30 ص – 6:00 م'
    });
    saveDraft();
    renderSettingsTab();
  });

  // Change PIN
  $('btnChangePin').addEventListener('click', async () => {
    const p1 = $('newPinInput').value.trim();
    const p2 = $('confirmPinInput').value.trim();
    if (p1.length < 4) return showToast('الرمز يجب أن يكون 4 خانات على الأقل');
    if (p1 !== p2) return showToast('الرمزان غير متطابقين');
    state.catalog.store.adminPinHash = await sha256Hex(p1);
    $('newPinInput').value = '';
    $('confirmPinInput').value = '';
    saveDraft();
    showToast('تم تحديث رمز الدخول — لا تنسَ الضغط على «نشر التحديثات على GitHub»');
  });

  // GitHub Settings & Connection Test
  const collectGhForm = () => ({
    owner: $('ghOwner').value.trim(),
    repo: $('ghRepo').value.trim(),
    branch: $('ghBranch').value.trim() || 'main',
    token: $('ghToken').value.trim()
  });

  $('btnSaveGhConfig').addEventListener('click', () => {
    saveGitHubConfig(collectGhForm());
    renderOverview();
    showToast('تم حفظ إعدادات GitHub على هذا الجهاز');
  });

  $('btnTestGh').addEventListener('click', async () => {
    const cfg = collectGhForm();
    saveGitHubConfig(cfg);
    const box = $('ghTestResult');
    box.style.display = 'block';
    box.className = 'alert-box alert-info';
    box.textContent = 'جاري فحص الاتصال مع GitHub...';
    const res = await testGitHubConnection(cfg);
    box.className = `alert-box ${res.ok ? 'alert-success' : 'alert-error'}`;
    box.textContent = res.message;
    renderOverview();
  });

  // One-click Private Auto-Link Generator for Nader's phone/device
  $('btnCopyMagicLink').addEventListener('click', async () => {
    const cfg = collectGhForm();
    if (!isGitHubConfigured(cfg)) {
      return showToast('أدخل بيانات GitHub ومفتاح Token أولاً قبل إنشاء رابط التفعيل');
    }
    saveGitHubConfig(cfg);
    const payload = JSON.stringify({
      o: cfg.owner,
      r: cfg.repo,
      b: cfg.branch || 'main',
      t: cfg.token
    });
    const encoded = btoa(unescape(encodeURIComponent(payload)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const magicUrl = `${baseUrl}#setup=${encoded}`;

    $('magicLinkOutput').value = magicUrl;
    $('magicLinkBox').style.display = 'block';
    try {
      await navigator.clipboard.writeText(magicUrl);
      showToast('✅ تم نسخ رابط التفعيل الجاهز — أرسله لنادر ليفتحه مرة واحدة من موبايله');
    } catch {
      $('magicLinkOutput').select();
      showToast('تم تجهيز الرابط أدناه — انسخه وأرسله لنادر');
    }
  });

  // Publish Button -> GitHub API
  $('btnPublishGitHub').addEventListener('click', async () => {
    const cfg = getGitHubConfig();
    if (!isGitHubConfigured(cfg)) {
      document.querySelector('[data-tab="settings"]').click();
      showToast('أدخل بيانات مستودع GitHub و Token أولاً للنشر المباشر');
      return;
    }

    const btn = $('btnPublishGitHub');
    const originalText = btn.textContent;
    btn.disabled = true;

    try {
      state.catalog.version = generateVersionStamp();
      state.catalog.updatedAt = new Date().toISOString();
      const pendingImages = getPendingImagesMap();

      await publishToGitHub({
        catalog: state.catalog,
        pendingImages,
        onProgress: (msg) => { btn.textContent = `⏳ ${msg}`; }
      });

      localStorage.setItem(STORAGE_KEYS.DRAFT_CATALOG, JSON.stringify(state.catalog));
      localStorage.removeItem(STORAGE_KEYS.PENDING_IMAGES);
      state.dirty = false;
      state.remoteVersion = state.catalog.version;
      renderOverview();
      updatePublishBadge();
      showToast('✅ تم النشر على GitHub! سيظهر زر «حدّث الصفحة» للزبائن خلال ثوانٍ');
    } catch (err) {
      showToast(`❌ تعذر النشر: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });

  // Manual JSON Export / Import / Reset
  $('btnDownloadJson').addEventListener('click', () => {
    state.catalog.version = generateVersionStamp();
    state.catalog.updatedAt = new Date().toISOString();
    const blob = new Blob([JSON.stringify(state.catalog, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'catalog.json';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('تم تحميل catalog.json');
  });

  $('inputImportJson').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.store || !Array.isArray(parsed.products)) throw new Error('صيغة غير صحيحة');
        state.catalog = parsed;
        saveDraft();
        renderAll();
        showToast('تم استيراد ملف الكتالوج بنجاح');
      } catch {
        showToast('ملف JSON غير صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  $('btnResetToRemote').addEventListener('click', async () => {
    if (!confirm('هل تريد إلغاء جميع التعديلات المحلية غير المنشورة واسترجاع النسخة المنشورة حالياً؟')) return;
    localStorage.removeItem(STORAGE_KEYS.DRAFT_CATALOG);
    localStorage.removeItem(STORAGE_KEYS.PENDING_IMAGES);
    try {
      state.catalog = await fetchRemoteCatalog();
    } catch {
      const loaded = await loadCatalog({ allowLocalPreview: false });
      state.catalog = loaded.catalog;
    }
    state.dirty = false;
    renderAll();
    showToast('تمت استعادة النسخة المنشورة');
  });
}

// ===== Auto-Import GitHub Config from Private #setup= Hash Link =====
function applySetupFromHash() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#setup=')) return false;
  try {
    let b64 = hash.slice('#setup='.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const jsonStr = decodeURIComponent(escape(atob(b64)));
    const data = JSON.parse(jsonStr);
    if (data && data.o && data.r && data.t) {
      saveGitHubConfig({
        owner: data.o,
        repo: data.r,
        branch: data.b || 'main',
        token: data.t
      });
      // Immediately scrub token from URL bar & browser history
      history.replaceState(null, '', window.location.pathname + window.location.search);
      const banner = $('setupAppliedBanner');
      if (banner) banner.style.display = 'block';
      return true;
    }
  } catch (err) {
    console.warn('Invalid setup hash:', err);
  }
  return false;
}

// ===== Init =====
async function init() {
  const setupApplied = applySetupFromHash();
  state.orders = getSavedOrders();
  const draftRaw = localStorage.getItem(STORAGE_KEYS.DRAFT_CATALOG);
  const { catalog: remoteCatalog } = await loadCatalog({ allowLocalPreview: false });
  state.remoteVersion = remoteCatalog.version || null;

  if (draftRaw) {
    try {
      state.catalog = JSON.parse(draftRaw);
      state.dirty = state.catalog.updatedAt !== remoteCatalog.updatedAt;
    } catch {
      state.catalog = remoteCatalog;
      state.dirty = false;
    }
  } else {
    state.catalog = remoteCatalog;
    state.dirty = false;
  }

  bindEvents();
  checkLogin();
  if (setupApplied) {
    showToast('✅ تم ربط هذا الجهاز بنظام النشر على GitHub تلقائياً!');
  }
}

init();
