/* الميزان — الواجهة */
'use strict';
/* معلمات خارج الهيئة طوال العام (إجازة): لا تظهر أعمالهن ولا أسماؤهن في الغياب — عرضاً فقط، دون حذف أي سجل من الجدول */
const STAFF_GONE = ['وضحى الهاجري', 'لينا شقير'];
/* التقارير الموقّعة المحفوظة: إخفاء اسمي المعلمتين من سطور الغياب عند العرض فقط (النسخة المحفوظة لا تُمس) */
function goneSnap(o) {
  const fx = t => { let x = String(t); STAFF_GONE.forEach(n => { const e = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    x = x.replace(new RegExp('\\s*ولم تتم زيارة:\\s*' + e + '\\.', 'g'), '').replace(new RegExp('،\\s*وغياب:\\s*أ\\.\\s*' + e + '(?=[؛.]|$)', 'g'), '').replace(new RegExp('(وغياب:\\s*)أ\\.\\s*' + e + '،\\s*', 'g'), '$1').replace(new RegExp('،\\s*أ\\.\\s*' + e + '(?=[؛.،]|$)', 'g'), '')
      .replace(new RegExp('(ولم تتم زيارة:[^.]*?)،\\s*' + e, 'g'), '$1').replace(new RegExp('(ولم تتم زيارة:\\s*)' + e + '،\\s*', 'g'), '$1'); }); return x; };
  const walk = v => typeof v === 'string' ? fx(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, walk(w)])) : v;
  try { return walk(o); } catch (e) { return o; }
}
/* استمارة المنسقة على النموذج الأصلي في الدليل الإرشادي: سلّمها يبدأ من «مستكملة وفاعلة» (لا عمود «مبتكرة»)،
   فأي تقدير «مبتكرة» قديم في زيارات المنسقات يُقرأ «مستكملة وفاعلة» */
/* منسقات واعيات بالسلّم (يميّزن «مبتكرة» بدقة): يبقى لهن عمود «مبتكرة» ويُحسب كما هو — بقرار النائب الأكاديمي */
const CV_AWARE_DEPTS = ['الرياضيات', 'اللغة العربية', 'الكيمياء'];
const cvAware = dept => CV_AWARE_DEPTS.includes(dept);
function coordRt(r) { if (!r || !r.d || !r.d.rt || !(r.item === 'V' || (r.item === 'TVR' && r.d.src === 'V')) || cvAware(r.dept)) return r;
  if (!Object.values(r.d.rt).some(v => +v === 0)) return r; const rt = {}; Object.entries(r.d.rt).forEach(([k, v]) => rt[k] = +v === 0 ? 1 : v);
  return Object.assign({}, r, { d: Object.assign({}, r.d, { rt }) }); }
/* سجلات سبع سنابل التي وصلت بلا اسم معلمة (مثل قسم المهارات الحياتية): تُنسب إلى معلمة القسم التي تدرّس الشعبة نفسها، إن كانت واحدة فقط */
function sabFillT(L, staff) {
  const secs = s => String(s.secs || '').split(/[،,\s]+/).filter(Boolean);
  return (L || []).map(r => {
    if (!r || !r.d || r.d.t || r.d.src !== 'sab3' || !r.d.s) return r;
    const m = (staff || []).filter(s => s.dept === r.dept && secs(s).includes(String(r.d.s)));
    return m.length === 1 ? Object.assign({}, r, { d: Object.assign({}, r.d, { t: m[0].name }) }) : r;
  });
}
function staffGone(L) {
  const gone = n => STAFF_GONE.includes(String(n || '').trim());
  /* قسم الفيزياء: لا تظهر حصص الاحتياط والتبديل الواردة من منصة انضباط (بطلب النائب الأكاديمي 28/11)؛ المعتمد ما تسجّله المعلمات */
  const indPhy = r => r && /^ind_/.test(String(r.id || '')) && /فيزياء/.test(String(r.dept || ''));
  return (L || []).filter(r => !(r && r.d && gone(r.d.t)) && !indPhy(r)).map(coordRt).map(r => {
    if (!r || !r.d || !['a1', 'a2', 'a3'].some(k => gone(r.d[k]))) return r;
    const d = Object.assign({}, r.d); const A = ['a1', 'a2', 'a3'].map(k => d[k]).filter(x => x && !gone(x));
    ['a1', 'a2', 'a3'].forEach((k, i) => d[k] = A[i] || ''); return Object.assign({}, r, { d });
  });
}

let REF = null;
const S = { token: null, user: null, periods: [], cal: [], pd: [], staff: [], coords: [], records: [], reports: [], dept: null, period: null, view: 'home', edit: null };
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const isAdmin = () => S.user && S.user.role === 'admin';
const isViewer = () => S.user && S.user.role === 'viewer';
const P = () => S.periods.find(p => p.name === S.period) || S.periods[0];
const fmtPct = v => v == null ? '—' : Math.round(v * 100) + '%';

