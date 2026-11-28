"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const backend_1 = require("./backend");
const data_1 = require("./data");
const hero_1 = require("./hero");
const root = document.querySelector('#cloud');
let lang = 'en', api = null, user = '', house = '', dog = null, snap = null;
const tr = (e, a) => lang === 'en' ? e : a;
function el(tag, text = '', parent = root) { const v = document.createElement(tag); v.textContent = text; parent.append(v); return v; }
function field(label, type = 'text', parent = root) { const l = el('label', label, parent), i = el('input', '', l); i.type = type; return i; }
function btn(text, fn, parent = root) { const b = el('button', text, parent); b.type = 'button'; b.onclick = async () => { if (root.dataset.busy === 'yes')
    return; root.dataset.busy = 'yes'; const buttons = [...Array.from(root.querySelectorAll('button'))]; buttons.forEach(x => x.disabled = true); try {
    await fn();
}
catch (e) {
    el('p', e instanceof Error ? e.message : 'Request failed');
}
finally {
    root.dataset.busy = 'no';
    buttons.forEach(x => x.disabled = false);
} }; return b; }
function start() { root.replaceChildren(); document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.lang = lang; el('h1', tr('Isolated staging console', 'واجهة اختبار الخادم المنفصل')); el('p', tr('No configured deployment. Only use a confirmed dedicated HUMAN, FETCH! staging project. Local progress is never uploaded.', 'لا يوجد نشر متصل مسبقًا. استخدم مشروع اختبار مخصصًا فقط. لا تُرفع البيانات المحلية.')); btn(lang === 'en' ? 'العربية' : 'English', () => { lang = lang === 'en' ? 'ar' : 'en'; start(); }); const ref = field('Staging project ref'), key = field('Publishable key'), email = field('Email', 'email'), pass = field('Password', 'password'); const adult = field(tr('I am an adult', 'أقر بأنني بالغ'), 'checkbox'); btn(tr('Sign in and enroll', 'دخول وتسجيل'), async () => { if (!adult.checked)
    throw Error('Adult attestation required'); api = new backend_1.StagingBackend({ environment: 'isolated-hf-staging', projectRef: ref.value.trim(), publishableKey: key.value.trim() }); user = await api.signIn(email.value, pass.value); pass.value = ''; await api.enroll(true, lang); await home(); }); }
async function home() { if (!api)
    return; root.replaceChildren(); dog = null; snap = null; el('h1', tr('Staging households', 'الأسر في بيئة الاختبار')); el('p', user); btn(tr('Sign out', 'تسجيل الخروج'), async () => { try {
    await api.signOut();
}
finally {
    api = null;
    user = '';
    house = '';
    dog = null;
    snap = null;
    start();
} }); const n = field(tr('Household name', 'اسم الأسرة')); btn(tr('Create household', 'إنشاء أسرة'), async () => { await api.createHousehold(n.value); await home(); }); const inv = field('Invitation ID'); btn(tr('Accept invitation', 'قبول الدعوة'), async () => { await api.accept(inv.value); await home(); }); for (const h of await api.households())
    btn(h.label, async () => { house = h.id; await dogs(); }); }
async function dogs() { root.replaceChildren(); el('h1', tr('Dogs', 'الكلاب')); btn(tr('Back', 'رجوع'), home); const target = field('Target adult account UUID'); btn(tr('Invite', 'دعوة'), async () => { el('p', 'Invitation ID: ' + await api.invite(house, target.value)); }); btn(tr('Revoke member', 'إلغاء العضوية'), async () => { await api.revoke(house, target.value); el('p', tr('Request processed', 'تم تنفيذ الطلب')); }); const name = field(tr('Dog name', 'اسم الكلب')); btn(tr('Create dog', 'إنشاء كلب'), async () => { await api.createDog(house, name.value, 'baladi', (0, hero_1.normalizeAppearance)(null)); await dogs(); }); for (const d of await api.dogs(house))
    btn(d.name, async () => { dog = d; snap = await api.snapshot(d.id); await view(); }); }
async function view() { if (!dog || !snap)
    return; root.replaceChildren(); const d = dog, s = snap.state, c = data_1.chapters[s.chapter]; el('h1', d.name); btn(tr('Back', 'رجوع'), dogs); const p = el('div'); p.innerHTML = (0, hero_1.renderHero)((0, hero_1.normalizeAppearance)(d.appearance, d.preset), lang); const n = field(tr('Name', 'الاسم')); n.value = d.name; const sel = el('select'); for (const item of data_1.catalog.presets) {
    const o = el('option', item[lang], sel);
    o.value = item.id;
    o.selected = item.id === d.preset;
} const custom = el('option', tr('Custom', 'مخصص'), sel); custom.value = 'custom'; custom.selected = d.preset === 'custom'; btn(tr('Save profile', 'حفظ الملف'), async () => { await api.updateDog(d, n.value, sel.value, (0, hero_1.normalizeAppearance)(sel.value === d.preset ? d.appearance : null, sel.value)); dog = (await api.dogs(house)).find(x => x.id === d.id); await view(); }); el('h2', c.title[lang]); el('p', c.intro[lang]); const action = async (type, id = '') => { snap = await api.action(d.id, snap.revision, crypto.randomUUID(), { type, id }); await view(); }; for (const clue of c.clues) {
    btn(clue.label[lang], () => action('inspect', clue.id));
    if (s.clues[s.chapter].includes(clue.id))
        el('p', clue.text[lang]);
} if (s.chapter === 1 && !s.routes[1])
    btn(tr('Rotate selector', 'تدوير المؤشر') + ' ' + s.selector, () => action('rotate')); if (!s.routes[s.chapter] && s.clues[s.chapter].length === c.clues.length)
    for (const o of c.options)
        btn(o.label[lang], () => action('choose', o.id)); if (s.last) {
    const o = c.options.find(x => x.id === s.last);
    el('p', o ? o.reply[lang] : tr('Selector mismatch', 'المؤشر غير مطابق'));
} if (s.routes[s.chapter] && s.chapter < 3)
    btn(tr('Next chapter', 'الفصل التالي'), () => action('next')); if (s.finished)
    el('h2', tr('Story complete', 'اكتملت القصة')); el('p', tr('Fictional rewards: ', 'مكافآت خيالية: ') + s.rewards.length); btn(tr('Refresh authoritative state', 'تحديث الحالة من الخادم'), async () => { snap = await api.snapshot(d.id); await view(); }); el('h2', tr('Journal', 'المذكرات')); const note = field(tr('Private household note', 'ملاحظة خاصة بالأسرة')); btn(tr('Save note', 'حفظ الملاحظة'), async () => { await api.addNote(d.id, crypto.randomUUID(), note.value); await view(); }); for (const row of await api.notes(d.id)) {
    el('p', row.body);
    if (row.author_id === user)
        btn(tr('Delete own note', 'حذف ملاحظتي'), async () => { await api.deleteNote(d.id, row.id); await view(); });
} el('p', tr('All practical training remains blocked.', 'جميع التدريبات العملية محجوبة.')); }
start();

