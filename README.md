# متجر النادر للعزل والبناء — دليل النشر على GitHub Pages

هذا المجلد (`store`) يحتوي على المتجر الكامل + لوحة تحكم الإدارة، جاهز للنشر المجاني 100% على **GitHub Pages** مع زر **نشر تلقائي إلى GitHub** وإشعار تلقائي للزبائن بوجود تحديثات جديدة.

---

## 1. رفع المتجر على GitHub Pages (مجاناً في 3 دقائق)

1. ادخل إلى حسابك على [GitHub](https://github.com) وأنشئ مستودعاً جديداً (New Repository) باسم مثلاً `nader-store` واجعله **Public**.
2. ارفع **محتويات مجلد `store` فقط** (`index.html`, `admin.html`, `assets/`, `css/`, `data/`, `js/`, `.nojekyll`) إلى المستودع (لا ترفع مجلد الدردشة الشخصي).
3. ادخل إلى **Settings** داخل المستودع ← من القائمة اليسرى اختر **Pages**.
4. تحت **Build and deployment**:
   - Source: `Deploy from a branch`
   - Branch: `main` — Folder: `/ (root)`
   - اضغط **Save**.
5. خلال دقيقة سيظهر رابط المتجر الدائم مثل:
   - رابط الزبائن: `https://YOUR-USERNAME.github.io/nader-store/`
   - رابط لوحة تحكم نادر: `https://YOUR-USERNAME.github.io/nader-store/admin.html`

---

## 2. تفعيل زر «نشر التحديثات على GitHub» في لوحة التحكم

حتى يستطيع نادر تعديل الأسعار وإضافة المنتجات والصور من موبايله والضغط على زر واحد لتحديث الموقع لكل الزبائن:

1. من حساب GitHub ← اضغط على صورتك الشخصية ← **Settings**.
2. من أسفل القائمة اليسرى اختر **Developer settings** ← **Personal access tokens** ← **Fine-grained tokens**.
3. اضغط **Generate new token**:
   - **Token name:** `nader-store-admin`
   - **Expiration:** اختر المدة المناسبة (مثلاً 1 year).
   - **Repository access:** اختر **Only select repositories** ← حدد مستودع `nader-store` فقط.
   - **Permissions ← Repository permissions ← Contents:** غيّرها إلى **Read and write**.
4. اضغط **Generate token** وانسخ المفتاح (`github_pat_...`).
5. افتح `admin.html` ← الرمز الافتراضي **`1234`** (غيّره فوراً من تبويب الإعدادات) ← انتقل لتبويب **«الإعدادات والربط مع GitHub»** ← أدخل اسم المستخدم واسم المستودع والفرع `main` والمفتاح ← اضغط **فحص الاتصال الآن** ثم **حفظ**.

من الآن فصاعداً: أي تعديل يضغط بعده نادر **«🚀 نشر التحديثات على GitHub»** يُرفع تلقائياً إلى GitHub، وخلال 15–30 ثانية يظهر لكل الزبائن تلقائياً (وإذا كان الزبون فاتحاً الموقع لحظة التحديث يظهر له شريط **«تم تحديث المنتجات والأسعار — حدّث الصفحة الآن»**).
