/* ------------------------------------------------------------------ مخزن البيانات (للنائب الأكاديمي فقط)
   يُقرأ ملف Excel أو CSV داخل متصفح الإدارة، وتُطابَق أعمدته تلقائيًا (مع إمكانية التعديل)، ثم معاينة من الخادم بلا حفظ،
   ثم الحفظ بالدمج فقط في جدول المنصة. لا يمر الملف على أي طرف آخر. */
const DS_KINDS = {
  stu: { t: 'سجل القيد', d: 'تُضاف الطالبات الجديدات إلى «أرقام أولياء الأمور»، ويُحدَّث هاتف ولي الأمر وصلة القرابة للموجودات. لا يُحذف أي صف، ولا يتغيّر اسم طالبة أو شعبتها.',
    F: [['n', 'اسم الطالبة', 1, /^(الاسم|اسم الطالب[هة]?|الاسم الكامل|اسم الطالبه)$/], ['sec', 'الشعبة', 0, /الشعب[هة]|الفصل/], ['gr', 'الصف / المستوى', 0, /^الصف|المستو[يى]/],
      ['ph', 'هاتف ولي الأمر', 0, /(جوال|هاتف|رقم|موبايل|تلفون).*(ولي|الام|الأم|الاب|الأب)|^(الهاتف|الجوال|رقم الهاتف|الموبايل)$/], ['rel', 'صلة القرابة', 0, /صل[هة]|القراب/]] },
  staff: { t: 'بيانات الموظفات', d: 'تُضاف الموظفات الجديدات إلى «المعلمات» غير مفعّلات (لا يظهرن في المنصة حتى تفعّليهن)، ويُحدَّث البريد الإلكتروني للموجودات. لا تتغيّر الأسماء ولا الأقسام، ولا تُمسّ الأرقام السرية.',
    F: [['n', 'الاسم الكامل', 1, /^(الاسم|اسم الموظف[هة]?|الاسم الكامل|اسم المعلم[هة]?)$/], ['dp', 'القسم', 0, /القسم|الماد[هة]/], ['job', 'الوظيفة', 0, /الوظيف|المسمى|المهن/], ['em', 'البريد الإلكتروني', 0, /بريد|email|e-mail|mail/i]] }
};
const dsNorm = s => String(s == null ? '' : s).replace(/[ً-ٰـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
function dsXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('تعذّر تحميل قارئ ملفات Excel. تحققي من الاتصال وأعيدي المحاولة.')); document.head.appendChild(s); });
}
/* يقرأ الملف في المتصفح ويعيد ورقة الجدول الأنسب وصف العناوين فيها */
async function dsRead(file, kind) {
  await dsXLSX();
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
  const nameRe = DS_KINDS[kind].F[0][3]; let best = null;
  wb.SheetNames.forEach(nm => { const A = XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: false, defval: '' });
    const hi = A.slice(0, 15).findIndex(r => r.some(x => nameRe.test(dsNorm(x)))); if (hi < 0) return;
    const rows = A.slice(hi + 1).filter(r => r.some(x => String(x).trim())); if (!best || rows.length > best.rows.length) best = { nm, head: A[hi].map(x => String(x).trim()), rows }; });
  if (!best) throw new Error('لم يُعثر على عمود الاسم في الملف. تأكدي أن في الملف عمودًا عنوانه «الاسم» أو «اسم الطالبة».');
  best.map = {}; DS_KINDS[kind].F.forEach(([k, , , re]) => { best.map[k] = best.head.findIndex(h => re.test(dsNorm(h))); });
  if (kind === 'stu' && best.map.sec === best.map.gr) best.map.gr = -1;
  return best;
}
function dsSec(sv, gv) {
  sv = String(sv || '').trim(); gv = String(gv || '').trim();
  let m = /(1[0-2])\s*[-–\/]\s*(\d+)/.exec(sv) || /(1[0-2])\s*[-–\/]\s*(\d+)/.exec(gv + '-' + sv); if (m) return m[1] + '-' + m[2];
  const n = dsNorm(gv); const g = (/1[0-2]/.exec(gv) || [])[0] || (n.includes('حادي') ? '11' : n.includes('ثاني عشر') ? '12' : n.includes('عاشر') ? '10' : '');
  const k = (/\d+/.exec(sv) || [])[0]; return g && k ? g + '-' + k : '';
}
function dsRows(B, kind) {
  const c = k => B.map[k] >= 0 ? B.map[k] : -1, val = (r, k) => c(k) >= 0 ? String(r[c(k)] == null ? '' : r[c(k)]).trim() : '';
  if (kind === 'stu') return B.rows.map(r => ({ n: val(r, 'n'), s: dsSec(val(r, 'sec'), val(r, 'gr')), ph: val(r, 'ph'), rel: val(r, 'rel') })).filter(x => x.n);
  return B.rows.map(r => ({ n: val(r, 'n'), dp: val(r, 'dp'), job: val(r, 'job'), em: val(r, 'em') })).filter(x => x.n);
}
function A_dstore(el) {
  setTitle('مخزن البيانات');
  if (typeof isPrincipal === 'function' && isPrincipal()) { el.innerHTML = '<div class="empty">هذه الصفحة للنائب الأكاديمي فقط.</div>'; return; }
  el.innerHTML = `<div class="card"><h2 style="margin-top:0">🔐 مخزن البيانات</h2>
    <div class="note">ترفعين الملف من جهازكِ (Excel أو CSV). يُقرأ داخل متصفحكِ ويُرسل مباشرة إلى جدول المنصة. تظهر مطابقة الأعمدة ثم معاينة قبل الحفظ، والحفظ بالدمج فقط: لا يُحذف أي سجل.</div></div>
    ${Object.entries(DS_KINDS).map(([k, o]) => `<div class="card"><h3 style="margin-top:0">${o.t}</h3><div style="font-size:13px;color:var(--muted);margin-bottom:10px">${o.d}</div>
      <label class="btn" style="display:inline-block;cursor:pointer">اختيار ملف ${o.t}<input type="file" data-dsk="${k}" accept=".xlsx,.xls,.csv" style="display:none"></label><div id="ds_${k}" style="margin-top:10px"></div></div>`).join('')}`;
  $$('[data-dsk]', el).forEach(inp => inp.onchange = async () => { const kind = inp.dataset.dsk, f = inp.files[0]; inp.value = ''; if (!f) return;
    const box = $('#ds_' + kind);
    try { box.innerHTML = '<div class="note">جارٍ قراءة الملف في متصفحكِ…</div>'; const B = await dsRead(f, kind); dsMap(box, kind, B, f.name); }
    catch (e) { box.innerHTML = `<div class="note" style="color:var(--bad)">${esc(e.message)}</div>`; } });
}
function dsMap(box, kind, B, fname) {
  const K = DS_KINDS[kind];
  const sel = ([k, l, req]) => `<label style="display:flex;flex-direction:column;gap:3px;font-size:13px"><span>${l}${req ? ' <b style="color:var(--bad)">*</b>' : ''}</span><select data-dsm="${k}" style="padding:7px;border:1px solid var(--line);border-radius:10px"><option value="-1">— لا يوجد —</option>${B.head.map((h, i) => `<option value="${i}" ${B.map[k] === i ? 'selected' : ''}>${esc(h || 'عمود ' + (i + 1))}</option>`).join('')}</select></label>`;
  box.innerHTML = `<div style="font-size:13px;margin-bottom:6px"><b>«${esc(fname)}»</b> — ${B.rows.length} صف. طابقت المنصة الأعمدة تلقائيًا، ويمكنكِ تعديلها:</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">${K.F.map(sel).join('')}</div>
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn" id="dsPrev_${kind}">معاينة قبل الحفظ</button><button class="btn ghost" id="dsCan_${kind}">إلغاء</button></div><div id="dsOut_${kind}"></div>`;
  $$('[data-dsm]', box).forEach(s => s.onchange = () => { B.map[s.dataset.dsm] = +s.value; $('#dsOut_' + kind).innerHTML = ''; });
  $('#dsCan_' + kind).onclick = () => { box.innerHTML = '<div class="note">أُلغي، ولم يتغيّر شيء.</div>'; };
  $('#dsPrev_' + kind).onclick = async () => {
    if (!(B.map.n >= 0)) return toast('اختاري عمود الاسم أولًا', 1);
    const rows = dsRows(B, kind); if (!rows.length) return toast('لا توجد صفوف مقروءة — راجعي مطابقة الأعمدة', 1);
    if (kind === 'stu' && !rows.some(x => x.s)) return toast('لم تُقرأ الشعبة — اختاري عمود الشعبة أو الصف', 1);
    const j = await call('dataStore', { kind, rows, dry: true }); dsShow(kind, j, rows, box);
  };
}
function dsShow(kind, j, rows, box) {
  const lbl = kind === 'stu' ? ['الطالبة', 'الشعبة', 'الهاتف'] : ['الموظفة', 'القسم', 'البريد'];
  $('#dsOut_' + kind).innerHTML = `<div class="card" style="margin-top:10px;background:var(--bg2,#faf7f2)">
    <div class="row" style="gap:14px;flex-wrap:wrap;font-size:14px"><span><b>${j.total}</b> في الملف</span><span style="color:#0a7a52"><b>${j.add}</b> ${kind === 'stu' ? 'جديدة تُضاف' : 'جديدة تُضاف (غير مفعّلة)'}</span><span style="color:#9a6a00"><b>${j.upd}</b> ${kind === 'stu' ? 'يُحدَّث تواصلها' : 'يُحدَّث بريدها'}</span><span style="color:var(--muted)"><b>${j.same}</b> بلا تغيير</span>${j.moved ? `<span style="color:var(--muted)"><b>${j.moved}</b> شعبتها مختلفة (لن تتغيّر)</span>` : ''}${j.bad ? `<span style="color:var(--bad)"><b>${j.bad}</b> صف ناقص لن يُحفظ</span>` : ''}</div>
    <div style="overflow:auto;margin-top:8px"><table class="t"><tr><th>${lbl[0]}</th><th>${lbl[1]}</th><th>${lbl[2]}</th><th>الإجراء</th></tr>${(j.sample || []).map(x => `<tr><td>${esc(x.n)}</td><td>${esc(x.s || '—')}</td><td dir="ltr">${esc(x.ph || '—')}</td><td>${esc(x.a)}</td></tr>`).join('')}</table></div>
    <div class="note">الحفظ بالدمج فقط: لا يُحذف أي سجل، ولا يتغيّر اسم أو شعبة أو قسم موجود، ولا تُمسّ الأرقام السرية.</div>
    <div class="row" style="gap:8px"><button class="btn" id="dsOk_${kind}" ${j.add + j.upd ? '' : 'disabled'}>حفظ بالدمج (${j.add + j.upd})</button></div></div>`;
  const ok = $('#dsOk_' + kind); if (ok) ok.onclick = async () => { ok.disabled = true;
    try { const r = await call('dataStore', { kind, rows, dry: false });
      box.innerHTML = `<div class="note" style="color:#0a7a52">تم الحفظ بالدمج: ${r.add} جديدة، و${r.upd} ${kind === 'stu' ? 'تحديث تواصل' : 'تحديث بريد'}، و${r.same} بلا تغيير. لم يُحذف أي سجل.</div>`; toast('تم الحفظ'); }
    catch (e) { ok.disabled = false; } };
}
