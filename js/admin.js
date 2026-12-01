/* الميزان — لوحة النائب الأكاديمي (خاصة) */
'use strict';

const adminDepts = () => { const s = []; S.coords.filter(c => c.active !== false).forEach(c => c.dept.forEach(d => { if (!s.includes(d)) s.push(d); })); return s; };
const coordOf = d => (S.coords.find(c => c.dept.includes(d)) || {}).name || '—';
const statusChip = rp => { const s = rp ? rp.status : 'مسودة'; const c = s === 'معتمد' ? 'ok' : s === 'موقّع من المنسقة' ? 'tf' : s === 'معاد للتعديل' ? 'bad' : ''; return `<span class="chip ${c}">${esc(s)}</span>`; };
const nrm = s => String(s || '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
const nameKey = full => { const p = nrm(full).split(' '); return p[0] + '|' + p[p.length - 1]; };

/* ------------------------------------------------------------------ نظرة عامة */
function A_home(el) {
  setTitle('نظرة عامة');
  const p = P(); const D = adminDepts();
  const Rs = D.map(d => ({ d, R: buildReport(ctxFor(d, p)), rp: repFor(d, p.name) }));
  const signed = Rs.filter(x => x.rp && ['موقّع من المنسقة', 'معتمد'].includes(x.rp.status)).length;
  const approved = Rs.filter(x => x.rp && x.rp.status === 'معتمد').length;
  const recs = Rs.reduce((a, x) => a + x.R.K.records, 0);
  const vp = vpPlanData();
  el.innerHTML = `${sabHealthHTML()}
  <div class="hero"><div class="pat pattern"></div><h2>أهلاً أ. ${esc(S.user.name)}</h2><p>${esc(p.name)} · من ${dmy(p.from)} إلى ${dmy(p.to)} · هذه اللوحة خاصة بكِ ولا تظهر لأي منسقة</p></div>
  <div class="grid g4">
    ${kpi('تقارير موقّعة من المنسقات', `${signed} / ${D.length}`, `معتمدة: ${approved}`)}
    ${kpi('السجلات الموثّقة في الفترة', recs, 'لجميع الأقسام', 'var(--tiffany-d)')}
    ${kpi('معلمات زرتُهن (الفصل الأول)', `${vp.pool.length - vp.remain.length} / ${vp.pool.length}`, `المتبقي ${vp.remain.length} · عدد الزيارات ${vp.done.length}`, 'var(--navy)')}
    ${kpi('الزيارات الصفية للمنسقات', Rs.reduce((a, x) => a + x.R.K.visits, 0), 'خلال الفترة', 'var(--gold)')}
  </div>
  <div class="card" style="margin-top:16px"><h2>حالة الأقسام في ${esc(p.name)} <span class="sub">الأخضر أداء مرتفع والأحمر منخفض · الزيارات بالمعدل لكل معلمة</span></h2>
    <div class="tllg"><span class="tlc tl4">مرتفع</span><span class="tlc tl3">جيد</span><span class="tlc tl2">متوسط</span><span class="tlc tl1">منخفض</span><span class="tlc tl0">لا يوجد</span></div>
    <div class="tbl"><table class="t cmh">
    <tr><th style="text-align:right;min-width:150px">القسم والمنسقة</th><th>البنود الموثّقة</th><th>الزيارات لكل معلمة</th><th>المعلمات المُزارات</th><th>خطة التطوير</th><th>السجلات</th><th>التقرير</th><th></th></tr>
    ${Rs.map(({ d, R, rp }) => { const docs = SECTIONS.filter(s => s.k !== 'SN' && S.records.some(r => r.dept === d && r.item === s.k && inP(r.date, p))).length;
      const nT = R.NT || 0, pt = nT ? Math.round(R.K.visits / nT * 10) / 10 : 0, vp = Math.round((R.K.visitedPct || 0) * 100), pl = R.K.planPct == null ? null : Math.min(100, Math.round(R.K.planPct * 100));
      const t = (v, a, b, c) => v >= a ? 'tl4' : v >= b ? 'tl3' : v >= c ? 'tl2' : v > 0 ? 'tl1' : 'tl0';
      const st = rp ? rp.status : 'لم يُنشأ', sc = st === 'معتمد' ? 'tl4' : st === 'موقّع من المنسقة' ? 'tl3' : st === 'مسودة' ? 'tl2' : 'tl0';
      return `<tr><td style="white-space:nowrap"><b>${esc(d)}</b><br><small style="color:var(--muted)">${esc(coordOf(d))}</small></td>
        <td class="tlc ${t(docs / 15 * 100, 90, 75, 50)}">${docs} من 15</td>
        <td class="tlc ${nT ? t(pt, 2, 1.5, 1) : 'tl0'}">${nT ? (pt || '—') : '—'}${nT && R.K.visits ? `<br><small style="font-weight:500">${R.K.visits} ÷ ${nT}</small>` : ''}</td>
        <td class="tlc ${t(vp, 90, 70, 40)}">${vp ? vp + '%' : '—'}</td>
        <td class="tlc ${pl == null ? 'tl0' : t(pl, 75, 50, 25)}">${pl == null ? '—' : pl + '%'}</td>
        <td style="text-align:center">${R.K.records}</td>
        <td class="tlc ${sc}" style="font-size:12px">${esc(st)}</td>
        <td><button class="btn sm sec" data-rep="${esc(d)}">فتح التقرير</button></td></tr>`; }).join('')}
  </table></div></div>`;
  $$('[data-rep]', el).forEach(b => b.onclick = () => { S.view = 'a_reports'; S.adminDept = b.dataset.rep; refresh(); });
}

/* ------------------------------------------------------------------ مقارنة المنسقات */
function A_compare(el) {
  setTitle('مقارنة المنسقات والأقسام');
  const p = P(); const D = adminDepts();
  const cnt = (d, it, q) => S.records.filter(r => r.dept === d && r.item === it && inP(r.date, q)).length;
  const nT = d => Math.max(1, S.staff.filter(s => s.dept === d && s.role !== 'منسقة').length + 1);
  // [الاسم المختصر, المجموعة, الدالة, نسبة؟, يقبل القسمة على عدد المعلمات؟]
  const M = [
    ['الزيارات الصفية', 'الإشراف', (R) => R.K.visits, 0, 1], ['شمول المعلمات', 'الإشراف', R => Math.round(R.K.visitedPct * 100), 1, 0, R => [R.T.v_k || 0, R.NT || 0]], ['التبادلية', 'الإشراف', R => R.K.peer, 0, 1],
    ['خطة التطوير', 'التطوير', R => R.K.planPct == null ? 0 : Math.min(100, Math.round(R.K.planPct * 100)), 1, 0, R => [R.T.pd_plan_done || 0, R.T.pd_plan_n || 0]], ['الورش المنفّذة', 'التطوير', R => R.T.pd_done_n || 0, 0, 1], ['الاجتماعات', 'التطوير', R => R.K.meetings, 0, 0],
    ['رفع التحصيل', 'التحصيل', (R, d, q) => cnt(d, 'RA', q), 0, 1], ['تحليل النتائج', 'التحصيل', (R, d, q) => cnt(d, 'AS', q), 0, 0],
    ['الأنشطة', 'الأنشطة والشراكة', R => R.K.activities, 0, 1], ['أولياء الأمور', 'الأنشطة والشراكة', R => R.K.parents, 0, 1], ['الإنجازات', 'الأنشطة والشراكة', R => R.K.achievements, 0, 1],
    ['التعليم الإلكتروني', 'الأنشطة والشراكة', R => R.K.elearn, 0, 1], ['التوصيات المشتركة', 'التطوير', R => R.K.cpActions, 0, 0],
  ];
  S.cmpN = S.cmpN == null ? 1 : S.cmpN; S.cmpS = S.cmpS == null ? -1 : S.cmpS; S.cmpM = Math.min(S.cmpM || 0, M.length - 1);
  const pers = S.periods.filter(q => q.from <= today()); const pi = pers.findIndex(q => q.name === p.name); const prevP = pi > 0 ? pers[pi - 1] : null;
  const val = (R, d, q, m) => { const v = m[2](R, d, q); return S.cmpN && m[4] ? Math.round(v / Math.max(1, R.NT) * 10) / 10 : v; };
  const rows = D.map(d => { const R = buildReport(ctxFor(d, p)); const R0 = prevP ? buildReport(ctxFor(d, prevP)) : null;
    return { d, c: coordOf(d), nd: M.map(m => m[5] ? m[5](R) : null), raw: M.map(m => m[2](R, d, p)), nt: Math.max(1, R.NT), v: M.map(m => val(R, d, p, m)), v0: R0 ? M.map(m => val(R0, d, prevP, m)) : null, rec: R.K.records }; });
  const mx = M.map((m, j) => Math.max(...rows.map(r => r.v[j]), m[3] ? 100 : 1));
  const avg = M.map((m, j) => rows.length ? rows.reduce((a, r) => a + r.v[j], 0) / rows.length : 0);
  /* قيمة المدرسة: النسب = مجموع البسط ÷ مجموع المقام، والأعداد لكل معلمة = مجموعها ÷ مجموع المعلمات، والأعداد الكلية = متوسط القسم */
  const sumNT = Math.max(1, rows.reduce((a, r) => a + r.nt, 0));
  const school = M.map((m, j) => { if (m[3]) { const n = rows.reduce((a, r) => a + r.nd[j][0], 0), dd = rows.reduce((a, r) => a + r.nd[j][1], 0); return dd ? Math.min(100, Math.round(n / dd * 100)) : 0; }
    const t = rows.reduce((a, r) => a + r.raw[j], 0); return S.cmpN && m[4] ? Math.round(t / sumNT * 10) / 10 : Math.round(t / Math.max(1, rows.length) * 10) / 10; });
  rows.forEach(r => { r.sc = Math.round(r.v.reduce((a, x, j) => a + (mx[j] ? x / mx[j] : 0), 0) / M.length * 100);
    r.sc0 = r.v0 ? Math.round(r.v0.reduce((a, x, j) => a + (mx[j] ? Math.min(1, x / mx[j]) : 0), 0) / M.length * 100) : null;
    r.str = M.map((m, j) => j).filter(j => r.v[j] > 0 && r.v[j] >= avg[j] * 1.25).sort((a, b) => r.v[b] / mx[b] - r.v[a] / mx[a]).slice(0, 3);
    r.need = M.map((m, j) => j).filter(j => r.v[j] === 0 || r.v[j] < avg[j] * 0.5).slice(0, 3); });
  const sorted = [...rows].sort((a, b) => S.cmpS < 0 ? b.sc - a.sc : b.v[S.cmpS] - a.v[S.cmpS]);
  const lvl = (x, j) => { const f = M[j][3] ? x / 100 : (mx[j] ? x / mx[j] : 0); return x <= 0 ? 'tl0' : f >= .75 ? 'tl4' : f >= .5 ? 'tl3' : f >= .25 ? 'tl2' : 'tl1'; };
  const lvS = v => v >= 60 ? 'tl4' : v >= 45 ? 'tl3' : v >= 30 ? 'tl2' : v > 0 ? 'tl1' : 'tl0';
  const fmt = (x, j) => { const v = Math.round((+x || 0) * 10) / 10; return M[j][3] ? Math.round(v) + '%' : v; };
  const tot = j => rows.reduce((a, r) => a + r.v[j], 0);
  const tot0 = j => rows.reduce((a, r) => a + (r.v0 ? r.v0[j] : 0), 0);
  // مؤشرات المدرسة
  const kp = [0, 1, 4, 6, 8, 9].map(j => { const t = M[j][3] || S.cmpN ? school[j] : rows.reduce((a, r) => a + r.raw[j], 0);
    return `<div class="cmk"><b>${fmt(t, j)}</b><span>${M[j][0]}${S.cmpN && M[j][4] ? ' / معلمة' : M[j][3] ? '' : ' (المجموع)'}</span></div>`; }).join('');
  // قراءة تحليلية
  const best = sorted[0], mostUp = rows.filter(r => r.sc0 != null).sort((a, b) => (b.sc - b.sc0) - (a.sc - a.sc0))[0];
  const weakM = M.map((m, j) => ({ j, z: rows.filter(r => r.v[j] === 0).length })).filter(x => x.z >= Math.ceil(rows.length / 2)).map(x => M[x.j][0]);
  const strongM = M.map((m, j) => ({ j, z: rows.filter(r => r.v[j] > 0).length })).filter(x => x.z === rows.length).map(x => M[x.j][0]);
  const ins = [
    best ? `<li>تتصدّر <b>${esc(best.d)}</b> (${esc(best.c)}) المؤشر المركّب بنسبة <b>${best.sc}%</b>${best.str.length ? '، وأبرز تميّزها في ' + best.str.map(j => M[j][0]).join('، ') : ''}.</li>` : '',
    strongM.length ? `<li>مؤشرات مفعّلة في جميع الأقسام: ${strongM.join('، ')}.</li>` : '',
    weakM.length ? `<li>مؤشرات تحتاج متابعة على مستوى المدرسة (لم تُوثّق في نصف الأقسام أو أكثر): <b>${weakM.join('، ')}</b>.</li>` : '',
  ].join('');
  const groups = [...new Set(M.map(m => m[1]))];
  const ring = v => { const r = 15, c = 2 * Math.PI * r; return `<div class="cmring"><svg width="42" height="42" viewBox="0 0 42 42"><circle cx="21" cy="21" r="${r}" fill="none" stroke="#eceff5" stroke-width="5"/><circle cx="21" cy="21" r="${r}" fill="none" stroke="#c9a24a" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 21 21)"/></svg><b>${v}%</b></div>`; };
  const [ml] = M[S.cmpM]; const jm = S.cmpM;
  const spark_ = v => { const W = 90, H = 26, m = Math.max(1, ...v); if (v.length < 2) return ''; const pts = v.map((x, i) => `${(i / (v.length - 1)) * W},${H - 3 - (x / m) * (H - 6)}`).join(' ');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="#7a1f34" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${v.map((x, i) => `<circle cx="${(i / (v.length - 1)) * W}" cy="${H - 3 - (x / m) * (H - 6)}" r="2.4" fill="#7a1f34"/>`).join('')}</svg>`; };
  el.innerHTML = `
  <div class="row noprint" style="margin-bottom:10px;gap:8px"><div class="tabs" style="margin:0"><button class="${S.cmpN ? 'on' : ''}" data-n="1">لكل معلمة (المعدل)</button><button class="${S.cmpN ? '' : 'on'}" data-n="0">الأعداد الكلية</button></div><span class="sp"></span><button class="btn sec" onclick="window.print()">🖨️ طباعة</button></div>
  <div class="cmhero"><div><h2>مقارنة الأقسام — ${esc(p.name)}</h2><div class="sub">${rows.length} قسماً · للنائبة والمديرة فقط${S.cmpN ? ' · القيم مقسومة على عدد معلمات القسم' : ''}</div></div><div class="cmks">${kp}</div></div>
  ${ins ? `<div class="card cmins"><h2>📌 قراءة تحليلية</h2><ul>${ins}</ul></div>` : ''}
  <div class="card"><h2>خريطة الأداء <span class="sub">اضغطي عنوان أي عمود للترتيب حسبه · الأخضر أداء مرتفع والأحمر أداء منخفض، مقارنةً بأعلى قسم في المؤشر نفسه</span></h2><div class="tllg"><span class="tlc tl4">مرتفع</span><span class="tlc tl3">جيد</span><span class="tlc tl2">متوسط</span><span class="tlc tl1">منخفض</span><span class="tlc tl0">لم يُوثّق</span></div><h2 style="display:none"><span></span></h2>
    <div class="tbl"><table class="t cmh"><tr><th rowspan="2" style="min-width:150px">القسم</th><th rowspan="2" data-s="-1" class="srt ${S.cmpS < 0 ? 'on' : ''}">المؤشر المركّب</th>${groups.map(g => `<th colspan="${M.filter(m => m[1] === g).length}" class="grp">${g}</th>`).join('')}</tr>
    <tr>${groups.map(g => M.map((m, j) => [m, j]).filter(x => x[0][1] === g).map(([m, j]) => `<th data-s="${j}" class="srt ${S.cmpS === j ? 'on' : ''}">${m[0]}</th>`).join('')).join('')}</tr>
    ${sorted.map((r, i) => `<tr><td><span class="medal ${i < 3 ? 'g' + (i + 1) : ''}">${i + 1}</span> <b>${esc(r.d)}</b><br><small style="color:var(--muted)">${esc(r.c)}</small></td>
      <td><span class="tlp ${lvS(r.sc)}">${r.sc}%</span></td>
      ${groups.map(g => M.map((m, j) => [m, j]).filter(x => x[0][1] === g).map(([m, j]) => `<td class="tlc ${lvl(r.v[j], j)}">${r.v[j] ? fmt(r.v[j], j) : '—'}</td>`).join('')).join('')}</tr>`).join('')}
    <tr class="avg"><td><b>${S.cmpN ? 'المدرسة' : 'متوسط القسم'}</b></td><td></td>${groups.map(g => M.map((m, j) => [m, j]).filter(x => x[0][1] === g).map(([m, j]) => `<td>${fmt(school[j], j)}</td>`).join('')).join('')}</tr></table></div></div>
  <div class="grid g2">
  <div class="card"><h2>ترتيب الأقسام في مؤشر واحد</h2><select id="cmM" class="noprint" style="margin-bottom:10px">${M.map((m, j) => `<option value="${j}" ${j === jm ? 'selected' : ''}>${m[1]} — ${m[0]}</option>`).join('')}</select>
    ${[...rows].sort((a, b) => b.v[jm] - a.v[jm]).map((r, i) => `<div class="cmbar"><span class="n">${esc(r.d)}</span><div class="b"><i class="${lvl(r.v[jm], jm)}" style="width:${mx[jm] ? r.v[jm] / mx[jm] * 100 : 0}%"></i><u style="right:${mx[jm] ? Math.min(100, avg[jm] / mx[jm] * 100) : 0}%" title="متوسط المدرسة"></u></div><b>${fmt(r.v[jm], jm)}</b></div>`).join('')}
    <div style="font-size:11.5px;color:var(--muted);margin-top:6px">الخط الكحلي = متوسط المدرسة (${fmt(Math.round(avg[jm] * 10) / 10, jm)})</div></div>
  <div class="card"><h2>تطوّر «${ml}» عبر الفترات <span class="sub">الأخضر الأعلى والأحمر الأقل</span></h2><div class="tbl"><table class="t cmtr"><tr><th>القسم</th>${pers.map(q => `<th>${q.name}${q.to >= today() ? '<br><small>(جارٍ)</small>' : ''}</th>`).join('')}<th>التغيّر</th></tr>
    ${(() => { const V = D.map(d => ({ d, v: pers.map(q => val(buildReport(ctxFor(d, q)), d, q, M[jm])) })); const top = Math.max(1, ...V.flatMap(x => x.v));
      return V.map(({ d, v }) => { const df = v.length > 1 ? Math.round((v[v.length - 1] - v[v.length - 2]) * 10) / 10 : 0;
        const ch = v.length < 2 ? '' : df > 0 ? `<span class="cmch up">↑ زاد ${df}</span>` : df < 0 ? `<span class="cmch dn">↓ قلّ ${-df}</span>` : '<span class="cmch eq">= ثابت</span>';
        return `<tr><td>${esc(d)}</td>${v.map(x => `<td class="tlc ${x <= 0 ? 'tl0' : M[jm][3] ? lvl(x, jm) : x / top >= .75 ? 'tl4' : x / top >= .5 ? 'tl3' : x / top >= .25 ? 'tl2' : 'tl1'}">${x ? fmt(x, jm) : '—'}</td>`).join('')}<td>${ch}</td></tr>`; }).join(''); })()}</table></div>
    ${pers.some(q => q.to >= today()) ? '<div style="font-size:11.5px;color:var(--muted);margin-top:6px">الفترة الجارية لم تنتهِ بعد، فقد يكون رقمها أقل مؤقتاً.</div>' : ''}</div>
  </div>
  <div class="card"><h2>بطاقات الأقسام <span class="sub">نقاط التميّز (أعلى من المتوسط بوضوح) وما يحتاج متابعة (منعدم أو أقل من نصف المتوسط)</span></h2><div class="cmcards">
    ${sorted.map(r => `<div class="cmc"><div class="hd"><b>${esc(r.d)}</b><span class="tlp ${lvS(r.sc)}">${r.sc}%</span></div><small>${esc(r.c)} · ${r.rec} سجلاً</small>
      <div class="ln ok">${r.str.length ? r.str.map(j => `<span>✦ ${M[j][0]} (${fmt(r.v[j], j)})</span>`).join('') : '<span class="mt">لا يوجد تميّز واضح عن المتوسط بعد</span>'}</div>
      <div class="ln nd">${r.need.length ? r.need.map(j => `<span>◦ ${M[j][0]}${r.v[j] ? ' (' + fmt(r.v[j], j) + ')' : ' — لم يُوثّق'}</span>`).join('') : '<span class="mt">لا يوجد</span>'}</div></div>`).join('')}</div></div>`;
  $$('[data-n]', el).forEach(b => b.onclick = () => { S.cmpN = +b.dataset.n; show(); });
  $$('[data-s]', el).forEach(b => b.onclick = () => { S.cmpS = +b.dataset.s; show(); });
  $('#cmM').onchange = e => { S.cmpM = +e.target.value; show(); };
}

/* ------------------------------------------------------------------ لوحات التميز */
function A_boards(el) {
  setTitle('لوحات التميز');
  const p = P(); const R = S.records.filter(r => inP(r.date, p));
  const add = (m, k, n = 1) => { if (k && k !== REF.ALL_MEMBERS) m[k] = (m[k] || 0) + n; };
  const str = {}, act = {}, enr = {}, ini = {}; const actL = {}, iniL = {};
  R.filter(r => r.item === 'V' || r.item === 'OV').forEach(r => { add(str, r.d.t, (r.d.f1 ? 1 : 0) + (r.d.f2 ? 1 : 0)); });
  // أعمال المعلمات بلا تكرار: سجل المعلمة هو الأصل، وسجل المنسقة يُحسب فقط إن لم يكن له سجل منعكس عندها
  Object.entries(tWorks(R)).forEach(([t, L]) => L.forEach(w => { const i2 = w.kind === 'مبادرة'; const M = i2 ? ini : act, ML = i2 ? iniL : actL; add(M, t); (ML[t] = ML[t] || []).push(String(w.name || '').replace(/\s*—.*$/, '').slice(0, 45)); }));
  // الحصص الإثرائية والتعزيز من سبع سنابل (ملفات Forms المرفوعة هناك — قراءة فقط من نفس المتصفح)
  let SB = null; try { SB = JSON.parse(localStorage.getItem('sab3_sanabil_v1') || 'null'); } catch (e) {}
  const toStaff = n => { if (!n) return ''; const k = nameKey(n); const st = S.staff.find(x => nameKey(x.full || x.name) === k || nameKey(x.name) === k) || S.staff.find(x => nrm(x.name) === nrm(n)); return st ? st.name : String(n).trim(); };
  const inPer = dt => { const x = String(dt || '').slice(0, 10); return !x || (x >= p.from && x <= p.to); };
  const enrK = {}, rein = {};
  const acts = (SB && SB.actions) || [];
  acts.filter(a => a.type === 3 && inPer(a.date)).forEach(a => { const t = toStaff(a.teacher); if (!t) return; add(enr, t); const kind = a.src === 'group' || (a.src !== 'indiv' && a.whole) ? 'g' : 'i'; enrK[t] = enrK[t] || { i: 0, g: 0 }; enrK[t][kind]++; });
  R.filter(r => (r.item === 'RA' && /إثرائ/.test(r.d.item || ''))).forEach(r => add(enr, r.d.by || r.d.t, 1));
  acts.filter(a => a.type === 6 && inPer(a.date)).forEach(a => add(rein, toStaff(a.teacher), Math.max(1, (a.students || []).length || 1)));
  ((SB && SB.honors) || []).filter(h => inPer(h.date)).forEach(h => add(rein, toStaff(h.by), Math.max(1, +h.total || 1)));
  const sbNote = !SB ? 'لم تُقرأ بيانات سبع سنابل على هذا المتصفح — افتحي منصة سبع سنابل مرة واحدة على نفس المتصفح ثم عودي هنا' : '';
  const deptOf = n => (S.staff.find(s => s.name === n) || {}).dept || '';
  const board = (t, m, unit, empty, extra) => { const L = Object.entries(m).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return `<div class="card"><h2>${t}</h2>${L.length ? L.map(([n, v], i) => `<div class="row" style="margin:7px 0"><span class="medal ${i < 3 ? 'g' + (i + 1) : ''}">${i + 1}</span><span class="sp"><b>${esc(n)}</b> <small style="color:var(--muted)">${esc(deptOf(n))}</small>${extra ? `<br><small style="color:var(--tiffany-d)">${extra(n)}</small>` : ''}</span><span class="chip ok">${v} ${unit}</span></div>`).join('') : `<div class="empty">${empty}</div>`}</div>`; };
  el.innerHTML = `<div class="note">تُحسب اللوحات من سجلات ${esc(p.name)}. خاصة بكِ ولا تظهر للمنسقات أو المعلمات.</div>
  <div class="grid g2">
    ${board('الأعلى في نقاط القوة بالزيارات', str, 'نقطة قوة', 'لا توجد زيارات موثّقة بنقاط قوة')}
    ${board('الأكثر تنفيذاً للمبادرات', ini, 'مبادرة', 'لا توجد مبادرات بأسماء منفذات', n => esc((iniL[n] || []).slice(0, 3).join('، ')))}
    ${board('الأكثر تفعيلاً للأنشطة', act, 'نشاط', 'لا توجد أنشطة بأسماء منفذات', n => esc((actL[n] || []).slice(0, 3).join('، ')))}
    ${board('الأكثر تنفيذاً للحصص الإثرائية', enr, 'حصة', sbNote || 'لا توجد حصص إثرائية مسجلة في سبع سنابل خلال الفترة', n => enrK[n] ? `فردية ${enrK[n].i} · جماعية ${enrK[n].g}` : '')}
    ${board('الأكثر تعزيزاً وتحفيزاً للطالبات', rein, 'تعزيز', sbNote || 'لا توجد سجلات تعزيز (مجتمع الشيماء) خلال الفترة')}
  </div>`;
}

/* ------------------------------------------------------------------ التقارير والاعتماد */
function A_reports(el) {
  setTitle('تقارير الأقسام والاعتماد');
  const p = P(); const D = adminDepts(); S.adminDept = S.adminDept || D[0];
  el.innerHTML = `<div class="tabs noprint">${D.map(d => { const rp = repFor(d, p.name); return `<button class="${d === S.adminDept ? 'on' : ''}" data-d="${esc(d)}">${esc(d)} ${rp && rp.status === 'موقّع من المنسقة' ? '●' : ''}</button>`; }).join('')}</div><div id="rv"></div>`;
  $$('[data-d]', el).forEach(b => b.onclick = () => { S.adminDept = b.dataset.d; show(); });
  C_report($('#rv'), S.adminDept);
}
function adminRepButtons(rp) {
  return `<button class="btn sec" id="fbBtn">التغذية الراجعة</button>${rp && rp.status === 'موقّع من المنسقة' ? '<button class="btn tf" id="apBtn">اعتماد بتوقيعي</button><button class="btn sec" id="rtBtn">إعادة للتعديل</button>' : ''}`;
}
/* ------------------------------------------------------------------ التغذية الراجعة التلقائية (مسودة تراجعها النائب) */
function autoFeedback(dept, p) {
  const R = buildReport(ctxFor(dept, p)), K = R.K, T = R.T;
  const docs = SECTIONS.filter(s => s.k !== 'SN' && S.records.some(r => r.dept === dept && r.item === s.k && inP(r.date, p)));
  const snK = new Set(S.records.filter(r => r.dept === dept && r.item === 'SN' && inP(r.date, p)).map(r => r.d.k));
  const noted = (...L) => L.some(x => snK.has(x));
  const SNMAP = { V: ['الحضور الصفي للمنسقة'], PA: ['التواصل الفردي مع أولياء الأمور', 'فعاليات أولياء الأمور'], WS: ['التطوير الداخلي'], EX: ['التطوير الخارجي'], MT: ['الاجتماعات الداخلية', 'الاجتماعات الخارجية'], PV: ['الزيارات التبادلية'], ACH: ['الإنجازات', 'المشاركات'], LR: ['تفعيل مركز مصادر التعلم', 'تفعيل التعليم الإلكتروني'], AS: ['التقييمات القصيرة', 'الاختبارات التحصيلية', 'تحليل وقراءة النتائج'], PL: ['الخطة السنوية للقسم', 'متابعة الخطط الفصلية'], RA: ['إجراءات رفع التحصيل'], AC: ['الأنشطة الداخلية', 'الأنشطة الخارجية'], OV: ['زيارات مدير المدرسة', 'زيارات نائب المدير للشؤون الأكاديمية', 'زيارات الموجه التربوي'], CH: ['التحديات والحلول'] };
  const missing = SECTIONS.filter(s => s.k !== 'SN' && !docs.includes(s) && !noted(...(SNMAP[s.k] || []))).map(s => s.t);
  const inFile = [];
  const notVisited = (T.perTeacher || []).filter(x => !x.c).map(x => 'أ. ' + x.t);
  const fuNot = S.records.filter(r => r.dept === dept && r.item === 'V' && inP(r.date, p) && (r.d.ty || '').includes('متابعة') && r.d.st === 'لم تُنفذ بعد').length;
  const ovNot = S.records.filter(r => r.dept === dept && r.item === 'OV' && inP(r.date, p) && r.d.fus && r.d.fus !== 'تم تنفيذ التوصيات').length;
  const has = k => S.records.some(r => r.dept === dept && r.item === k && inP(r.date, p));
  const asAnal = S.records.some(r => r.dept === dept && r.item === 'AS' && inP(r.date, p) && SEC.AS.an(r.d));
  const st = [], rc = [];
  // نقاط التميز
  if (K.visits && K.visitedPct >= 0.8) st.push(`شمول الزيارات الصفية ${fmtPct(K.visitedPct)} من معلمات القسم بإجمالي (${K.visits}) زيارة`);
  if (K.planPct === 1) st.push('الالتزام التام بتنفيذ ورش خطة التطوير المهني في مواعيدها');
  else if (K.planPct >= 0.75) st.push(`تنفيذ ${fmtPct(K.planPct)} من ورش خطة التطوير المهني المقررة`);
  if (K.att != null && K.att >= 0.85) st.push(`ارتفاع نسبة حضور المعلمات للورش الداخلية (${fmtPct(K.att)})`);
  if (K.extPct >= 0.5) st.push(`مشاركة ${fmtPct(K.extPct)} من المعلمات في برامج التطوير المهني الخارجية`);
  if (K.commonRecs && K.cpActions && !K.commonOpen) st.push('اتخاذ إجراءات عملية لمعالجة التوصيات المشتركة بين المعلمات');
  if (K.activities >= 3) st.push(`تنوع الأنشطة والمبادرات المنفذة (${K.activities})`);
  if (K.achievements) st.push(`تحقيق (${K.achievements}) من الإنجازات والمراكز`);
  if (K.peer && K.peerMet) st.push('تفعيل الزيارات التبادلية بما يلبي احتياجات المعلمات');
  if (K.parents >= 5) st.push('تفعيل الشراكة مع أولياء الأمور وتوثيق التواصل معهم');
  if (K.elearn >= 3) st.push('توظيف أدوات التعليم الإلكتروني وتنويعها');
  if (asAnal && has('RA')) st.push('تحليل نتائج التقييمات وربطها بإجراءات رفع التحصيل');
  if (docs.length >= 12) st.push(`استكمال توثيق (${docs.length}) من بنود التقرير الخمسة عشر`);
  // التوصيات
  if (!K.visits) { if (noted('الحضور الصفي للمنسقة')) inFile.push('الزيارات الصفية'); else rc.push('تنفيذ الزيارات الصفية لمعلمات القسم وتوثيقها'); }
  else if (notVisited.length) rc.push('استكمال الزيارات الصفية للمعلمات اللاتي لم تتم زيارتهن: ' + notVisited.join('، '));
  if (fuNot) rc.push(`متابعة تنفيذ التوصيات التي لم تُنفذ بعد في زيارات المتابعة (${fuNot})`);
  if (K.commonRecs && (T.commonOpen || T.common).length) rc.push('عقد حلقة نقاشية أو اجتماع للقسم لمعالجة التوصيات المشتركة بين المعلمات، وتوثيق الإجراء في «إجراءات التوصيات المشتركة»: ' + (T.commonOpen || T.common).join('؛ '));
  if (ovNot) rc.push('متابعة تنفيذ توصيات زيارات القيادة والتوجيه التربوي');
  if (K.planPct != null && K.planPct < 1) rc.push('متابعة تنفيذ ورش خطة التطوير المهني المتبقية وتوثيق حالتها');
  if (!has('PL') && !noted(...SNMAP.PL)) rc.push('توثيق متابعة الخطط الفصلية وتغطية المنهج');
  if (!asAnal && !noted('تحليل وقراءة النتائج')) rc.push('تحليل نتائج التقييمات وقراءتها وتوثيقها');
  if (!has('RA') && !noted('إجراءات رفع التحصيل')) rc.push('توثيق إجراءات رفع التحصيل وربطها بأولويات المدرسة');
  if (!K.meetings) noted(...SNMAP.MT) ? inFile.push('الاجتماعات') : rc.push('عقد اجتماعات القسم الدورية وتوثيق محاورها');
  if (!K.peer) noted('الزيارات التبادلية') ? inFile.push('الزيارات التبادلية') : rc.push('تفعيل الزيارات التبادلية بين المعلمات وربطها باحتياجاتهن');
  if (!K.parents) noted(...SNMAP.PA) ? inFile.push('التواصل مع أولياء الأمور') : rc.push('تفعيل الشراكة مع أولياء الأمور وتوثيق التواصل الفردي');
  if (!K.elearn) noted('تفعيل التعليم الإلكتروني') ? inFile.push('التعليم الإلكتروني') : rc.push('توثيق توظيف أدوات التعليم الإلكتروني');
  if (missing.length > 3) rc.push('استكمال توثيق بنود التقرير: ' + missing.join('، '));
  // قراءة تحليلية: مقارنة بالفترة السابقة وبمتوسط الأقسام، وعمق الزيارات، وربط الإجراءات بالأثر
  const an = [];
  const pi = S.periods.findIndex(x => x.name === p.name); const prevP = pi > 0 ? S.periods[pi - 1] : null;
  const others = adminDepts().filter(x => x !== dept).map(x => buildReport(ctxFor(x, p)).K);
  const avg = f => { const v = others.map(f).filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const cmp = (v, m, unit) => m == null ? '' : v > m * 1.1 ? ` (أعلى من متوسط الأقسام ${unit(m)})` : v < m * 0.9 ? ` (أقل من متوسط الأقسام ${unit(m)})` : ` (قريب من متوسط الأقسام ${unit(m)})`;
  const pc = x => Math.round(x * 100) + '%', n1 = x => x.toFixed(1);
  if (K.visits) an.push(`بلغ معدل الزيارات الصفية ${n1(K.perTeacher)} زيارة لكل معلمة${cmp(K.perTeacher, avg(k => k.perTeacher), n1)}، وشمول المعلمات ${pc(K.visitedPct)}${cmp(K.visitedPct, avg(k => k.visitedPct), pc)}`);
  const Vs = S.records.filter(r => r.dept === dept && r.item === 'V' && inP(r.date, p));
  const fuN = Vs.filter(v => (v.d.ty || '').includes('متابعة')).length;
  if (Vs.length) an.push(fuN ? `شكّلت زيارات المتابعة ${fuN} من ${Vs.length} زيارة، بما يعكس متابعة أثر التوصيات` : 'لم تتضمن الزيارات زيارات متابعة للتحقق من تنفيذ التوصيات السابقة');
  const weakT = (T.perTeacher || []).map(x => { const cnt = {}; Vs.filter(v => v.d.t === x.t && !(v.d.ty || '').includes('متابعة')).forEach(v => new Set([v.d.r1, v.d.r2, v.d.r3].filter(Boolean)).forEach(r => cnt[r] = (cnt[r] || 0) + 1)); const rep = Object.keys(cnt).filter(r => cnt[r] >= 2); return { t: x.t, n: rep.length, rep }; }).filter(x => x.n);
  if (weakT.length) an.push('تكررت التوصية نفسها في أكثر من زيارة لدى: ' + weakT.map(x => `أ. ${x.t} («${x.rep[0]}»${x.n > 1 ? ' و' + (x.n - 1) + ' غيرها' : ''})`).join('، ') + '، مما يستدعي خطة دعم فردية ومتابعة لصيقة');
  if (K.planPct != null) an.push(`نُفّذ ${pc(K.planPct)} من ورش خطة التطوير المهني المقررة${cmp(K.planPct, avg(k => k.planPct), pc)}` + (K.att != null ? `، بنسبة حضور ${pc(K.att)}` : ''));
  const RA = S.records.filter(r => r.dept === dept && r.item === 'RA' && inP(r.date, p)); const RAi = RA.filter(r => r.d.imp && !/قيد/.test(r.d.imp));
  if (RA.length) an.push(`وُثّق (${RA.length}) من إجراءات رفع التحصيل` + (!RAi.length ? '، دون توثيق لأثرها المقيس على نتائج الطالبات' : `، منها (${RAi.length}) بأثر موثق` + (RAi.length < RA.length ? '، ويحتاج الباقي إلى قياس أثره بالبيانات' : '')));
  const noPr = (T.prio || []).map((x, i) => x.n ? null : REF.PRIO[i]).filter(Boolean);
  if (noPr.length) an.push('لم تُسجَّل إجراءات مرتبطة بـ: ' + noPr.map(x => x.replace(/^الأولوية \d: /, '')).join('، '));
  const att = S.records.filter(r => r.dept === dept && r.item === 'SN' && inP(r.date, p) && /مرفق|موثق في ملف|في الملف/.test(r.d.t || ''));
  if (att.length) an.push(`اكتُفي بالإحالة إلى ملفات مرفقة في (${att.length}) من البنود دون تفصيلها في التقرير`);
  if (prevP) { const KP = buildReport(ctxFor(dept, prevP)).K; const dv = K.visits - KP.visits, dr = K.records - KP.records;
    an.push(`مقارنةً بـ${prevP.name}: الزيارات ${dv >= 0 ? 'ارتفعت' : 'انخفضت'} بمقدار (${Math.abs(dv)})، والسجلات الموثقة ${dr >= 0 ? 'ارتفعت' : 'انخفضت'} بمقدار (${Math.abs(dr)})`); }
  if (weakT.length) rc.push('إعداد خطة دعم فردية للمعلمات اللاتي تكررت توصياتهن ومتابعتها بزيارات متابعة موثقة');
  if (Vs.length && !fuN) rc.push('تنفيذ زيارات متابعة للتحقق من تنفيذ التوصيات السابقة وتوثيق نتائجها');
  if (RA.length && RAi.length < RA.length) rc.push('قياس أثر إجراءات رفع التحصيل بالمقارنة بين نتائج التقييمات قبل الإجراء وبعده');
  if (noPr.length) rc.push('ربط إجراءات القسم بجميع أولويات المدرسة، ولا سيما: ' + noPr.map(x => x.replace(/^الأولوية \d: /, '')).join('، '));
  if (att.length || inFile.length) rc.push('تفصيل الإجراءات المنفذة في متن التقرير بدلاً من الاكتفاء بالإحالة إلى الملفات المرفقة' + (inFile.length ? '، ولا سيما: ' + inFile.join('، ') : ''));
  let t = `أتقدم بخالص الشكر والتقدير للأستاذة ${R.coord || coordOf(dept)} ولمعلمات قسم ${dept} على الجهود المبذولة خلال ${p.name}.`;
  if (st.length) t += '\n\nنقاط التميز:\n' + st.map(x => '• ' + x + '.').join('\n');
  if (an.length) t += '\n\nقراءة في مؤشرات الأداء:\n' + an.map(x => '• ' + x + '.').join('\n');
  if (rc.length) t += '\n\nوأوصي بـ:\n' + [...new Set(rc)].map(x => '• ' + x + '.').join('\n');
  t += '\n\nمع خالص التمنيات بدوام التميز والعطاء.';
  return t;
}

function bindAdminRep(rp, dept, p) {
  const fbBox = (v) => `<div class="row" style="margin-bottom:6px"><span style="font-size:12.5px;color:var(--muted)">${v ? 'التغذية الراجعة المحفوظة' : 'مسودة مكتوبة تلقائياً من أداء القسم — راجعيها وأضيفي ملاحظاتك'}</span><span class="sp"></span><button class="btn sm sec" type="button" id="fbAuto">إعادة التوليد التلقائي</button></div>
    <textarea id="fbt" style="width:100%;min-height:260px;border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:10px;line-height:1.8">${esc(v || autoFeedback(dept, p))}</textarea>`;
  const bindAuto = m => { $('#fbAuto', m).onclick = () => { if (!$('#fbt', m).value.trim() || confirm('سيُستبدل النص الحالي بمسودة جديدة من الأداء. متابعة؟')) $('#fbt', m).value = autoFeedback(dept, p); }; };
  if ($('#fbBtn')) $('#fbBtn').onclick = () => {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="box" style="max-width:640px"><h3>التغذية الراجعة — ${esc(dept)} · ${esc(p.name)}</h3>${fbBox(rp && rp.feedback)}<div class="row"><button class="btn" id="fs">حفظ وإظهارها للمنسقة</button><button class="btn sec" id="fc">إلغاء</button></div></div>`;
    document.body.appendChild(m); bindAuto(m); $('#fc', m).onclick = () => m.remove();
    $('#fs', m).onclick = async () => { const j = await call('feedback', { dept, period: p.name, from: p.from, to: p.to, feedback: $('#fbt', m).value }); upsertRep(j.report); m.remove(); toast('تم الحفظ'); show(); };
  };
  if ($('#apBtn')) $('#apBtn').onclick = () => pinModal('اعتماد التقرير', 'يُضاف توقيعك على التقرير ويظهر للمنسقة. يمكنكِ كتابة التغذية الراجعة أولاً:', async (pin, m) => {
    const j = await call('approve', { dept, period: p.name, pin, feedback: $('#fbt', m).value }); upsertRep(j.report); toast('تم الاعتماد ✓'); show();
  }, fbBox(rp && rp.feedback)) || (() => { const m = $$('.modal').pop(); $('.box', m).style.maxWidth = '640px'; bindAuto(m); })();
  if ($('#rtBtn')) $('#rtBtn').onclick = async () => { const fb = prompt('سبب الإعادة / الملاحظات للمنسقة:', rp.feedback || ''); if (fb === null) return; const j = await call('return', { dept, period: p.name, feedback: fb }); upsertRep(j.report); toast('أُعيد التقرير للمنسقة'); show(); };
}

/* ------------------------------------------------------------------ حسابات المنسقات */
function A_accounts(el) {
  let ok = false; try { ok = sessionStorage.getItem('mzAccOk') === '1'; } catch (e) { ok = !!S.accOk; }
  if (!ok && !S.accOk) return accLock(el);
  return A_accounts_(el);
}
function accLock(el) {
  setTitle('الحسابات والأرقام السرية');
  el.innerHTML = `<div class="card" style="max-width:420px;margin:40px auto;text-align:center"><div style="font-size:34px">🔒</div><h2 style="justify-content:center">صفحة محمية</h2>
  <div style="font-size:13px;color:var(--muted);margin-bottom:12px">أدخلي رقمكِ السري (رقم دخولكِ إلى الميزان) لعرض الحسابات والأرقام السرية</div>
  <input id="accP" type="password" inputmode="numeric" dir="ltr" autocomplete="off" style="width:100%;text-align:center;font-size:18px;letter-spacing:3px;padding:10px;border:1px solid var(--line);border-radius:10px">
  <div id="accE" style="color:#b42318;font-size:12.5px;min-height:18px;margin-top:6px"></div><button class="btn" id="accB" style="width:100%">دخول</button></div>`;
  /* الصفحة تُفتح برقم النائبة السري نفسه، ويتحقق منه الخادم (لا رقم ثابت مكتوب في الكود) */
  const go = async () => { const v = $('#accP').value.trim(); if (!v) return; $('#accB').disabled = true; $('#accE').textContent = '';
    try { await API.call('pinList', { pin: v }); S.accOk = true; try { sessionStorage.setItem('mzAccOk', '1'); } catch (e) {} show(); }
    catch (e) { $('#accE').textContent = 'الرقم السري غير صحيح'; $('#accP').value = ''; $('#accP').focus(); }
    finally { const b = $('#accB'); if (b) b.disabled = false; } };
  $('#accB').onclick = go; $('#accP').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#accP') && $('#accP').focus(), 50);
}
function A_accounts_(el) {
  setTitle('الحسابات والأرقام السرية');
  if (typeof isPrincipal === 'function' && isPrincipal()) { el.innerHTML = '<div class="empty">هذه الصفحة للنائب الأكاديمي فقط.</div>'; return; }
  el.innerHTML = `<div class="card"><div class="row"><h2 style="margin:0">الأرقام السرية</h2><span class="sp"></span><button class="btn" id="pinShow">عرض الأرقام السرية</button></div>
  <div class="note" style="margin-top:8px">للمنسقات والمعلمات والموجهات. لا تظهر إلا بعد إدخال رقمكِ السري، وتختفي عند مغادرة الصفحة.</div><div id="pinBox"></div></div>
  <div class="note">يمكنكِ تعيين رقم جديد لأي منسقة عند الحاجة.</div>
  <div class="card"><table class="t"><tr><th>المنسقة</th><th>القسم</th><th>التوقيع</th><th></th></tr>${S.coords.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.dept.join(' و'))}</td><td><span class="sigbox" data-sv="${esc(c.id)}" style="display:inline-block;min-width:90px;height:34px;vertical-align:middle"></span> <button class="btn sm ghost" data-sg="${esc(c.id)}">رفع التوقيع</button></td><td><button class="btn sm sec" data-pin="${esc(c.id)}">تعيين رقم سري جديد</button></td></tr>`).join('')}</table></div>
  <input type="file" id="sigF" accept="image/png,image/jpeg" style="display:none">`;
  $$('[data-sv]', el).forEach(async b => { try { const d = (await API.call('signature', { who: b.dataset.sv })).data; b.innerHTML = d ? `<img src="${d}" style="max-height:34px;max-width:140px">` : '<small style="color:var(--bad)">لا يوجد</small>'; } catch (e) {} });
  $('#pinShow').onclick = () => pinModal('عرض الأرقام السرية', 'أدخلي رقمكِ السري لعرض الأرقام:', async pin => {
    const j = await call('pinList', { pin }); const L = j.list || []; let tab = 'منسقة', q = '';
    const draw = () => { const R = L.filter(x => x.role === tab && (!q || (x.name + x.dept).includes(q)));
      $('#pinBox').innerHTML = `<div class="tabs" style="margin-top:10px">${['منسقة', 'معلمة', 'موجهة'].map(k => `<button class="${k === tab ? 'on' : ''}" data-pt="${k}">${k === 'منسقة' ? 'المنسقات' : k === 'معلمة' ? 'المعلمات' : 'الموجهات'} (${L.filter(x => x.role === k).length})</button>`).join('')}</div>
      <input id="pinQ" placeholder="ابحثي بالاسم أو القسم" value="${esc(q)}" style="margin:8px 0;max-width:280px">
      <table class="t"><tr><th>م</th><th>الاسم</th><th>القسم</th><th>الرقم السري</th><th>الحالة</th><th></th></tr>${R.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.name)}</td><td style="font-size:12px">${esc(x.dept)}</td><td><b style="font-size:15px;letter-spacing:2px;direction:ltr;display:inline-block">${esc(x.pin)}</b></td><td>${x.on ? '<span class="chip ok">فعّال</span>' : '<span class="chip">غير مفعّل</span>'}</td><td><button class="btn sm ghost" data-cp="${esc(x.name)} — الرقم السري لمنصة الميزان: ${esc(x.pin)}">نسخ</button></td></tr>`).join('') || '<tr><td colspan="6">لا توجد نتائج</td></tr>'}</table>`;
      $$('[data-pt]', el).forEach(b => b.onclick = () => { tab = b.dataset.pt; draw(); });
      const qi = $('#pinQ'); qi.oninput = () => { q = qi.value.trim(); draw(); const n = $('#pinQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
      $$('[data-cp]', el).forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.cp); toast('تم النسخ ✓'); } catch (e) { prompt('انسخي:', b.dataset.cp); } }); };
    draw();
  });
  let sgFor = null;
  $$('[data-sg]', el).forEach(b => b.onclick = () => { sgFor = b.dataset.sg; $('#sigF').value = ''; $('#sigF').click(); });
  $('#sigF').onchange = e => { const f = e.target.files[0]; if (!f || !sgFor) return; const r = new FileReader(); r.onload = async () => { await call('setSig', { id: sgFor, data: r.result }); toast('تم حفظ التوقيع ✓'); show(); }; r.readAsDataURL(f); };
  $$('[data-pin]', el).forEach(b => b.onclick = async () => { const v = prompt('الرقم السري الجديد (4–8 أرقام):'); if (!v) return; await call('setPin', { id: b.dataset.pin, newPin: v }); toast('تم التغيير — أبلغي المنسقة بالرقم الجديد'); });
}