/* ما وصل من سبع سنابل لقسم المنسقة في الفترة: يظهر في أيقونة «إجراءات رفع التحصيل» للاطلاع، وينعكس في التقرير تلقائياً */
function raSabHTML(p) {
  const L = S.records.filter(r => r.dept === S.dept && ['SEN', 'SFB', 'SAC', 'SRF'].includes(r.item) && r.d && inP(r.date, p));
  const K = { SEN: 'حصص إثرائية', SFB: 'تغذية راجعة', SAC: 'أنشطة وتعلّم أقران', SRF: 'تعزيز وشهادات' };
  if (!L.length) return '<div class="note">لم يصل من سبع سنابل إجراءات لمعلمات القسم في هذه الفترة بعد.</div>';
  const by = {}; L.forEach(r => { const t = r.d.t || '—'; by[t] = by[t] || {}; by[t][r.item] = (by[t][r.item] || 0) + 1; });
  return `<div class="card"><h2>وصل تلقائياً من سبع سنابل <span class="sub">${L.length} إجراء في هذه الفترة · يظهر في التقرير دون إعادة كتابته</span></h2><div class="tbl"><table class="t"><thead><tr><th>المعلمة</th>${Object.values(K).map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${Object.entries(by).map(([t, c]) => `<tr><td>${esc(t)}</td>${Object.keys(K).map(k => `<td style="text-align:center">${c[k] || '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}

function toast(msg, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4500 : 2600); }
function busy(on) { let b = $('#busy'); if (on && !b) { b = document.createElement('div'); b.id = 'busy'; b.className = 'loading'; b.innerHTML = '<div class="spin"></div>'; document.body.appendChild(b); } if (!on && b) b.remove(); }
async function call(a, p) { busy(true); try { return await API.call(a, p); } catch (e) { toast(e.message, 1); throw e; } finally { busy(false); } }

/* ------------------------------------------------------------------ الإقلاع */
async function start() {
  REF = await fetch('data/ref.json?v=' + (window.MIZAN_V || Date.now())).then(r => r.json());
  await plansLoad();
  const tok = sessionStorage.getItem('mizan_tok');
  if (tok) { S.token = tok; try { await boot(); return; } catch (e) { sessionStorage.removeItem('mizan_tok'); } }
  renderLogin();
}
async function boot() {
  const j = await call('boot');
  S.bootAt = Date.now();
  S.sv = j.sv || 0; S.sab = j.sab || null;
  Object.assign(S, { user: j.user, periods: j.periods, cal: j.cal, pd: j.pd, staff: j.staff, coords: j.coords || [], records: staffGone(sabFillT(j.records, j.staff)), reports: j.reports, indibatAt: j.indibatAt || '', stuN: j.stuN || 0, acts: j.acts || [], staffAll: j.staffAll || [], students: j.students || [] });
  const t = today(); const cur = S.periods.find(p => t >= p.from && t <= p.to) || [...S.periods].reverse().find(p => p.from <= t) || S.periods[0];
  S.period = S.period || (cur && cur.name);
  S.dept = S.dept || (isAdmin() ? null : S.user.dept[0]);
  // أخصائية الأنشطة ليست منسقة قسم: تُفصل عن لوحات المنسقات وتفتح على ملفها مباشرة
  S.actUser = (S.coords || []).find(c => (c.dept || []).includes('البرامج والأنشطة')) || null;
  S.coords = (S.coords || []).filter(c => !(c.dept || []).includes('البرامج والأنشطة'));
  S.view = S.view || (typeof isSec === 'function' && isSec() ? 's_prq' : typeof isAct === 'function' && isAct() ? 'n_act' : 'home');
  renderApp();
  anaLoad();
  if (/[?&#]prq=/.test(location.href) && typeof prqLvl === 'function' && prqLvl()) { S.view = 'a_prq'; refresh(); }
  setTimeout(() => { try { prqCelebrate(); } catch (e) {} try { prqAlert(); } catch (e) {} }, 600);
}

/* نتائج تحليل سبع سنابل (تحصيل الشعب) لاستمارة الحضور الصفي: تُجلب من الخادم وتُحفظ على هذا المتصفح (تتجدد كل 3 ساعات) */
async function anaLoad(force) {
  if (!S.user || S.user.role === 'teacher') return;
  try { const at = +(localStorage.getItem('mz_anaAt') || 0); if (!force && localStorage.getItem('sab3_tahleel_v1') && Date.now() - at < 3 * 3600e3) return; } catch (e) { return; }
  try { const j = await call('ana'); if (j && j.t && /"cur"/.test(j.t)) { localStorage.setItem('sab3_tahleel_v1', j.t); localStorage.setItem('mz_anaAt', String(Date.now())); } } catch (e) { console.warn('ana', e); }
}

/* ------------------------------------------------------------------ الدخول */
/* حالة الربط مع سبع سنابل (للنائب الأكاديمي): هل نُشر كود الخادم الأخير؟ وكم إجراءً وصل من كل نوع؟ */
const SV_NEED = 12;
function sabHealthHTML() {
  if (!isAdmin()) return '';
  if ((S.sv || 0) < SV_NEED) return `<div class="card" style="border:2px solid #B3261E;background:#FFF4F2"><h2 style="color:#B3261E;margin:0 0 6px">⚠️ كود الخادم في Apps Script ليس الأخير</h2>
    <div style="font-size:14px;line-height:1.9">لهذا لا تصل إجراءات المعلمات من سبع سنابل إلى التقارير. انسخي ملف «كود الميزان Code.gs» الأخير، ثم في Apps Script: الصقيه مكان الكود كله ← <b>Save</b> ← <b>Deploy</b> ← <b>Manage deployments</b> ← ✏️ <b>Edit</b> ← Version: <b>New version</b> ← <b>Deploy</b>. يختفي هذا التنبيه تلقائيًا بعد النشر الصحيح.</div></div>`;
  const n = (S.sab && S.sab.n) || {}, err = S.sab && S.sab.err;
  const L = [['SAC', 'الأنشطة وتعلّم الأقران'], ['SFB', 'التغذية الراجعة'], ['SEN', 'الحصص الإثرائية'], ['SRF', 'التعزيز'], ['SAN', 'تحليل النتائج'], ['TPA', 'التواصل مع أولياء الأمور'], ['SRQ', 'قراءات النتائج المعتمدة']];
  const tot = L.reduce((a, [k]) => a + (n[k] || 0), 0);
  return `<div class="card" style="border-right:4px solid ${!tot ? '#B3261E' : err ? '#946410' : '#2E7D4F'}"><h2 style="margin:0 0 6px">🌾 الربط مع سبع سنابل ${!tot ? '<span style="color:#B3261E;font-size:13px">— متعطّل</span>' : err ? '<span style="color:#946410;font-size:13px">— يعمل من آخر نسخة محفوظة</span>' : '<span style="color:#2E7D4F;font-size:13px">— يعمل ✓</span>'}</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${L.map(([k, t]) => `<span class="chip" style="background:${n[k] ? '#E4F3EA' : '#F4F4F6'}">${t}: <b>${n[k] || 0}</b></span>`).join('')}</div>
    ${err ? `<div style="margin-top:8px;color:#B3261E;font-size:13px">ملاحظة: ${esc(err)}</div>` : ''}</div>`;
}

function renderLogin() {
  document.body.innerHTML = `
  <div class="login pattern">
    <div class="card">
      <img class="logo" src="assets/logo.png" alt="">
      <h1 class="brand-name">الميزان</h1>
      <div class="brand-tag">ميزان تربوي</div>
      <div class="brand-school">مدرسة الشيماء الثانوية للبنات · ${REF.YEAR}</div>
      ${API.live() ? '' : '<div class="note warn" style="text-align:right">وضع المعاينة: بيانات وأسماء خيالية للتجربة فقط. جرّبي 1111 للمنسقة أو 000000 للإدارة.</div>'}
      <div>أدخلي رقمك السري</div>
      <div class="pin-dots" id="dots"></div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button class="act" data-k="del">مسح</button><button data-k="0">0</button><button class="act" data-k="ok">دخول</button></div>
      <div class="err" id="err"></div>
      <div class="foot">الدخول برقمك السري فقط · لا يمكن لأحد التعبئة أو التوقيع نيابةً عنك</div>
    </div>
  </div>`;
  let pin = '';
  const draw = () => { $('#dots').innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<span class="${i < pin.length ? 'on' : ''}"></span>`).join(''); };
  const go = async () => {
    if (pin.length < 4) return;
    $('#err').textContent = '';
    try { const j = await API.call('login', { pin, app: 'mizan' }); S.token = j.token; sessionStorage.setItem('mizan_tok', j.token); await boot(); }
    catch (e) { $('#err').textContent = e.message; pin = ''; draw(); }
  };
  $$('.pad button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'del') pin = pin.slice(0, -1); else if (k === 'ok') return go(); else if (pin.length < 8) pin += k; draw(); });
  document.onkeydown = e => { if (!$('#dots')) return; if (/^\d$/.test(e.key) && pin.length < 8) { pin += e.key; draw(); } else if (e.key === 'Backspace') { pin = pin.slice(0, -1); draw(); } else if (e.key === 'Enter') go(); };
  draw();
}
async function logout() { try { await API.call('logout'); } catch (e) {} sessionStorage.removeItem('mizan_tok'); location.reload(); }

/* ------------------------------------------------------------------ الإطار */
const ICON = {
  home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h4"/></svg>',
  chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  dot: '<svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="currentColor" opacity=".6"/></svg>',
  scale: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/></svg>',
  user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.5l1.1-6L3.4 9.3l6-.8z"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
};
/* عدّاد البند في لوحة القسم: ما سجّلته المنسقة + ما سجّلته معلمات القسم في صفحاتهن (الزيارات التبادلية، الأنشطة، أولياء الأمور، مصادر التعلم، الإنجازات) */
const SEC_T = { PV: ['TPV', 'TEX'], AC: ['TA'], PA: ['TPA'], LR: ['TLR'], ACH: ['TACH'] };
const secCnt = (k, per) => S.records.filter(r => (r.item === k || (SEC_T[k] || []).includes(r.item)) && r.dept === S.dept && inP(r.date, per)).length;
/* التقرير الموقّع يبقى مفتوحاً للتعديل وإعادة التوقيع حتى نهاية فترته، ويُقفل بعدها (أو باعتماد النائب) */
const repLocked = (rp, p) => !!rp && (rp.status === 'معتمد' || (rp.status === 'موقّع من المنسقة' && today() > String((p || {}).to || '9999')));
function navHTML() {
  const cnt = k => secCnt(k, P());
  if (isTeacher()) return T_navHTML();
  if (typeof isSec === 'function' && isSec()) return `<div class="grp">إذنٌ مُيسَّر</div><a class="it on" data-v="s_prq">${ICON.prq}<span>حصر الغياب والاستئذان</span></a>`;
  if (typeof isAct === 'function' && isAct()) { const it = (v, t, ic) => `<a class="it ${S.view === v ? 'on' : ''}" data-v="${v}">${ICON[ic]}<span>${t}</span></a>`;
    return `<div class="grp">ملفي</div>${it('n_act', 'ملف البرامج والأنشطة', 'act')}<div class="grp">إذنٌ مُيسَّر</div>${it('t_prq', 'طلباتي', 'prq')}`; }
  if (isAdmin()) {
    const it = (v, t, ic) => `<a class="it ${S.view === v ? 'on' : ''}" data-v="${v}">${ICON[ic]}<span>${t}</span></a>`;
    const PR = typeof isPrincipal === 'function' && isPrincipal();
    return `<div class="grp">إذنٌ مُيسَّر</div><a class="it ${S.view === 'a_prq' ? 'on' : ''}" data-v="a_prq">${ICON.prq}<span>إذنٌ مُيسَّر — الاعتماد</span>${prqPendN() ? `<span class="n">${prqPendN()}</span>` : ''}</a><a class="it ${S.view === 'a_certs' ? 'on' : ''}" data-v="a_certs">${ICON.cert}<span>شهادات الشكر والتقدير</span></a><div class="grp">البرامج والأنشطة</div>${it('n_act', 'ملف أخصائية الأنشطة', 'act')}<div class="grp">لوحة القيادة</div>${it('a_dash', 'اللوحة الشاملة', 'chart')}${it('home', 'نظرة عامة', 'home')}${it('a_compare', 'مقارنة المنسقات', 'chart')}${it('a_boards', 'لوحات التميز', 'star')}${it('a_subs', 'الاحتياط والتبديل', 'cal')}
      <div class="grp">ورشي التدريبية</div>${it('a_myws', '🎓 ورشي التدريبية', 'cert')}
      <div class="grp">التقارير</div>${it('a_reports', 'تقارير الأقسام والاعتماد', 'doc')}${it('a_anrep', 'التقارير التحليلية المطبوعة', 'chart')}<a class="it" href="https://sanabel.alshaimaa-school.com/#ijraa" target="_blank" rel="noopener" title="يفتح تقرير إجراءات رفع التحصيل الأكاديمي في سبع سنابل (الربع الأول والثاني) — تختارين القسم والربع ثم «طباعة / PDF»">${ICON.chart}<span>إجراءات رفع التحصيل (سبع سنابل) ↗</span></a>
      ${PR ? `<div class="grp">حضوري الصفي</div>${it('p_visit', 'حضور ' + (typeof prWho === 'function' ? prWho()[0] : 'مديرة المدرسة'), 'scale')}${it('p_plan', 'خطة الحضور السنوية', 'cal')}<div class="grp">للاطلاع</div>${it('a_vpvisit', 'حضور النائب الأكاديمي', 'scale')}`
        : `<div class="grp">خطتي</div>${it('a_vplan', 'خطتي الإجرائية — تحسين تعلم الطلبة', 'doc')}<div class="grp">حضوري الصفي</div>${it('a_vpvisit', 'حضور النائب الأكاديمي', 'scale')}${it('a_supv', 'توصيات التوجيه التربوي', 'doc')}${it('a_visits', 'خطة زيارات المعلمات', 'cal')}${it('a_cvisits', 'زيارات المنسقات وملاحظاتي', 'doc')}${it('p_visit', 'حضور مديرة المدرسة (اطلاع)', 'scale')}`}
      <div class="grp">المعلمات</div>${it('a_tacts', 'مبادرات المعلمات وأنشطتهن', 'star')}${it('a_trep', 'تقارير أعمال المعلمات', 'doc')}
      <div class="grp">متابعة الملفات</div>${it('a_cfiles', 'ملفات المنسقات', 'doc')}${it('a_afiles', 'ملفات الإدارية الأكاديمية', 'user')}
      ${PR ? '' : `<div class="grp">الإعدادات</div>${it('a_accounts', 'الحسابات والأرقام السرية', 'user')}${it('a_dstore', '🗄 مخزن البيانات', 'doc')}`}`;
  }
  let h = `<a class="it ${S.view === 'home' ? 'on' : ''}" data-v="home">${ICON.home}<span>الرئيسية</span></a>`;
  GROUPS.forEach(g => {
    h += `<div class="grp">${g.t}</div>`;
    if (g.id === 'visits') h += `<a class="it ${S.view === 'c_visit' ? 'on' : ''}" data-v="c_visit">${ICON.scale || ICON.dot}<span>الحضور الصفي وخطة الربع</span></a>`;
    SECTIONS.filter(s => s.g === g.id && s.k !== 'V').forEach(s => { const n = cnt(s.k); h += `<a class="it ${S.view === 'sec:' + s.k ? 'on' : ''}" data-v="sec:${s.k}">${ICON.dot}<span>${s.t}</span>${n ? `<span class="n">${n}</span>` : ''}</a>`; });
  });
  if (S.user.role === 'coord') { const nn = k => S.records.filter(r => r.item === k && r.d && r.d.t === S.user.name && inP(r.date, curPer())).length;
    h += `<div class="grp">إذنٌ مُيسَّر</div><a class="it ${S.view === 'a_prq' ? 'on' : ''}" data-v="a_prq">${ICON.prq}<span>أذونات القسم واعتمادها</span>${prqPendN() ? `<span class="n">${prqPendN()}</span>` : ''}</a><a class="it ${S.view === 't_prq' ? 'on' : ''}" data-v="t_prq">${ICON.prq}<span>طلب إذن لي — طلباتي</span>${nn('PRQ') ? `<span class="n">${nn('PRQ')}</span>` : ''}</a><div class="grp">تكريم المعلمات</div><a class="it ${S.view === 'a_certs' ? 'on' : ''}" data-v="a_certs">${ICON.cert}<span>شهادات الشكر والتقدير</span></a><div class="grp">سجلّي الشخصي</div>` + (xmMine().length ? [['t_xcmp', 'تعويض طالباتي عن الخروج', 'XC']] : []).concat([['t_pv', 'زياراتي التبادلية', 'TPV'], ['t_ws', 'الورش وتطوير الزملاء', 'TWS'], ['t_tas', 'تكليفاتي وأعبائي', 'TAS']]).map(([v, t, k]) => { const c = k === 'XC' ? xmPend() : nn(k); return `<a class="it ${S.view === v ? 'on' : ''}" data-v="${v}">${ICON.dot}<span>${t}</span>${c ? `<span class="n">${c}</span>` : ''}</a>`; }).join(''); }
  h += `<div class="grp">المخرجات</div><a class="it ${S.view === 'c_dlog' ? 'on' : ''}" data-v="c_dlog">${ICON.chart}<span>سجل أعمال القسم (مرجع كمي)</span></a>${S.records.some(r => r.item === 'CF' && r.d && r.d.ok) ? `<a class="it ${S.view === 'c_mycf' ? 'on' : ''}" data-v="c_mycf">${ICON.doc}<span>استمارة متابعة أدائي${typeof CF_COORD_LOCK !== 'undefined' && CF_COORD_LOCK ? ' 🔒 مغلق' : ''}</span>${(typeof CF_COORD_LOCK === 'undefined' || !CF_COORD_LOCK) && S.records.some(r => r.item === 'CF' && r.d && r.d.ok && !r.d.csig) ? '<span class="n">1</span>' : ''}</a>` : ''}<a class="it ${S.view === 'report' ? 'on' : ''}" data-v="report">${ICON.doc}<span>تقرير أعمال القسم</span></a><a class="it ${S.view === 'stats' ? 'on' : ''}" data-v="stats">${ICON.chart}<span>مؤشراتي ومقارناتي</span></a><a class="it ${S.view === 'c_trep' ? 'on' : ''}" data-v="c_trep">${ICON.doc}<span>تقارير أعمال المعلمات</span></a>`;
  return h;
}
function renderApp() {
  document.body.classList.toggle('ro', !!isViewer());
  document.onkeydown = null;
  const deptSel = !isAdmin() && !isTeacher() && S.user.dept.length > 1 ? `<select id="deptSel">${S.user.dept.map(d => `<option ${d === S.dept ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>` : '';
  document.body.innerHTML = `
  <div class="app">
    <aside class="side" id="side">
      <div class="head band"><img src="assets/logo.png" alt=""><div><b>الميزان</b><small>ميزان تربوي</small></div></div>
      <nav id="nav">${navHTML()}</nav>
      <div class="who"><b>${esc(S.user.name)}</b>${isAdmin() ? (typeof isPrincipal === 'function' && isPrincipal() ? 'مديرة المدرسة' : 'نائب المدير للشؤون الأكاديمية') : (typeof isSec === 'function' && isSec()) ? 'السكرتارية' : (typeof isAct === 'function' && isAct()) ? 'أخصائية الأنشطة المدرسية' : isTeacher() ? 'معلمة ' + esc(S.user.dept.join(' و')) : 'منسقة ' + esc(S.user.dept.join(' و'))}${API.live() ? '' : ' · <span style="color:var(--tiffany)">معاينة</span>'}<br><button id="out">تسجيل الخروج</button></div>
    </aside>
    <main class="main">
      <div class="topbar"><button class="menu-btn" id="menu">☰</button><h1 id="ttl"></h1>${deptSel}<button class="btn sm" id="mzRef" title="جلب آخر ما سُجّل هنا وفي سبع سنابل" style="margin-inline-start:auto;white-space:nowrap">🔄 تحديث ومزامنة</button>
        ${isTeacher() ? '' : `<select id="perSel">${S.periods.map(p => `<option ${p.name === S.period ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`}</div>
      <div class="content" id="view"></div>
    </main>
  </div>`;
  $('#out').onclick = logout;
  $('#mzRef').onclick = async () => { const b = $('#mzRef'); b.disabled = true; b.textContent = '⏳ جارٍ التحديث…'; try { await call('sabRefresh').catch(() => {}); await boot(); toast('تم التحديث ✓ وظهر آخر ما سُجّل في الميزان وسبع سنابل'); } catch (e) { toast(e.message || 'تعذّر التحديث'); b.disabled = false; b.textContent = '🔄 تحديث ومزامنة'; } };
  $('#menu').onclick = () => $('#side').classList.toggle('open');
  if ($('#perSel')) $('#perSel').onchange = e => { S.period = e.target.value; refresh(); };
  if ($('#deptSel')) $('#deptSel').onchange = e => { S.dept = e.target.value; refresh(); };
  bindNav(); show();
}
function bindNav() { $$('#nav a.it').forEach(a => a.onclick = () => { S.view = a.dataset.v; S.edit = null; S.vpv = null; S.fopen = null; S.cvv = null; $('#side').classList.remove('open'); refresh(); }); }
function refresh() { $('#nav').innerHTML = navHTML(); bindNav(); show(); window.scrollTo(0, 0); }
function show() {
  if (typeof mzClosed === 'function' && mzClosed()) { mzCloseScreen(); return; }
  const v = S.view, el = $('#view');
  const map = { a_dstore: A_dstore, c_mycf: C_mycf, home: isAdmin() ? A_home : C_home, report: C_report, stats: C_stats, a_compare: A_compare, a_boards: A_boards, a_reports: A_reports, a_visits: A_visits, a_supv: A_supv, a_vcert: A_vcert, a_accounts: A_accounts, a_vpvisit: A_vpvisit, p_visit: P_visit, p_plan: P_plan, a_dash: A_dash, a_cfiles: A_cfiles, a_afiles: A_afiles, a_tacts: A_tacts, t_prq: T_prq, a_prq: A_prq, c_tcert: C_tcert, a_certs: A_certs, c_dlog: C_dlog, n_act: N_act, t_xcmp: T_xcmp, t_ini: T_ini, t_act: T_act, c_visit: C_visit, t_pv: T_pv, t_ws: T_ws, t_pa: T_pa, t_ach: T_ach, t_lr: T_lr, t_ds: T_ds, t_tas: T_tas, a_cvisits: A_cvisits, a_subs: A_subs, a_anrep: A_anrep, t_rep: T_rep, c_trep: C_trep, a_trep: A_trep, a_myws: A_myws, a_vplan: A_vplan };
  try {
    if (typeof isSec === 'function' && isSec()) return S_prq(el);
    if (isTeacher() && !['t_pv', 't_ws', 't_ach', 't_act', 't_lr', 't_ds', 't_tas', 't_rep', 't_prq', 't_xcmp'].includes(v)) return T_home(el);
    if (typeof isAct === 'function' && isAct() && !['n_act', 't_prq'].includes(v)) return N_act(el);
    if (v.startsWith('sec:')) return C_section(SEC[v.slice(4)], el);
    (map[v] || map.home)(el);
  } catch (e) { viewErr(el, e, v); }
}
function viewErr(el, e, v) {
  console.error(e);
  el.innerHTML = `<div class="card" style="border-inline-start:4px solid #A33"><h2 style="margin-top:0">تعذّر فتح هذه الصفحة</h2><p>صوّري هذه الرسالة وأرسليها للدعم الفني.</p><pre style="white-space:pre-wrap;direction:ltr;text-align:left;font-size:12px;background:#f6f1f1;padding:10px;border-radius:10px">${esc(v + ' · ' + MIZAN_V_SAFE() + '\n' + (e && (e.stack || e.message) || e)).slice(0, 900)}</pre><button class="btn" onclick="location.reload()">إعادة تحميل</button></div>`;
}
function MIZAN_V_SAFE() { try { return typeof MIZAN_V !== 'undefined' ? MIZAN_V : ''; } catch (x) { return ''; } }
window.addEventListener('error', ev => { try { toast('خطأ: ' + (ev.message || ''), 1); } catch (x) {} });
window.addEventListener('unhandledrejection', ev => { try { const m = ev.reason && ev.reason.message; if (m) console.error(m); } catch (x) {} });
const setTitle = t => { $('#ttl').textContent = t; };
const deptStaff = d => S.staff.filter(s => s.dept === d);
const repFor = (dept, per) => S.reports.find(r => r.dept === dept && r.period === per);

/* ------------------------------------------------------------------ المنسقة: الرئيسية */
function C_home(el) {
  setTitle('الرئيسية');
  const p = P(); const R = buildReport(ctxFor(S.dept, p)); const K = R.K;
  const rp = repFor(S.dept, p.name);
  const filled = SECTIONS.filter(s => s.k !== 'SN' && S.records.some(r => r.dept === S.dept && r.item === s.k && inP(r.date, p))).length;
  const nextPD = S.pd.filter(x => x.dept.split('|').includes(S.dept) && x.date >= today()).sort((a, b) => a.date < b.date ? -1 : 1)[0];
  el.innerHTML = `
  <div class="hero"><div class="pat pattern"></div><h2>أهلاً أ. ${esc(S.user.name)}</h2><p>قسم ${esc(S.dept)} · ${esc(p.name)} (من ${dmy(p.from)} إلى ${dmy(p.to)})</p></div>
  <div class="grid g4">
    ${kpi('الزيارات الصفية', K.visits, `شملت ${fmtPct(K.visitedPct)} من المعلمات`)}
    ${kpi('توثيق البنود', filled + ' / ' + SECTIONS.length, 'بنود فيها سجلات خلال الفترة', 'var(--tiffany-d)')}
    ${kpi('الالتزام بخطة التطوير', fmtPct(K.planPct), K.planPct == null ? 'لا توجد ورش مقررة في الفترة' : (K.att != null ? 'نسبة الحضور ' + fmtPct(K.att) : 'لم تُسجَّل ورش منفذة بعد'), 'var(--navy)')}
    ${kpi('حالة التقرير', rp ? rp.status : 'مسودة', rp && rp.feedback ? 'يوجد تغذية راجعة' : '', 'var(--gold)')}
  </div>
  ${rp && rp.feedback ? `<div class="card"><h2>تغذية راجعة من النائب الأكاديمي</h2><div class="fbv">${fbFmt(rp.feedback)}</div></div>` : ''}
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h2>تقدّم التوثيق في الفترة</h2>${SECTIONS.map(s => { const n = secCnt(s.k, p); return `<div class="row" style="margin:6px 0"><a style="width:170px;cursor:pointer" data-go="sec:${s.k}">${s.t}</a><div class="bar sp"><i style="width:${Math.min(100, n * 20)}%"></i></div><span class="chip ${n ? 'ok' : ''}">${n}</span></div>`; }).join('')}</div>
    <div>
      <div class="card"><h2>الورشة القادمة في خطة القسم</h2>${nextPD ? `<b>${esc(nextPD.title)}</b><div class="row" style="margin-top:6px"><span class="chip tf">${dmy(nextPD.date)}</span><span class="chip">${esc(nextPD.type || '')}</span><span class="chip">${esc(nextPD.by || '')}</span></div>` : '<div class="empty">لا توجد ورش قادمة</div>'}</div>
      <div class="card"><h2>توصيات مشتركة تحتاج إجراءً</h2>${R.T.common.length ? R.T.common.map(c => `<div style="margin:4px 0">• ${esc(c)}</div>`).join('') + `<button class="btn sm sec" data-go="sec:CP" style="margin-top:8px">تسجيل إجراء</button>` : '<div class="empty">لا توجد توصيات متكررة لدى معلمتين فأكثر</div>'}</div>
      <div class="card"><h2>أحداث الفترة</h2><div style="font-size:13px;color:var(--muted)">${esc(R.T.calendar) || '—'}</div></div>
    </div>
  </div>`;
  $$('[data-go]', el).forEach(a => a.onclick = () => { S.view = a.dataset.go; refresh(); });
}
function kpi(l, v, s, c) { return `<div class="kpi" style="${c ? '--c:' + c : ''}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s || ''}</div></div>`; }
function ctxFor(dept, per) { return { dept, P: per, recs: S.records, staff: S.staff, pd: S.pd, cal: S.cal, coordName: (S.coords.find(c => c.dept.includes(dept)) || {}).name }; }

/* ------------------------------------------------------------------ المنسقة: بند إدخال */
function optsFor(f, r) {
  const dept = S.dept, mem = deptStaff(dept);
  const coord = mem.filter(s => s.role === 'منسقة').map(s => s.name), tch = mem.filter(s => s.role !== 'منسقة').map(s => s.name);
  switch (f.ty) {
    case 'sel': case 'combo': case 'multi': return getList(f.l);
    case 'teacher': return tch;
    case 'teacherC': return [...coord, ...tch];
    case 'member': return [ALL(), ...coord, ...tch];
    case 'allT': return S.staff.map(s => s.name);
    case 'crit': return REF.CRIT.map(c => c.label);
    case 'rec': { const R = buildReport(ctxFor(dept, P())); return [...R.T.common, ...REF.REC.filter(x => !R.T.common.includes(x))]; }
    case 'subj': return REF.SUBJ_MAP[dept] || [dept];
    case 'actype': return REF.AC_TYPES.map(t => t.t);
    case 'dep': return f.src(r);
    case 'pd': return [...S.pd.filter(x => x.dept.split('|').includes(dept) || x.dept === REF.GEN).map(x => x.title), REF.OUT_OF_PLAN];
  }
  return [];
}
function fieldHTML(f, r) {
  const v = r[f.n] == null ? '' : r[f.n];
  const lab = `<label>${esc(f.h)}${f.req ? ' <i>*</i>' : ''}</label>`;
  const hidden = f.show && !f.show(r) ? ' hide' : '';
  const wide = ['area', 'multi'].includes(f.ty) || ['crit', 'rec'].includes(f.ty) || f.n === 'b' ? ' wide' : '';
  let inp;
  if (f.ty === 'date') inp = `<input type="date" data-n="${f.n}" value="${esc(v)}">`;
  else if (f.ty === 'int') inp = `<input type="number" min="0" step="1" data-n="${f.n}" value="${esc(v)}">`;
  else if (f.ty === 'pct') inp = `<input type="number" min="0" max="100" step="1" data-n="${f.n}" value="${esc(v)}">`;
  else if (f.ty === 'text') inp = `<input type="text" data-n="${f.n}" value="${esc(v)}">`;
  else if (f.ty === 'area') inp = `<textarea data-n="${f.n}">${esc(v)}</textarea>`;
  else if (f.ty === 'multi') {   // اختيار متعدد من قائمة، مع إضافة ما ليس فيها
    const o = optsFor(f, r), cur = String(v).split(/[،,]\s*/).map(x => x.trim()).filter(Boolean), all = o.concat(cur.filter(x => !o.includes(x)));
    inp = `<input type="hidden" data-n="${f.n}" value="${esc(cur.join('، '))}"><div class="mchk" data-mc="${f.n}">${all.map(x => `<label class="${cur.includes(x) ? 'on' : ''}"><input type="checkbox" value="${esc(x)}" ${cur.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div><input type="text" class="mchk-add" data-ma="${f.n}" placeholder="${esc(f.ph || 'أداة أخرى؟ اكتبيها ثم اضغطي Enter')}">`;
  }
  else {
    const o = optsFor(f, r);
    const free = ['combo', 'allT', 'dep', 'subj', 'member'].includes(f.ty) || f.free;
    if (free) inp = `<input list="dl_${f.n}" data-n="${f.n}" value="${esc(v)}" placeholder="اختاري أو اكتبي"><datalist id="dl_${f.n}">${o.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
    else inp = `<select data-n="${f.n}"><option value=""></option>${o.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}${v && !o.includes(v) ? `<option selected>${esc(v)}</option>` : ''}</select>`;
  }
  return `<div class="fld${wide}${hidden}" data-f="${f.n}">${lab}${inp}</div>`;
}
function readForm(form) { const r = {}; $$('[data-n]', form).forEach(i => { r[i.dataset.n] = i.type === 'number' ? (i.value === '' ? '' : +i.value) : i.value.trim(); }); return r; }

function C_section(sec, el) {
  setTitle(sec.title);
  const p = P(); const list = S.records.filter(r => r.dept === S.dept && r.item === sec.k).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const inPer = list.filter(r => inP(r.date, p)), other = list.filter(r => !inP(r.date, p));
  const editing = S.edit ? list.find(r => r.id === S.edit) : null;
  const base = editing ? { ...editing.d, date: editing.d.date || editing.date } : { date: today() };
  if (sec.k === 'WS' && !editing && S.prefill) Object.assign(base, S.prefill);
  const rp = repFor(S.dept, p.name), locked = repLocked(rp, p);
  el.innerHTML = `
    <div class="note">${esc(sec.note)}</div>
    ${locked ? '<div class="note warn">تقرير هذه الفترة مقفل بعد انتهاء الفترة؛ لا يمكن إضافة أو تعديل سجلات بتاريخ داخل الفترة إلا إذا أعادته النائب للتعديل.</div>' : ''}
    ${sec.k === 'PL' ? '<div class="card pl-up" id="plUp"><div class="empty">جارٍ تحميل الخطة السنوية…</div></div><div class="card apl" id="aplC"></div>' : ''}${sec.k === 'WS' ? wsPlanHTML() : ''}${sec.k === 'RA' ? raSabHTML(p) : ''}${sec.k === 'OV' ? ovLeadHTML(p) : ''}
    <div class="card" id="fc"><h2>${editing ? 'تعديل سجل' : 'إضافة سجل جديد'} <span class="sub">الحقول المعلَّمة بـ * مطلوبة</span></h2>
      <form class="form" id="frm" autocomplete="off">${sec.f.map(f => fieldHTML(f, base)).join('')}
        <div class="preview"><b>هكذا ستظهر في التقرير</b><span id="pv"></span></div>
        <div class="actions"><button class="btn" type="submit">${editing ? 'حفظ التعديل' : 'حفظ'}</button>${editing ? '<button class="btn sec" type="button" id="cancel">إلغاء</button>' : ''}${sec.k === 'PA' ? '<button class="btn sec" type="button" id="imp">استيراد Excel (Forms)</button>' : ''}</div>
      </form>
    </div>
    <div class="card"><h2>سجلات ${esc(p.name)} <span class="chip">${inPer.length}</span></h2><div class="list">${inPer.map(recHTML).join('') || '<div class="empty">لا توجد سجلات في هذه الفترة بعد</div>'}</div></div>
    ${other.length ? `<details class="card"><summary style="cursor:pointer;font-family:var(--f-head)">سجلات فترات أخرى (${other.length})</summary><div class="list" style="margin-top:10px">${other.map(recHTML).join('')}</div></details>` : ''}`;
  const frm = $('#frm');
  const upd = (changed) => {
    const r = readForm(frm);
    if (sec.k === 'WS' && changed === 'b') {
      const pdi = S.pd.find(x => x.title === r.b);
      if (pdi) { setVal(frm, 'type', pdi.type); setVal(frm, 'pres', pdi.by); setVal(frm, 'planned', pdi.date); }
      setVal(frm, 'j', deptStaff(S.dept).filter(s => s.role !== 'منسقة').length);
    }
    sec.f.forEach(f => {
      const box = $(`[data-f="${f.n}"]`, frm); if (f.show) box.classList.toggle('hide', !f.show(r));
      if (f.ty === 'dep' && changed === f.on) { const dl = $(`#dl_${f.n}`, frm); dl.innerHTML = f.src(r).map(x => `<option value="${esc(x)}">`).join(''); }
    });
    const ok = sec.f.filter(f => f.req && !(f.show && !f.show(r))).every(f => r[f.n] !== '' && r[f.n] != null);
    $('#pv').textContent = ok ? sec.tx(r) : '…أكملي الحقول المطلوبة لتظهر الجملة';
  };
  // الاختيار المتعدد: تُجمع الاختيارات في الخانة المخفية
  $$('.mchk', frm).forEach(box => { const n = box.dataset.mc, hid = $(`input[data-n="${n}"]`, frm);
    const sync = () => { hid.value = $$('input:checked', box).map(c => c.value).join('، '); $$('label', box).forEach(l => l.classList.toggle('on', $('input', l).checked)); upd(n); };
    box.addEventListener('change', e => { e.stopPropagation(); sync(); });
    const add = $(`[data-ma="${n}"]`, frm); add.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); const x = add.value.trim(); if (!x) return;
      let c = $$('input', box).find(i => i.value === x); if (!c) { const l = document.createElement('label'); l.innerHTML = `<input type="checkbox" value="${esc(x)}">${esc(x)}`; box.appendChild(l); c = $('input', l); }
      c.checked = true; add.value = ''; sync(); }); });
  frm.addEventListener('input', e => { if (e.target.dataset.ma) return; upd(e.target.dataset.n); }); frm.addEventListener('change', e => upd(e.target.dataset.n)); upd(S.prefill ? 'b' : '');
  S.prefill = null;
  frm.onsubmit = async e => {
    e.preventDefault(); const r = readForm(frm);
    sec.f.forEach(f => { const box = $(`[data-f="${f.n}"]`, frm); if (box.classList.contains('hide')) r[f.n] = ''; });
    const miss = sec.f.filter(f => f.req && (r[f.n] === '' || r[f.n] == null) && !(f.show && !f.show(r)));
    if (miss.length) return toast('أكملي: ' + miss.map(f => f.h).join('، '), 1);
    const date = sec.when ? sec.when(r) : r.date;
    if (!date) return toast('حددي التاريخ', 1);
    const j = await call('save', { rec: { id: editing ? editing.id : undefined, dept: S.dept, item: sec.k, date, sum: sec.tx(r).slice(0, 400), d: r } });
    const i = S.records.findIndex(x => x.id === j.record.id); if (i >= 0) S.records[i] = j.record; else S.records.push(j.record);
    S.edit = null; toast('تم الحفظ'); refresh();
  };
  if ($('#cancel')) $('#cancel').onclick = () => { S.edit = null; refresh(); };
  if ($('#imp')) $('#imp').onclick = () => importForms('PA');
  if (sec.k === 'PL') { planUpCard(S.dept); aplCard(S.dept); }
  $$('[data-ed]', el).forEach(b => b.onclick = () => { S.edit = b.dataset.ed; refresh(); setTimeout(() => $('#fc').scrollIntoView({ behavior: 'smooth' }), 50); });
  $$('[data-del]', el).forEach(b => b.onclick = async () => { if (!confirm('حذف هذا السجل؟')) return; await call('delete', { id: b.dataset.del }); S.records = S.records.filter(x => x.id !== b.dataset.del); toast('تم الحذف'); refresh(); });
  $$('[data-pd]', el).forEach(b => b.onclick = () => { S.prefill = { b: b.dataset.pd }; S.edit = null; refresh(); setTimeout(() => $('#fc').scrollIntoView({ behavior: 'smooth' }), 50); });
}
/* زيارات النائب الأكاديمي ومديرة المدرسة تصل إلى بند «زيارات القيادة» تلقائياً من حضورهما الصفي (للاطلاع، دون متابعة توصيات) */
function ovLeadHTML(p) {
  const L = S.records.filter(r => r.dept === S.dept && r.d && inP(r.date, p) && (r.item === 'LVV' || r.item === 'VPV' || r.item === 'PRV'))
    .map(r => ({ k: r.item === 'LVV' ? r.d.k : r.item === 'PRV' ? 'pr' : 'vp', date: String(r.date).slice(0, 10), t: r.d.t, s: r.d.s, goal: r.d.topic || r.d.goal || r.d.note || '', st: (r.d.st || []).slice(0, 2), im: (r.d.im || []).slice(0, 2) }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const cut = x => String(x || '').split(/[:：]/)[0].trim();
  const row = x => `<div class="rec"><div style="flex:1"><div><b>${x.k === 'pr' ? '🏫 مديرة المدرسة' : '🎓 النائب الأكاديمي'}</b> · الأستاذة ${esc(x.t || '')}${x.s ? ' (' + esc(x.s) + ')' : ''} · ${dm(x.date)}${x.goal ? ' · ' + esc(x.goal) : ''}</div>
    ${x.st.length ? `<div style="font-size:13px;color:#2E6B45">نقاط القوة: ${x.st.map(cut).map(esc).join('، ')}</div>` : ''}${x.im.length ? `<div style="font-size:13px;color:#8A4A12">التوصيات: ${x.im.map(cut).map(esc).join('، ')}</div>` : ''}</div></div>`;
  return `<div class="card"><h2>🎓 زيارات النائب الأكاديمي ومديرة المدرسة <span class="chip">${L.length}</span> <span class="sub">تصل تلقائياً من حضورهما الصفي وتنعكس في تقريركِ الشهري، ولا تحتاج إلى متابعة توصيات</span></h2>
    <div class="list">${L.map(row).join('') || '<div class="empty">لا توجد زيارات للنائب الأكاديمي أو المديرة في هذه الفترة</div>'}</div></div>`;
}
/* الخطة السنوية للقسم: رفع الملف إلى مجلد الميزان الخاص، مع بقاء النسخ السابقة */
async function planUpCard(dept) {
  const box = $('#plUp'); if (!box) return;
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' م.ب' : Math.max(1, Math.round(n / 1024)) + ' ك.ب';
  const draw = L => {
    const can = isAdmin() || S.user.role === 'coord';
    box.innerHTML = `<h2>📎 الخطة السنوية للقسم <span class="sub">Word أو Excel أو PDF — عند رفع نسخة معدّلة تبقى السابقة محفوظة</span></h2>
      ${L.length ? `<div class="pl-cur"><span class="chip ok">النسخة الحالية</span> <a href="#" data-fid="${esc(L[0].fid)}">${esc(L[0].orig || L[0].name)}</a> <small>رُفعت ${esc(L[0].at)}${L[0].by ? ' — ' + esc(L[0].by) : ''} · ${kb(L[0].size)}</small></div>
        ${L.length > 1 ? `<details class="pl-old"><summary>النسخ السابقة (${L.length - 1})</summary>${L.slice(1).map(x => `<div><a href="#" data-fid="${esc(x.fid)}">${esc(x.orig || x.name)}</a> <small>${esc(x.at)}${x.by ? ' — ' + esc(x.by) : ''}</small></div>`).join('')}</details>` : ''}`
        : '<div class="empty" style="padding:8px 0">لم تُرفع خطة القسم بعد.</div>'}
      ${can ? `<label class="btn" style="margin-top:10px;cursor:pointer">⬆️ ${L.length ? 'رفع نسخة معدّلة من الخطة' : 'رفع الخطة السنوية للقسم'}<input type="file" id="plF" accept=".doc,.docx,.xls,.xlsx,.pdf" hidden></label>` : ''}`;
    const inp = $('#plF'); if (inp) inp.onchange = async () => { const f = inp.files[0]; if (!f) return;
      if (f.size > 15e6) return toast('حجم الملف أكبر من 15 ميجابايت', 1);
      if (!/\.(docx?|xlsx?|pdf)$/i.test(f.name)) return toast('اختاري ملف Word أو Excel أو PDF', 1);
      box.querySelector('label.btn').textContent = 'جارٍ الرفع…';
      try { const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
        const j = await call('planUp', { dept, name: f.name, data }); toast('تم رفع الخطة ✓'); draw(j.plans || []); }
      catch (e) { draw(L); } };
  };
  try { const j = await API.call('planList', { dept }); draw(j.plans || []); }
  catch (e) { box.innerHTML = '<h2>📎 الخطة السنوية للقسم</h2><div class="empty" style="padding:8px 0">رفع الخطة يعمل بعد تحديث كود الخادم.</div>'; }
}
function setVal(frm, n, v) { const i = $(`[data-n="${n}"]`, frm); if (i && (i.value === '' || n !== 'j')) i.value = v == null ? '' : v; }
function recHTML(r) {
  const sec = SEC[r.item]; const tx = sec ? sec.tx(r.d) : r.sum;
  return `<div class="rec"><div class="dt">${dm(r.date)}<small>${r.date ? r.date.slice(0, 4) : ''}</small></div><div class="tx">${esc(tx)}<div class="by">أدخلته: ${esc(r.by || '')}${r.up && r.up !== r.at ? ' · عُدّل ' + esc(r.up) : ''}</div></div>
    <div class="ops"><button class="btn sm sec" data-ed="${r.id}">تعديل</button>${isAdmin() || r.item !== 'AC' ? `<button class="btn sm ghost" data-del="${r.id}">حذف</button>` : ''}</div></div>`;
}
function wsPlanHTML() {
  const mine = S.pd.filter(x => x.dept.split('|').includes(S.dept)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const ws = S.records.filter(r => r.dept === S.dept && r.item === 'WS');
  const t = today();
  return `<div class="card"><h2>ورش خطة التطوير المهني لقسمك <span class="sub">${mine.length} ورشة</span></h2><div class="tbl"><table class="t"><tr><th>الورشة</th><th>النوع</th><th>المقدِّمة</th><th>الموعد</th><th>الحالة</th><th></th></tr>
    ${mine.map(x => { const w = ws.find(r => r.d.b === x.title); const st = w ? w.d.g : (x.date && x.date < t ? '⚠ لم تُسجَّل الحالة' : 'قادمة');
      const cls = w ? ((w.d.g || '').startsWith('تمت') ? 'ok' : 'warn') : (x.date && x.date < t ? 'bad' : '');
      return `<tr><td>${esc(x.title)}</td><td>${esc(x.type || '')}</td><td>${esc(x.by || '')}</td><td>${x.date ? dmy(x.date) : '—'}</td><td><span class="chip ${cls}">${esc(st)}</span></td><td>${w ? `<button class="btn sm sec" data-ed="${w.id}">تعديل</button>` : `<button class="btn sm" data-pd="${esc(x.title)}">تسجيل التنفيذ</button>`}</td></tr>`; }).join('')}</table></div></div>`;
}

/* ------------------------------------------------------------------ استيراد Forms (Excel) */
async function importForms(kind) {
  if (!window.XLSX) { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    if (!rows.length) return toast('الملف فارغ', 1);
    const cols = Object.keys(rows[0]);
    const pick = (...keys) => cols.find(c => keys.some(k => c.includes(k)));
    const cName = pick('اسم الطالبة', 'الطالبة', 'الاسم'), cWhy = pick('المشكلة', 'سبب', 'الموضوع'), cAct = pick('الحل', 'الإجراء', 'كيف'), cDate = pick('وقت الانتهاء', 'التاريخ', 'Completion', 'وقت البدء'), cSec = pick('الصف', 'الشعبة'), cBy = pick('المعلمة', 'اسم المعلمة');
    const list = rows.map(x => {
      let dt = x[cDate]; dt = dt instanceof Date ? dt.toISOString().slice(0, 10) : String(dt || '').slice(0, 10).replace(/\//g, '-');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) dt = today();
      const d = { date: dt, c: REF.BARCODE, stu: String(x[cName] || '').trim(), why: String(x[cWhy] || '').trim(), act: String(x[cAct] || '').trim(), s: String(x[cSec] || '').trim(), by: String(x[cBy] || '').trim() };
      return { dept: S.dept, item: 'PA', date: dt, d, sum: SEC.PA.tx(d).slice(0, 400), key: [d.stu, d.why, dt].join('|') };
    }).filter(r => r.d.stu);
    if (!confirm(`سيتم استيراد ${list.length} سجلاً للتواصل الفردي. السجلات المكررة تُتجاهل تلقائياً. متابعة؟`)) return;
    const j = await call('saveMany', { list });
    S.records.push(...j.saved);
    toast(`تم استيراد ${j.saved.length}` + (j.skipped.length ? ` · تجاهل ${j.skipped.length} مكرر` : '')); refresh();
  };
  inp.click();
}

/* ------------------------------------------------------------------ التقرير الرسمي */
async function C_report(el, deptArg) {
  const dept = deptArg || S.dept, p = P();
  setTitle('تقرير أعمال القسم');
  const rp = repFor(dept, p.name);
  const frozen = rp && rp.snap && repLocked(rp, p);
  /* مزامنة فورية: عند فتح التقرير (غير الموقّع) يُجلب آخر ما سجّلته المعلمات والمنسقة بصمت، ثم يُعاد بناء التقرير */
  if (!frozen && !S._repSync && Date.now() - (S.bootAt || 0) > 300000) {
    S._repSync = 1; call('boot').then(j => { S.bootAt = Date.now(); Object.assign(S, { records: staffGone(sabFillT(j.records, j.staff)), reports: j.reports, staff: j.staff || S.staff, acts: j.acts || S.acts }); S._repSync = 0;
      if (el.isConnected) refresh(); }).catch(() => { S._repSync = 0; }); }
  const R = frozen ? goneSnap(rp.snap) : buildReport(ctxFor(dept, p));
  let sig = '';
  if (rp && (rp.status === 'معتمد' || rp.feedback)) { try { sig = (await API.call('signature', { dept, period: p.name })).data; } catch (e) {} }
  let csig = '';
  { const cid = isAdmin() ? (S.coords.find(c => c.dept.includes(dept)) || {}).id : S.user.id; if (cid) { try { csig = (await API.call('signature', { who: cid })).data; } catch (e) {} } }
  const canSign = !isAdmin() && !isViewer() && !repLocked(rp, p);
  el.innerHTML = `
    <div class="row noprint" style="margin-bottom:14px">
      <span class="chip ${rp && rp.status === 'معتمد' ? 'ok' : rp && rp.status === 'موقّع من المنسقة' ? 'tf' : rp && rp.status === 'معاد للتعديل' ? 'bad' : ''}">${esc(rp ? rp.status : 'مسودة — يتحدّث تلقائياً من السجلات')}</span>
      <span class="sp"></span>
      ${canSign ? '<button class="btn" id="sign">توقيع التقرير برقمي السري</button>' : ''}
      ${isAdmin() ? adminRepButtons(rp) : ''}
      <button class="btn sec ro-keep" onclick="window.print()">طباعة / حفظ PDF</button>
    </div>
    ${(() => { const n = R.rows.reduce((a, [, subs]) => a + subs.reduce((b, [, T]) => b + T.filter(t => typeof t === 'string' && (!t.trim() || /^(لم |لا توجد|لا )/.test(t.trim()))).length, 0), 0);
      return n ? `<div class="emp-bar noprint"><span></span>${n} ${n > 10 ? 'خانة' : n > 2 ? 'خانات' : n === 2 ? 'خانتان' : 'خانة'} لم تُعبَّأ بعد — مظلّلة باللون البرتقالي في التقرير (التظليل يظهر على الشاشة فقط ولا يُطبع)</div>` : ''; })()}
    ${paperHTML(R, rp, sig, csig)}`;
  if ($('#sign')) $('#sign').onclick = () => pinModal('توقيع التقرير', 'بالتوقيع تُقفل سجلات هذه الفترة ويُرسل التقرير للنائب الأكاديمي للاعتماد. أدخلي رقمك السري:', async pin => {
    const snap = buildReport(ctxFor(dept, p)); delete snap.T.perTeacher;
    const j = await call('sign', { dept, period: p.name, from: p.from, to: p.to, pin, snap: { rows: snap.rows, coord: snap.coord, NT: snap.NT, T: { calendar: snap.T.calendar }, K: snap.K, P: snap.P, dept } });
    upsertRep(j.report); toast('تم التوقيع ✓'); refresh();
  });
  if (isAdmin()) bindAdminRep(rp, dept, p);
}
function upsertRep(r) { const i = S.reports.findIndex(x => x.dept === r.dept && x.period === r.period); if (i >= 0) S.reports[i] = r; else S.reports.push(r); }
/* جدول الزيارات التبادلية داخل خانة التقرير */
/* تنسيق خانات التقرير: النص الطويل المتصل يُعرض جملةً تمهيدية ثم نقاطاً (★) بدل الأسطر المتداخلة */
function fmtCell(t) {
  t = String(t == null ? '' : t); if (!t.trim()) return '';
  const parts = t.split(/(?<=\.)(?<!(?:^|[\s(«،ول])[أد]\.)\s+(?=[؀-ۿ«(])/);
  return parts.map(p => {
    const semi = p.split(/؛\s*/).map(x => x.trim()).filter(Boolean);
    if (semi.length < 2) return `<p>${esc(p)}</p>`;
    let head = '', first = semi[0]; const c = first.indexOf(': ');
    if (c > 0 && c < 260) { head = first.slice(0, c + 1); first = first.slice(c + 2); }
    const items = [first, ...semi.slice(1)].map(x => x.replace(/^و(?=أ\.|تم|تمت|تقديم|حضرت|شارك|سجّل|عقد|نفّذ)/, '').replace(/[.]$/, '').trim()).filter(Boolean);
    return (head ? `<p class="clh">${esc(head)}</p>` : '') + `<ul class="cl">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }).join('');
}
function tLines(o) { return (o.head ? `<div class="tlh">${esc(o.head)}</div>` : '') + o.lines.map(l => `<div class="tl">${l.st === 0 ? '• ' : `<span class="tls">${'★'.repeat(l.st)}</span>`}${esc(l.tx)}</div>`).join(''); }
/* مؤشرات النتائج المختصرة من قراءة القسم المعتمدة في سبع سنابل */
function resTbl(o) { const LV = { 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر' }; const L = o.res.slice().sort((a, b) => (+a.l - +b.l) || String(a.sub).localeCompare(String(b.sub), 'ar')); const one = new Set(L.map(r => r.sub)).size === 1;
  /* ألوان المؤشرات (خلفيات فاتحة والأرقام داكنة): أخضر جيد، أصفر بحاجة إلى متابعة، أحمر بحاجة إلى تدخل */
  const G = ['#E4F3EA', '#17734A'], Y = ['#FBF1DB', '#946410'], Rd = ['#F9E3E6', '#A3202F'];
  const lv = (x, g, y, hi = true) => hi ? (x >= g ? G : x >= y ? Y : Rd) : (x <= g ? G : x <= y ? Y : Rd);
  const cell = (c, html) => `<td style="background:${c[0]};border-color:#DDD"><span style="color:#222">${html}</span></td>`;
  const pc = x => `<small>(${Math.round(x * 10) / 10}%)</small>`;
  const bar = (x, c) => `<div style="height:4px;background:#EEE;border-radius:3px;margin-top:2px;overflow:hidden"><i style="display:block;height:100%;width:${Math.max(2, Math.min(100, x))}%;background:${c[1]}"></i></div>`;
  const CAT = [['الرائدات', '90 فأعلى', '#2E8B57'], ['الطموحات', '80 – 89', '#7CC36A'], ['المثابرات', '70 – 79', '#E2B832'], ['الواعدات', '50 – 69', '#E8853A'], ['دعم مكثف', 'دون 50', '#D04E5B']];
  const nm = r => (one ? '' : esc(r.sub) + ' — ') + esc(LV[r.l] || r.l);
  const rows = L.map(r => { const b70 = r.n - r.n70, pf = r.n ? r.nf / r.n * 100 : 0, pb = r.n ? b70 / r.n * 100 : 0; const ca = lv(r.ach, 80, 70);
    return `<tr><td>${nm(r)}</td><td>${r.n}</td>${cell(ca, `<b>${Math.round(r.ach * 10) / 10}%</b>${bar(r.ach, ca)}`)}${cell(lv(pf, 0, 5, false), r.nf)}${cell(lv(pb, 20, 35, false), `${b70} ${pc(pb)}`)}${cell(lv(r.a70, 80, 65), `${r.n70} ${pc(r.a70)}${bar(r.a70, lv(r.a70, 80, 65))}`)}${cell(lv(r.a90, 30, 15), `${r.n90} ${pc(r.a90)}${bar(r.a90, lv(r.a90, 30, 15))}`)}</tr>`; }).join('');
  /* رسم بياني: نسبة 70% فأعلى و90% فأعلى لكل مستوى */
  const hb = (x, c) => `<div style="display:flex;align-items:center;gap:4px"><div style="flex:1;height:9px;background:#F0F0F0;border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:${Math.max(1, Math.min(100, x))}%;background:${c}"></i></div><b style="font-size:9px;width:34px">${Math.round(x * 10) / 10}%</b></div>`;
  const ch = L.map(r => `<div style="display:flex;align-items:center;gap:6px;margin-top:3px"><span style="width:${one ? 62 : 150}px;font-size:9.5px;white-space:nowrap">${nm(r)}</span><div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:8px">${hb(r.a70 || 0, '#B8903A')}${hb(r.a90 || 0, '#2E8B57')}</div></div>`).join('');
  const cats = L.filter(r => (r.c || []).length).map(r => { const t = r.c.reduce((a, b) => a + b, 0) || 1;
    return `<div style="display:flex;align-items:center;gap:6px;margin-top:3px"><span style="width:${one ? 62 : 150}px;font-size:9.5px;white-space:nowrap">${nm(r)}</span><div style="flex:1;display:flex;height:13px;border-radius:4px;overflow:hidden;border:1px solid #DDD">${r.c.map((n, i) => n ? `<i style="width:${n / t * 100}%;background:${CAT[i][2]};color:#fff;font-size:8.5px;font-style:normal;text-align:center;line-height:13px;font-weight:700">${n / t >= 0.05 ? n : ''}</i>` : '').join('')}</div></div>`; }).join('');
  return (o.pre ? `<div style="margin-bottom:4px">${esc(o.pre)}</div>` : '') + `<div class="tlh">نتائج ${esc(o.pn || 'الفترة')}:</div><table class="ptb rtb"><thead><tr><th>${one ? 'المستوى' : 'المادة — المستوى'}</th><th>عدد الطالبات</th><th>التحصيل</th><th>الراسبات</th><th>دون 70%</th><th>70% فأعلى</th><th>90% فأعلى</th></tr></thead><tbody>${rows}</tbody></table>`
    + (ch ? `<div class="tlh" style="margin-top:5px">نسبة الطالبات الحاصلات على 70% فأعلى و90% فأعلى:</div><div style="display:flex;gap:12px;font-size:9px;margin-inline-start:${one ? 68 : 156}px"><span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#B8903A;vertical-align:middle"></i> 70% فأعلى</span><span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#2E8B57;vertical-align:middle"></i> 90% فأعلى</span></div>${ch}` : '')
    + (cats ? `<div class="tlh" style="margin-top:5px">فئات الطالبات:</div>${cats}<div style="display:flex;flex-wrap:wrap;gap:4px 10px;font-size:9px;margin-top:3px">${CAT.map(c => `<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${c[2]};vertical-align:middle"></i> ${c[0]} (${c[1]})</span>`).join('')}</div>` : '')
    + `<div style="font-size:9px;color:#666;margin-top:3px">🟩 مستوى جيد · 🟨 بحاجة إلى متابعة · 🟥 بحاجة إلى تدخل</div><div class="rtn">للاطلاع على النتائج بالتفصيل، يُرجى الرجوع إلى قراءة النتائج الخاصة بالقسم.</div>`; }
function peerTbl(L) {
  return `<table class="ptb"><thead><tr><th>م</th><th>المعلمة الزائرة</th><th>المعلمة المُزارة</th><th>التاريخ</th><th>سبب الاختيار (تميّزها في)</th><th>ما استفادته</th><th>ما ستطبّقه</th></tr></thead><tbody>${L.map((r, i) => `<tr><td>${i + 1}</td><td>أ. ${esc(r.t)}</td><td>أ. ${esc(r.v)}${r.vd ? `<br><small>(${esc(r.vd)})</small>` : ''}</td><td style="white-space:nowrap">${r.date ? dm(r.date) : ''}</td><td>${esc(r.pick) || '—'}</td><td>${esc(r.saw) || '—'}</td><td>${esc(r.apply) || '—'}</td></tr>`).join('')}</tbody></table>`;
}
function paperHTML(R, rp, sig, csig) {
  const P_ = R.P;
  const body = R.rows.map(([main, subs]) => {
    const total = subs.reduce((a, s) => a + s[1].length, 0);
    let h = ''; let first = true;
    subs.forEach(([sub, texts, small]) => {
      texts.forEach((t, i) => {
        h += '<tr>';
        if (first) { h += `<td class="m" rowspan="${total}"${sub === null ? ' colspan="2"' : ''}>${esc(main)}</td>`; first = false; }
        if (i === 0 && sub !== null) h += `<td class="s${small ? ' small' : ''}" rowspan="${texts.length}">${esc(sub)}</td>`;
        const emp = typeof t === 'string' && (!t.trim() || /^(لم |لا توجد|لا )/.test(t.trim()));
        h += `<td class="x${emp ? ' emp' : ''}">${t && t.lines ? tLines(t) : t && t.peer ? peerTbl(t.peer) : t && t.res ? resTbl(t) : fmtCell(t)}</td></tr>`;
      });
    });
    return h;
  }).join('');
  const sgImg = d => d ? `<img class="sg" src="${d}" alt="">` : '<span class="sgl">......................</span>';
  const coordSig = { img: sgImg(csig), st: rp && rp.coordSig ? `<div class="stamp">وُقّع إلكترونياً برقمها السري · ${esc(rp.coordAt || '')}</div>` : '' };
  const vpSig = { img: sgImg(rp && (rp.status === 'معتمد' || rp.feedback) ? sig : ''), st: rp && rp.status === 'معتمد' ? `<div class="stamp">اعتُمد إلكترونياً · ${esc(rp.vpAt || '')}</div>` : '' };
  return `<div class="paper">
    <img class="lh-top" src="assets/lh-top.jpg" alt="">
    <div class="in">
      <h1>تقرير أعمال القسم</h1>
      <div class="per">التقرير الدوري — ${esc(P_.name)} — من ${dmy(P_.from)} إلى ${dmy(P_.to)}</div>
      <table class="rep meta"><tr><td class="k">القسم</td><td style="width:22%;text-align:center;font-weight:700">${esc(R.dept)}</td><td style="font-weight:700">المنسقة: أ. ${esc(R.coord)}</td></tr>
        <tr><td class="k">عدد معلمات القسم</td><td style="text-align:center;font-weight:700">${R.NT}</td><td style="font-weight:700">تاريخ إعداد التقرير: ${dmy(today())}</td></tr>
        <tr><td class="k" style="font-size:10px">أبرز أحداث الفترة</td><td colspan="2" style="font-size:10.5px">${esc(R.T.calendar || '—')}</td></tr></table>
      <table class="rep" style="margin-top:3mm"><tr><th>المجالات الرئيسة</th><th>المجال الفرعي</th><th>أهم ما تم إنجازه</th></tr>${body}</table>
      <div class="fb"><div class="h">التغذية الراجعة من نائب المدير للشؤون الأكاديمية:</div><div class="b">${fbFmt(rp && rp.feedback || '')}</div></div>
      <div class="sigs"><div class="s"><div class="sr"><span class="sn">اسم المنسق: أ. ${esc(R.coord)}</span>${coordSig.img}</div>${coordSig.st}</div><div class="s"><div class="sr"><span class="sn">اسم نائب المدير للشؤون الأكاديمية: أ. آسيا الذبياني</span>${vpSig.img}</div>${vpSig.st}</div></div>
    </div>
    <img class="lh-bot" src="assets/lh-bot.jpg" alt="">
  </div>`;
}
/* تنسيق التغذية الراجعة: العناوين بالعنابي، والدلالات والأسس بالأزرق، والنص بالأسود، بمحاذاة justify وخط لوسيل */
function fbFmt(t) {
  const ind = /([؛،]\s*)((?:وهذا|مما|وفي ذلك|وهو ما|وهذا ما|وتلك)\s[^؛]*?)(\.?)$/;
  return String(t || '').split('\n').map(l => {
    const x = l.trim(); if (!x) return '<div class="fsp"></div>';
    if (/^(نقاط التميز|ملاحظات على الأداء|قراءة في أعباء المعلمات.*|وأوصي بـ)\s*:?\s*$/.test(x)) return `<div class="fh">${esc(x)}</div>`;
    if (/^-?\s*الأساس\s*:/.test(x)) return `<div class="fbs"><b>الأساس:</b> ${esc(x.replace(/^-?\s*الأساس\s*:\s*/, ''))}</div>`;
    let m = x.match(/^(\d+)\.\s*(.*)$/); if (m) return `<div class="fr"><b class="fn">${m[1]}.</b> ${esc(m[2])}</div>`;
    if (/^[•\-]\s*/.test(x)) { const b = x.replace(/^[•\-]\s*/, ''); const k = b.match(ind);
      return `<div class="fl">• ${k ? esc(b.slice(0, k.index) + k[1]) + `<span class="fi">${esc(k[2])}</span>` + esc(k[3]) : esc(b)}</div>`; }
    return `<div class="fp">${esc(x)}</div>`;
  }).join('');
}
function pinModal(title, msg, fn, extra) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box"><h3>${esc(title)}</h3><p style="font-size:14px;color:var(--muted)">${esc(msg)}</p>${extra || ''}<input class="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><div class="row" style="margin-top:14px"><button class="btn" id="mok">تأكيد</button><button class="btn sec" id="mno">إلغاء</button></div></div>`;
  document.body.appendChild(m); const i = $('input.pin', m); i.focus();
  const close = () => m.remove();
  $('#mno', m).onclick = close;
  const ok = async () => { try { await fn(i.value, m); close(); } catch (e) { i.value = ''; i.focus(); } };
  $('#mok', m).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); };
}

/* ------------------------------------------------------------------ المنسقة: مؤشراتي */
function C_stats(el) {
  setTitle('مؤشراتي ومقارناتي');
  const pers = S.periods.filter(p => p.from <= today());
  const Rs = pers.map(p => buildReport(ctxFor(S.dept, p)));
  const fu = (p, k) => S.records.filter(r => r.dept === S.dept && r.item === 'V' && inP(r.date, p) && (r.d.ty || '').includes('متابعة') && r.d.st === k).length;
  const ovs = (p, k) => S.records.filter(r => r.dept === S.dept && r.item === 'OV' && inP(r.date, p) && r.d.fus === k).length;
  const docs = p => SECTIONS.filter(s => s.k !== 'SN' && S.records.some(r => r.dept === S.dept && r.item === s.k && inP(r.date, p))).length;
  const rowsK = [
    ['السجلات الموثّقة', R => R.K.records], ['البنود الموثّقة (من 15)', (R, i) => docs(pers[i])],
    ['الزيارات الصفية', R => R.K.visits], ['نسبة المعلمات المُزارات', R => fmtPct(R.K.visitedPct)], ['الالتزام بخطة التطوير', R => fmtPct(R.K.planPct)],
    ['نسبة حضور الورش', R => fmtPct(R.K.att)], ['المشاركة في التطوير الخارجي', R => fmtPct(R.K.extPct)], ['الاجتماعات', R => R.K.meetings],
    ['الأنشطة والمبادرات', R => R.K.activities], ['الزيارات التبادلية (لبّت الاحتياج)', R => `${R.K.peer} (${R.K.peerMet})`], ['الشراكة مع أولياء الأمور', R => R.K.parents],
    ['الإنجازات / المشاركات', R => `${R.K.achievements} / ${R.K.participations}`], ['أدوات التعليم الإلكتروني', R => R.K.elearn],
  ];
  const last = Rs[Rs.length - 1];
  el.innerHTML = `
  <div class="card"><h2>مقارنة الفترات (تراكمي)</h2><div class="tbl"><table class="t"><tr><th>المؤشر</th>${pers.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr>
    ${rowsK.map(([l, f]) => `<tr><td>${l}</td>${Rs.map((R, i) => `<td>${f(R, i)}</td>`).join('')}</tr>`).join('')}</table></div></div>
  <div class="grid g2">
    <div class="card"><h2>تنفيذ توصياتي في زيارات المتابعة</h2><table class="t"><tr><th>الفترة</th><th>نُفّذت</th><th>جزئياً</th><th>لم تُنفذ</th></tr>${pers.map(p => `<tr><td>${p.name}</td><td>${fu(p, 'تم تنفيذ التوصيات')}</td><td>${fu(p, 'تم التنفيذ جزئياً')}</td><td>${fu(p, 'لم تُنفذ بعد')}</td></tr>`).join('')}</table></div>
    <div class="card"><h2>تنفيذ توصيات القيادة والتوجيه</h2><table class="t"><tr><th>الفترة</th><th>نُفّذت</th><th>جزئياً</th><th>لم تُنفذ</th></tr>${pers.map(p => `<tr><td>${p.name}</td><td>${ovs(p, 'تم تنفيذ التوصيات')}</td><td>${ovs(p, 'تم التنفيذ جزئياً')}</td><td>${ovs(p, 'لم تُنفذ بعد')}</td></tr>`).join('')}</table></div>
  </div>
  ${last ? `<div class="grid g2">
    <div class="card"><h2>أبرز نقاط القوة (${esc(last.P.name)})</h2>${last.T.topStr.map(x => `<div class="row" style="margin:5px 0"><span class="sp">${esc(x.core)}</span><span class="chip ok">${x.n}</span></div>`).join('') || '<div class="empty">—</div>'}</div>
    <div class="card"><h2>أكثر التوصيات تكراراً (${esc(last.P.name)})</h2>${last.T.topRecs.map(x => `<div class="row" style="margin:5px 0"><span class="sp">${esc(x.rc)}</span><span class="chip warn">${x.n} · ${x.k} معلمات</span></div>`).join('') || '<div class="empty">—</div>'}</div>
  </div>
  <div class="card"><h2>زياراتي لمعلمات القسم حسب الفترة</h2><div class="tbl"><table class="t"><tr><th>المعلمة</th>${pers.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr>
    ${last.teachers.map(t => `<tr><td>${esc(t)}</td>${Rs.map(R => { const x = R.T.perTeacher.find(z => z.t === t); return `<td>${x && x.c ? x.c : '<span style="color:var(--bad)">0</span>'}</td>`; }).join('')}</tr>`).join('')}</table></div></div>` : ''}`;
}

window.addEventListener('DOMContentLoaded', start);
