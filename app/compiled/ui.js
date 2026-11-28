"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_1 = require("./data");
const art_1 = require("./art");
const store_1 = require("./store");
const adventure_1 = require("./adventure");
const hero_1 = require("./hero");
const governance_1 = require("./governance");
const journey_1 = require("./journey");
const routes_1 = require("./routes");
const $ = (s) => document.querySelector(s);
const storage = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) };
let loaded = (0, store_1.load)(storage), state = loaded.state, route = (0, routes_1.resolve)(location.hash).route, detail = 'CTIE-F001', notice = '', storageOK = loaded.status !== 'unavailable', protectInvalid = loaded.status === 'invalid';
const tr = (en, ar) => state.lang === 'ar' ? ar : en;
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b = (label, action, val = '', disabled = false, cls = '') => `<button type="button" class="${cls}" data-action="${action}" data-value="${esc(val)}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
const go = (id, label) => b(label, 'route', id, false, 'secondary');
const section = (title, body) => `<section class="panel"><h2>${esc(title)}</h2>${body}</section>`;
const note = (s) => `<p class="muted">${esc(s)}</p>`;
const dog = () => (0, store_1.activeDog)(state);
const localized = (v) => v[state.lang];
function save() { if (protectInvalid) {
    storageOK = false;
    notice = tr('Invalid original backup retained. Export this session or explicitly import/erase before saving locally.', 'تم الاحتفاظ بالنسخة الأصلية غير الصالحة. صدّر هذه الجلسة أو استورد أو امسح البيانات قبل الحفظ المحلي.');
    return;
} storageOK = (0, store_1.persist)(storage, state); notice = storageOK ? '' : tr('Local storage unavailable; export a backup before leaving.', 'الحفظ المحلي غير متاح؛ صدّر نسخة قبل المغادرة.'); }
function nav(id) { route = id; location.hash = id; render(); $('#main').focus(); }
function action(a) { dog().adventure = (0, adventure_1.reduce)(dog().adventure, a); save(); render(); }
const navItems = [['H01', 'Guild', 'النقابة'], ['A01', 'Adventure', 'المغامرة'], ['L01', 'Practice', 'التدريب'], ['J01', 'Journey', 'الرحلة'], ['D01', 'Hero', 'البطل']];
const worldNames = [['Royal Academy of Good Beginnings', 'الأكاديمية الملكية للبدايات'], ['Kingdom of Everyday Manners', 'مملكة السلوك اليومي'], ['Great Outdoor Expedition', 'الرحلة الكبرى في الخارج'], ['Social Confidence Kingdom', 'مملكة الثقة الاجتماعية'], ['Body Care Palace', 'قصر العناية بالجسم'], ['Home Harmony Chronicles', 'حكايات التناغم المنزلي'], ['Great Brain & Enrichment Expedition', 'رحلة الاستكشاف والإثراء'], ['Master of the Kingdom', 'سيّد المملكة']];
function guild() { const links = [['A01', 'Atlas', 'الأطلس', 12, 24], ['H02', 'Mission board', 'لوحة المهام', 62, 37], ['D01', 'Portrait', 'البورتريه', 70, 14], ['J04', 'Journal', 'المذكرات', 24, 62], ['L01', 'Library', 'المكتبة', 47, 36], ['T09', 'Practice bell', 'جرس التدريب', 34, 63], ['D03', 'Collections', 'المقتنيات', 77, 46], ['E01', 'Academy desk', 'مكتب الأكاديمية', 16, 76], ['S01', 'Settings door', 'باب الإعدادات', 93, 48], ['S04', 'Help lantern', 'فانوس المساعدة', 92, 13]]; return `<h1>${tr('Good Dog Guildhouse', 'مقر نقابة الكلاب الصالحة')}</h1><p class="lead">${tr('Every great dog deserves a well-trained human.', 'كل كلب رائع يستحق إنسانًا مدرّبًا جيدًا.')}</p><div class="scene guild"><img alt="${tr('Illustrated guildhouse concept', 'تصوّر مرسوم لمقر النقابة')}" src="${art_1.art['guildhouse.webp']}">${links.map(([id, en, ar, x, y], i) => `<button class="hotspot" style="left:${x}%;top:${y}%" data-action="route" data-value="${id}" aria-label="${esc(tr(en, ar))}">${i + 1}</button>`).join('')}</div>${note(tr('Painted concept plate; numbered props have equivalent navigation below.', 'لوحة تصوّر فنية؛ الأرقام لها روابط بديلة أدناه.'))}<div class="tiles">${links.map(([id, en, ar]) => go(id, tr(en, ar))).join('')}</div>`; }
function atlas() { return `<h1>${tr('Kingdom Atlas', 'أطلس المملكة')}</h1><div class="worlds">${worldNames.map(([en, ar], i) => section(`${String(i + 1).padStart(2, '0')} · ${tr(en, ar)}`, i === 0 ? `<p>${tr('The Great Biscuit Breakout', 'مغامرة البسكويت الكبرى')}</p>${go('A03', tr('Open chapters', 'افتح الفصول'))}` : note(tr('Curriculum registered · future world, not playable.', 'المنهج مسجّل · عالم مستقبلي غير قابل للعب.')))).join('')}</div>`; }
function chapterList() { const a = dog().adventure; return `<h1>${tr('The Great Biscuit Breakout', 'مغامرة البسكويت الكبرى')}</h1>${data_1.chapters.map((c, i) => section(localized(c.title), `<p>${a.routes[i] ? tr('Resolved', 'تم الحل') : i === a.chapter ? tr('Current chapter', 'الفصل الحالي') : tr('Not reached', 'لم يُفتح بعد')}</p>`)).join('')}${go('A04', a.finished ? tr('View ending', 'شاهد النهاية') : tr('Continue adventure', 'تابع المغامرة'))}`; }
function scene() { const a = dog().adventure, c = data_1.chapters[a.chapter], i = a.chapter, seen = a.clues[i], resolved = a.routes[i]; return `<h1>${esc(localized(c.title))}</h1><div class="chapterbar">${data_1.chapters.map((x, j) => `<span class="${j === i ? 'current' : ''}">${j + 1} ${a.routes[j] ? '✓' : ''}</span>`).join('')}</div><div class="scene"><img src="${art_1.art[c.art]}" alt="${esc(localized(c.title))}">${c.clues.map((x, j) => `<button class="hotspot ${seen.includes(x.id) ? 'seen' : ''}" style="left:${x.x}%;top:${x.y}%" aria-label="${esc(localized(x.label))}" data-action="inspect" data-value="${x.id}">${j + 1}</button>`).join('')}</div><div class="hero-strip"><div class="minihero">${(0, hero_1.renderHero)(dog().appearance, state.lang)}</div><span><strong>${esc(dog().name || tr('Dog Hero', 'البطل'))}</strong><br>${tr('Fictional hero · schematic art', 'بطل خيالي · رسم تخطيطي')}</span></div>${section(tr('Scene', 'المشهد'), `<p class="dialogue">${esc(localized(c.intro))}</p>`)}${section(`${tr('Clues', 'الأدلة')} ${seen.length}/3`, c.clues.map(x => `<div class="clue">${b(localized(x.label), 'inspect', x.id, false, 'secondary')}${seen.includes(x.id) ? `<p>${esc(localized(x.text))}</p>` : ''}</div>`).join(''))}${section(tr('Decision', 'القرار'), `<p>${esc(localized(c.puzzle))}</p>${i === 1 ? `<p>${tr('Selector destination', 'وجهة المؤشر')}: ${esc([tr('Archive', 'الأرشيف'), tr('Return', 'الإرجاع'), tr('Forward', 'الأمام')][a.selector])}</p>${b(tr('Rotate selector', 'أدر المؤشر'), 'rotate', '', !!resolved)}` : ''}${c.options.map(o => b(localized(o.label), 'choose', o.id, !!resolved || seen.length !== 3)).join('')}${seen.length < 3 ? note(tr('Inspect all three clues first.', 'افحص الأدلة الثلاثة أولًا.')) : ''}${a.last ? `<p role="status" class="result">${esc(a.last === 'wrong_selector' ? tr('The selector points to the wrong destination. Inspect the dispatch clue.', 'المؤشر في اتجاه خاطئ. راجع دليل الشحنة.') : localized(c.options.find(o => o.id === a.last).reply))}</p>` : ''}${resolved ? `<p><strong>${esc(localized(c.reward))}</strong></p>${i < 3 ? b(tr('Continue to next chapter', 'تابع إلى الفصل التالي'), 'next') : section(tr('The mystery is solved', 'تم حل اللغز'), `<p>${esc(localized(c.exit))}</p>${go('H01', tr('Return to Guildhouse', 'العودة للنقابة'))}`)}` : ''}`)}${note(tr('Fictional progress only. No dog practice, skill evidence or training certificate.', 'تقدّم خيالي فقط. لا تدريب حقيقي أو دليل مهارة أو شهادة.'))}`; }
const fields = { size: ['Size', 'الحجم'], body: ['Body length', 'طول الجسم'], depth: ['Body depth', 'عمق الجسم'], legs: ['Leg length', 'طول الساقين'], muzzle: ['Muzzle', 'الخطم'], ears: ['Ears', 'الأذنان'], tail: ['Tail', 'الذيل'], tailLength: ['Tail length', 'طول الذيل'], coat: ['Coat texture', 'ملمس الفرو'], markings: ['Markings', 'العلامات'], base: ['Coat color', 'لون الفرو'], secondary: ['Marking color', 'لون العلامات'], eyes: ['Eye color', 'لون العين'], collar: ['Collar', 'الطوق'], tag: ['Tag', 'الميدالية'], garment: ['Garment', 'الملابس'], head: ['Headpiece', 'غطاء الرأس'], frame: ['Frame', 'الإطار'] };
const arabicOptions = { small: 'صغير', medium: 'متوسط', large: 'كبير', compact: 'قصير', regular: 'متوسط', long: 'طويل', slim: 'نحيف', deep: 'عميق', short: 'قصير', upright: 'قائمة', semi: 'شبه قائمة', drop: 'متدلية', asymmetric: 'غير متماثلة', straight: 'مستقيم', plume: 'كثيف', curl: 'ملتف', smooth: 'ناعم', curly: 'مجعد', none: 'بدون', chest: 'صدر', saddle: 'ظهر', mask: 'وجه', points: 'أطراف' };
const labelField = (k) => tr(...fields[k]);
function select(label, id, value, entries, attr = 'field') { return `<label>${esc(label)}<select data-${attr}="${esc(id)}">${entries.map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`; }
function studio(wardrobe = false) { const d = dog(), a = d.appearance; return `<h1>${tr('Royal Portrait Atelier', 'المرسم الملكي')}</h1><div class="atelier"><div class="preview">${(0, hero_1.renderHero)(a, state.lang)}<h2>${esc(d.name || tr('My hero', 'بطلي'))}</h2>${note(tr('Schematic appearance preview · not final animation art', 'معاينة تخطيطية للشكل · ليست رسومات نهائية'))}</div><section class="panel"><div class="inline">${go('D01', tr('Appearance', 'الشكل'))}${go('D02', tr('Wardrobe', 'الملابس'))}${go('D04', tr('My dogs', 'كلابي'))}</div>${wardrobe ? `${note(tr('24 preview cosmetics; no purchase or ownership system.', '٢٤ قطعة للمعاينة فقط؛ لا شراء أو ملكية.'))}${hero_1.slots.map(k => select(labelField(k), k, a[k], [['', tr('None', 'بدون')], ...data_1.catalog.cosmetics.filter(c => c.slot.toLowerCase() === k).map(c => [c.cosmetic_id, tr(c.name_candidate, c.ar)])])).join('')}` : `<label>${tr('Hero name', 'اسم البطل')}<input maxlength="40" data-name value="${esc(d.name)}"></label>${select(tr('Starting appearance', 'الشكل الأساسي'), 'preset', d.preset, [...data_1.catalog.presets.map(p => [p.id, tr(p.en, p.ar)]), ['custom', tr('Custom', 'مخصص')]], 'preset')}${Object.entries(hero_1.options).map(([k, v]) => select(labelField(k), k, a[k], v.map(x => [x, tr(x, arabicOptions[x] || x)]))).join('')}${['base', 'secondary', 'eyes'].map(k => `<label>${esc(labelField(k))}<input type="color" data-field="${k}" value="${a[k]}"></label>`).join('')}`}${go('A03', tr('Take this hero on the adventure', 'ابدأ المغامرة بهذا البطل'))}</section></div>`; }
function profiles() { return `<h1>${tr('My dogs', 'كلابي')}</h1>${note(tr('Separate local profiles, not authenticated accounts. Each has its own appearance, story and journal.', 'ملفات محلية منفصلة وليست حسابات موثقة. لكل ملف شكل وقصة ومذكرات.'))}${state.dogs.map(d => section(d.name || tr('Unnamed hero', 'بطل بلا اسم'), b(d.id === state.active ? tr('Active profile', 'الملف الحالي') : tr('Switch to this dog', 'اختر هذا الكلب'), 'switch', d.id, d.id === state.active))).join('')}${b(tr('Create another dog', 'أضف كلبًا آخر'), 'new', '', state.dogs.length >= 30)}`; }
function library() { return `<h1>${tr('Curriculum library', 'مكتبة المنهج')}</h1><p class="blocked">${tr('All real-world practice is blocked: source reconciliation and independent approval are outstanding.', 'جميع التدريبات الواقعية غير متاحة لحين استكمال مراجعة المصادر والموافقة المستقلة.')}</p>${note(tr('Registry metadata only. English titles are retained verbatim; Arabic specialist translation is pending.', 'بيانات فهرس فقط. العناوين الإنجليزية كما وردت؛ الترجمة العربية المتخصصة قيد المراجعة.'))}<div class="inline">${go('T09', tr('Practice status', 'حالة التدريب'))}${go('S04', tr('Safety & help', 'السلامة والمساعدة'))}</div>${worldNames.map(([en, ar], i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(tr(en, ar))} (${data_1.registry.exercises.filter(e => e.world_id === `W0${i + 1}`).length})</summary>${data_1.registry.exercises.filter(e => e.world_id === `W0${i + 1}`).map(e => b(`${e.exercise_id} · ${e.title || tr('Title not recovered', 'العنوان غير مسترد')}`, 'detail', e.exercise_id, false, 'secondary')).join('')}</details>`).join('')}`; }
function skill() { const e = data_1.registry.exercises.find(x => x.exercise_id === detail); const x = (0, governance_1.decision)('none', detail); return `<h1>${esc(e.title || detail)}</h1>${section(detail, `<p class="blocked">${tr('Not available for practice', 'غير متاح للتدريب')}</p><p>${esc(e.primary_status)} · ${esc(e.publication_status)}</p>${note(tr('Source status labels are retained from the conditional freeze; they are not publication approvals.', 'حالات المصادر محفوظة من التجميد المشروط؛ وليست موافقات نشر.'))}<p>${esc(x.code)}</p>${go('L01', tr('Back to library', 'العودة للمكتبة'))}${go('S04', tr('Safety & help', 'السلامة والمساعدة'))}`)}`; }
function journey(journal = false) { const d = dog(), a = d.adventure; return `<h1>${tr(journal ? 'Personal journal' : 'Living Journey', journal ? 'المذكرات الشخصية' : 'الرحلة المستمرة')}</h1><p>${esc(d.name || tr('My hero', 'بطلي'))}</p>${journal ? '' : section(tr('Fictional adventure', 'المغامرة الخيالية'), `<p>${(0, journey_1.summary)(d).resolvedChapters}/4 ${tr('chapters resolved', 'فصول تم حلها')}</p>${go('A04', tr('Continue', 'تابع'))}`) + section(tr('Dog Skill Passport', 'جواز مهارات الكلب'), note(tr('No practical evidence is created in this build.', 'هذا الإصدار لا ينشئ أي دليل تدريب عملي.'))) + section(tr('Human Apprentice Record', 'سجل المتدرّب البشري'), note(tr('Assessment and graduation are unavailable pending approval.', 'التقييم والتخرج غير متاحين لحين الموافقة.'))) + go('J04', tr('Open journal', 'افتح المذكرات'))}${section(tr('Private local notes', 'ملاحظات محلية شخصية'), `${note(tr('Do not enter sensitive health or personal details on shared devices. Notes are not skill evidence.', 'لا تدخل معلومات شخصية أو صحية حساسة على جهاز مشترك. الملاحظات ليست دليل مهارة.'))}<label>${tr('New note', 'ملاحظة جديدة')}<textarea id="note" maxlength="1000" rows="3"></textarea></label>${b(tr('Save note', 'احفظ الملاحظة'), 'note', '', d.notes.length >= 100)}${d.notes.slice().reverse().map(n => `<article class="entry"><time>${esc(n.created.slice(0, 10))}</time><p>${esc(n.text)}</p>${b(tr('Delete note', 'احذف الملاحظة'), 'delete-note', n.id, false, 'secondary')}</article>`).join('')}`)}`; }
function help(pro = false) { return `<h1>${tr(pro ? 'Professional guidance' : 'Safety & help', pro ? 'الإرشاد المتخصص' : 'السلامة والمساعدة')}</h1><section class="urgent"><h2>${tr('Immediate danger or serious concern', 'خطر فوري أو مشكلة خطيرة')}</h2><p>${tr('If your dog has difficulty breathing, serious injury, cannot pass urine or may have swallowed something dangerous, seek urgent veterinary care. Do not wait for training, an assessment or this app.', 'إذا كان كلبك يعاني صعوبة في التنفس أو إصابة خطيرة أو لا يستطيع التبول أو ربما ابتلع شيئًا خطيرًا، اطلب رعاية بيطرية عاجلة. لا تنتظر تدريبًا أو تقييمًا أو هذا التطبيق.')}</p></section>${section(tr('Other concerns', 'مشكلات أخرى'), `<p>${tr('Stop optional activity if discomfort or withdrawal occurs. New pain or illness warrants veterinary assessment. Significant fear, aggression, guarding or separation distress warrants individualized professional support.', 'أوقف النشاط الاختياري إذا ظهر انزعاج أو انسحاب. الألم أو المرض الجديد يحتاج تقييمًا بيطريًا. الخوف الشديد أو العدوان أو حراسة الموارد أو ضيق الانفصال يحتاج دعمًا متخصصًا فرديًا.')}</p>${note(tr('General signposting only; not a diagnosis, treatment, emergency service or reviewed regional directory.', 'إرشاد عام فقط؛ ليس تشخيصًا أو علاجًا أو خدمة طوارئ أو دليلًا محليًا معتمدًا.'))}`)}`; }
function settings(privacy = false) { return `<h1>${tr(privacy ? 'Privacy and local data' : 'Settings', privacy ? 'الخصوصية والبيانات المحلية' : 'الإعدادات')}</h1>${section(tr('Local data', 'البيانات المحلية'), `<p>${tr('No account, cloud synchronization, RLS, analytics or payment service is connected. Anyone using the same browser profile may access its local data.', 'لا يوجد حساب أو مزامنة سحابية أو حماية صفوف أو تحليلات أو دفع متصل. يمكن لمستخدمي ملف المتصفح نفسه الوصول للبيانات المحلية.')}</p><div class="inline">${b(tr('Export backup', 'صدّر نسخة'), 'export')}${b(tr('Import backup', 'استورد نسخة'), 'import')}${b(tr('Erase all local data', 'امسح البيانات المحلية'), 'erase', '', false, 'danger')}</div><input type="file" accept="application/json,.json" id="import-file" hidden>${note(tr('Import replaces all local profiles after confirmation. Backups are unencrypted JSON.', 'الاستيراد يستبدل كل الملفات المحلية بعد التأكيد. النسخة غير مشفرة.'))}`)}${privacy ? '' : section(tr('Display', 'العرض'), `<label class="check"><input type="checkbox" data-motion ${state.reducedMotion ? 'checked' : ''}>${tr('Reduce motion', 'تقليل الحركة')}</label>${go('S03', tr('Privacy', 'الخصوصية'))}`)}`; }
function content() { switch (route) {
    case 'H01': return guild();
    case 'H02':
    case 'A03': return chapterList();
    case 'A01': return atlas();
    case 'A04': return scene();
    case 'L01': return library();
    case 'L02': return skill();
    case 'T09': return `<h1>${tr('Practice is unavailable', 'التدريب غير متاح')}</h1>${note(tr('All real-world protocols are blocked until source recovery and independent review. Fictional adventure remains accessible.', 'كل البروتوكولات الواقعية محجوبة حتى استرداد المصادر والمراجعة المستقلة. المغامرة الخيالية متاحة.'))}${go('S04', tr('Safety & help', 'السلامة والمساعدة'))}${go('L01', tr('Curriculum registry', 'فهرس المنهج'))}`;
    case 'D01': return studio();
    case 'D02': return studio(true);
    case 'D04': return profiles();
    case 'D03': return `<h1>${tr('Fictional collections', 'المقتنيات الخيالية')}</h1>${data_1.chapters.map(c => section(localized(c.reward), note(dog().adventure.rewards.includes(c.id) ? tr('Earned in this local story', 'تم الحصول عليها في القصة المحلية') : tr('Not yet earned', 'لم تحصل عليها بعد')))).join('')}${go('D02', tr('Preview wardrobe', 'معاينة الملابس'))}`;
    case 'J01': return journey();
    case 'J04': return journey(true);
    case 'E01': return `<h1>${tr('Human Academy', 'الأكاديمية البشرية')}</h1>${note(tr('Assessment, remediation and graduation remain disabled pending validated content. The curriculum registry is available for inspection.', 'التقييم والمراجعة والتخرج غير متاحة لحين اعتماد المحتوى. يمكن الاطلاع على الفهرس.'))}${go('L01', tr('Curriculum registry', 'فهرس المنهج'))}`;
    case 'S01': return settings();
    case 'S03': return settings(true);
    case 'S04': return help();
    case 'S05': return help(true);
} }
function render() { document.documentElement.dataset.route = route; document.documentElement.lang = state.lang; document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.dataset.motion = state.reducedMotion ? 'reduce' : 'system'; $('#nav').innerHTML = navItems.map(([id, en, ar]) => `<button data-action="route" data-value="${id}" ${route === id ? 'aria-current="page"' : ''}>${tr(en, ar)}</button>`).join(''); $('#language').textContent = state.lang === 'ar' ? 'English' : 'العربية'; $('#help').textContent = tr('Urgent help', 'مساعدة عاجلة'); $('#subtitle').textContent = tr('Local development preview • not a released training app', 'نسخة تطوير محلية • ليست تطبيق تدريب منشور'); $('#main').innerHTML = content(); $('#status').textContent = notice || (!storageOK ? tr('Local storage unavailable.', 'الحفظ المحلي غير متاح.') : ''); }
function updateField(k, v) { const d = dog(); if (![...Object.keys(hero_1.options), ...hero_1.slots, 'base', 'secondary', 'eyes'].includes(k))
    return; d.appearance = (0, hero_1.normalizeAppearance)({ ...d.appearance, [k]: v }, d.preset); if (!hero_1.slots.includes(k))
    d.preset = 'custom'; save(); render(); }
function exportState() { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.href = url; a.download = 'human-fetch-local-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
document.addEventListener('click', e => { const el = e.target.closest('button[data-action]'); if (!el || el.disabled)
    return; const a = el.dataset.action, v = el.dataset.value || ''; switch (a) {
    case 'route':
        if (routes_1.routes.includes(v))
            nav(v);
        break;
    case 'inspect':
    case 'rotate':
    case 'choose':
    case 'next':
        action({ type: a, id: v });
        break;
    case 'detail':
        if (data_1.registry.exercises.some(x => x.exercise_id === v)) {
            detail = v;
            nav('L02');
        }
        break;
    case 'new':
        if (state.dogs.length < 30) {
            const d = (0, store_1.newDog)();
            state.dogs.push(d);
            state.active = d.id;
            save();
            nav('D01');
        }
        break;
    case 'switch':
        if (state.dogs.some(d => d.id === v)) {
            state.active = v;
            save();
            nav('D01');
        }
        break;
    case 'note': {
        const n = $('#note').value.trim();
        if ((0, journey_1.addNote)(dog(), n)) {
            save();
            render();
        }
        break;
    }
    case 'delete-note':
        if (confirm(tr('Delete this note?', 'احذف هذه الملاحظة؟'))) {
            (0, journey_1.deleteNote)(dog(), v);
            save();
            render();
        }
        break;
    case 'export':
        exportState();
        break;
    case 'import':
        $('#import-file').click();
        break;
    case 'erase':
        if (confirm(tr('Erase all local profiles and story progress?', 'مسح كل الملفات والتقدم المحلي؟'))) {
            try {
                storage.removeItem(store_1.key);
            }
            catch {
                notice = tr('Storage could not be erased.', 'تعذر مسح الحفظ.');
                $('#status').textContent = notice;
                return;
            }
            protectInvalid = false;
            state = (0, store_1.fresh)();
            save();
            nav('H01');
        }
        break;
} });
document.addEventListener('change', async (e) => { const el = e.target; if (el.hasAttribute('data-name')) {
    dog().name = el.value.slice(0, 40);
    save();
    $('#status').textContent = notice;
}
else if (el.hasAttribute('data-preset')) {
    const d = dog(), p = data_1.catalog.presets.find(x => x.id === el.value);
    if (p) {
        const keep = Object.fromEntries(hero_1.slots.map(k => [k, d.appearance[k]]));
        d.appearance = (0, hero_1.normalizeAppearance)({ ...p, ...keep }, p.id);
        d.preset = p.id;
    }
    else
        d.preset = 'custom';
    save();
    render();
}
else if (el.dataset.field)
    updateField(el.dataset.field, el.value);
else if (el.hasAttribute('data-motion')) {
    state.reducedMotion = el.checked;
    save();
    render();
}
else if (el.id === 'import-file' && el.files?.[0]) {
    const f = el.files[0];
    let s = null;
    try {
        if (f.size <= 1000000)
            s = (0, store_1.decode)(await f.text());
    }
    catch { }
    if (!s) {
        notice = tr('Invalid backup; existing data unchanged.', 'نسخة غير صالحة؛ البيانات الحالية لم تتغير.');
        render();
        return;
    }
    if (confirm(tr('Replace all local profiles with this backup?', 'استبدال كل الملفات المحلية بهذه النسخة؟'))) {
        protectInvalid = false;
        state = s;
        save();
        nav('H01');
    }
    else
        el.value = '';
} });
$('.skip').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); });
$('#language').addEventListener('click', () => { state.lang = state.lang === 'en' ? 'ar' : 'en'; save(); render(); });
$('#help').addEventListener('click', () => nav('S04'));
window.addEventListener('hashchange', () => { const r = (0, routes_1.resolve)(location.hash); if (!r.unavailable && r.route === route)
    return; route = r.route; if (r.unavailable)
    notice = tr('That route is not implemented in this build.', 'هذا المسار غير منفذ في هذا الإصدار.'); render(); });
if (loaded.status === 'invalid')
    notice = tr('Saved data is invalid; an empty session was opened. Export or recover the original before saving changes.', 'البيانات المحفوظة غير صالحة؛ تم فتح جلسة جديدة. استرد النسخة الأصلية قبل حفظ التغييرات.');
if ((0, routes_1.resolve)(location.hash).unavailable)
    notice = tr('That route is not implemented in this build.', 'هذا المسار غير منفذ في هذا الإصدار.');
render();

}