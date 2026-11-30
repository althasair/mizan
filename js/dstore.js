/* ------------------------------------------------------------------ 🗄 مخزن البيانات (للنائب الأكاديمي فقط)
   يُقرأ ملف Excel أو CSV داخل متصفح الإدارة بمكتبة SheetJS: كل أوراق الملف تُدمج، وسطور الترويسة تُتجاوز،
   ويُعاد حساب نطاق كل ورقة من خلاياها الفعلية (ملفات سجل القيد المصدّرة تعلن نطاقًا ناقصًا).
   ثم مطابقة الأعمدة تلقائيًا (قابلة للتعديل) ← معاينة أول 5 صفوف + أعداد الخادم ← «حفظ في المخزن» بالدمج فقط.
   لا يمر الملف على أي طرف آخر غير متصفحكِ وجدول المنصة. */
const DS_PH = /(جوال|هاتف|موبايل|تلفون)/;
const DS_KINDS = {
  stu: { t: 'سجل القيد (الطالبات)', icon: '👩‍🎓',
    d: 'المطابقة بالرقم الشخصي ثم بالاسم والشعبة. تُضاف الطالبات الجديدات، وتُحدَّث بيانات التواصل والجنسية للموجودات. لا يُحذف أي سجل، ولا يتغيّر اسم أو شعبة (تُعرض الاختلافات لتراجعيها)، ولا يُمسح رقم مسجّل سابقًا.',
    // «رقم ولي الامر» هو رقمه الشخصي وليس هاتفه، فلا يُطابَق مع أي هاتف
    F: [['n', 'اسم الطالبة', 1, h => /^(الاسم|اسم الطالبه|اسم الطالب|الاسم الكامل)$/.test(h)],
      ['sec', 'الشعبة الصفية', 1, h => /الشعبه|الفصل/.test(h)],
      ['gr', 'الصف', 0, h => /^الصف$|^الصف |المستوي/.test(h) && !/شعبه/.test(h)],
      ['id', 'الرقم الشخصي', 0, h => /^الرقم$|الرقم الشخصي|رقم الهويه|الرقم القومي/.test(h) && !/ولي|الام|الاب/.test(h)],
      ['ph', 'هاتف ولي الأمر', 0, h => DS_PH.test(h) && /ولي/.test(h)],
      ['rel', 'صلة القرابة', 0, h => /الصله|القرابه/.test(h)],
      ['pname', 'اسم ولي الأمر', 0, h => /اسم ولي/.test(h)],
      ['sph', 'هاتف الطالبة', 0, h => /^(رقم الهاتف|الهاتف|الجوال|رقم الجوال|الموبايل|هاتف الطالبه|جوال الطالبه)$/.test(h)],
      ['nat', 'الجنسية', 0, h => /الجنسيه/.test(h)]] },
  staff: { t: 'بيانات الموظفات', icon: '👩‍🏫',
    d: 'تُضاف الموظفات الجديدات؛ المعلمة أو المنسقة يُنشأ لها حساب ورقم سري يظهر لكِ وحدكِ مرة واحدة بعد الحفظ، وغيرهن يُضفن غير مفعّلات وبلا حساب. يُحدَّث البريد للموجودات. لا تتغيّر الأسماء ولا الأقسام، ولا يُمس الرقم السري لأي موظفة موجودة.',
    F: [['n', 'الاسم الكامل', 1, h => /^(الاسم|اسم الموظف[هة]?|الاسم الكامل|اسم المعلمه|اسم المعلم)$/.test(h)],
      ['dp', 'القسم', 0, h => /القسم|الماده/.test(h)],
      ['job', 'الوظيفة', 0, h => /الوظيف|المسمي|المهنه|الصفه/.test(h)],
      ['em', 'البريد الإلكتروني', 0, h => /بريد|email|e-mail|mail|ايميل/i.test(h)]] }
};
/* سطور ليست أسماء (مجاميع، عناوين مكررة، ملاحظات) لا تُرفع أبدًا */
const dsJunk = n => /[0-9٠-٩■:•]/.test(n) || /^(عدد|اسم الم|الاسم$|المادة$|القسم$|م$|ملاحظ|المجموع|الإجمالي)/.test(n.trim()) || n.trim().split(/\s+/).length < 2;
const dsNorm = s => String(s == null ? '' : s).replace(/[ً-ٰـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
function dsXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('تعذّر تحميل قارئ ملفات Excel. تحققي من الاتصال وأعيدي المحاولة.')); document.head.appendChild(s); });
}
/* يقرأ كل أوراق الملف في المتصفح، ويجد صف العناوين في كل ورقة، ويعيد الأوراق المقروءة */
async function dsRead(file, kind) {
  await dsXLSX();
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
  const isName = DS_KINDS[kind].F[0][3]; const sheets = [];
  wb.SheetNames.forEach(nm => {
    const ws = wb.Sheets[nm]; let R = 0, C = 0, any = false;
    for (const k in ws) { if (k[0] === '!') continue; const a = XLSX.utils.decode_cell(k); any = true; if (a.r > R) R = a.r; if (a.c > C) C = a.c; }
    if (!any) return; ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: R, c: C } });   // نطاق الورقة الحقيقي
    const A = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    const hi = A.slice(0, 25).findIndex(r => r.some(x => isName(dsNorm(x))) && r.filter(x => String(x).trim()).length >= 2); if (hi < 0) return;
    const rows = A.slice(hi + 1).filter(r => r.some(x => String(x).trim()));
    sheets.push({ nm, head: A[hi].map(x => String(x).trim()), rows });
  });
  if (!sheets.length) throw new Error('لم يُعثر على عمود الاسم في الملف. تأكدي أن في الملف عمودًا عنوانه «الاسم».');
  const head = [...new Set(sheets.flatMap(s => s.head).filter(Boolean))];
  const map = {}; DS_KINDS[kind].F.forEach(([k, , , t]) => { map[k] = head.findIndex(h => t(dsNorm(h))); });
  return { sheets, head, map, total: sheets.reduce((a, s) => a + s.rows.length, 0) };
}
function dsSec(sv, gv) {
  sv = String(sv || '').trim(); gv = String(gv || '').trim();
  let m = /(1[0-2])\s*[-–\/]\s*(\d+)/.exec(sv) || /(1[0-2])\s*[-–\/]\s*(\d+)/.exec(gv + '-' + sv); if (m) return m[1] + '-' + m[2];
  const n = dsNorm(gv); const g = (/1[0-2]/.exec(gv) || [])[0] || (n.includes('حادي') ? '11' : n.includes('ثاني عشر') ? '12' : n.includes('عاشر') ? '10' : '');
  const k = (/\d+/.exec(sv) || [])[0]; return g && k ? g + '-' + k : '';
}
function dsRows(B, kind) {
  const out = [];
  B.sheets.forEach(sh => {
    const col = k => B.map[k] >= 0 ? sh.head.indexOf(B.head[B.map[k]]) : -1;
    const ix = {}; DS_KINDS[kind].F.forEach(([k]) => ix[k] = col(k));
    sh.rows.forEach(r => { const val = k => ix[k] >= 0 ? String(r[ix[k]] == null ? '' : r[ix[k]]).trim() : '';
      if (kind === 'stu') { const n = val('n'); if (n && !dsJunk(n)) out.push({ n, s: dsSec(val('sec'), val('gr')), id: val('id').replace(/\.0+$/, ''), ph: val('ph'), rel: val('rel'), pname: val('pname'), sph: val('sph'), nat: val('nat') }); }
      else { const n = val('n'); if (n && !dsJunk(n)) out.push({ n, dp: val('dp'), job: val('job'), em: val('em') }); } });
  });
  return out;
}
async function A_dstore(el) {
  setTitle('مخزن البيانات');
  if (typeof isPrincipal === 'function' && isPrincipal()) { el.innerHTML = '<div class="empty">هذه الصفحة للنائب الأكاديمي فقط.</div>'; return; }
  el.innerHTML = `<div class="card" id="dsTop"><h2 style="margin-top:0">🗄 مخزن البيانات</h2><div class="note">جارٍ تحميل الأعداد…</div></div>
    ${Object.entries(DS_KINDS).map(([k, o]) => `<div class="card"><h3 style="margin-top:0">${o.icon} ${o.t}</h3><div style="font-size:13px;color:var(--muted);margin-bottom:10px;line-height:1.9">${o.d}</div>
      <label class="btn" style="display:inline-block;cursor:pointer">اختيار ملف Excel أو CSV<input type="file" data-dsk="${k}" accept=".xlsx,.xls,.csv" style="display:none"></label><div id="ds_${k}" style="margin-top:10px"></div></div>`).join('')}
    <div class="card" id="dsLog"></div>`;
  $$('[data-dsk]', el).forEach(inp => inp.onchange = async () => { const kind = inp.dataset.dsk, f = inp.files[0]; inp.value = ''; if (!f) return;
    const box = $('#ds_' + kind);
    try { box.innerHTML = '<div class="note">جارٍ قراءة الملف في متصفحكِ…</div>'; const B = await dsRead(f, kind); dsMap(box, kind, B, f.name); }
    catch (e) { box.innerHTML = `<div class="note" style="color:var(--bad)">${esc(e.message)}</div>`; } });
  dsInfo();
}
async function dsInfo() {
  let j; try { j = await API.call('dataStoreInfo', {}); } catch (e) { const t = $('#dsTop'); if (t) t.querySelector('.note').innerHTML = esc(/غير معروف|Unknown|unknown/.test(e.message) ? 'انشري كود الخادم الجديد (Code.gs) لتظهر الأعداد وسجل الرفع.' : e.message); return; }
  const t = $('#dsTop'); if (!t) return;
  t.innerHTML = `<h2 style="margin-top:0">🗄 مخزن البيانات</h2>
    <div class="row" style="gap:18px;flex-wrap:wrap;font-size:15px"><span><b>${j.stu}</b> طالبة</span><span><b>${j.secs}</b> شعبة</span><span><b>${j.staff}</b> موظفة</span></div>
    <div class="note" style="margin-top:8px">ترفعين الملف من جهازكِ. يُقرأ داخل متصفحكِ ويُرسل مباشرة إلى جدول المنصة، وكل عملية حفظ تُسجَّل في «سجل الرفع» أدناه دليلًا على أن الإدارة هي التي رفعت البيانات.</div>`;
  const L = $('#dsLog'); if (L) L.innerHTML = `<h3 style="margin-top:0">📜 سجل الرفع</h3>${(j.log || []).length ? `<div style="overflow:auto"><table class="t"><tr><th>التاريخ والوقت</th><th>رفعته</th><th>النوع</th><th>اسم الملف</th><th>السجلات</th><th>أُضيفت</th><th>حُدّثت</th></tr>${j.log.map(x => `<tr><td dir="ltr" style="white-space:nowrap">${esc(x.at)}</td><td style="white-space:nowrap">${esc(x.by)}</td><td>${esc(x.kind)}</td><td>${esc(x.file)}</td><td>${x.n}</td><td>${x.add}</td><td>${x.upd}</td></tr>`).join('')}</table></div>` : '<div class="note">لا توجد عمليات رفع بعد.</div>'}`;
}
function dsMap(box, kind, B, fname) {
  const K = DS_KINDS[kind];
  const sel = ([k, l, req]) => `<label style="display:flex;flex-direction:column;gap:3px;font-size:13px"><span>${l}${req ? ' <b style="color:var(--bad)">*</b>' : ''}</span><select data-dsm="${k}" style="padding:7px;border:1px solid var(--line);border-radius:10px"><option value="-1">— لا يوجد —</option>${B.head.map((h, i) => `<option value="${i}" ${B.map[k] === i ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`;
  box.innerHTML = `<div style="font-size:13px;margin-bottom:6px"><b>«${esc(fname)}»</b> — ${B.sheets.length} ورقة، ${B.total} صف. طابقت المنصة الأعمدة تلقائيًا، ويمكنكِ تعديلها:</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">${K.F.map(sel).join('')}</div>
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn" id="dsPrev_${kind}">معاينة قبل الحفظ</button><button class="btn ghost" id="dsCan_${kind}">إلغاء</button></div><div id="dsOut_${kind}"></div>`;
  $$('[data-dsm]', box).forEach(s => s.onchange = () => { B.map[s.dataset.dsm] = +s.value; $('#dsOut_' + kind).innerHTML = ''; });
  $('#dsCan_' + kind).onclick = () => { box.innerHTML = '<div class="note">أُلغي، ولم يتغيّر شيء.</div>'; };
  $('#dsPrev_' + kind).onclick = async () => {
    if (!(B.map.n >= 0)) return toast('اختاري عمود الاسم أولًا', 1);
    const rows = dsRows(B, kind); if (!rows.length) return toast('لا توجد صفوف مقروءة — راجعي مطابقة الأعمدة', 1);
    if (kind === 'stu' && !rows.some(x => x.s)) return toast('لم تُقرأ الشعبة — اختاري عمود «الشعبة الصفية» أو «الصف»', 1);
    const j = await call('dataStore', { kind, rows, dry: true, file: fname }); dsShow(kind, j, rows, box, fname);
  };
}
function dsShow(kind, j, rows, box, fname) {
  const P = rows.slice(0, 5);
  const prev = kind === 'stu'
    ? `<tr><th>الرقم الشخصي</th><th>الطالبة</th><th>الشعبة</th><th>هاتف ولي الأمر</th><th>صلة القرابة</th><th>الجنسية</th></tr>${P.map(x => `<tr><td dir="ltr">${esc(x.id || '—')}</td><td style="white-space:nowrap">${esc(x.n)}</td><td>${esc(x.s || '⚠️')}</td><td dir="ltr">${esc(x.ph || '—')}</td><td>${esc(x.rel || '—')}</td><td>${esc(x.nat || '—')}</td></tr>`).join('')}`
    : `<tr><th>الاسم</th><th>القسم</th><th>الوظيفة</th><th>البريد</th></tr>${P.map(x => `<tr><td style="white-space:nowrap">${esc(x.n)}</td><td>${esc(x.dp || '—')}</td><td>${esc(x.job || '—')}</td><td dir="ltr">${esc(x.em || '—')}</td></tr>`).join('')}`;
  const D = j.diffs || [];
  $('#dsOut_' + kind).innerHTML = `<div class="card" style="margin-top:10px;background:#FBF8F3">
    <b style="font-size:13px">معاينة أول 5 صفوف</b><div style="overflow:auto;margin-top:6px"><table class="t">${prev}</table></div>
    <div class="row" style="gap:14px;flex-wrap:wrap;font-size:14px;margin-top:10px"><span><b>${j.total}</b> في الملف</span><span style="color:#0a7a52"><b>${j.add}</b> تُضاف</span><span style="color:#9a6a00"><b>${j.upd}</b> تُحدَّث</span><span style="color:var(--muted)"><b>${j.same}</b> بدون تغيير</span>${j.bad ? `<span style="color:var(--bad)"><b>${j.bad}</b> صف ناقص لن يُحفظ</span>` : ''}${kind === 'staff' && j.add ? `<span style="color:var(--muted)">(${j.acc} حساب جديد${j.noAcc ? '، و' + j.noAcc + ' غير معلمات بلا حساب' : ''})</span>` : ''}</div>
    ${D.length ? `<details style="margin-top:8px"><summary style="cursor:pointer;color:var(--bad);font-size:13px"><b>${D.length}</b> اختلافًا في الاسم أو الشعبة — لن يتغيّر، للمراجعة</summary><div style="overflow:auto;max-height:220px"><table class="t"><tr><th>في المنصة</th><th>الشعبة</th><th>الاختلاف</th></tr>${D.map(x => `<tr><td style="white-space:nowrap">${esc(x.n)}</td><td>${esc(x.s)}</td><td style="font-size:12px">${esc(x.d)}</td></tr>`).join('')}</table></div></details>` : ''}
    <div class="note">الحفظ بالدمج فقط: لا يُحذف أي سجل، ولا يتغيّر اسم أو شعبة أو قسم، ولا يُمسح رقم مسجّل سابقًا، ولا يُمس الرقم السري لأي موظفة موجودة.</div>
    <div class="row" style="gap:8px"><button class="btn" id="dsOk_${kind}" ${j.add + j.upd ? '' : 'disabled'}>حفظ في المخزن</button></div></div>`;
  const ok = $('#dsOk_' + kind); if (ok) ok.onclick = async () => { ok.disabled = true;
    try { const r = await call('dataStore', { kind, rows, dry: false, file: fname });
      const pins = (r.pins || []).length ? `<div class="card" style="margin-top:10px;border:2px solid var(--gold,#C9A227)"><b>🔑 الأرقام السرية للحسابات الجديدة</b><div class="note" style="color:var(--bad)">تظهر لكِ هنا مرة واحدة فقط — انسخيها الآن وسلّميها لصاحباتها. (يمكنكِ لاحقًا رؤيتها من صفحة «الحسابات والأرقام السرية» برقمكِ السري.)</div><table class="t"><tr><th>الاسم</th><th>الرقم السري</th></tr>${r.pins.map(x => `<tr><td>${esc(x.n)}</td><td dir="ltr" style="font-size:16px;letter-spacing:2px"><b>${esc(x.pin)}</b></td></tr>`).join('')}</table></div>` : '';
      box.innerHTML = `<div class="note" style="color:#0a7a52">✓ تم الحفظ في المخزن: أُضيفت ${r.add}، وحُدّثت ${r.upd}، وبقيت ${r.same} بدون تغيير. لم يُحذف أي سجل.</div>${pins}`; toast('تم الحفظ'); dsInfo(); }
    catch (e) { ok.disabled = false; } };
}
