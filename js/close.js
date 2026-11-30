/* إغلاق المنصة نهاية الفصل الأول: من الساعة 2:00 ظهراً (30 نوفمبر 2026) تظهر لكل الحسابات رسالة الشكر بدل المنصة،
   ما عدا حسابات الإدارة (النائب الأكاديمي ومديرة المدرسة). لإعادة الفتح: on: false */
const MZ_CLOSE = { on: true, at: '2026-11-30T14:00:00+03:00' };
function mzClosed() { return MZ_CLOSE.on && Date.now() >= Date.parse(MZ_CLOSE.at) && !!(S && S.user) && !isAdmin(); }
let mzCloseSig = null;
function mzCloseScreen() {
  if (document.getElementById('mzClose')) return true;
  if (!document.getElementById('mzMarhey')) { const l = document.createElement('link'); l.id = 'mzMarhey'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Marhey:wght@400;600;700&display=swap'; document.head.appendChild(l); }
  const d = document.createElement('div'); d.id = 'mzClose';
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 50% 30%,#FFF8E8,#F3E3BF);display:flex;padding:92px 14px 18px;overflow:auto;direction:rtl';
  d.innerHTML = `<div style="position:fixed;inset:0;background:url(assets/logo.png) center/150px repeat;opacity:.13;pointer-events:none"></div><div style="position:fixed;left:50%;top:50%;width:min(92vmin,820px);height:min(92vmin,820px);transform:translate(-50%,-50%);background:url(assets/logo.png) center/contain no-repeat;opacity:.22;pointer-events:none"></div><div style="position:absolute;top:22px;left:0;right:0;text-align:center;font-family:Marhey,'Aref Ruqaa',serif;font-size:44px;font-weight:700;color:#9A948A;opacity:.55;letter-spacing:1px;pointer-events:none">الميزان</div><div style="position:relative;margin:auto;max-width:640px;width:100%;box-sizing:border-box;background:linear-gradient(180deg,#FFFDF6,#FBF0D4);border:2px solid #D9B565;border-radius:26px;box-shadow:0 20px 50px rgba(122,31,51,.18);padding:clamp(22px,5vw,34px) clamp(18px,5vw,30px) 26px;text-align:center;font-family:'Marhey','Aref Ruqaa',serif;color:#5A3A12">
    <div style="font-size:34px;letter-spacing:6px;color:#C9A24A">✦ ✦ ✦</div>
    <div style="font-size:30px;color:#7A1F33;margin:6px 0 14px">الغاليات على قلبي<br><span style="font-size:22px">منسقات ومعلمات الشيماء 🤍</span></div>
    <div style="font-size:clamp(16px,4.3vw,20px);line-height:2;text-align:justify;text-align-last:center">ها نحن نطوي صفحة الفصل الدراسي الأول، وقلبي ممتلئ بالفخر بكنّ. ما أنجزتُنّه لم يكن أرقامًا في منصة، بل أثرًا صادقًا في حياة بناتنا، وبصمةً لا تُمحى.<br>خالص الشكر والتقدير لجهودكنّ الغالية؛ سعيدةٌ بإنجازاتكنّ، وفخورةٌ بكنّ، ومحظوظةٌ أن أقود فريقًا بهذا العطاء. استريحي يا غالية، فالقادم أجمل بكنّ ومعكنّ.</div>
    <div style="position:relative;display:inline-block;margin-top:22px;min-width:220px;min-height:90px">
      <img id="mzCloseSig" alt="" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:210px;opacity:.45;display:none">
      <div style="position:relative;font-size:30px;color:#7A1F33;line-height:90px">آسيا الذبياني</div></div>
  </div>`;
  document.body.appendChild(d);
  const put = s => { const i = document.getElementById('mzCloseSig'); if (i && s) { i.src = s; i.style.display = 'block'; } };
  if (mzCloseSig) put(mzCloseSig);
  else try { API.call('signature', { cheer: 1 }).then(r => { mzCloseSig = (r && r.data) || ''; put(mzCloseSig); }).catch(() => {}); } catch (e) {}
  return true;
}
setInterval(() => { try { if (mzClosed()) mzCloseScreen(); } catch (e) {} }, 20000);
