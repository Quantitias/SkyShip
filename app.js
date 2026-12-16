/* SkyShift ฟ้าเวร — frontend (GitHub Pages) */
(() => {
'use strict';
const CFG = window.SKYSHIFT_CONFIG || {};
const API = (CFG.API_URL || '').trim();
const HOL = window.TH_HOLIDAYS || {};

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ds = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ds(d); };
const d0 = s => parse(s).getTime();
const H = 36e5, MIN = 6e4, DAY = 864e5;
const HM = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const HMe = ms => { const s = HM(ms); return s === '00:00' ? '24:00' : s; };
const toMin = v => { const [h, m] = String(v).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const fromMin = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const dispMin = m => m === 1440 ? '24:00' : fromMin(m);
const ORDER = ['N', 'M', 'A'];
const COLORS = ['#ff8a3d', '#8b58d3', '#2f8fd6', '#1fb3a2', '#e5484d', '#c174e6', '#d99a00'];
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
             set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
             del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

/* ---------- icons ---------- */
const sv = (p, fill) => `<svg class="ic" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  M: sv('<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4v3M4.6 9.6l2 2M19.4 9.6l-2 2"/>'),             // sunrise
  A: sv('<path d="M3 14h18M3 18h18M7 14a5 5 0 0 1 10 0M12 3v5M9.5 5.5 12 8l2.5-2.5"/>'),                // sunset
  N: sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', true),                           // moon
  O: sv('<path d="M12 2.5l2.4 6.1 6.1 2.4-6.1 2.4L12 19.5l-2.4-6.1-6.1-2.4 6.1-2.4z"/><circle cx="19" cy="4.5" r="1.6"/><circle cx="5" cy="19" r="1.4"/>', true), // sparkle
  H: sv('<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>'),                                                       // flag
  X: sv('<path d="M6 6l12 12M18 6 6 18"/>')
};

/* ---------- i18n ---------- */
const T = {
th: {tag:'ฟ้าเวร · ตารางเวรของฉัน',M:'เช้า',A:'บ่าย',N:'ดึก',O:'วันหยุด',Ms:'ช',As:'บ',Ns:'ด',Os:'หยุด',select:'เลือกวัน',erase:'ลบ',today:'วันนี้',
 hintSel:'แตะวันเพื่อดูและแก้เวร หรือเลือกพู่กันสีด้านบนแล้วแตะหลายวันต่อกันได้เลย',hintBrush:b=>`โหมดพู่กัน: แตะวันเพื่อใส่/เอาออก "${b}"`,
 export:'เพิ่มลงปฏิทินมือถือ',scan:'สแกนจากรูป',undo:'ย้อนกลับ',wd:['อา','จ','อ','พ','พฤ','ศ','ส'],
 next:'เวรถัดไป',inShift:'กำลังอยู่เวร',until:'ถึง',leave:'ออกจากบ้าน',inT:'อีก',hr:'ชม.',mn:'นาที',noNext:'ยังไม่มีเวรข้างหน้า',noNextSub:'เลือกพู่กันสีแล้วแตะวันในปฏิทินเพื่อเพิ่มเวร',
 week:'แถบเวลานอน 7 วัน',weekSub:'zzz = นอนได้ · z = พักสั้น/งีบ · หักเวลาเตรียมตัวและเดินทางแล้ว',sleep:'นอน',nap:'งีบ',go:'เตรียมตัว/เดินทาง',
 sleepL:(a,b,h)=>`นอนได้ ${a}–${b} · ${h} ชม.`,napL:(a,b,m)=>`พักสั้น ${a}–${b} · ${m} นาที`,
 short:h=>`พักไม่พอ: นอนได้แค่ ${h} ชม. ก่อนเวรนี้`,long:h=>`เวรยาว ${h} ชม. ต่อเนื่อง`,free:'วันว่าง ไม่มีเวร',offYay:'วันหยุด! เย้ ได้พักแล้ว',
 dayShifts:'เวรของวันนี้',profiles:'โปรไฟล์',add:'เพิ่มโปรไฟล์',name:'ชื่อ',save:'บันทึก',cancel:'ยกเลิก',delQ:'ลบโปรไฟล์นี้และเวรทั้งหมด?',yesDel:'ลบเลย',close:'ปิด',
 settings:'ตั้งค่า',times:'เวลาเวร (เริ่ม–เลิก)',commute:'เวลาเดินทาง (นาที)',prep:'เตรียมตัวก่อนออกจากบ้าน (นาที)',eve:'เตือนวันก่อนเวร เวลา',lv:'เตือนก่อนออกจากบ้าน (นาที)',lang:'ภาษา',theme:'ธีม',auto:'ตามเครื่อง',light:'สว่าง',dark:'มืด',showHol:'แสดงวันหยุดราชการไทย',
 nightNote:'เวรดึกของวันที่ X เริ่ม 00:00 ต้นวันที่ X (คืนของวันก่อนหน้า)',
 demo:'นี่คือโปรไฟล์ตัวอย่าง (ข้อมูลสมมติ) ลองแตะดูได้เลย',mine:'สร้างโปรไฟล์ของฉัน',me:'ฉัน',undone:'ย้อนกลับแล้ว',nothing:'ไม่มีอะไรให้ย้อน',
 acct:'บัญชี',guestMode:'ตอนนี้ใช้แบบ Guest: ข้อมูลอยู่ในเครื่องนี้เท่านั้น',signedAs:e=>`เข้าสู่ระบบเป็น ${e}`,logout:'ออกจากระบบ',
 google:'เข้าสู่ระบบด้วย Google',or:'หรือใช้อีเมล',email:'อีเมล',pw:'รหัสผ่าน (อย่างน้อย 8 ตัว)',login:'เข้าสู่ระบบ',register:'สมัครใหม่',haveAcct:'มีบัญชีแล้ว',noAcct:'ยังไม่มีบัญชี',
 bring:'นำโปรไฟล์ Guest ในเครื่องเข้าบัญชีด้วย',welcome:n=>`ยินดีต้อนรับ ${n}`,synced:'ซิงก์แล้ว',syncing:'กำลังซิงก์…',offline:'ออฟไลน์ (จะซิงก์ทีหลัง)',
 future:'เร็ว ๆ นี้: เพิ่มเพื่อน แชร์วันหยุด แลก/ขายเวร',
 sumT:'สรุปเวรเดือนนี้',hours:'ชั่วโมงทำงาน',doubles:'วันเวรควบ',onHol:'เวรตรงวันหยุดราชการ',shortRest:'ครั้งที่พักไม่พอ',days:'วัน',times_:'ครั้ง',
 exTitle:'เพิ่มเวรลงปฏิทินมือถือ',exIOS:'เพิ่มลงปฏิทิน iPhone (แตะเดียว)',exIOSsub:'เปิดหน้า "เพิ่มทั้งหมด" ของปฏิทินทันที พร้อมเตือน 2 ครั้งต่อเวร',
 exA:(t,m)=>`เตือนคืนก่อนวันเวรเวลา ${t} และก่อนออกจากบ้าน ${m} นาที`,
 exSub:'ติดตามปฏิทิน (อัปเดตเอง)',exSubTip:'iPhone: แตะลิงก์แล้วกด "ติดตาม" จากนั้นปิด "ลบการแจ้งเตือน" (Remove Alerts) จะได้มีเตือน · Android: เปิด calendar.google.com บนคอม > ปฏิทินอื่นๆ > จาก URL แล้ววางลิงก์นี้ (Google ไม่ใช้เตือนจากไฟล์ ให้ตั้งเตือนในแอปปฏิทินเอง)',
 exSubLogin:'เข้าสู่ระบบก่อน จะได้ลิงก์ติดตามที่อัปเดตเวรใหม่เข้าปฏิทินเอง',copy:'คัดลอก',copied:'คัดลอกแล้ว',open:'เปิด',
 exFile:'ดาวน์โหลดไฟล์ .ics',range:'ช่วงเวลา',rMonth:'เดือนที่เปิดอยู่',rAll:'ตั้งแต่วันนี้เป็นต้นไป',none:'ไม่มีเวรในช่วงนี้',dup:'ถ้าเพิ่มเดือนเดิมซ้ำ ให้ลบรายการเก่าก่อน จะได้ไม่ขึ้นซ้ำ',
 scTitle:'สแกนตารางเวรจากรูป',scBody:'ถ่ายให้เห็นทั้งตาราง ตรง ไม่เอียง และชัด แอปจะหาชื่อก่อน แล้วอ่านเฉพาะแถวของคุณ',pick:'เลือกหรือถ่ายรูป',scMonth:'เดือนของตาราง',read:'อ่านตาราง',
 st1:'1/2 กำลังหารายชื่อในตาราง…',st2:n=>`2/2 กำลังอ่านเวรของ ${n}…`,whoQ:'คุณคือใครในตาราง?',legend:'คำอธิบายรหัสในตาราง',
 checkQ:'ตรวจดูก่อนกดใช้: ช่องสีเหลือง = อ่านไม่ชัดหรือไม่รู้จักรหัส แตะวันเพื่อแก้',apply:'ใช้ตารางนี้',applied:n=>`เพิ่ม ${n} วันแล้ว`,again:'อ่านใหม่',
 scNone:'ไม่พบชื่อในรูป ลองรูปที่ชัดกว่านี้',
 err:{wrong_login:'อีเมลหรือรหัสผ่านไม่ถูกต้อง',email_exists:'อีเมลนี้มีบัญชีแล้ว',weak_password:'รหัสผ่านต้องยาวอย่างน้อย 8 ตัว',bad_email:'รูปแบบอีเมลไม่ถูกต้อง',
  google_invalid:'เข้าสู่ระบบด้วย Google ไม่สำเร็จ',google_not_configured:'หลังบ้านยังไม่ได้ตั้งค่า Google',auth:'หมดเวลาเข้าสู่ระบบ กรุณาเข้าใหม่',
  scan_limit:'สแกนครบโควตาวันนี้แล้ว',scan_busy:'Gemini ไม่ว่าง ลองใหม่ในอีกสักครู่',scan_not_configured:'หลังบ้านยังไม่ได้ใส่ Gemini API key',bad_image:'รูปใหญ่หรือเสียเกินไป',
  network:'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ต',default:'มีข้อผิดพลาด ลองใหม่อีกครั้ง'}},
en: {tag:'ฟ้าเวร · My shift calendar',M:'Morning',A:'Afternoon',N:'Night',O:'Day off',Ms:'M',As:'A',Ns:'N',Os:'Off',select:'Select',erase:'Erase',today:'Today',
 hintSel:'Tap a day to view and edit it, or pick a brush above and tap several days in a row',hintBrush:b=>`Brush mode: tap days to add/remove "${b}"`,
 export:'Add to phone calendar',scan:'Scan from photo',undo:'Undo',wd:['Su','Mo','Tu','We','Th','Fr','Sa'],
 next:'Next shift',inShift:'On shift now',until:'until',leave:'Leave home',inT:'in',hr:'h',mn:'min',noNext:'No upcoming shifts',noNextSub:'Pick a brush and tap days to add shifts',
 week:'7-day sleep bar',weekSub:'zzz = sleep · z = short rest/nap · travel and getting ready already removed',sleep:'Sleep',nap:'Nap',go:'Get ready / travel',
 sleepL:(a,b,h)=>`Sleep ${a}–${b} · ${h} h`,napL:(a,b,m)=>`Short rest ${a}–${b} · ${m} min`,
 short:h=>`Short rest: only ${h} h of sleep before this shift`,long:h=>`Long shift: ${h} h straight`,free:'Free day, no shifts',offYay:'Day off! Yay, time to rest',
 dayShifts:'Shifts this day',profiles:'Profiles',add:'Add profile',name:'Name',save:'Save',cancel:'Cancel',delQ:'Delete this profile and all its shifts?',yesDel:'Delete',close:'Close',
 settings:'Settings',times:'Shift times (start–end)',commute:'Travel time (min)',prep:'Getting ready before leaving (min)',eve:'Day-before reminder at',lv:'Remind before leaving (min)',lang:'Language',theme:'Theme',auto:'System',light:'Light',dark:'Dark',showHol:'Show Thai public holidays',
 nightNote:'A night shift on day X starts 00:00 at the start of day X (the night before)',
 demo:'This is a sample profile (made-up data). Tap around to try it',mine:'Create my profile',me:'Me',undone:'Undone',nothing:'Nothing to undo',
 acct:'Account',guestMode:'Guest mode: data stays on this device only',signedAs:e=>`Signed in as ${e}`,logout:'Sign out',
 google:'Sign in with Google',or:'or use email',email:'Email',pw:'Password (8+ characters)',login:'Sign in',register:'Create account',haveAcct:'I have an account',noAcct:'New here',
 bring:'Bring the guest profiles on this device into my account',welcome:n=>`Welcome ${n}`,synced:'Synced',syncing:'Syncing…',offline:'Offline (will sync later)',
 future:'Coming next: friends, sharing days off, shift swaps',
 sumT:'This month’s summary',hours:'Hours worked',doubles:'Double-shift days',onHol:'Shifts on public holidays',shortRest:'Short-rest warnings',days:'days',times_:'times',
 exTitle:'Add shifts to phone calendar',exIOS:'Add to iPhone Calendar (one tap)',exIOSsub:'Opens the Calendar "Add All" screen right away, with 2 reminders per shift',
 exA:(t,m)=>`Reminders: the evening before at ${t}, and ${m} min before leaving home`,
 exSub:'Subscribe (updates by itself)',exSubTip:'iPhone: tap the link, choose Subscribe, then turn off "Remove Alerts" to keep reminders · Android: on a computer open calendar.google.com > Other calendars > From URL and paste this link (Google ignores file reminders; set them in your calendar app)',
 exSubLogin:'Sign in to get a subscription link that adds new shifts automatically',copy:'Copy',copied:'Copied',open:'Open',
 exFile:'Download .ics file',range:'Range',rMonth:'Month on screen',rAll:'From today on',none:'No shifts in this range',dup:'If you add the same month again, delete the old events first so they don’t double up',
 scTitle:'Scan a roster photo',scBody:'Shoot the whole table, straight and sharp. The app finds the names first, then reads only your row',pick:'Choose or take photo',scMonth:'Roster month',read:'Read roster',
 st1:'1/2 Finding names on the roster…',st2:n=>`2/2 Reading shifts for ${n}…`,whoQ:'Which one is you?',legend:'Code legend on the roster',
 checkQ:'Check before applying: yellow = unclear or unknown code. Tap a day to fix it',apply:'Apply',applied:n=>`Added ${n} days`,again:'Read again',
 scNone:'No names found. Try a clearer photo',
 err:{wrong_login:'Wrong email or password',email_exists:'This email already has an account',weak_password:'Password needs 8+ characters',bad_email:'Email looks wrong',
  google_invalid:'Google sign-in failed',google_not_configured:'Google sign-in isn’t set up on the backend',auth:'Session expired, please sign in again',
  scan_limit:'Daily scan limit reached',scan_busy:'Gemini is busy, try again shortly',scan_not_configured:'Gemini API key isn’t set on the backend',bad_image:'Image too large or broken',
  network:'Can’t connect, check your internet',default:'Something went wrong, try again'}}
};

/* ---------- state ---------- */
const K = { set: 'skyshift.settings', guest: 'skyshift.guest', sess: 'skyshift.session', acct: id => 'skyshift.acct.' + id };
const defSettings = () => ({ lang: 'th', theme: 'auto', times: { M: [480, 960], A: [960, 1440], N: [0, 480] }, commute: 30, prep: 60, eve: '20:00', lv: 15, showHol: true, updatedAt: 0 });
const uidp = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function demoShifts() {
  const pat = ['M','M','A','MA','N','N','O','O','M','A','A','N','O','MA','M','O','N','N','O','A','M','M','O','A','MA','O','N','O','M','A','O'];
  const t = new Date(), y = t.getFullYear(), m = t.getMonth(), n = new Date(y, m + 1, 0).getDate(), o = {};
  for (let d = 1; d <= n; d++) { const c = pat[(d - 1) % pat.length]; o[ds(new Date(y, m, d))] = c === 'O' ? ['O'] : c.split(''); }
  return o;
}
let SET = Object.assign(defSettings(), ls.get(K.set) || {});
let SESS = ls.get(K.sess);           // {token, user}
let D;                                // {profiles:{}, active}
function loadData() {
  D = SESS ? ls.get(K.acct(SESS.user.id)) : ls.get(K.guest);
  if (!D || !D.profiles) {
    if (SESS) D = { profiles: {}, active: null };
    else { const id = uidp(); D = { profiles: { [id]: { id, name: 'ตัวอย่าง · Sample', color: 0, demo: true, shifts: demoShifts(), updatedAt: Date.now() } }, active: id }; }
  }
  if (!live().length) newProfile(SESS ? (SESS.user.name || T[SET.lang].me) : T[SET.lang].me, true);
  if (!D.profiles[D.active] || D.profiles[D.active].deleted) D.active = live()[0].id;
}
const live = () => Object.values(D.profiles).filter(p => !p.deleted);
const P = () => D.profiles[D.active];
const t = k => T[SET.lang][k];
let view = (() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })();
let sel = ds(new Date()), brush = null;
const undo = [];

function saveLocal() { ls.set(K.set, SET); ls.set(SESS ? K.acct(SESS.user.id) : K.guest, D); }

/* ---------- backend api + sync ---------- */
async function api(action, body = {}) {
  if (!API) throw new Error('network');
  let r;
  try {
    r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action }, body)) });
  } catch (e) { throw new Error('network'); }
  const j = await r.json().catch(() => ({ ok: false, error: 'default' }));
  if (!j.ok) throw new Error(j.error || 'default');
  return j;
}
const errText = e => { const E = t('err'); return E[e && e.message] || E.default; };

const dirty = new Set(); let dirtySet = false, pushT = null, pushing = false;
function setSync(s) { const el = $('#sync'); if (!SESS) { el.hidden = true; return; } el.hidden = false; el.textContent = s === 'ok' ? '☁ ' + t('synced') : s === 'busy' ? t('syncing') : t('offline'); }
function schedulePush() { if (!SESS) return; clearTimeout(pushT); pushT = setTimeout(push, 1200); setSync('busy'); }
async function push() {
  if (!SESS || pushing) return;
  pushing = true;
  const ids = [...dirty]; const sendSet = dirtySet; dirty.clear(); dirtySet = false;
  try {
    const res = await api('push', { token: SESS.token, profiles: ids.map(id => D.profiles[id]).filter(Boolean), settings: sendSet ? SET : null });
    mergeRemote(res); setSync('ok');
  } catch (e) {
    ids.forEach(id => dirty.add(id)); if (sendSet) dirtySet = true;
    if (e.message === 'auth') { toast(errText(e)); signOut(true); }
    else { setSync('off'); clearTimeout(pushT); pushT = setTimeout(push, 20000); }
  } finally { pushing = false; if (dirty.size || dirtySet) schedulePush(); }
}
function mergeRemote(res) {
  for (const rp of res.profiles || []) {
    const lp = D.profiles[rp.id];
    if (dirty.has(rp.id)) continue;
    if (!lp || (rp.updatedAt || 0) > (lp.updatedAt || 0)) D.profiles[rp.id] = rp;
  }
  if (res.settings && (res.settings.updatedAt || 0) > (SET.updatedAt || 0) && !dirtySet) SET = Object.assign(defSettings(), res.settings);
  if (res.user) { SESS.user = res.user; ls.set(K.sess, SESS); }
  if (!live().length) newProfile(SESS.user.name || t('me'), true);
  if (!D.profiles[D.active] || D.profiles[D.active].deleted) D.active = live()[0].id;
  saveLocal(); applyTheme(); render();
}
async function pull() {
  if (!SESS) return;
  setSync('busy');
  try { mergeRemote(await api('pull', { token: SESS.token })); setSync(dirty.size ? 'busy' : 'ok'); if (dirty.size) schedulePush(); }
  catch (e) { if (e.message === 'auth') { toast(errText(e)); signOut(true); } else setSync('off'); }
}
function touch(p = P()) { p.updatedAt = Date.now(); saveLocal(); if (SESS) { dirty.add(p.id); schedulePush(); } }
function setS(k, v) { SET[k] = v; SET.updatedAt = Date.now(); saveLocal(); if (SESS) { dirtySet = true; schedulePush(); } }

async function signedIn(res, bring) {
  const guest = ls.get(K.guest);
  SESS = { token: res.token, user: res.user }; ls.set(K.sess, SESS);
  D = ls.get(K.acct(res.user.id)) || { profiles: {}, active: null };
  if (bring && guest && guest.profiles) for (const p of Object.values(guest.profiles)) if (!p.deleted && !p.demo && Object.keys(p.shifts || {}).length) { D.profiles[p.id] = Object.assign({}, p, { updatedAt: Date.now() }); dirty.add(p.id); }
  dirtySet = true;
  if (!D.active && Object.keys(D.profiles).length) D.active = Object.keys(D.profiles)[0];
  try { mergeRemote(await api('pull', { token: SESS.token })); } catch (e) {}
  if (!live().length) newProfile(res.user.name || t('me'), true);
  if (!D.profiles[D.active] || D.profiles[D.active].deleted) D.active = live()[0].id;
  saveLocal(); render(); schedulePush(); toast(t('welcome')(res.user.name || res.user.email));
}
function signOut(silent) {
  if (SESS && !silent) api('logout', { token: SESS.token }).catch(() => {});
  ls.del(K.sess); SESS = null; dirty.clear(); dirtySet = false; loadData(); setSync(); render();
}

/* ---------- time model ---------- */
function pieces(p) {
  const out = [], tm = SET.times;
  for (const k in p.shifts) { const a = p.shifts[k] || []; for (const c of ORDER) if (a.includes(c)) { let s = d0(k) + tm[c][0] * MIN, e = d0(k) + tm[c][1] * MIN; if (e <= s) e += DAY; out.push({ s, e, c, k }); } }
  return out.sort((a, b) => a.s - b.s);
}
function model(p) {
  const ps = pieces(p), bl = [];
  for (const x of ps) { const b = bl[bl.length - 1]; if (b && x.s <= b.e) { b.e = Math.max(b.e, x.e); b.cs.push(x.c); } else bl.push({ s: x.s, e: x.e, cs: [x.c] }); }
  const pre = (SET.commute + SET.prep) * MIN, post = SET.commute * MIN, go = [], sl = [], nap = [], warn = {}, shortDays = {};
  for (const b of bl) { go.push({ s: b.s - pre, e: b.s }, { s: b.e, e: b.e + post }); const len = (b.e - b.s) / H; if (len > 12) (warn[ds(new Date(b.s))] ??= []).push(t('long')(+len.toFixed(1))); }
  const from = d0(ds(new Date(view.y, view.m, 1))) - 10 * DAY, to = d0(ds(new Date(view.y, view.m + 1, 0))) + 20 * DAY;
  const gaps = [];
  if (!bl.length) gaps.push({ gs: from, ge: to, after: false });
  else {
    gaps.push({ gs: Math.min(from, bl[0].s - pre - DAY), ge: bl[0].s - pre, after: false, next: bl[0] });
    for (let i = 0; i < bl.length; i++) { const n = bl[i + 1]; gaps.push({ gs: bl[i].e + post, ge: n ? n.s - pre : Math.max(to, bl[i].e + post + DAY), after: true, next: n }); }
  }
  for (const g of gaps) {
    let tot = 0, cur = g.gs + (g.after ? 30 * MIN : 0), lastEnd = g.gs;
    if (g.ge > cur) {
      const hr = new Date(g.gs).getHours();
      if (g.after && hr >= 5 && hr < 13) { const e = Math.min(g.ge, cur + 7 * H); if (e - cur >= H) { sl.push({ s: cur, e }); tot += e - cur; cur = lastEnd = e; } }
      for (let N = d0(ds(new Date(g.gs))) - DAY + 22.5 * H; N < g.ge; N += DAY) {
        const s = Math.max(N, cur); if (s >= N + 10 * H || s >= g.ge) continue;
        const e = Math.min(g.ge, s + 8 * H); if (e - s >= H) { sl.push({ s, e }); tot += e - s; cur = lastEnd = e; }
      }
      // short rest / nap before the next shift when awake for a long time
      if (g.next) {
        const awake = g.ge - lastEnd, len = awake >= 8 * H ? 90 : awake >= 4 * H ? 30 : 0;
        if (len) { const e = g.ge - 15 * MIN, s = e - len * MIN; if (s >= lastEnd + H) nap.push({ s, e }); }
      }
    }
    if (g.after && g.next && (g.next.s - g.gs) < 30 * H && tot < 6 * H) { const k = ds(new Date(g.next.s)); (warn[k] ??= []).push(t('short')(+(tot / H).toFixed(1))); shortDays[k] = (shortDays[k] || 0) + 1; }
  }
  return { ps, bl, go, sl, nap, warn, shortDays };
}

/* ---------- render ---------- */
const holOf = k => SET.showHol ? HOL[k] : null;
const holName = k => { const h = holOf(k); return h ? h[SET.lang === 'th' ? 0 : 1] : ''; };
function stripHTML(m, day, lg) {
  const a = d0(day), b = a + DAY;
  const seg = (x, k, lab) => { const s = Math.max(x.s, a), e = Math.min(x.e, b); if (e <= s) return ''; const l = (s - a) / DAY * 100, w = (e - s) / DAY * 100;
    return `<i class="k-${k}" style="left:${l}%;width:${w}%" title="${HM(x.s)}–${HMe(x.e)}">${w > 9 ? lab : w > 4 && k !== 'G' ? lab.replace(/<span>.*<\/span>/, '') : ''}</i>`; };
  let h = '';
  for (const x of m.go) h += seg(x, 'G', '');
  for (const x of m.sl) h += seg(x, 'S', 'zzz');
  for (const x of m.nap) h += seg(x, 'Z', 'z');
  for (const x of m.ps) h += seg(x, x.c, IC[x.c] + `<span>${esc(t(x.c))}</span>`);
  for (const q of [25, 50, 75]) h += `<span class="hr" style="left:${q}%"></span>`;
  return `<div class="strip${lg ? ' lg' : ''}">${h}</div>`;
}
function dayInfo(m, day) {
  const a = d0(day), b = a + DAY, L = [];
  for (const x of m.sl.filter(x => x.s >= a && x.s < b)) L.push(['zz', t('sleepL')(HM(x.s), HM(x.e), ((x.e - x.s) / H).toFixed(1))]);
  for (const x of m.nap.filter(x => x.s >= a && x.s < b)) L.push(['zz', t('napL')(HM(x.s), HM(x.e), Math.round((x.e - x.s) / MIN))]);
  return { L, W: m.warn[day] || [] };
}

function renderHeader() {
  const p = P();
  $('#tagline').textContent = t('tag'); $('#profName').textContent = p.name; $('#profAv').textContent = [...p.name][0] || '?';
  $('#profAv').style.background = COLORS[(p.color || 0) % COLORS.length]; $('#langBtn').textContent = SET.lang === 'th' ? 'EN' : 'ไทย';
  const m = model(p), now = Date.now(), b = m.bl.find(x => x.e > now), el = $('#next');
  if (!b) { el.innerHTML = `<div class="pill">${esc(t('next'))}</div><div class="big">${esc(t('noNext'))}</div><div class="sub">${esc(t('noNextSub'))}</div>`; return; }
  const nm = b.cs.map(c => IC[c] + esc(t(c))).join(' + ');
  const dt = new Date(b.s).toLocaleDateString(SET.lang === 'th' ? 'th-TH' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  if (b.s <= now) { el.innerHTML = `<div class="pill">${esc(t('inShift'))}</div><div class="big">${nm}</div><div class="sub">${esc(t('until'))} ${HMe(b.e)}</div>`; return; }
  const d = b.s - now, hh = Math.floor(d / H), mm = Math.floor(d % H / MIN), lv = b.s - SET.commute * MIN;
  el.innerHTML = `<div class="pill">${esc(t('next'))} · ${esc(t('inT'))} ${hh} ${esc(t('hr'))} ${mm} ${esc(t('mn'))}</div><div class="big">${nm} <span>${HM(b.s)}–${HMe(b.e)}</span></div><div class="sub">${esc(dt)} · ${esc(t('leave'))} ${HM(lv)}</div>`;
}

function barHTML(a) {
  if (a.includes('O')) return `<i class="k-O">${IC.O}</i>`;
  return ORDER.filter(c => a.includes(c)).map(c => `<i class="k-${c}">${IC[c]}${a.length < 3 ? esc(t(c + 's')) : ''}</i>`).join('');
}
function renderCal(m) {
  const p = P(), lang = SET.lang;
  $('#mTitle').textContent = new Date(view.y, view.m, 1).toLocaleDateString(lang === 'th' ? 'th-TH-u-ca-buddhist' : 'en-GB', { month: 'long', year: 'numeric' });
  $('#todayBtn').textContent = t('today'); $('#wk').innerHTML = t('wd').map(w => `<span>${esc(w)}</span>`).join('');
  const first = new Date(view.y, view.m, 1), start = addD(ds(first), -first.getDay()), today = ds(new Date());
  let h = '';
  for (let i = 0; i < 42; i++) {
    const k = addD(start, i), d = parse(k); if (i >= 35 && d.getMonth() !== view.m) break;
    const a = p.shifts[k] || [], off = a.includes('O'), hol = holOf(k);
    h += `<button class="day${d.getMonth() !== view.m ? ' out' : ''}${k === sel ? ' sel' : ''}${k === today ? ' now' : ''}${off ? ' off' : ''}${hol ? ' ph' : ''}" data-d="${k}" aria-label="${esc(k + ' ' + a.map(c => t(c)).join(', ') + (hol ? ' · ' + holName(k) : ''))}"><span class="n">${d.getDate()}${hol ? `<span class="hf">${IC.H}</span>` : ''}</span>${m.warn[k] ? '<span class="w"></span>' : ''}<span class="bar">${barHTML(a)}</span></button>`;
  }
  $('#days').innerHTML = h;
  const B = [['select', null], ['M', 'M'], ['A', 'A'], ['N', 'N'], ['O', 'O'], ['erase', 'X']];
  $('#brush').innerHTML = B.map(([k, c]) => `<button data-b="${k}" class="${(brush ?? 'select') === k ? 'on' : ''}" aria-pressed="${(brush ?? 'select') === k}">${c ? `<span class="sw ${c !== 'X' ? 'k-' + c : ''}" ${c === 'X' ? 'style="color:var(--ink)"' : ''}>${IC[c]}</span>` : ''}${esc(t(k))}</button>`).join('');
  $('#hint').textContent = brush ? t('hintBrush')(brush === 'erase' ? t('erase') : t(brush)) : t('hintSel');
  $('#exportBtn').textContent = t('export'); $('#scanBtn').textContent = t('scan'); $('#undoBtn').textContent = t('undo');
  $('#scanBtn').hidden = !API;
  $('#demo').hidden = !p.demo; $('#demo').innerHTML = p.demo ? `<span style="flex:1">${esc(t('demo'))}</span><button id="mineBtn">${esc(t('mine'))}</button>` : '';
}

function renderSide(m) {
  const p = P(), lang = SET.lang, a = p.shifts[sel] || [], tm = SET.times;
  const title = parse(sel).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const { L, W } = dayInfo(m, sel), hn = holName(sel);
  $('#dayPanel').innerHTML = `<h2>${esc(title)}</h2>${hn ? `<div class="hol">${IC.H}${esc(hn)}</div>` : ''}<div class="mute">${esc(t('dayShifts'))}</div>
  <div class="dsel">${['M', 'A', 'N', 'O'].map(c => `<button data-t="${c}" class="${a.includes(c) ? 'k-' + c : ''}" aria-pressed="${a.includes(c)}"><span class="sw k-${c}">${IC[c]}</span>${esc(t(c))}${c !== 'O' ? ` <small>${fromMin(tm[c][0])}–${dispMin(tm[c][1])}</small>` : ''}</button>`).join('')}</div>
  <div class="ticks"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>${stripHTML(m, sel, 1)}
  <ul class="info">${W.map(w => `<li class="bad">${esc(w)}</li>`).join('')}${L.map(([c, l]) => `<li class="${c}">${esc(l)}</li>`).join('')}${!a.length && !L.length ? `<li class="mute">${esc(t('free'))}</li>` : ''}${a.includes('O') ? `<li>${esc(t('offYay'))}</li>` : ''}</ul>`;
  $('#weekTitle').textContent = t('week'); $('#weekSub').textContent = t('weekSub');
  let h = `<div class="row" style="border:0;padding-top:0"><span></span><div class="ticks"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div>`;
  for (let i = 0; i < 7; i++) {
    const k = addD(sel, i), d = parse(k), { L, W } = dayInfo(m, k), hol = holOf(k);
    h += `<div class="row"><div class="lab${hol ? ' ph' : ''}">${esc(t('wd')[d.getDay()])}<small>${d.getDate()}/${d.getMonth() + 1}</small></div><div>${stripHTML(m, k)}<div class="t${W.length ? ' bad' : ''}">${esc(W[0] || L.map(x => x[1]).join(' · ') || (hol ? holName(k) : ''))}</div></div></div>`;
  }
  $('#week').innerHTML = h;
  $('#legend').innerHTML = [['M', t('M')], ['A', t('A')], ['N', t('N')], ['O', t('O')]].map(([k, l]) => `<span><b class="k-${k}" style="color:#fff">${IC[k]}</b>${esc(l)}</span>`).join('') +
    `<span><b style="background:var(--sleep)">zzz</b>${esc(t('sleep'))}</span><span><b style="background:var(--nap);outline:1px dashed var(--zz)">z</b>${esc(t('nap'))}</span>` +
    `<span><b style="background:repeating-linear-gradient(45deg,var(--go) 0 3px,transparent 3px 6px)"></b>${esc(t('go'))}</span><span style="color:var(--hol)">${IC.H}${SET.lang === 'th' ? 'วันหยุดราชการ' : 'Public holiday'}</span><span>${esc(t('nightNote'))}</span>`;
}

function renderSummary(m) {
  const p = P(), a = d0(ds(new Date(view.y, view.m, 1))), b = d0(ds(new Date(view.y, view.m + 1, 1)));
  const cnt = { M: 0, A: 0, N: 0, O: 0 }; let doubles = 0, onHol = 0, short = 0;
  for (const k in p.shifts) { const x = d0(k); if (x < a || x >= b) continue; const s = p.shifts[k];
    s.forEach(c => cnt[c] = (cnt[c] || 0) + 1); const work = s.filter(c => c !== 'O').length; if (work >= 2) doubles++; if (work && HOL[k]) onHol += work;
    short += m.shortDays[k] || 0; }
  const hours = m.ps.filter(x => x.s >= a && x.s < b).reduce((s, x) => s + (x.e - x.s) / H, 0);
  const max = Math.max(1, cnt.M, cnt.A, cnt.N, cnt.O);
  $('#summary').innerHTML = `<h2>${esc(t('sumT'))}</h2><div class="sum">${['M', 'A', 'N', 'O'].map(c => `<div class="r"><span><span class="sw k-${c}">${IC[c]}</span>${esc(t(c))}</span><div class="bt"><i class="k-${c}" style="width:${cnt[c] / max * 100}%"></i></div><b>${cnt[c]}</b></div>`).join('')}</div>
  <div class="kpis"><div><b>${Math.round(hours)}</b><span>${esc(t('hours'))}</span></div><div><b>${doubles}</b><span>${esc(t('doubles'))}</span></div><div><b>${onHol}</b><span>${esc(t('onHol'))}</span></div><div class="${short ? 'bad' : ''}"><b>${short}</b><span>${esc(t('shortRest'))}</span></div></div>`;
}

function render() {
  document.documentElement.lang = SET.lang;
  const m = model(P());
  renderHeader(); renderCal(m); renderSide(m); renderSummary(m); setSync(SESS ? (dirty.size ? 'busy' : 'ok') : null);
}

/* ---------- editing ---------- */
function snapshot() { undo.push({ id: D.active, shifts: JSON.stringify(P().shifts) }); if (undo.length > 50) undo.shift(); }
function toggle(day, c) {
  const p = P(); let a = [...(p.shifts[day] || [])];
  if (c === 'X') a = []; else if (c === 'O') a = a.includes('O') ? [] : ['O']; else { a = a.filter(x => x !== 'O'); a = a.includes(c) ? a.filter(x => x !== c) : [...a, c]; }
  if (a.length) p.shifts[day] = a; else delete p.shifts[day];
  return a.includes('O');
}
function confetti(el) {
  if (!el || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 22; i++) { const c = document.createElement('i'); c.className = 'conf'; c.style.left = (r.left + r.width / 2) + 'px'; c.style.top = (r.top + r.height / 2) + 'px';
    c.style.background = ['#ff5fa2', '#ffb23c', '#2fd39a', '#4aa8ff', '#c174e6'][i % 5]; c.style.setProperty('--x', (Math.random() * 170 - 85) + 'px'); c.style.setProperty('--y', (Math.random() * -150 - 20) + 'px');
    document.body.appendChild(c); setTimeout(() => c.remove(), 950); }
}
let toastT; function toast(s) { const e = $('#toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 2800); }

/* ---------- sheets ---------- */
function sheet(html) { $('#ovl').innerHTML = `<div class="ov" id="ov"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`; $('#ov').addEventListener('click', e => { if (e.target.id === 'ov') closeSheet(); }); return $('#ov'); }
function closeSheet() { $('#ovl').innerHTML = ''; }
function newProfile(name, silent) { const id = uidp(); D.profiles[id] = { id, name, color: live().length % COLORS.length, shifts: {}, updatedAt: Date.now() }; D.active = D.active && !silent ? D.active : id; if (!silent) touch(D.profiles[id]); else if (SESS) { dirty.add(id); schedulePush(); } return id; }

let gisLoaded = false;
function loadGIS(cb) {
  if (window.google?.accounts?.id) return cb();
  if (gisLoaded) return setTimeout(() => loadGIS(cb), 300);
  gisLoaded = true; const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = cb; document.head.appendChild(s);
}

function profSheet() {
  const L = live();
  let acct = '';
  if (API) {
    if (SESS) acct = `<div class="acct"><b>${esc(t('acct'))}</b><div>${esc(t('signedAs')(SESS.user.email))}</div><div class="btns" style="justify-content:flex-start"><button id="outBtn">${esc(t('logout'))}</button></div></div>`;
    else acct = `<div class="acct"><b>${esc(t('acct'))}</b><p class="mute" style="margin:4px 0 10px">${esc(t('guestMode'))}</p>
      ${CFG.GOOGLE_CLIENT_ID ? `<div id="gbtn" style="min-height:44px"></div><div class="or">${esc(t('or'))}</div>` : ''}
      <div class="seg2" style="margin-bottom:10px"><button data-mode="login" aria-pressed="true">${esc(t('haveAcct'))}</button><button data-mode="register" aria-pressed="false">${esc(t('noAcct'))}</button></div>
      <form id="af"><label class="f" id="nmRow" hidden>${esc(t('name'))}<input id="aName" maxlength="40" autocomplete="name"></label>
      <label class="f">${esc(t('email'))}<input id="aEmail" type="email" autocomplete="email" required></label>
      <label class="f">${esc(t('pw'))}<input id="aPw" type="password" minlength="8" autocomplete="current-password" required></label>
      <label style="display:flex;gap:10px;align-items:center;font-size:14px;margin-bottom:8px"><input type="checkbox" id="bring" checked style="min-height:auto;width:20px;height:20px">${esc(t('bring'))}</label>
      <div class="err" id="aErr"></div><button class="bigbtn pri" id="aGo" type="submit">${esc(t('login'))}</button></form></div>`;
  }
  const ov = sheet(`<h3>${esc(t('profiles'))}</h3>${acct}
  <div class="plist">${L.map(p => `<div class="${p.id === D.active ? 'cur' : ''}"><button class="nm" data-use="${p.id}"><span class="av" style="background:${COLORS[(p.color || 0) % COLORS.length]}">${esc([...p.name][0] || '?')}</span>${esc(p.name)}</button><button data-ren="${p.id}" aria-label="Rename" style="padding:0 10px">✎</button>${L.length > 1 ? `<button data-del="${p.id}" aria-label="Delete" style="padding:0 10px;color:var(--warn)">✕</button>` : ''}</div>`).join('')}</div>
  <label class="f">${esc(t('add'))}<input id="pnew" maxlength="30" placeholder="${esc(t('name'))}"></label>
  <p class="mute">${esc(t('future'))}</p>
  <div class="btns"><button id="pclose">${esc(t('close'))}</button><button class="pri" id="padd">${esc(t('add'))}</button></div>`);
  let mode = 'login';
  ov.addEventListener('click', e => {
    const u = e.target.closest('[data-use]'), r = e.target.closest('[data-ren]'), d = e.target.closest('[data-del]'), md = e.target.closest('[data-mode]');
    if (md) { mode = md.dataset.mode; ov.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === md)); $('#nmRow').hidden = mode !== 'register'; $('#aGo').textContent = t(mode === 'register' ? 'register' : 'login'); $('#aPw').autocomplete = mode === 'register' ? 'new-password' : 'current-password'; }
    if (u) { D.active = u.dataset.use; saveLocal(); closeSheet(); render(); }
    if (r) { const p = D.profiles[r.dataset.ren]; const o2 = sheet(`<h3>${esc(t('name'))}</h3><input id="rn" maxlength="30" value="${esc(p.name)}" style="width:100%"><div class="btns"><button id="rc">${esc(t('cancel'))}</button><button class="pri" id="rs">${esc(t('save'))}</button></div>`);
      $('#rc').onclick = profSheet; $('#rs').onclick = () => { const v = $('#rn').value.trim(); if (v) { p.name = v; p.demo = false; touch(p); } render(); profSheet(); }; o2.querySelector('#rn').focus(); }
    if (d) { const p = D.profiles[d.dataset.del]; sheet(`<h3>${esc(t('delQ'))}</h3><p><b>${esc(p.name)}</b></p><div class="btns"><button id="dc">${esc(t('cancel'))}</button><button class="pri" id="dy" style="background:var(--warn)">${esc(t('yesDel'))}</button></div>`);
      $('#dc').onclick = profSheet; $('#dy').onclick = () => { p.deleted = true; p.shifts = {}; touch(p); if (D.active === p.id) D.active = live()[0].id; saveLocal(); render(); profSheet(); }; }
  });
  $('#pclose').onclick = closeSheet;
  $('#padd').onclick = () => { const v = $('#pnew').value.trim(); if (!v) return $('#pnew').focus(); const id = newProfile(v); D.active = id; saveLocal(); closeSheet(); render(); };
  if ($('#outBtn')) $('#outBtn').onclick = () => { closeSheet(); signOut(); };
  if ($('#af')) $('#af').addEventListener('submit', async e => {
    e.preventDefault(); const btn = $('#aGo'), er = $('#aErr'); er.textContent = ''; btn.disabled = true; const label = btn.textContent; btn.innerHTML = '<span class="spin"></span>';
    try { const res = await api(mode, { email: $('#aEmail').value, password: $('#aPw').value, name: $('#aName').value }); const bring = $('#bring').checked; closeSheet(); await signedIn(res, bring); }
    catch (x) { er.textContent = errText(x); btn.disabled = false; btn.textContent = label; }
  });
  if ($('#gbtn')) loadGIS(() => {
    try {
      google.accounts.id.initialize({ client_id: CFG.GOOGLE_CLIENT_ID, callback: async resp => {
        const er = $('#aErr'); try { const res = await api('google', { credential: resp.credential }); const bring = $('#bring')?.checked ?? true; closeSheet(); await signedIn(res, bring); } catch (x) { if (er) er.textContent = errText(x); else toast(errText(x)); } } });
      google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: SET.lang, width: Math.min(360, $('#gbtn').clientWidth || 320) });
    } catch (x) {}
  });
}

function setSheet() {
  const s = SET;
  const ov = sheet(`<h3>${esc(t('settings'))}</h3><div class="f">${esc(t('times'))}</div>
  ${['M', 'A', 'N'].map(c => `<div class="f2" style="margin-bottom:8px;align-items:center"><span style="display:flex;gap:8px;align-items:center;font-weight:600"><span class="sw k-${c}">${IC[c]}</span>${esc(t(c))}</span><input type="time" data-ts="${c}" value="${fromMin(s.times[c][0])}"><input type="time" data-te="${c}" value="${fromMin(s.times[c][1] % 1440)}"></div>`).join('')}
  <div class="f2"><label class="f">${esc(t('commute'))}<input type="number" min="0" max="300" id="sCom" value="${s.commute}"></label><label class="f">${esc(t('prep'))}<input type="number" min="0" max="300" id="sPrep" value="${s.prep}"></label><label class="f">${esc(t('eve'))}<input type="time" id="sEve" value="${s.eve}"></label><label class="f">${esc(t('lv'))}<input type="number" min="0" max="240" id="sLv" value="${s.lv}"></label></div>
  <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="sHol" ${s.showHol ? 'checked' : ''} style="min-height:auto;width:22px;height:22px">${esc(t('showHol'))}</label>
  <div class="f">${esc(t('lang'))}<div class="seg2">${[['th', 'ไทย'], ['en', 'English']].map(([k, l]) => `<button data-l="${k}" aria-pressed="${s.lang === k}">${l}</button>`).join('')}</div></div>
  <div class="f">${esc(t('theme'))}<div class="seg2">${['auto', 'light', 'dark'].map(k => `<button data-th="${k}" aria-pressed="${s.theme === k}">${esc(t(k))}</button>`).join('')}</div></div>
  <div class="btns"><button class="pri" id="sDone">${esc(t('save'))}</button></div>`);
  const read = () => {
    const tm = {}; for (const c of ['M', 'A', 'N']) { const a = toMin(ov.querySelector(`[data-ts="${c}"]`).value || '00:00'); let b = toMin(ov.querySelector(`[data-te="${c}"]`).value || '00:00'); if (b <= a) b += 1440; tm[c] = [a, b]; }
    const n = (id, d) => { const v = parseInt($(id).value, 10); return isNaN(v) ? d : Math.max(0, v); };
    Object.assign(SET, { times: tm, commute: n('#sCom', 30), prep: n('#sPrep', 60), lv: n('#sLv', 15), eve: $('#sEve').value || '20:00', showHol: $('#sHol').checked }); setS('updatedAt', Date.now());
  };
  ov.addEventListener('click', e => { const l = e.target.closest('[data-l]'), th = e.target.closest('[data-th]'); if (l) { read(); setS('lang', l.dataset.l); render(); setSheet(); } if (th) { read(); setS('theme', th.dataset.th); applyTheme(); setSheet(); } });
  $('#sDone').onclick = () => { read(); closeSheet(); render(); };
}

/* ---------- calendar export ---------- */
const icsT = ms => { const d = new Date(ms); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z'; };
const icsE = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function buildICS(range) {
  const p = P(), m = model(p), s = SET, now = Date.now(); let a, b;
  if (range === 'month') { a = d0(ds(new Date(view.y, view.m, 1))); b = d0(ds(new Date(view.y, view.m + 1, 1))); } else { a = d0(ds(new Date())); b = Infinity; }
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SkyShift//TH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:SkyShift ' + icsE(p.name)]; let n = 0;
  for (const bl of m.bl) {
    if (bl.s < a || bl.s >= b) continue; n++;
    const th = bl.cs.map(c => T.th[c]).join('+'), en = bl.cs.map(c => T.en[c]).join('+');
    const eve = d0(addD(ds(new Date(bl.s)), -1)) + toMin(s.eve) * MIN;
    const tr1 = Math.max(1, Math.round((bl.s - eve) / MIN)), tr2 = Math.max(1, s.commute + s.lv), leave = HM(bl.s - s.commute * MIN);
    L.push('BEGIN:VEVENT', 'UID:' + p.id + '-' + bl.s + '@skyshift', 'DTSTAMP:' + icsT(now), 'DTSTART:' + icsT(bl.s), 'DTEND:' + icsT(bl.e),
      'SUMMARY:' + icsE(`เวร${th} · ${en} shift`), 'DESCRIPTION:' + icsE(`ออกจากบ้าน / Leave home ${leave}`),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsE(`พรุ่งนี้มีเวร${th} ${HM(bl.s)} · Shift tomorrow`), 'TRIGGER:-PT' + tr1 + 'M', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsE(`เตรียมออกจากบ้าน ${leave} · Time to leave soon`), 'TRIGGER:-PT' + tr2 + 'M', 'END:VALARM', 'END:VEVENT');
  }
  for (const k in p.shifts) { if (!p.shifts[k].includes('O')) continue; const x = d0(k); if (x < a || x >= b) continue; n++;
    L.push('BEGIN:VEVENT', 'UID:' + p.id + '-off-' + k + '@skyshift', 'DTSTAMP:' + icsT(now), 'DTSTART;VALUE=DATE:' + k.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addD(k, 1).replace(/-/g, ''), 'SUMMARY:' + icsE('วันหยุด · Day off'), 'TRANSP:TRANSPARENT', 'END:VEVENT'); }
  L.push('END:VCALENDAR');
  const enc = new TextEncoder(), fold = l => { let o = '', bb = 0; for (const ch of l) { const k = enc.encode(ch).length; if (bb + k > 72) { o += '\r\n '; bb = 1; } o += ch; bb += k; } return o; };
  return { n, txt: L.map(fold).join('\r\n') + '\r\n' };
}
function exportSheet() {
  const feed = SESS && API ? `${API}?ics=${encodeURIComponent(SESS.user.icsToken)}&p=${encodeURIComponent(D.active)}` : '';
  const ov = sheet(`<h3>${esc(t('exTitle'))}</h3><p class="mute" style="margin-top:-6px">${esc(t('exA')(SET.eve, SET.lv))}</p>
  <div class="f">${esc(t('range'))}<div class="seg2"><button data-r="month" aria-pressed="true">${esc(t('rMonth'))}</button><button data-r="all" aria-pressed="false">${esc(t('rAll'))}</button></div></div>
  <button class="bigbtn pri" id="xIOS">${IC.M}${esc(t('exIOS'))}</button><p class="mute" style="margin:-2px 0 10px">${esc(t('exIOSsub'))} · ${esc(t('dup'))}</p>
  <h4>${esc(t('exSub'))}</h4>${feed ? `<div class="copy"><input id="feed" readonly value="${esc(feed)}"><button id="cp" style="padding:0 12px;background:var(--soft);font-weight:600">${esc(t('copy'))}</button><a id="wc" href="${esc(feed.replace(/^https:/, 'webcal:'))}" style="display:grid;place-items:center;padding:0 12px;background:var(--soft);border-radius:12px;font-weight:600;color:inherit;text-decoration:none">${esc(t('open'))}</a></div><p class="mute">${esc(t('exSubTip'))}</p>` : `<p class="mute">${esc(API ? t('exSubLogin') : t('exSubLogin'))}</p>`}
  <div class="btns"><button id="xFile">${esc(t('exFile'))}</button><button id="xc">${esc(t('close'))}</button></div>`);
  let r = 'month';
  ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { r = b.dataset.r; ov.querySelectorAll('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b)); } });
  $('#xc').onclick = closeSheet;
  $('#xIOS').onclick = () => {
    const { n, txt } = buildICS(r); if (!n) return toast(t('none'));
    if (!API) return $('#xFile').click();
    // The backend echoes the file back as text/calendar → iPhone Safari opens the Calendar "Add All" screen
    const f = document.createElement('form'); f.method = 'POST'; f.action = API; f.acceptCharset = 'UTF-8';
    const i = document.createElement('input'); i.type = 'hidden'; i.name = 'icsText'; i.value = txt; f.appendChild(i);
    document.body.appendChild(f); f.submit(); setTimeout(() => f.remove(), 2000);
  };
  $('#xFile').onclick = () => {
    const { n, txt } = buildICS(r); if (!n) return toast(t('none'));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = `SkyShift-${r === 'month' ? view.y + '-' + pad(view.m + 1) : 'all'}.ics`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  if ($('#cp')) $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(feed); toast(t('copied')); } catch (e) { $('#feed').select(); } };
  if ($('#wc')) $('#wc').addEventListener('click', () => { if (dirty.size || dirtySet) push(); });
}

/* ---------- roster scan ---------- */
const CODE = {
  M: ['ช', 'ช.', 'เช้า', 'm', 'd', 'mor', 'morning', 'day'],
  A: ['บ', 'บ.', 'บ่าย', 'a', 'e', 'b', 'eve', 'evening', 'afternoon'],
  N: ['ด', 'ด.', 'ดึก', 'n', 'night'],
  O: ['o', 'x', 'off', 'หยุด', 'ย', 'ลา', 'l', 'h', 'วันหยุด', 'leave', 'พัก', '-', '/', 'ok']
};
function buildDict(legend) {
  const dict = {}; for (const c in CODE) for (const w of CODE[c]) dict[w] = [c];
  for (const l of legend || []) {
    const code = String(l.code || '').trim().toLowerCase(), mean = String(l.meaning || '').toLowerCase(); if (!code) continue;
    const out = [];
    if (/เช้า|morning/.test(mean)) out.push('M'); if (/บ่าย|evening|afternoon/.test(mean)) out.push('A'); if (/ดึก|night/.test(mean)) out.push('N');
    if (!out.length) { const tm = timeCodes(mean); if (tm.length) out.push(...tm); }
    if (/หยุด|off|ลา|leave/.test(mean) && !out.length) out.push('O');
    if (out.length) dict[code] = out;
  }
  return dict;
}
function timeCodes(s) {
  const m = String(s).match(/(\d{1,2})(?:[.:]\d{2})?\s*[-–]\s*(\d{1,2})(?:[.:]\d{2})?/); if (!m) return [];
  let a = +m[1], b = +m[2]; if (b <= a) b += 24; const out = [];
  for (const [c, s0, e0] of [['M', 7, 16], ['A', 15, 24], ['N', 23, 32]]) { const ov = Math.min(b, e0) - Math.max(a, s0); if (ov >= 4) out.push(c); }
  if (a < 6 && b <= 9 && !out.includes('N')) out.push('N');
  return out;
}
function mapCell(text, dict) {
  const raw = String(text || '').trim(); if (!raw) return { codes: [], ok: true };
  const low = raw.toLowerCase().replace(/\s+/g, ' ');
  if (dict[low]) return { codes: norm(dict[low]), ok: true };
  const tc = timeCodes(low); if (tc.length) return { codes: norm(tc), ok: true };
  const out = []; let ok = true;
  for (const tok of low.split(/[\/,+\s]+/).filter(Boolean)) {
    if (dict[tok]) { out.push(...dict[tok]); continue; }
    const t2 = tok.replace(/\.$/, ''); if (dict[t2]) { out.push(...dict[t2]); continue; }
    let all = true; const chars = [...t2].filter(ch => !/[่-๋์ั]/.test(ch));
    const sub = []; for (const ch of chars) { if (dict[ch]) sub.push(...dict[ch]); else { all = false; break; } }
    if (all && sub.length) out.push(...sub); else ok = false;
  }
  return { codes: norm(out), ok: ok && out.length > 0 };
}
const norm = a => { const s = [...new Set(a)]; return s.includes('O') && s.length > 1 ? s.filter(c => c !== 'O') : s; };
async function shrink(file, max = 2000) {
  const bm = await createImageBitmap(file); const k = Math.min(1, max / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
function scanSheet() {
  const mv = view.y + '-' + pad(view.m + 1); let img = null, lay = null, result = null, month = mv, picked = null;
  const ov = sheet(`<h3>${esc(t('scTitle'))}</h3><p>${esc(t('scBody'))}</p>
  <div class="f2"><label class="f">${esc(t('pick'))}<input type="file" accept="image/*" id="scF"></label><label class="f">${esc(t('scMonth'))}<input type="month" id="scM" value="${mv}"></label></div>
  <div id="scOut"></div><div class="err" id="scErr"></div>
  <div class="btns"><button id="scC">${esc(t('cancel'))}</button><button class="pri" id="scR">${esc(t('read'))}</button></div>`);
  const out = $('#scOut'), er = $('#scErr'), btn = $('#scR');
  $('#scC').onclick = closeSheet;
  $('#scF').onchange = async e => { const f = e.target.files[0]; img = null; lay = null; result = null; out.innerHTML = ''; btn.textContent = t('read'); if (f) { try { img = await shrink(f); } catch (x) { er.textContent = t('err').bad_image; } } };
  const busy = (on, msg) => { btn.disabled = on; if (on) out.innerHTML = `<div class="steps"><div><span class="spin"></span> ${esc(msg)}</div></div>`; };
  async function readRow(name) {
    busy(true, t('st2')(name)); er.textContent = '';
    try {
      const res = await api('scan', { step: 'row', token: SESS?.token, image: img, month, name });
      const dict = buildDict(lay.legend), [yy, mo] = month.split('-').map(Number), days = {};
      for (const c of res.data.cells || []) { const d = +c.day; if (!(d >= 1 && d <= 31)) continue; const key = ds(new Date(yy, mo - 1, d)); if (parse(key).getMonth() !== mo - 1) continue;
        const mp = mapCell(c.text, dict); days[key] = { codes: mp.codes, raw: c.text || '', unsure: !!c.unsure || !mp.ok }; }
      result = { name, days, yy, mo }; drawPreview(); btn.textContent = t('apply');
    } catch (x) { out.innerHTML = ''; er.textContent = errText(x); }
    btn.disabled = false;
  }
  function drawPeople() {
    out.innerHTML = `<p><b>${esc(t('whoQ'))}</b></p><div class="people">${lay.people.map((n, i) => `<button data-pi="${i}">${esc(n)}</button>`).join('')}</div>` +
      (lay.legend?.length ? `<p class="mute">${esc(t('legend'))}: ${lay.legend.map(l => esc(l.code + ' = ' + l.meaning)).join(' · ')}</p>` : '');
  }
  function drawPreview() {
    const { days, yy, mo } = result, f = new Date(yy, mo - 1, 1), st = addD(ds(f), -f.getDay()); let g = '';
    for (let i = 0; i < 42; i++) { const k = addD(st, i), d = parse(k); if (i >= 35 && d.getMonth() !== mo - 1) break; const x = days[k], inM = d.getMonth() === mo - 1;
      g += inM ? `<button data-k="${k}" class="${x && x.unsure ? 'unsure' : ''}${picked === k ? ' picked' : ''}"><span>${d.getDate()}</span><span class="raw">${esc(x ? x.raw : '')}</span><span class="bar">${(x ? (x.codes.includes('O') ? ['O'] : ORDER.filter(c => x.codes.includes(c))) : []).map(c => `<i class="k-${c}"></i>`).join('')}</span></button>` : '<span></span>'; }
    const n = Object.values(days).filter(x => x.codes.length).length;
    out.innerHTML = `<p><b>${esc(result.name)}</b> · ${n} ${SET.lang === 'th' ? 'วัน' : 'days'}</p><p class="mute">${esc(t('checkQ'))}</p><div class="prev">${g}</div>
      ${picked ? `<div class="dsel">${['M', 'A', 'N', 'O', 'X'].map(c => `<button data-fix="${c}" class="${c !== 'X' && (days[picked]?.codes || []).includes(c) ? 'k-' + c : ''}" aria-pressed="${c !== 'X' && (days[picked]?.codes || []).includes(c)}">${c === 'X' ? IC.X + esc(t('erase')) : `<span class="sw k-${c}">${IC[c]}</span>` + esc(t(c))}</button>`).join('')}</div>` : ''}
      <div class="btns" style="justify-content:flex-start"><button id="scAgain">${esc(t('again'))}</button></div>`;
    $('#scAgain').onclick = () => { result = null; picked = null; btn.textContent = t('read'); drawPeople(); };
  }
  out.addEventListener('click', e => {
    const pi = e.target.closest('[data-pi]'), dk = e.target.closest('[data-k]'), fx = e.target.closest('[data-fix]');
    if (pi) readRow(lay.people[+pi.dataset.pi]);
    if (dk) { picked = picked === dk.dataset.k ? null : dk.dataset.k; drawPreview(); }
    if (fx && picked) { const x = result.days[picked] ||= { codes: [], raw: '', unsure: false }; const c = fx.dataset.fix;
      if (c === 'X') x.codes = []; else if (c === 'O') x.codes = x.codes.includes('O') ? [] : ['O']; else { x.codes = x.codes.filter(q => q !== 'O'); x.codes = x.codes.includes(c) ? x.codes.filter(q => q !== c) : [...x.codes, c]; }
      x.unsure = false; drawPreview(); }
  });
  btn.onclick = async () => {
    if (result) { snapshot(); const p = P(); let n = 0; for (const k in result.days) { const c = result.days[k].codes; if (c.length) { p.shifts[k] = c; n++; } else delete p.shifts[k]; }
      const ks = Object.keys(result.days).sort(); if (ks[0]) { sel = ks[0]; view = { y: result.yy, m: result.mo - 1 }; } touch(p); closeSheet(); render(); toast(t('applied')(n)); return; }
    if (!img) return $('#scF').focus();
    month = $('#scM').value || mv; busy(true, t('st1')); er.textContent = '';
    try {
      const res = await api('scan', { step: 'layout', token: SESS?.token, image: img, month });
      lay = res.data || {}; lay.people = (lay.people || []).filter(Boolean);
      if (/^\d{4}-\d{2}$/.test(lay.month || '')) { month = lay.month; $('#scM').value = month; }
      if (!lay.people.length) { out.innerHTML = ''; er.textContent = t('scNone'); btn.disabled = false; return; }
      btn.disabled = false;
      const me = P().name.trim().toLowerCase(), hit = lay.people.find(n => me && (n.toLowerCase().includes(me) || me.includes(n.toLowerCase())));
      if (lay.people.length === 1 || hit) return readRow(hit || lay.people[0]);
      drawPeople();
    } catch (x) { out.innerHTML = ''; er.textContent = errText(x); btn.disabled = false; }
  };
}

/* ---------- theme ---------- */
function applyTheme() { const th = SET.theme, r = document.documentElement; if (th === 'auto') delete r.dataset.theme; else r.dataset.theme = th; $('#themeBtn').textContent = th === 'dark' ? '☾' : th === 'light' ? '☀' : '◐'; }

/* ---------- events ---------- */
$('#days').addEventListener('click', e => {
  const b = e.target.closest('.day'); if (!b) return; const k = b.dataset.d; sel = k;
  if (brush) { snapshot(); const off = toggle(k, brush === 'erase' ? 'X' : brush); touch(); render(); if (off) { confetti($(`.day[data-d="${k}"]`)); toast(t('offYay')); } }
  else { const d = parse(k); if (d.getMonth() !== view.m) view = { y: d.getFullYear(), m: d.getMonth() }; render(); }
});
$('#brush').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; brush = b.dataset.b === 'select' ? null : b.dataset.b; render(); });
$('#dayPanel').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; snapshot(); const off = toggle(sel, b.dataset.t); touch(); render(); if (off) { confetti($('#dayPanel [data-t="O"]')); toast(t('offYay')); } });
$('#undoBtn').onclick = () => { const u = undo.pop(); if (!u) return toast(t('nothing')); const p = D.profiles[u.id]; if (!p) return; p.shifts = JSON.parse(u.shifts); D.active = u.id; touch(p); render(); toast(t('undone')); };
$('#prev').onclick = () => { view.m--; if (view.m < 0) { view.m = 11; view.y--; } render(); };
$('#nextM').onclick = () => { view.m++; if (view.m > 11) { view.m = 0; view.y++; } render(); };
$('#todayBtn').onclick = () => { const d = new Date(); view = { y: d.getFullYear(), m: d.getMonth() }; sel = ds(d); render(); };
$('#demo').addEventListener('click', e => { if (e.target.id === 'mineBtn') { const id = newProfile(t('me')); D.active = id; saveLocal(); render(); } });
$('#themeBtn').onclick = () => { const o = ['auto', 'light', 'dark']; setS('theme', o[(o.indexOf(SET.theme) + 1) % 3]); applyTheme(); };
$('#langBtn').onclick = () => { setS('lang', SET.lang === 'th' ? 'en' : 'th'); render(); };
$('#profBtn').onclick = profSheet; $('#setBtn').onclick = setSheet; $('#exportBtn').onclick = exportSheet; $('#scanBtn').onclick = scanSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { renderHeader(); if (SESS) pull(); } });
window.addEventListener('online', () => { if (dirty.size || dirtySet) push(); });

/* ---------- start ---------- */
loadData(); applyTheme(); render(); if (SESS) pull();
setInterval(renderHeader, 60000);
})();