/* ------------------------------------------------------------------ نتائج سنابل (قراءة فقط) */
function sanabilMeans() {
  let A = null; try { A = JSON.parse(localStorage.getItem('sab3_tahleel_v1') || 'null'); } catch (e) {}
  if (!A || !A.cur) return null;
  let staff = A.staff; if (!staff || !staff.length) { try { const x = JSON.parse(localStorage.getItem('sab3_sanabil_v1') || 'null'); staff = x && x.staff; } catch (e) {} }
  if (!staff || !staff.length) return null;
  const pers = Object.keys(A.cur).map(Number).sort((a, b) => a - b); const cur = A.cur[pers[pers.length - 1]] || {};
  const secKey = s => { const m = String(s || '').match(/(1[0-2])\s*[\/\-]\s*(\d+)/); return m ? m[1] + '-' + m[2] : ''; };
  const bySec = {}; Object.values(cur).forEach(o => { (bySec[secKey(o.s)] = bySec[secKey(o.s)] || []).push(o.g || {}); });
  const pickKey = (subj, sec, rows) => {
    const keys = [...new Set(rows.flatMap(g => Object.keys(g)))];
    const g10 = sec.startsWith('10');
    let toks = String(subj || '').replace(/\(.*?\)/g, '').split(/\+|،| و(?=ال)/).map(x => x.trim()).filter(Boolean);
    if (/الدراسات الاجتماعية/.test(subj) && g10) toks = ['الدراسات الاجتماعية', ...toks];
    for (const t of toks) { const k = keys.find(k => nrm(k) === nrm(t)) || keys.find(k => nrm(k).includes(nrm(t)) || nrm(t).includes(nrm(k))); if (k) return k; }
    return null;
  };
  const out = {};
  staff.forEach(t => {
    const vals = [];
    (t.sections || []).forEach(s0 => { const sec = secKey(s0); const rows = bySec[sec]; if (!rows) return; const k = pickKey(t.subject, sec, rows); if (!k) return; rows.forEach(g => { if (typeof g[k] === 'number') vals.push(g[k]); }); });
    if (vals.length) out[nameKey(t.name)] = { mean: vals.reduce((a, b) => a + b, 0) / vals.length, n: vals.length, low: vals.filter(v => v < 70).length };
  });
  return out;
}

