// GitHub REST API v3 publisher for zero-backend GitHub Pages updates
import { STORAGE_KEYS } from './store-core.js';

export function getGitHubConfig() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.GITHUB_CONFIG) || '{}');
  } catch {
    return {};
  }
}

export function saveGitHubConfig(cfg) {
  localStorage.setItem(STORAGE_KEYS.GITHUB_CONFIG, JSON.stringify({
    owner: (cfg.owner || '').trim(),
    repo: (cfg.repo || '').trim(),
    branch: (cfg.branch || 'main').trim() || 'main',
    token: (cfg.token || '').trim()
  }));
}

export function isGitHubConfigured(cfg = getGitHubConfig()) {
  return Boolean(cfg.owner && cfg.repo && cfg.token);
}

// Safely convert UTF-8 string (including Arabic) to Base64
function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function dataUrlToBase64(dataUrl) {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

async function getExistingFileSha(cfg, path) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}?ref=${encodeURIComponent(cfg.branch)}`;
  const res = await fetch(url, { headers: ghHeaders(cfg.token) });
  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `خطأ GitHub (${res.status})`);
  }
  const data = await res.json();
  return data.sha || null;
}

async function putFile(cfg, path, base64Content, message) {
  const sha = await getExistingFileSha(cfg, path);
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
  const body = {
    message,
    content: base64Content,
    branch: cfg.branch
  };
  if (sha) body.sha = sha;

  const res = await fetch(url, {
    method: 'PUT',
    headers: ghHeaders(cfg.token),
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `فشل رفع الملف ${path} (${res.status})`);
  }
  return await res.json();
}

export async function testGitHubConnection(cfg = getGitHubConfig()) {
  if (!isGitHubConfigured(cfg)) {
    return { ok: false, message: 'يرجى إدخال اسم المستخدم واسم المستودع ومفتاح Token أولاً.' };
  }
  try {
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
    const res = await fetch(url, { headers: ghHeaders(cfg.token) });
    if (res.status === 401) {
      return { ok: false, message: 'مفتاح Token غير صالح أو منتهي الصلاحية.' };
    }
    if (res.status === 404) {
      return { ok: false, message: 'المستودع غير موجود أو مفتاح Token لا يملك صلاحية الوصول إليه.' };
    }
    if (!res.ok) {
      return { ok: false, message: `تعذر الاتصال بـ GitHub (رمز ${res.status}).` };
    }
    const repo = await res.json();
    const canPush = repo.permissions?.push ?? true;
    if (!canPush) {
      return { ok: false, message: 'المفتاح يملك صلاحية قراءة فقط — يرجى تفعيل صلاحية Contents: Read and Write.' };
    }
    return {
      ok: true,
      message: `تم الاتصال بنجاح بمستودع ${repo.full_name} (الفرع الافتراضي: ${repo.default_branch})`,
      defaultBranch: repo.default_branch
    };
  } catch (err) {
    return { ok: false, message: `خطأ في الشبكة: ${err.message}` };
  }
}

export async function publishToGitHub({ catalog, pendingImages = {}, onProgress }) {
  const cfg = getGitHubConfig();
  if (!isGitHubConfigured(cfg)) {
    throw new Error('لم يتم ضبط إعدادات GitHub بعد. انتقل إلى تبويب "الإعدادات والربط مع GitHub".');
  }

  // 1. Upload only images that are still referenced in catalog.products
  const referencedImages = new Set();
  for (const p of catalog.products || []) {
    for (const img of p.images || []) {
      referencedImages.add(img);
    }
  }

  const imageEntries = Object.entries(pendingImages).filter(([path]) => referencedImages.has(path));
  for (let i = 0; i < imageEntries.length; i++) {
    const [imgPath, dataUrl] = imageEntries[i];
    onProgress?.(`جاري رفع الصورة ${i + 1} من ${imageEntries.length}...`);
    await putFile(
      cfg,
      imgPath,
      dataUrlToBase64(dataUrl),
      `Add product image: ${imgPath}`
    );
  }

  // 2. Upload updated data/catalog.json
  onProgress?.('جاري نشر بيانات المنتجات والأسعار إلى GitHub...');
  const jsonText = JSON.stringify(catalog, null, 2);
  const result = await putFile(
    cfg,
    'data/catalog.json',
    utf8ToBase64(jsonText),
    `Update store catalog v${catalog.version}`
  );

  return result;
}
