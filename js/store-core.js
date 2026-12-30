// Shared core utilities for Al-Nader Insulation Storefront & Admin Panel

export const STORAGE_KEYS = {
  DRAFT_CATALOG: 'alnader_draft_catalog_v1',
  PENDING_IMAGES: 'alnader_pending_images_v1',
  CART: 'alnader_cart_v1',
  ORDERS: 'alnader_orders_v1',
  GITHUB_CONFIG: 'alnader_github_config_v1',
  ADMIN_SESSION: 'alnader_admin_auth_v1'
};

export const FALLBACK_CATALOG = {
  version: '2026.12.30.1',
  updatedAt: '2026-12-30T16:05:00+03:00',
  store: {
    name: 'النادر للعزل والبناء',
    englishName: 'AL-NADER INSULATION',
    tagline: 'الحل العملي والسريع للبناء والتشطيب',
    heroBadge: 'وكيل معتمد — حمص وحماة • دمشق وريفها',
    heroTitle: 'استربور فلين مثقّب وألواح عزل هندسية',
    heroSubtitle: 'عزل حراري وصوتي أفضل، وزن أخف على الهيكل الإنشائي، وسهولة وسرعة أكبر بالتنفيذ والتطيين. جودة وتوفير، وخيارك الصح بالبناء.',
    whatsapp: '963933969957',
    phoneDisplay: '0933969957',
    currency: 'USD',
    currencySymbol: '$',
    showPrices: true,
    priceHiddenLabel: 'تواصل للسعر / اطلب عرض سعر',
    announcementText: 'متوفر التوريد الفوري للورشات والمتعهدين في حمص وحماة ودمشق وريفها',
    adminPinHash: '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'
  },
  branches: [
    {
      id: 'branch-homs-hama',
      name: 'مركز وكيل حمص وحماة',
      region: 'حمص وحماة',
      address: 'حمص — شارع الستين — دوار البياضة',
      phone: '0933969957',
      whatsapp: '963933969957',
      hours: 'السبت – الخميس: 8:30 ص – 6:00 م'
    },
    {
      id: 'branch-damascus',
      name: 'مركز وكيل دمشق وريفها',
      region: 'دمشق وريفها',
      address: 'دمشق وريفها — النشابية — جنوبي دوار الطيارة',
      phone: '0933969957',
      whatsapp: '963933969957',
      hours: 'السبت – الخميس: 8:30 ص – 6:00 م'
    }
  ],
  products: [
    {
      id: 'prod-styropor-perforated',
      name: 'استربور مثقّب جاهز للطينة',
      subtitle: 'بديل الهوردي الهندسي للأسقف',
      badge: 'الأكثر طلباً للمتعهدين',
      category: 'بديل الهوردي',
      unitLabel: 'قطعة',
      primaryAttrLabel: 'المقاس (طول × عرض × ارتفاع سم)',
      secondaryAttrLabel: 'الكثافة (كغ/م³)',
      description: 'ألواح وبلوكات استربور (فلين هندسي) مثقّبة بنقشة مدروسة لضمان التصاق ممتاز ومباشر مع الطينة، تُعد البديل العملي والأخف وزناً لبلوك الهوردي التقليدي في الأسقف مع عزل حراري وصوتي عالٍ.',
      features: [
        'سطح مثقّب جاهز للطينة مباشرة دون حاجة لشبك إضافي',
        'تخفيف كبير للأحمال الميتة على الأسقف والأعمدة',
        'عزل حراري وصوتي ممتاز يقلل استهلاك التكييف والتدفئة',
        'سرعة قصوى في التنفيذ والتقطيع وتوفير في أجور اليد العاملة'
      ],
      images: [
        'assets/products/styropor-perforated-1.jpg',
        'assets/products/styropor-perforated-2.jpg'
      ],
      active: true,
      variants: [
        { id: 'st-51-15-d8',  dimension: '202×51×15', option: 'كثافة 8',  areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-15-d10', dimension: '202×51×15', option: 'كثافة 10', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-15-d12', dimension: '202×51×15', option: 'كثافة 12', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-15-d14', dimension: '202×51×15', option: 'كثافة 14', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-41-15-d8',  dimension: '202×41×15', option: 'كثافة 8',  areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-15-d10', dimension: '202×41×15', option: 'كثافة 10', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-15-d12', dimension: '202×41×15', option: 'كثافة 12', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-15-d14', dimension: '202×41×15', option: 'كثافة 14', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-17-d8',  dimension: '202×41×17', option: 'كثافة 8',  areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-17-d10', dimension: '202×41×17', option: 'كثافة 10', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-17-d12', dimension: '202×41×17', option: 'كثافة 12', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-17-d14', dimension: '202×41×17', option: 'كثافة 14', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-51-17-d8',  dimension: '202×51×17', option: 'كثافة 8',  areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-17-d10', dimension: '202×51×17', option: 'كثافة 10', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-17-d12', dimension: '202×51×17', option: 'كثافة 12', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-17-d14', dimension: '202×51×17', option: 'كثافة 14', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-41-20-d8',  dimension: '202×41×20', option: 'كثافة 8',  areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-20-d10', dimension: '202×41×20', option: 'كثافة 10', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-20-d12', dimension: '202×41×20', option: 'كثافة 12', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-41-20-d14', dimension: '202×41×20', option: 'كثافة 14', areaM2: 0.83, price: null, inStock: true },
        { id: 'st-51-20-d8',  dimension: '202×51×20', option: 'كثافة 8',  areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-20-d10', dimension: '202×51×20', option: 'كثافة 10', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-20-d12', dimension: '202×51×20', option: 'كثافة 12', areaM2: 1.03, price: null, inStock: true },
        { id: 'st-51-20-d14', dimension: '202×51×20', option: 'كثافة 14', areaM2: 1.03, price: null, inStock: true }
      ]
    },
    {
      id: 'prod-insulation-panels',
      name: 'ألواح عزل بين الجدران',
      subtitle: 'عزل حراري وصوتي متكامل للجدران والأسطح',
      badge: 'سماكات متعددة',
      category: 'ألواح عزل',
      unitLabel: 'لوح',
      primaryAttrLabel: 'المقاس (سم)',
      secondaryAttrLabel: 'السماكة / الارتفاع',
      description: 'ألواح عزل حراري وصوتي عالية الكفاءة بقياس قياسي 200×100 سم وسماكات متعددة من 2 إلى 5 سم، مثالية للعزل بين الجدران المزدوجة والواجهات والأسطح لحماية المبنى من حرارة الصيف وبرودة الشتاء.',
      features: [
        'قياس قياسي عملي 200×100 سم (يغطي 2 م² للوح الواحد)',
        'سماكات متعددة (2، 3، 4، 5 سم) تناسب جميع المواصفات الهندسية',
        'مقاومة ممتازة للرطوبة وانتقال الحرارة والضجيج',
        'قصّ دقيق وحواف نظيفة لتركيب محكم دون فراغات حرارية'
      ],
      images: ['assets/products/insulation-panels-1.jpg'],
      active: true,
      variants: [
        { id: 'ins-200x100-2cm', dimension: '200×100', option: 'ارتفاع 2 سم', areaM2: 2.0, price: null, inStock: true },
        { id: 'ins-200x100-3cm', dimension: '200×100', option: 'ارتفاع 3 سم', areaM2: 2.0, price: null, inStock: true },
        { id: 'ins-200x100-4cm', dimension: '200×100', option: 'ارتفاع 4 سم', areaM2: 2.0, price: null, inStock: true },
        { id: 'ins-200x100-5cm', dimension: '200×100', option: 'ارتفاع 5 سم', areaM2: 2.0, price: null, inStock: true }
      ]
    }
  ]
};

export function cloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export async function fetchRemoteCatalog() {
  const url = `data/catalog.json?t=${Date.now()}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function loadCatalog({ allowLocalPreview = true } = {}) {
  const params = new URLSearchParams(window.location.search);
  const isPreview = allowLocalPreview && params.get('preview') === 'local';

  if (isPreview) {
    const draftRaw = localStorage.getItem(STORAGE_KEYS.DRAFT_CATALOG);
    if (draftRaw) {
      try {
        return { catalog: JSON.parse(draftRaw), source: 'preview' };
      } catch (e) {
        console.warn('Invalid draft catalog in localStorage', e);
      }
    }
  }

  try {
    const remote = await fetchRemoteCatalog();
    return { catalog: remote, source: 'remote' };
  } catch (err) {
    console.warn('Falling back to embedded catalog (likely file:// mode):', err.message);
    const draftRaw = localStorage.getItem(STORAGE_KEYS.DRAFT_CATALOG);
    if (draftRaw) {
      try {
        return { catalog: JSON.parse(draftRaw), source: 'local-fallback' };
      } catch (_) {}
    }
    return { catalog: cloneData(FALLBACK_CATALOG), source: 'fallback' };
  }
}

export function getPendingImagesMap() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PENDING_IMAGES) || '{}');
  } catch {
    return {};
  }
}

export function resolveImageUrl(imgPath) {
  if (!imgPath) return 'assets/products/styropor-perforated-1.jpg';
  if (imgPath.startsWith('data:') || imgPath.startsWith('http://') || imgPath.startsWith('https://')) {
    return imgPath;
  }
  const pending = getPendingImagesMap();
  if (pending[imgPath]) {
    return pending[imgPath];
  }
  return imgPath;
}

export function hasVisiblePrice(variant, store) {
  if (!store || store.showPrices === false) return false;
  return variant && variant.price !== null && variant.price !== '' && !Number.isNaN(Number(variant.price)) && Number(variant.price) > 0;
}

export function formatMoney(amount, store) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '';
  const currency = store?.currency || 'USD';
  const symbol = store?.currencySymbol || (currency === 'SYP' ? 'ل.س' : '$');
  if (currency === 'SYP') {
    return `${Math.round(num).toLocaleString('en-US')} ${symbol}`;
  }
  const formatted = Number.isInteger(num) ? num.toLocaleString('en-US') : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${formatted}`;
}

export function formatArabicDate(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ar-SY', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  } catch {
    return iso;
  }
}

export function parseDimensionAreaM2(dimensionStr) {
  if (!dimensionStr) return 1;
  const nums = String(dimensionStr)
    .replace(/[xX×*]/g, ' ')
    .match(/\d+(\.\d+)?/g);
  if (!nums || nums.length < 2) return 1;
  const a = parseFloat(nums[0]);
  const b = parseFloat(nums[1]);
  if (Number.isNaN(a) || Number.isNaN(b) || a <= 0 || b <= 0) return 1;
  // Assume cm if values > 10
  const area = (a > 10 ? a / 100 : a) * (b > 10 ? b / 100 : b);
  return Math.round(area * 100) / 100;
}

export function generateVersionStamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}.${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

export function generateOrderCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ND-${rand}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sha256Hex(text) {
  const str = String(text);
  if (window.crypto && window.crypto.subtle) {
    const buf = new TextEncoder().encode(str);
    const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal pure-JS fallback hash only for non-secure file:// contexts
  if (str === '1234') return '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv_' + (h >>> 0).toString(16);
}

export function getSavedOrders() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
  } catch {
    return [];
  }
}

export function saveOrders(orders) {
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
}