/* تحصيل شعبة في مادة من سنابل (قراءة فقط) مع مقارنتها ببقية شعب المستوى نفسه */
function sanabilClass(sec0, subj) {
  let A = null; try { A = JSON.parse(localStorage.getItem('sab3_tahleel_v1') || 'null'); } catch (e) {}
  if (!A || !A.cur || !sec0 || !subj) return null;
  const pers = Object.keys(A.cur).map(Number).sort((a, b) => a - b); const cur = A.cur[pers[pers.length - 1]] || {};
  const secKey = s => { const m = String(s || '').match(/(1[0-2])\s*[\/\-]\s*(\d+)/); return m ? m[1] + '-' + m[2] : ''; };
  const sec = secKey(sec0); if (!sec) return null;
  const bySec = {}; Object.values(cur).forEach(o => { const k = secKey(o.s); if (k) (bySec[k] = bySec[k] || []).push(o.g || {}); });
  const rows = bySec[sec]; if (!rows) return null;
  const keys = [...new Set(rows.flatMap(g => Object.keys(g)))];
  let toks = String(subj).replace(/\(.*?\)/g, '').split(/\+|،| و(?=ال)/).map(x => x.trim()).filter(Boolean);
  const key = (() => { for (const t of toks) { const k = keys.find(k => nrm(k) === nrm(t)) || keys.find(k => nrm(k).includes(nrm(t)) || nrm(t).includes(nrm(k))); if (k) return k; } return null; })();
  if (!key) return null;
  const st = L => { const v = L.map(g => g[key]).filter(x => typeof x === 'number'); return v.length ? { mean: v.reduce((a, b) => a + b, 0) / v.length, n: v.length, pass: v.filter(x => x >= 50).length / v.length * 100, low: v.filter(x => x < 70).length, top: v.filter(x => x >= 90).length, b: [v.filter(x => x >= 90).length, v.filter(x => x >= 80 && x < 90).length, v.filter(x => x >= 70 && x < 80).length, v.filter(x => x >= 50 && x < 70).length, v.filter(x => x < 50).length] } : null; };
  const me = st(rows); if (!me) return null;
  const lvl = sec.split('-')[0];
  const sibs = Object.keys(bySec).filter(k => k.split('-')[0] === lvl).map(k => ({ k, s: st(bySec[k]) })).filter(x => x.s).sort((a, b) => b.s.mean - a.s.mean);
  const all = sibs.flatMap(x => bySec[x.k]); const lv = st(all);
  const rank = sibs.findIndex(x => x.k === sec) + 1;
  const band = m => m >= 90 ? 'ممتاز' : m >= 80 ? 'جيد جداً' : m >= 70 ? 'جيد' : m >= 50 ? 'مقبول' : 'ضعيف';
  const diff = lv ? me.mean - lv.mean : 0;
  const rel = !lv || sibs.length < 2 ? '' : diff >= 3 ? 'أعلى من' : diff <= -3 ? 'أدنى من' : 'قريب من';
  const LV = { 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر' }[lvl] || lvl;
  const txt = `بلغ متوسط تحصيل الصف ${sec} في مادة ${key} ${me.mean.toFixed(1)}% (${band(me.mean)})، ونسبة النجاح ${Math.round(me.pass)}%` + (me.top ? `، و(${me.top}) طالبات بنسبة 90% فأعلى` : '') + (me.low ? `، و(${me.low}) طالبات دون 70%` : '')
    + (rel ? `، وهو ${rel} متوسط شعب الصف ${LV} في المادة (${lv.mean.toFixed(1)}%)، ويحتل الترتيب (${rank}) من (${sibs.length}) شعب` : '') + '.';
  return { sec, key, me, lv, rank, of: sibs.length, band: band(me.mean), rel, txt, per: pers[pers.length - 1] };
}

/* ------------------------------------------------------------------ خطة زيارات النائب */
const CORE12 = ['التربية الإسلامية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'الكيمياء', 'الفيزياء', 'الأحياء'];
function vpCfg() { let c = {}; try { c = JSON.parse(localStorage.getItem('mizan_vp_cfg') || '{}'); } catch (e) {} return Object.assign({ start: '2026-11-01', end: '2026-12-03', from: '2026-11-25', n1: 10 }, c); }
function vpPlanData(o) {
  o = o || {}; const cfg = vpCfg();
  const sem1 = S.periods.filter(p => p.sem === 'الفصل الأول'); const s1 = { from: sem1[0] ? sem1[0].from : '2026-08-30', to: sem1.length ? sem1[sem1.length - 1].to : '2026-12-31' };
  const visits = S.records.filter(r => r.item === (o.item || 'VPV') && (!r.date || (r.date >= (o.from || s1.from) && r.date <= (o.to || '2026-12-31'))));
  const pool = S.staff.filter(s => +s.load > 0);
  const doneNames = new Set(visits.map(v => v.d.t));
  const san = sanabilMeans();
  // الثاني عشر: لا اختبارات بعد هذا العام، فيُعتمد مستوى طالبات المسار في الحادي عشر العام الماضي (أرقام إجمالية دون أسماء)
  const G = g12Merge((S.records.filter(r => r.item === 'G12').sort((x, y) => (y.date || '').localeCompare(x.date || ''))[0] || {}).d);
  const g12Of = (t, secs) => {
    if (!G || !G.stats) return null;
    const subj = nrm(t.subj || t.dept || '');
    const acc = { sum: 0, n: 0, low: 0, tr: new Set(), nm: [] };
    secs.filter(x => x.startsWith('12')).forEach(sc => {
      const tr = G.tracks && G.tracks[sc]; const T = tr && G.stats[tr]; if (!T) return;
      const k = Object.keys(T).find(k => subj.includes(nrm(k)) || nrm(k).includes(subj)); if (!k || acc.tr.has(tr + k)) return;
      acc.tr.add(tr + k); acc.nm.push(tr); acc.sum += T[k].mean * T[k].n; acc.n += T[k].n; acc.low += T[k].low;
    });
    return acc.n ? { mean: acc.sum / acc.n, low: acc.low, tracks: acc.nm.join(' و') } : null;
  };
  const score = t => {
    const secs = String(t.secs).split(/[،,]/).map(x => x.trim()).filter(Boolean);
    const g12 = secs.filter(x => x.startsWith('12')).length;
    const core = CORE12.some(c => (t.dept + ' ' + t.subj).includes(c));
    const why = [];
    const a = san && (san[nameKey(t.full || t.name)] || san[nameKey(t.name)]);
    const n1011 = secs.filter(x => /^1[01]/.test(x)).length;
    const b12 = g12 ? g12Of(t, secs) : null;
    const parts = [];
    if (a) { parts.push([a.mean, Math.max(1, n1011)]); why.push(`العاشر والحادي عشر ${a.mean.toFixed(1)}% (هذا العام)`); }
    if (b12) { parts.push([b12.mean, g12]); why.push(`الثاني عشر ${b12.mean.toFixed(1)}% (${b12.tracks}، من نتائج الحادي عشر العام الماضي)`); }
    const W = parts.reduce((x, p) => x + p[1], 0);
    const mean = W ? parts.reduce((x, p) => x + p[0] * p[1], 0) / W : null;
    if (mean == null) why.push('لا تتوفر نتائج بعد');
    // الترتيب على متوسط التحصيل فقط (الأقل أولاً)، وعدد شعب الثاني عشر ومادة الاختبار الوطني للمفاضلة عند التساوي
    const s = mean == null ? -1 : Math.round((100 - mean) * 100) + Math.min(g12, 4) + (g12 && core ? 1 : 0);
    return { s, why: why.join(' · '), mean };
  };
  const remain = pool.filter(t => !doneNames.has(t.name)).map(t => Object.assign({}, t, score(t))).sort((a, b) => b.s - a.s);
  // أسابيع الخطة (الأحد إلى الخميس)
  const weeks = []; const d0 = new Date(cfg.start + 'T00:00:00'); const tNow = new Date(today() + 'T00:00:00');
  let w = new Date(d0); w.setDate(w.getDate() - w.getDay());
  const end = new Date(cfg.end + 'T00:00:00');
  while (w <= end) { const we = new Date(w); we.setDate(we.getDate() + 4); if (we >= tNow) weeks.push(new Date(w)); w.setDate(w.getDate() + 7); }
  if (!weeks.length) { const x = new Date(tNow); x.setDate(x.getDate() - x.getDay()); weeks.push(x); }
  // أيام كل أسبوع (الأحد=0 … الخميس=4)؛ الأسبوع الذي يقع فيه «يوم البدء» يبدأ منه، وله عدد حصص محدد بالأولوية المطلقة
  const fromD = cfg.from && (!o.item || o.item === 'VPV') ? new Date(cfg.from + 'T00:00:00') : null;
  const days = weeks.map(wk => { const k = fromD && fromD >= wk && fromD < new Date(wk.getTime() + 5 * 864e5) ? fromD.getDay() : 0; return [0, 1, 2, 3, 4].filter(x => x >= k); });
  const firstI = fromD ? weeks.findIndex((wk, i) => days[i].length < 5) : -1;
  // توزيع متوازن: معلمة من كل قسم أسبوعياً حسب الأولوية
  const byDept = {}; remain.forEach(t => (byDept[t.dept] = byDept[t.dept] || []).push(t));
  const plan = weeks.map(() => []); let left = remain.length;
  if (firstI >= 0 && +cfg.n1 > 0 && fromD) { remain.slice(0, Math.min(+cfg.n1, remain.length)).forEach(t => { plan[firstI].push(t); const L = byDept[t.dept]; L.splice(L.indexOf(t), 1); left--; }); }
  weeks.forEach((wk, i) => {
    if (i === firstI && +cfg.n1 > 0) return;
    const rest = weeks.length - i - (firstI > i && +cfg.n1 > 0 ? 1 : 0);
    const quota = Math.ceil(left / Math.max(1, rest));
    while (plan[i].length < quota && left > 0) {
      const ds = Object.keys(byDept).filter(d => byDept[d].length && !plan[i].some(x => x.dept === d)).sort((a, b) => byDept[b].length - byDept[a].length || byDept[b][0].s - byDept[a][0].s);
      const pickFrom = ds.length ? ds : Object.keys(byDept).filter(d => byDept[d].length).sort((a, b) => byDept[b].length - byDept[a].length);
      if (!pickFrom.length) break;
      plan[i].push(byDept[pickFrom[0]].shift()); left--;
    }
    plan[i].sort((a, b) => b.s - a.s);
  });
  return { cfg, pool, done: visits, remain, weeks, days, plan, san, G };
}
/* يُكمل المسار الناقص (مثل العلمي) من نتائج الحادي عشر للعام الماضي المحفوظة في سبع سنابل على هذا المتصفح — قراءة فقط، أرقام إجمالية */
function g12Merge(G0) {
  const G = G0 ? JSON.parse(JSON.stringify(G0)) : { src: 'نتائج الحادي عشر للعام الماضي', tracks: { '12-1': 'علمي', '12-2': 'علمي', '12-3': 'علمي', '12-4': 'علمي', '12-5': 'علمي', '12-6': 'أدبي', '12-7': 'أدبي', '12-8': 'تكنولوجي' }, stats: {} };
  G.stats = G.stats || {}; G.from = G.from || {};
  let X = null; try { X = JSON.parse(localStorage.getItem('sab3_sanabil_v1') || 'null'); } catch (e) {}
  const H = X && X.hist; if (!H) return G0 ? G : null;
  const Y = Object.keys(H).sort().pop(); const L = (H[Y] || []).filter(o => /^11-/.test(String(o.section || '')));
  const trP = ((X.settings || {}).tracksPrev || {})[Y] || {};
  const need = [...new Set(Object.values(G.tracks))].filter(tr => !G.stats[tr]);
  need.forEach(tr => {
    const R = L.filter(o => (trP[o.section] || o.track || '') === tr); if (!R.length) return;
    const by = {};
    R.forEach(o => { const sc = (o.scores || []).filter(v => typeof v === 'number'); if (!sc.length) return; const v = o.scores[3] != null ? o.scores[3] : sc[sc.length - 1]; (by[o.subject] = by[o.subject] || []).push(v); });
    const T = {}; Object.keys(by).forEach(k => { const v = by[k]; if (v.length < 5) return; T[k] = { mean: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10, n: v.length, low: v.filter(x => x < 70).length, fail: v.filter(x => x < 50).length }; });
    if (Object.keys(T).length) { G.stats[tr] = T; G.from[tr] = 'سبع سنابل (' + Y + ')'; }
  });
  return Object.keys(G.stats).length ? G : null;
}
/* أولويات الثاني عشر: مستوى طالبات كل مسار في الحادي عشر العام الماضي (أرقام إجمالية) */
function g12Card(V) {
  const G = V.G; if (!G || !G.stats) return '';
  const LIM = 80; // تحصيل المادة في المسار دون 80 = أولوية
  const secsOf = tr => Object.keys(G.tracks || {}).filter(k => G.tracks[k] === tr);
  const visit = {}; V.done.forEach(v => { if (!visit[v.d.t] || (v.date || '') > visit[v.d.t]) visit[v.d.t] = v.date || ''; });
  const rows = [];
  Object.keys(G.stats).forEach(tr => Object.keys(G.stats[tr]).forEach(k => {
    const st = G.stats[tr][k]; if (st.mean >= LIM) return; const ss = secsOf(tr);
    V.pool.forEach(t => {
      const sub = nrm(t.subj || t.dept); if (!(nrm(k).includes(sub) || sub.includes(nrm(k)))) return;
      const mine = String(t.secs).split(/[،,]/).map(x => x.trim()).filter(x => ss.includes(x)); if (!mine.length) return;
      rows.push({ t, k, tr, mine, mean: st.mean, done: visit[t.name] != null, date: visit[t.name] });
    });
  }));
  rows.sort((a, b) => (a.done - b.done) || (a.mean - b.mean));
  const todo = rows.filter(r => !r.done).length;
  const miss = [...new Set(Object.values(G.tracks || {}))].filter(tr => !G.stats[tr]);
  let n = 0;
  return `<div class="card"><h2>أولويات الحضور في الثاني عشر <span class="sub">المواد التي تحصيلها في المسار دون ${LIM}% في الحادي عشر العام الماضي · المتبقي ${todo} من ${rows.length}</span></h2>
  ${rows.length ? `<div class="tbl"><table class="t"><tr><th>الأولوية</th><th>المعلمة</th><th>المادة</th><th>المسار والشعب</th><th>تحصيل المادة في المسار</th><th>الحالة</th></tr>
  ${rows.map(r => `<tr style="${r.done ? 'background:#EEF8F3' : r.mean < 75 ? 'background:#FDE8EC' : 'background:#FFF4DC'}"><td>${r.done ? '—' : ++n}</td><td><b>${esc(r.t.name)}</b></td><td>${esc(r.k)}</td><td>${esc(r.tr)} <span style="font-size:11.5px;color:var(--muted)">${esc(r.mine.join('، '))}</span></td><td><b>${r.mean.toFixed(1)}%</b></td><td>${r.done ? 'تم الحضور ✓' + (r.date ? ' ' + dm(r.date) : '') : '<b style="color:var(--maroon)">أولوية</b>'}</td></tr>`).join('')}</table></div>` : '<div class="empty">لا توجد مواد دون ' + LIM + '% في الثاني عشر</div>'}
  <div style="font-size:12.5px;color:var(--muted);margin-top:6px">${Object.keys(G.from || {}).length ? Object.entries(G.from).map(([t, f]) => 'المسار ال' + esc(t) + ' من ' + esc(f)).join('، ') + '، وبقية المسارات من ملف النتائج. ' : ''}${miss.length ? 'لم يُدرج المسار ' + miss.map(x => 'ال' + esc(x)).join(' و') + ' بعد لعدم توفر نتائجه للعام الماضي.' : ''}</div></div>`;
}
const VW_COL = ['#7A1C2E', '#1F4E9E', '#16806A', '#B0661A', '#5B3A8E', '#0E6E86', '#9E1B5A', '#3E6B1F', '#8A5A12', '#2F3E66'];
(function () { const st = document.createElement('style'); st.textContent = '.vw-days{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.vw-col{background:#FAF8F5;border-radius:14px;padding:6px;min-width:0}.vw-dh{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(90deg,#7A1C2E,#9B2C40);color:#fff;border-radius:10px;padding:5px 10px;font-weight:bold;font-size:13.5px;margin-bottom:6px}.vw-dh span{background:#fff;color:#7A1C2E;border-radius:20px;padding:0 8px;font-size:12px}.vw-it{background:#fff;border:1px solid #EEE6DA;border-inline-start:5px solid;border-radius:11px;padding:7px 9px;margin-bottom:6px;box-shadow:0 1px 4px #0000000a}.vw-top{display:flex;align-items:center;gap:6px}.vw-top b{flex:1;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vw-pc{border-radius:20px;padding:1px 8px;font-size:11.5px;font-weight:bold;white-space:nowrap}.vw-sub{font-size:11.5px;color:#666;display:flex;align-items:center;gap:5px;margin-top:3px;white-space:nowrap;overflow:hidden}.vw-sub i{width:8px;height:8px;border-radius:50%;flex:0 0 8px}.vw-sec{font-size:11px;color:#999;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vw-ok{margin-top:6px;width:100%;border:1px solid #D9C9A8;background:#FFFBF2;color:#7A1C2E;border-radius:8px;padding:3px;font:inherit;font-size:12px;cursor:pointer}.vw-ok:hover{background:#7A1C2E;color:#fff}.vw-empty{text-align:center;color:#bbb;padding:10px}@media(max-width:900px){.vw-days{grid-template-columns:repeat(2,minmax(0,1fr))}}@media print{.vw-days{gap:4px}.vw-it{box-shadow:none}}'; document.head.appendChild(st); })();
function A_visits(el) {
  setTitle('خطة زيارات المعلمات — الفصل الأول');
  const V = vpPlanData(); const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const depts = [...new Set(V.pool.map(t => t.dept))];
  const sanN = V.san ? Object.keys(V.san).length : 0;
  el.innerHTML = `
  <div class="grid g4">
    ${kpi('تمت زيارتهن', V.pool.length - V.remain.length, 'من ' + V.pool.length + ' معلمة لها نصاب · ' + V.done.length + ' زيارة', 'var(--ok)')}
    ${kpi('المتبقي', V.remain.length, 'حتى نهاية الفصل الأول', 'var(--maroon)')}
    ${kpi('أسابيع الخطة', V.weeks.length, `بمعدل ${V.weeks.length ? Math.ceil(V.remain.length / V.weeks.length) : 0} زيارات أسبوعياً`, 'var(--navy)')}
    ${kpi('نتائج سنابل', sanN ? sanN + ' معلمة' : 'غير متاحة', sanN ? 'قراءة فقط من متصفحك' : 'افتحي سنابل في هذا المتصفح', 'var(--tiffany-d)')}
  </div>
  <div class="card noprint" style="margin-top:16px"><div class="row"><b>بداية الخطة</b><input type="date" id="vs" value="${V.cfg.start}" style="border:1px solid var(--line);border-radius:10px;padding:4px 8px"><b>نهاية الفصل</b><input type="date" id="ve" value="${V.cfg.end}" style="border:1px solid var(--line);border-radius:10px;padding:4px 8px"><b>أحضر من يوم</b><input type="date" id="vfr" value="${V.cfg.from || ''}" style="border:1px solid var(--line);border-radius:10px;padding:4px 8px"><b>عدد الحصص حتى نهاية أسبوعه</b><input type="number" min="0" id="vn1" value="${V.cfg.n1 || 0}" style="width:64px;border:1px solid var(--line);border-radius:10px;padding:4px 8px"><span class="sp"></span><button class="btn" id="addv">تسجيل زيارة منفّذة</button><button class="btn sec" onclick="window.print()">طباعة الخطة</button></div>
  <div style="font-size:12.5px;color:var(--muted);margin-top:8px">الأولوية حسب متوسط تحصيل المعلمة في جميع شعبها (الأقل أولاً): العاشر والحادي عشر من نتائج هذا العام في سنابل، والثاني عشر من نتائج طالبات المسار في الحادي عشر العام الماضي لعدم وجود اختبارات لهن بعد. التوزيع: معلمة من كل قسم أسبوعياً قدر الإمكان، وتتحدّث الخطة تلقائياً كلما سجّلتِ زيارة.</div></div>
  ${g12Card(V)}
  ${V.plan.map((L, i) => { const w0 = V.weeks[i];
    const DD = V.days[i] || [0, 1, 2, 3, 4], dOf = k => dmy(iso(new Date(w0.getTime() + k * 864e5)));
    return `<div class="card"><h2>${DD.length < 5 ? 'هذا الأسبوع' : 'الأسبوع ' + (i + 1)} <span class="sub">${DD.length < 5 ? DD.map(k => DAYS[k] + ' ' + dOf(k)).join(' و') : dOf(0) + ' – ' + dOf(4)} · ${L.length} زيارات${DD.length < 5 ? ' — الأعلى أولوية' : ''}</span></h2>
      ${L.length ? `<div class="vw-days" style="grid-template-columns:repeat(${DD.length},minmax(0,1fr))">${DD.map((dk, di) => { const dn = DAYS[dk] + ' ' + dOf(dk).replace(/\/\d{4}$/, ''); const per = Math.max(1, Math.ceil(L.length / DD.length)); const D = L.filter((t, j) => Math.min(DD.length - 1, Math.floor(j / per)) === di);
        return `<div class="vw-col"><div class="vw-dh">${dn}<span>${D.length || ''}</span></div>${D.map(t => { const c = VW_COL[depts.indexOf(t.dept) % VW_COL.length]; const m = t.mean;
          const pc = m == null ? ['#F1F1F3', '#777'] : m < 75 ? ['#FDE8EC', '#B4233A'] : m < 80 ? ['#FFF3D6', '#9A6A0A'] : ['#E6F5EE', '#1D7A4C'];
          return `<div class="vw-it" style="border-inline-start-color:${c}"><div class="vw-top"><b>${esc(t.name.split(/\s+/).filter((w, i, A) => i < 2 || i === A.length - 1).join(' '))}</b><span class="vw-pc" style="background:${pc[0]};color:${pc[1]}">${m == null ? '—' : m.toFixed(1) + '%'}</span></div>
            <div class="vw-sub"><i style="background:${c}"></i>${esc(t.dept)}</div><div class="vw-sec">${esc(String(t.secs || '').split(/[،,]/).map(x => x.trim()).filter(Boolean).join(' · '))}</div>
            <button class="vw-ok noprint" data-v="${esc(t.name)}">✓ تمت الزيارة</button></div>`; }).join('') || '<div class="vw-empty">—</div>'}</div>`; }).join('')}</div>` : '<div class="empty">لا زيارات</div>'}</div>`; }).join('')}
  <div class="grid g2">
    <div class="card"><h2>التغطية حسب القسم</h2>${depts.map(d => { const n = V.pool.filter(t => t.dept === d).length, k = V.pool.filter(t => t.dept === d && V.done.some(v => v.d.t === t.name)).length;
      return `<div class="row" style="margin:6px 0"><span style="width:190px">${esc(d)}</span><div class="bar sp"><i style="width:${n ? k / n * 100 : 0}%"></i></div><span class="chip">${k}/${n}</span></div>`; }).join('')}</div>
    <div class="card"><h2>الزيارات المنفّذة</h2><div class="list">${V.done.sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(r => `<div class="rec"><div class="dt">${r.date ? dm(r.date) : '—'}</div><div class="tx"><b>${esc(r.d.t)}</b> <small style="color:var(--muted)">${esc(r.dept)}${r.d.s ? ' · ' + esc(r.d.s) : ''}</small>${r.d.note ? `<div class="by">${esc(r.d.note)}</div>` : ''}</div><div class="ops"><button class="btn sm ghost" data-delv="${r.id}">حذف</button></div></div>`).join('') || '<div class="empty">لا توجد</div>'}</div></div>
  </div>`;
  const saveCfg = () => { localStorage.setItem('mizan_vp_cfg', JSON.stringify({ start: $('#vs').value, end: $('#ve').value, from: $('#vfr').value, n1: +$('#vn1').value || 0 })); show(); };
  ['#vs', '#ve', '#vfr', '#vn1'].forEach(q => $(q).onchange = saveCfg);
  const visitModal = (name) => {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="box"><h3>تسجيل زيارة منفّذة</h3><form class="form" id="vf" style="grid-template-columns:1fr">
      <div class="fld"><label>المعلمة</label><select data-n="t">${V.pool.map(t => `<option ${t.name === name ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
      <div class="fld"><label>التاريخ</label><input type="date" data-n="date" value="${today()}"></div>
      <div class="fld"><label>الصف / الشعبة</label><select data-n="s"><option></option>${REF.SECTIONS.map(s => `<option>${s}</option>`).join('')}</select></div>
      <div class="fld"><label>ملاحظة (اختياري)</label><input data-n="note"></div>
      <div class="actions"><button class="btn" type="submit">حفظ</button><button class="btn sec" type="button" id="vc">إلغاء</button></div></form></div>`;
    document.body.appendChild(m); $('#vc', m).onclick = () => m.remove();
    $('#vf', m).onsubmit = async e => { e.preventDefault(); const r = readForm($('#vf', m)); const t = S.staff.find(x => x.name === r.t);
      const j = await call('save', { rec: { dept: t.dept, item: 'VPV', date: r.date, sum: 'زيارة النائب الأكاديمي: ' + r.t, d: r, key: r.t + '|' + r.date } }); S.records.push(j.record); m.remove(); toast('تم — حُدّثت الخطة'); show(); };
  };
  $('#addv').onclick = () => visitModal('');
  $$('[data-v]', el).forEach(b => b.onclick = () => visitModal(b.dataset.v));
  $$('[data-delv]', el).forEach(b => b.onclick = async () => { if (!confirm('حذف هذه الزيارة؟')) return; await call('delete', { id: b.dataset.delv }); S.records = S.records.filter(x => x.id !== b.dataset.delv); show(); });
}


/* ------------------------------------------------------------------ الاحتياط والتبديل (من منصة انضباط) */
const SB_COL = ['#7A1C2E', '#1F4E9E', '#16806A', '#B0661A', '#5B3A8E', '#0E6E86', '#9E1B5A', '#3E6B1F', '#8A5A12', '#2F3E66', '#6B4E2E', '#22577A'];
function sbShort(n) { const w = String(n || '').trim().split(/\s+/); return w.length > 3 ? [w[0], w[1], w[w.length - 1]].join(' ') : w.join(' '); }
(function () { const st = document.createElement('style'); st.textContent = '.sb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.sb-box{border-radius:14px;overflow:hidden;background:#fff;border:1px solid #EEE6DA;box-shadow:0 2px 6px #0000000a}.sb-h{display:flex;align-items:center;gap:6px;color:#fff;padding:7px 11px}.sb-h b{flex:1;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sb-un{background:#fff;color:#C8313F;border-radius:20px;padding:0 8px;font-size:11.5px;font-weight:bold;white-space:nowrap}.sb-ok{background:#ffffff33;border-radius:20px;padding:0 7px;font-size:12px}.sb-st{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding:8px 4px 2px}.sb-st i{display:block;font-style:normal;font-size:20px;font-weight:bold;color:#2A2A33;line-height:1.2}.sb-st small{font-size:10.5px;color:#888}.sb-cv{padding:6px 11px 10px}.sb-bar{height:7px;border-radius:6px;background:#F0ECE6;overflow:hidden}.sb-bar span{display:block;height:100%;border-radius:6px}.sb-cv small{font-size:11px;font-weight:bold}.sb-row{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:10px;background:#FAF8F5;margin-bottom:5px}.sb-nm{flex:0 0 42%;min-width:0}.sb-nm b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sb-nm small{font-size:11px;color:#888;display:flex;align-items:center;gap:5px;white-space:nowrap;overflow:hidden}.sb-nm small i,.sb-lg i{width:8px;height:8px;border-radius:50%;display:inline-block;flex:0 0 8px}.sb-mb{flex:1;display:flex;height:9px;border-radius:6px;background:#EEE9E2;overflow:hidden}.sb-mb span{display:block;height:100%}.sb-nums{font-size:12px;color:#888;white-space:nowrap;display:flex;gap:4px;align-items:center}.sb-nums b{background:#7A1C2E;color:#fff;border-radius:20px;padding:0 8px;margin-inline-start:4px}.sb-dots{flex:1;display:flex;flex-wrap:wrap;gap:3px}.sb-dots span{width:11px;height:11px;border-radius:3px;background:#F0C7CD}.sb-dots span.on{background:#1D9A5B}.sb-pill{font-size:11.5px;font-weight:bold;border-radius:20px;padding:1px 9px;white-space:nowrap}.sb-pill.ok{background:#E6F5EE;color:#1D7A4C}.sb-pill.bad{background:#FDE8EC;color:#B4233A}.sb-lg{font-size:11px;color:#888;display:flex;gap:6px;align-items:center;margin-top:6px}'; document.head.appendChild(st); })();
function A_subs(el) {
  setTitle('الاحتياط والتبديل');
  const p = P(); const inPer = r => inP(r.date, p);
  const C = S.records.filter(r => r.item === 'SBC' && inPer(r)), A = S.records.filter(r => r.item === 'SBA' && inPer(r));
  const tb = C.filter(r => r.d.type === 'تبديل').length, ih = C.length - tb, unc = A.filter(r => !r.d.sub).length;
  const depts = uniq([...adminDepts(), ...C.map(r => r.dept), ...A.map(r => r.dept)]);
  const byD = depts.map(d => {
    const c = C.filter(r => r.dept === d), a = A.filter(r => r.dept === d);
    return { d, ih: c.filter(r => r.d.type !== 'تبديل').length, tb: c.filter(r => r.d.type === 'تبديل').length, ab: a.length, cov: a.filter(r => r.d.sub).length };
  }).filter(x => x.ih + x.tb + x.ab).sort((a, b) => (b.ih + b.tb) - (a.ih + a.tb));
  const tch = {}; C.forEach(r => { const o = tch[r.d.t] = tch[r.d.t] || { t: r.d.t, d: r.dept, ih: 0, tb: 0 }; r.d.type === 'تبديل' ? o.tb++ : o.ih++; });
  const tl = Object.values(tch).sort((a, b) => (b.ih + b.tb) - (a.ih + a.tb));
  const ab = {}; A.forEach(r => { const o = ab[r.d.t] = ab[r.d.t] || { t: r.d.t, d: r.dept, n: 0, cov: 0 }; o.n++; if (r.d.sub) o.cov++; });
  const al = Object.values(ab).sort((a, b) => b.n - a.n);
  const sbCol = d => { const i = byD.findIndex(x => x.d === d); return SB_COL[(i >= 0 ? i : byD.length + depts.indexOf(d)) % SB_COL.length]; };
  el.innerHTML = `
  <div class="card"><h2>المزامنة مع منصة انضباط <span class="sub">${esc(p.name)} · من ${dmy(p.from)} إلى ${dmy(p.to)}</span></h2>
    <div class="row" style="gap:12px;flex-wrap:wrap"><span>آخر مزامنة: <b>${esc(S.indibatAt || 'لم تتم بعد')}</b></span>
    <button class="btn" id="syncInd">مزامنة الآن</button>
    <small style="color:var(--muted)">تُقرأ حصص الاحتياط والتبديل من انضباط تلقائياً كل 10 دقائق، وتظهر في تقرير كل منسقة في بند «الاحتياط والتبديل».</small></div></div>
  <div class="grid g4" style="margin-top:14px">
    ${kpi('حصص غُطّيت', C.length, 'خلال الفترة')}
    ${kpi('احتياط', ih, 'من خارج جدول المعلمة', 'var(--tiffany-d)')}
    ${kpi('تبديل', tb, 'تعوّضها المعلمة لاحقاً', 'var(--navy)')}
    ${kpi('حصص لم تُغطَّ', unc, `من أصل ${A.length} حصة غياب`, unc ? '#A33' : 'var(--gold)')}
  </div>
  <div class="card" style="margin-top:16px"><h2>حسب القسم <span class="sub">الاحتياط والتبديل الذي غطّته معلمات القسم، وتغطية حصص غياب معلماته</span></h2>
    ${byD.length ? `<div class="sb-grid">${byD.map((x, i) => { const c = SB_COL[i % SB_COL.length], un = x.ab - x.cov, pc = x.ab ? Math.round(x.cov / x.ab * 100) : null;
      const bc = pc == null ? '#C9C9CE' : pc >= 90 ? '#1D9A5B' : pc >= 70 ? '#E0A100' : '#C8313F';
      return `<div class="sb-box"><div class="sb-h" style="background:${c}"><b>${esc(x.d)}</b>${un ? `<span class="sb-un">لم يُغطَّ ${un}</span>` : '<span class="sb-ok">✓</span>'}</div>
        <div class="sb-st"><div><i>${x.ih}</i><small>احتياط غطّته</small></div><div><i>${x.tb}</i><small>تبديل</small></div><div><i>${x.ab}</i><small>حصص غياب</small></div></div>
        <div class="sb-cv"><div class="sb-bar"><span style="width:${pc || 0}%;background:${bc}"></span></div><small style="color:${bc}">${pc == null ? 'لا غياب' : 'غُطّي ' + x.cov + ' من ' + x.ab + ' (' + pc + '%)'}</small></div></div>`; }).join('')}</div>` : '<div class="empty">لا توجد بيانات في هذه الفترة.</div>'}</div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h2>المعلمات الأكثر تغطية</h2>${tl.length ? (() => { const mx = Math.max(...tl.map(x => x.ih + x.tb)); return tl.map(x => { const c = sbCol(x.d);
      return `<div class="sb-row"><div class="sb-nm"><b>${esc(sbShort(x.t))}</b><small><i style="background:${c}"></i>${esc(x.d)}</small></div>
        <div class="sb-mb"><span style="width:${x.ih / mx * 100}%;background:#16806A" title="احتياط ${x.ih}"></span><span style="width:${x.tb / mx * 100}%;background:#1F4E9E" title="تبديل ${x.tb}"></span></div>
        <div class="sb-nums"><span title="احتياط">${x.ih}</span>·<span title="تبديل">${x.tb}</span><b>${x.ih + x.tb}</b></div></div>`; }).join(''); })() + '<div class="sb-lg"><i style="background:#16806A"></i>احتياط <i style="background:#1F4E9E"></i>تبديل</div>' : '<div class="empty">—</div>'}</div>
    <div class="card"><h2>حصص غياب المعلمات</h2>${al.length ? al.map(x => { const c = sbCol(x.d), ok = x.cov === x.n;
      return `<div class="sb-row"><div class="sb-nm"><b>${esc(sbShort(x.t))}</b><small><i style="background:${c}"></i>${esc(x.d)}</small></div>
        <div class="sb-dots">${Array.from({ length: x.n }, (v, k) => `<span class="${k < x.cov ? 'on' : ''}"></span>`).join('')}</div>
        <span class="sb-pill ${ok ? 'ok' : 'bad'}">${ok ? 'غُطّيت ' + x.n : 'غُطّي ' + x.cov + ' من ' + x.n}</span></div>`; }).join('') + '<div class="sb-lg"><i style="background:#1D9A5B"></i>حصة غُطّيت <i style="background:#F0C7CD"></i>لم تُغطَّ</div>' : '<div class="empty">—</div>'}</div>
  </div>`;
  $('#syncInd', el).onclick = async e => {
    const b = e.target; b.disabled = true; b.textContent = 'جارٍ المزامنة…';
    try { const j = await API.call('syncIndibat', {}); S.records = staffGone(j.records); S.indibatAt = j.indibatAt; toast('تمت المزامنة مع انضباط'); show(); }
    catch (err) { toast(err.message || 'تعذّرت المزامنة', 1); b.disabled = false; b.textContent = 'مزامنة الآن'; }
  };
}
