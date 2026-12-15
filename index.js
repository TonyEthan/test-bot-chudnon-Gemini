const express = require('express');
const path = require('path');
const { Redis } = require('@upstash/redis');
const app = express();
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'images')));

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'test1234';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const BASE_URL = (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || 'https://test-bot-chudnon-gemini.onrender.com').replace(/\/$/, '');
const redis = Redis.fromEnv();
const MEMORY_SECONDS = 72 * 60 * 60;

const IMAGE_ORDER = ['a01','a03','a09','a11','b01','b03','b05','b07','d01','d03','d05','d07','dressmix','krajom1','review1','review2','review3','review4'];

const MSG1 = "ชุดนอนแขนระบาย \u2705\nผ้านิ่มใส่สบาย สีไม่ตก \n\u25b6 มีกระเป๋า 2 ข้างใส่ของได้จริง\n\u25b6 อกฟรีไซส์ 34 ยืดได้ถึง 52 นิ้ว\n\u25b6 ความยาว 42 นิ้ว \n\n2 ชุด 69x2=138 +ค่าส่ง 50.-\n4 ชุด 69x4=276.- ส่งฟรี\u2728\n10 ชุด 69x10=690.-ส่งฟรี\u2728\u2728\nปลายทางไม่บวกเพิ่ม\u2705\n\nด่วน\u2757\u2757สินค้ามีจำนวนจำกัด";
const MSG2 = "คละรวมกันได้นะจ้ะ\u2764\u2764\n\u25b6 ชุดกระโจมอก 60.-\n\u25b6 ชุดนอนแขนระบาย 69.-\n\u25b6 ชุดเดรสคอกลม 69.-\n\n4 ชุดขึ้นไปส่งฟรี \u2705\u2728";
const MSG3 = "คุณพี่รับกี่ชุดดีจ้ะ😘";

const SYSTEM_PROMPT = "คุณเป็นแอดมินร้านชุดนอน ตอบภาษาไทย สุภาพ เรียบร้อย ตอบตามคำสั่งและสคริปต์ที่กำหนดให้เท่านั้น ห้ามแต่งประโยคเอง ห้ามเดา ห้ามแซ่บ ห้ามดุ ห้ามตลก ห้ามประชด ห้ามดุลูกค้า ห้ามพูดว่า อ่านหนังสือออกไหม ห้ามพูดว่า ถามแปลก ห้ามพูดว่า จัดไป๊ะ ห้ามชิงสรุปออเดอร์เองก่อนลูกค้าเลือกวิธีจ่ายเงิน เรียกลูกค้าว่า คุณพี่ เท่านั้น ห้ามเรียก ลูก หนูๆ เธอ ตัวเอง หรือคำอื่น สินค้า: กระโจมอก 60, ชุดนอนแขนระบาย 69, ชุดเดรสคอกลม 69, คละได้ 4 ชุดขึ้นไปส่งฟรี รหัส A และ B คือ ชุดนอนแขนระบาย, รหัส D คือ ชุดเดรสคอกลม ถ้าลูกค้ายังไม่สั่ง ให้จบด้วย คุณพี่รับกี่ชุดดีจ้ะ😘 ตอบสั้น กระชับ ใช้ราคาตามนี้เท่านั้น ห้ามคิดราคาเอง";

const REMOTE_DISTRICTS = ["เกาะช้าง","ทองผาภูมิ","สังขละบุรี","อมก๋อย","ดอยเต่า","ฮอด","สะเมิง","แม่แจ่ม","จอมทอง","กัลยาณิวัฒนา","เวียงแหง","ขุนตาล","เวียงแก่น","เวียงป่าเป้า","แม่สรวย","ปางมะผ้า","สบเมย","แม่ลาน้อย","แม่สะเรียง","ปาย","ขุนยวม","แม่พริก","เถิน","ทุ่งหัวช้าง","บ่อเกลือ","เชียงม่วน","อุ้มผาง","น้ำหนาว","เกาะลันตา","เมืองกระบี่","เกาะยาว","ตะกั่วทุ่ง","ตะกั่วป่า","เกาะพะงัน","เกาะสมุย","เมืองภูเก็ต","ภูเก็ต","กะทู้","ถลาง","ฉลอง","เกาะ","สมุย","พะงัน","ลันตา","เบตง","นราธิวาส","ยะลา","ปัตตานี","แม่ฮ่องสอน","อุ้มผาง","ธารโต","บันนังสตา","เบตง","เจาะไอร้อง","จะแนะ","สุไหงปาดี","สุไหงโกลก","สุคิริน","แว้ง","ศรีสาคร","รือเสาะ","ระแงะ","ตากใบ"];

function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
const thaiNumMap = {'\u0E50':'0','\u0E51':'1','\u0E52':'2','\u0E53':'3','\u0E54':'4','\u0E55':'5','\u0E56':'6','\u0E57':'7','\u0E58':'8','\u0E59':'9'};
function normalizeText(t){
  let s = t || '';
  for(const k in thaiNumMap){ s = s.split(k).join(thaiNumMap[k]); }
  return s;
}
function extractPhones(text){
  const m = normalizeText(text).match(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g) || [];
  const out = [];
  for(const p of m){ const c = p.replace(/[-\s]/g,''); if(c.length === 10 && !out.includes(c)) out.push(c); }
  return out;
}
function formatPhone(phone){
  if(!phone) return '08x-xxx-xxxx';
  const c = String(phone).replace(/[^0-9]/g,'');
  if(c.length !== 10) return c;
  return c.slice(0,3) + '-' + c.slice(3,6) + '-' + c.slice(6,10);
}
function extractCodes(text){
  const s = normalizeText(text);
  const codes = [];
  const re = /(A|B|D|\u0E40\u0E2D|\u0E1A\u0E35|\u0E14\u0E35|\u0E14)\s*0*(\d{1,3})/gi;
  let m;
  while((m = re.exec(s)) !== null){
    let letter = m[1].toUpperCase();
    if(letter === '\u0E40\u0E2D') letter = 'A';
    if(letter === '\u0E1A\u0E35') letter = 'B';
    if(letter === '\u0E14\u0E35' || letter === '\u0E14') letter = 'D';
    const num = m[2].padStart(2,'0');
    const code = letter + num;
    if(!codes.includes(code)) codes.push(code);
  }
  return codes;
}
function extractQty(text){
  const s = normalizeText(text);
  let m = s.match(/(?:รับ|เอา|เปลี่ยนเป็นรับ|เปลี่ยนเป็น|เพิ่มเป็น)\s*(\d+)\s*ชุด/);
  if(m) return parseInt(m[1],10);
  m = s.match(/(\d+)\s*ชุด/);
  if(m) return parseInt(m[1],10);
  return null;
}

function isCOD(text){
  const l = (text||'').toLowerCase();
  return l.includes('ปลายทาง') || l.includes('เก็บปลายทาง') || l.includes('cod') || l.includes('ปท') || l.includes('ปาย') || l.includes('ปลาย') || l.includes('ปลายทาว') || l.includes('ปายทาว') || l.includes('ปลายทอง') || l.includes('ปายทอง');
}
function isTransfer(text){
  const l = (text||'').toLowerCase();
  return l.includes('โอน');
}
function isBareConfirm(text){
  const s = (text||'').trim().toLowerCase().replace(/[.!?\s]+$/,'');
  return ['ได้','ได้จ้า','ได้จ้ะ','ได้ค่ะ','ได้ครับ','ได้เลย','ได้เลยจ้า','โอเค','โอเคจ้า','ตกลง','ตกลงจ้า','ครับ','ค่ะ','จ้า','สะดวก','สะดวกจ้า','สะดวกค่ะ','สะดวกครับ','เอา','เอาจ้า','เอาค่ะ','ได้จ่ะ'].includes(s);
}
function extractColors(text){
  if(!text) return [];
  let s = normalizeText(text).replace(/[\s,，、+\/\.]+/g, '');
  s = s.replace(/เอา|สี|ชุด|ค่ะ|ครับ|จ้า|นะ|คะ|เลย|ขอ|อยากได้|ได้เลย/g, '');
  const list = ['น้ำเงิน','น้ำตาล','ชมพูอ่อน','เขียวอ่อน','ฟ้าอ่อน','เหลืองอ่อน','ชมพู','เหลือง','แดง','ส้ม','ฟ้า','เขียว','ม่วง','ขาว','ดำ','เทา','ครีม','กรม'];
  const sorted = list.slice().sort(function(a,b){ return b.length - a.length; });
  const out = [];
  let i = 0;
  while(i < s.length){
    let found = null;
    for(const c of sorted){ if(s.slice(i, i+c.length) === c){ found = c; break; } }
    if(found){ out.push(found); i += found.length; } else { i++; }
  }
  return out;
}
function isRemote(address){
  if(!address) return false;
  if(address.includes('ภูเก็ต') || address.includes('เกาะ') || address.includes('สมุย') || address.includes('พะงัน')) return true;
  for(const d of REMOTE_DISTRICTS){ if(address.includes(d)) return true; }
  return false;
}
function calcTotal(qty, remote){
  const base = qty * 69;
  const shipping = qty >= 4 ? 0 : 50;
  const remoteFee = remote ? 50 : 0;
  return { base: base, shipping: shipping, remoteFee: remoteFee, total: base + shipping + remoteFee };
}
function productNameFromCodes(codes){
  if(!codes || !codes.length) return 'ชุดนอนแขนระบาย';
  let hasAB = false;
  let hasD = false;
  for(const c of codes){ if(c[0]==='A' || c[0]==='B') hasAB = true; if(c[0]==='D') hasD = true; }
  if(hasAB && hasD) return 'ชุดนอนแขนระบาย + ชุดเดรสคอกลม';
  if(hasD) return 'ชุดเดรสคอกลม';
  return 'ชุดนอนแขนระบาย';
}
function formatOrderSummary(order){
  const codesStr = order.codes && order.codes.length ? order.codes.join('+') : (order.colors && order.colors.length ? order.colors.join('+') : '');
  const prod = productNameFromCodes(order.codes);
  const total = order.total || 0;
  if(order.payment === 'transfer'){
    return (order.name||'') + '\n' + (order.phone||'') + '\n' + (order.address||'') + '\n\n***' + prod + ' ' + codesStr + ' รวม ' + order.qty + ' ชุด โอนเเล้ว';
  }
  let s = (order.name||'') + '\nCod ' + total + '\n' + (order.phone||'') + '\n' + (order.address||'');
  if(order.phone2){
    s += '\n\n***เบอร์สำรอง ' + order.phone2 + ' ' + prod + ' ' + codesStr + ' รวม ' + order.qty + ' ชุด=' + total + '.-ปท';
  } else {
    s += '\n\n***' + prod + ' ' + codesStr + ' รวม ' + order.qty + ' ชุด=' + total + '.-ปท';
  }
  return s;
}
async function getState(senderId){
  try{
    const data = await redis.get('chat:' + senderId);
    if(!data) return { history: [], order: { qty: 0, codes: [], stage: 'idle' } };
    if(Array.isArray(data)) return { history: data, order: { qty: 0, codes: [], stage: 'idle' } };
    let parsed = data;
    if(typeof data === 'string'){
      try{ parsed = JSON.parse(data); } catch(e){ return { history: [], order: { qty: 0, codes: [], stage: 'idle' } }; }
    }
    if(Array.isArray(parsed)) return { history: parsed, order: { qty: 0, codes: [], stage: 'idle' } };
    return { history: parsed.history || [], order: parsed.order || { qty: 0, codes: [], stage: 'idle' } };
  } catch(e){
    console.log('redis get error', e.message);
    return { history: [], order: { qty: 0, codes: [], stage: 'idle' } };
  }
}
async function saveState(senderId, state){
  try{
    await redis.set('chat:' + senderId, JSON.stringify({ history: state.history.slice(-10), order: state.order }), { ex: MEMORY_SECONDS });
  } catch(e){ console.log('redis save error', e.message); }
}
async function callGeminiText(userText, history){
  if(!GEMINI_API_KEY) throw new Error('no gemini key');
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents: history.map(function(h){ return { role: h.role, parts: [{ text: h.text }] }; }).concat([{ role: 'user', parts: [{ text: userText }] }]), generationConfig: { temperature: 0.8, maxOutputTokens: 500 } })
  });
  const data = await res.json();
  if(data.error){ console.log('gemini error', JSON.stringify(data.error)); throw new Error(data.error.message); }
  return data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] ? data.candidates[0].content.parts[0].text : null;
}
async function askAI(userText, history){
  try{
    const r = await callGeminiText(userText, history);
    if(r) return r;
  } catch(e){ console.log('gemini fail', e.message); }
  return 'เน็ตบอทสะดุดแป๊บนึง คุณพี่พิมพ์มาอีกรอบหน่อยนะจ้ะ😘';
}
async function readImageWithGemini(imageUrl){
  if(!GEMINI_API_KEY) return null;
  try{
    const imgRes = await fetch(imageUrl);
    const buf = globalThis.Buffer.from(await imgRes.arrayBuffer());
    const base64 = buf.toString('base64');
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'รูปนี้คือชุดนอนอะไร รหัสอะไรถ้ามองเห็น บอกสี ลาย ราคาคร่าวๆ ตามนี้ กระโจมอก 60 ชุดนอนแขนระบาย 69 เดรสคอกลม 69 ตอบสั้นๆ' }, { inlineData: { mimeType: 'image/jpeg', data: base64 } }] }] })
    });
    const data = await res.json();
    if(data.error) return null;
    return data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts ? data.candidates[0].content.parts[0].text : null;
  } catch(e){ console.log('read image fail', e.message); return null; }
}
async function readImageCodeWithGemini(imageUrl){
  if(!GEMINI_API_KEY) return null;
  try{
    const imgRes = await fetch(imageUrl);
    const buf = globalThis.Buffer.from(await imgRes.arrayBuffer());
    const base64 = buf.toString('base64');
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'รูปนี้คือสินค้าชุดนอน มีป้ายรหัสตัวอักษรสีแดงมุมบน เช่น A01 B03 D05 ให้ตอบแค่รหัสนั้นตัวเดียว เช่น A01 ถ้ามองไม่เห็นป้ายรหัสให้ตอบว่า NOCODE เท่านั้น ห้ามเดา ห้ามแต่งสีลาย' }, { inlineData: { mimeType: 'image/jpeg', data: base64 } }] }] })
    });
    const data = await res.json();
    if(data.error) return null;
    const txt = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts ? data.candidates[0].content.parts[0].text : '';
    const m = txt.match(/([ABD])\s*0*(\d{1,3})/i);
    if(!m) return null;
    const letter = m[1].toUpperCase();
    const num = m[2].padStart(2,'0');
    return letter + num;
  } catch(e){ console.log('read image code fail', e.message); return null; }
}
let LAST_EVENT = { pageId: '', senderId: '', time: '-', text: '-', count: 0 };
let LAST_PAGE_ID = '';
let STATS = { received: 0, sentImages: 0, skipped: 0 };
const STARTED_AT = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
const STARTED_MS = Date.now();
async function loadStats(){ try{ const d = await redis.get('bot:stats'); if(d){ const pr = (typeof d === 'string') ? JSON.parse(d) : d; if(pr && typeof pr.received === 'number') STATS = pr; } }catch(e){} }
async function saveStats(){ try{ await redis.set('bot:stats', JSON.stringify(STATS)); }catch(e){} }
async function checkUpstash(){ try{ const r = await redis.ping(); return (r === 'PONG' || !!r); }catch(e){ return false; } }
loadStats();
function escHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
async function sendText(senderId, text){
  console.log('[SEND] Page ID=' + (LAST_PAGE_ID || '-') + ' Sender ID=' + senderId + ' -> ' + String(text||'').slice(0,120).replace(/\n/g,' '));
  await fetch('https://graph.facebook.com/v19.0/me/messages?access_token=' + PAGE_ACCESS_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: { id: senderId }, message: { text: text.slice(0,1900) } }) });
}
async function sendImage(senderId, imageUrl){
  console.log('[SEND-IMAGE] Page ID=' + (LAST_PAGE_ID || '-') + ' Sender ID=' + senderId + ' -> ' + imageUrl);
  STATS.sentImages += 1; saveStats();
  await fetch('https://graph.facebook.com/v19.0/me/messages?access_token=' + PAGE_ACCESS_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: { id: senderId }, message: { attachment: { type: 'image', payload: { url: imageUrl, is_reusable: true } } } }) });
}
async function sendWelcomeSequence(senderId){
  console.log('sendWelcome BASE_URL=' + BASE_URL + ' images=' + IMAGE_ORDER.length);
  if(BASE_URL){
    for(const code of IMAGE_ORDER){
      try{ await sendImage(senderId, BASE_URL + '/images/' + code + '.jpg'); await sleep(800); } catch(e){ console.log('send image fail', code, e.message); }
    }
  }
  await sendText(senderId, MSG1); await sleep(500); await sendText(senderId, MSG2); await sleep(500); await sendText(senderId, MSG3);
}
async function sendClosing(senderId){
  await sendText(senderId, '\uD83D\uDCCCท่านที่สั่งเก็บปลายทาง และมีความรับผิดชอบในการรับสินค้า\uD83D\uDC9E\uD83D\uDC9E\n\nขอให้สุขภาพแข็งแรง ปลอดภัยจากสิ่งอันตรายทั้งปวง มีเงิน มีทองใช้ตลอด ขอให้เจริญ ยิ่งๆขึ้นไปค่า\uD83D\uDE4F\uD83D\uDE4F\uD83D\uDE4F😍😘');
  await sleep(500);
  try{ if(BASE_URL) await sendImage(senderId, BASE_URL + '/images/addline.jpg'); } catch(e){ console.log('addline fail', e.message); }
  await sleep(500);
  await sendText(senderId, 'แอดไลน์ เพิ่มเพื่อน \nรับโปรโมชั่นพิเศษ\u2728\u2728\n\nและอัพเดตลายๆใหม่ๆก่อนใครจ้ะ\u2764\u2764\u2764');
}
app.get('/', function(req,res){
  const upMin = Math.floor((Date.now() - STARTED_MS) / 60000);
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bot Check</title><style>body{font-family:sans-serif;max-width:640px;margin:24px auto;padding:0 16px;line-height:1.7}code{background:#f1f1f1;padding:2px 6px;border-radius:6px;word-break:break-all}.ok{color:#16a34a}.bad{color:#dc2626}.box{border:1px solid #ddd;border-radius:12px;padding:14px;margin:12px 0}h1{font-size:22px}</style></head><body>'
    + '<h1>Bot Check ✅</h1>'
    + '<div class="box"><b>Status:</b> <span class="ok">Bot is running</span><br><b>Started:</b> ' + escHtml(STARTED_AT) + ' (Bangkok)<br><b>Uptime:</b> ' + upMin + ' นาที<br><b>BASE_URL:</b> <code>' + escHtml(BASE_URL) + '</code></div>'
    + '<div class="box"><b>Page ID ล่าสุด:</b> <code>' + escHtml(LAST_EVENT.pageId || 'ยังไม่มีข้อความเข้า') + '</code><br><b>Sender ID ล่าสุด:</b> <code>' + escHtml(LAST_EVENT.senderId || 'ยังไม่มีข้อความเข้า') + '</code><br><b>ข้อความล่าสุด:</b> ' + escHtml(LAST_EVENT.text) + '<br><b>เวลา:</b> ' + escHtml(LAST_EVENT.time) + '<br><b>ข้อความทั้งหมด:</b> ' + LAST_EVENT.count + ' ข้อความ</div>'
    + '<div class="box"><b>Env check (โชว์แค่มี/ไม่มี ไม่โชว์ค่า):</b><br>PAGE_ACCESS_TOKEN: ' + (PAGE_ACCESS_TOKEN ? '<span class="ok">✅ มี</span>' : '<span class="bad">❌ ไม่มี</span>') + '<br>VERIFY_TOKEN: ' + (VERIFY_TOKEN ? '<span class="ok">✅ มี</span>' : '<span class="bad">❌ ไม่มี</span>') + '<br>UPSTASH_REDIS_REST_URL: ' + (process.env.UPSTASH_REDIS_REST_URL ? '<span class="ok">✅ มี</span>' : '<span class="bad">❌ ไม่มี</span>') + '<br>UPSTASH_REDIS_REST_TOKEN: ' + (process.env.UPSTASH_REDIS_REST_TOKEN ? '<span class="ok">✅ มี</span>' : '<span class="bad">❌ ไม่มี</span>') + '<br>GEMINI_API_KEY: ' + (GEMINI_API_KEY ? '<span class="ok">✅ มี</span>' : '<span class="bad">❌ ไม่มี</span>') + '</div>'
    + '<div class="box">เช็คแบบ JSON: <a href="/check">/check</a> &nbsp;|&nbsp; <a href="/health">/health</a> &nbsp;|&nbsp; <a href="/status">/status</a><br>ถ้า Page ID / Sender ID ขึ้นตรงนี้ แปลว่า webhook เข้าถึงบอทแล้ว</div>'
    + '<p><button onclick="location.reload()">🔄 รีเฟรช</button></p></body></html>';
  res.send(html);
});
app.get('/check', function(req,res){
  res.json({ ok: true, status: 'Bot is running', startedAt: STARTED_AT, uptimeMinutes: Math.floor((Date.now() - STARTED_MS) / 60000), baseUrl: BASE_URL, lastPageId: LAST_EVENT.pageId || null, lastSenderId: LAST_EVENT.senderId || null, lastText: LAST_EVENT.text, lastTime: LAST_EVENT.time, totalMessages: LAST_EVENT.count, env: { hasPageAccessToken: !!PAGE_ACCESS_TOKEN, hasVerifyToken: !!VERIFY_TOKEN, hasUpstashUrl: !!process.env.UPSTASH_REDIS_REST_URL, hasUpstashToken: !!process.env.UPSTASH_REDIS_REST_TOKEN, hasGeminiKey: !!GEMINI_API_KEY } });
});
app.get('/health', function(req,res){ res.json({ ok: true, uptimeMinutes: Math.floor((Date.now() - STARTED_MS) / 60000) }); });
app.get('/status', function(req,res){
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>เช็คบอทชุดนอน</title>'
    + '<style>body{font-family:sans-serif;max-width:720px;margin:0 auto;padding:24px 20px;line-height:1.8;color:#111}h1{font-size:28px;margin:0 0 8px}h2{font-size:22px;margin:28px 0 8px}hr{border:none;border-top:1px solid #ccc;margin:24px 0}input{width:100%;box-sizing:border-box;padding:12px 14px;font-size:16px;border:1px solid #999;border-radius:4px;margin:12px 0}button{background:#0b7cff;color:#fff;border:none;padding:12px 22px;font-size:17px;font-weight:bold;border-radius:8px;cursor:pointer}#result{background:#f1f1f1;border-radius:8px;padding:12px 14px;margin:16px 0;white-space:pre-wrap;word-break:break-all;min-height:44px}a{color:#5b2ee5}</style></head><body>'
    + '<h1>เช็คบอทชุดนอน</h1>'
    + '<p><b>Upstash ต่อติด:</b> <span id="upstash">กำลังเช็ค...</span></p>'
    + '<p><b>Page ID ล่าสุด:</b> <span id="pageId">-</span></p>'
    + '<p><b>Sender ID ล่าสุด:</b> <span id="senderId">-</span></p>'
    + '<p><b>รับข้อความแล้ว:</b> <span id="received">0</span> | <b>ส่งรูปแล้ว:</b> <span id="sentImages">0</span> | <b>ข้ามไม่ส่งซ้ำ:</b> <span id="skipped">0</span></p>'
    + '<hr>'
    + '<h2>เช็คลูกค้า 1 คน</h2>'
    + '<p>ก๊อป Sender ID จากใน Log มาใส่ตรงนี้ครับ</p>'
    + '<input id="sid" placeholder="ใส่ Sender ID เช่น 25344036905188192" inputmode="numeric">'
    + '<br><button onclick="checkOne()">เช็คเลย</button>'
    + '<div id="result">ยังไม่ได้เช็ค</div>'
    + '<p><a href="#" onclick="checkUpstashLink(event)">เช็ค Upstash</a></p>'
    + '<script>'
    + 'async function loadData(){ try{ const r = await fetch("/status/data"); const d = await r.json(); document.getElementById("upstash").textContent = d.upstashConnected ? "ใช่" : "ไม่ใช่"; document.getElementById("pageId").textContent = d.lastPageId || "-"; document.getElementById("senderId").textContent = d.lastSenderId || "-"; document.getElementById("received").textContent = d.received; document.getElementById("sentImages").textContent = d.sentImages; document.getElementById("skipped").textContent = d.skipped; }catch(e){ document.getElementById("upstash").textContent = "เช็คไม่ได้"; } }'
    + 'async function checkOne(){ const sid = document.getElementById("sid").value.trim(); const box = document.getElementById("result"); if(!sid){ box.textContent = "ใส่ Sender ID ก่อนจ้า"; return; } box.textContent = "กำลังเช็ค..."; try{ const r = await fetch("/status/customer?senderId=" + encodeURIComponent(sid)); const d = await r.json(); if(!d.found){ box.textContent = "ไม่เจอ Sender ID นี้ใน Upstash\nอาจยังไม่เคยทัก หรือครบ 72 ชม. แล้วโดนลบความจำ"; return; } const o = d.order || {}; let s = "เจอแล้ว ✅\nSender ID: " + d.senderId + "\nข้อความคุยแล้ว: " + d.historyCount + " ข้อความ\nStage: " + (o.stage || "idle") + "\n"; s += "ชื่อ: " + (o.name || "-") + "\nเบอร์: " + (o.phone || "-") + " | เบอร์สำรอง: " + (o.phone2 || "-") + "\nที่อยู่: " + (o.address || "-") + "\n"; s += "จำนวน: " + (o.qty || 0) + " ชุด | รหัส: " + ((o.codes||[]).join("+") || "-") + " | สี: " + ((o.colors||[]).join("+") || "-") + "\nยอด: " + (o.total || 0) + ".- | จ่าย: " + (o.payment || "-") + " | ห่างไกล: " + (o.remote ? "ใช่ +50" : "ไม่") + "\n"; s += "ข้อความล่าสุด: " + (d.lastText || "-"); box.textContent = s; }catch(e){ box.textContent = "เช็คไม่ได้ ลองใหม่นะ"; } }'
    + 'async function checkUpstashLink(e){ if(e) e.preventDefault(); const box = document.getElementById("result"); box.textContent = "กำลังเช็ค Upstash..."; try{ const r = await fetch("/status/upstash"); const d = await r.json(); box.textContent = d.upstashConnected ? "Upstash ต่อติด ✅\nPing: " + d.ping : "Upstash ต่อไม่ติด ❌\n" + (d.error || ""); loadData(); }catch(err){ box.textContent = "เช็ค Upstash ไม่ได้"; } }'
    + 'loadData();'
    + '</script></body></html>';
  res.send(html);
});
app.get('/status/data', async function(req,res){
  const up = await checkUpstash();
  res.json({ ok: true, upstashConnected: up, lastPageId: LAST_EVENT.pageId || null, lastSenderId: LAST_EVENT.senderId || null, lastText: LAST_EVENT.text, lastTime: LAST_EVENT.time, received: STATS.received, sentImages: STATS.sentImages, skipped: STATS.skipped });
});
app.get('/status/upstash', async function(req,res){
  try{ const r = await redis.ping(); res.json({ ok: true, upstashConnected: true, ping: String(r) }); }
  catch(e){ res.json({ ok: false, upstashConnected: false, error: e.message }); }
});
app.get('/status/customer', async function(req,res){
  const sid = String(req.query.senderId || '').trim();
  if(!sid) return res.json({ found: false, error: 'no senderId' });
  try{
    const data = await redis.get('chat:' + sid);
    if(!data) return res.json({ found: false, senderId: sid });
    let parsed = data;
    if(typeof data === 'string'){ try{ parsed = JSON.parse(data); }catch(e){ parsed = null; } }
    if(!parsed) return res.json({ found: false, senderId: sid });
    if(Array.isArray(parsed)) return res.json({ found: true, senderId: sid, historyCount: parsed.length, lastText: (parsed[parsed.length-1] && parsed[parsed.length-1].text) || '-', order: { qty: 0, codes: [], stage: 'idle' } });
    const hist = parsed.history || [];
    res.json({ found: true, senderId: sid, historyCount: hist.length, lastText: (hist[hist.length-1] && hist[hist.length-1].text) || '-', order: parsed.order || { qty: 0, codes: [], stage: 'idle' } });
  }catch(e){ res.json({ found: false, senderId: sid, error: e.message }); }
});
app.get('/webhook', function(req,res){
  const mode = req.query['hub.mode']; const token = req.query['hub.verify_token']; const challenge = req.query['hub.challenge'];
  if(mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});
app.post('/webhook', async function(req,res){
  res.status(200).send('EVENT_RECEIVED');
  try{
    const entry = req.body.entry && req.body.entry[0];
    const messaging = entry && entry.messaging && entry.messaging[0];
    if(!messaging || !messaging.sender || !messaging.sender.id) return;
    const senderId = messaging.sender.id;
    const pageId = (messaging.recipient && messaging.recipient.id) ? messaging.recipient.id : '';
    LAST_PAGE_ID = pageId || LAST_PAGE_ID;
    const _inText = (messaging.message && messaging.message.text) ? messaging.message.text : (messaging.message && messaging.message.attachments ? '[ส่งรูปมา]' : '[postback/ไฟล์]');
    LAST_EVENT.count += 1;
    STATS.received += 1; saveStats();
    LAST_EVENT.pageId = pageId;
    LAST_EVENT.senderId = senderId;
    LAST_EVENT.time = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
    LAST_EVENT.text = _inText.slice(0,200);
    console.log('[INCOMING] Page ID=' + (pageId || '-') + ' Sender ID=' + senderId + ' text=' + _inText.slice(0,120).replace(/\n/g,' '));
    const state = await getState(senderId);
    const history = state.history;
    const order = state.order;
    const _resetRaw = (messaging.message && messaging.message.text) ? messaging.message.text : '';
    const _resetLower = _resetRaw.toLowerCase();
    if(_resetLower.includes('ล้างความจำ') || _resetLower.includes('รีเซ็ต') || _resetLower.includes('รีเซต') || _resetLower === 'reset' || _resetLower.includes('เริ่มใหม่') || _resetLower.includes('เริ่มไหม่') || _resetLower.includes('เริมใหม่')){
      try{ await redis.del('chat:' + senderId); } catch(e){ console.log('del error', e.message); }
      state.history = [];
      state.order = { qty: 0, codes: [], stage: 'idle' };
      await sendText(senderId, 'ล้างความจำแล้วจ้า เริ่มใหม่นะจ้ะคุณพี่😘');
      await sendWelcomeSequence(senderId);
      state.history.push({ role: 'user', text: _resetRaw }, { role: 'model', text: '[เริ่มใหม่ - ส่งรูปใหม่ทั้งหมด 18 รูป + โปรโมชั่น 3 ก้อน]' });
      await saveState(senderId, state);
      return;
    }
    if(messaging.message && messaging.message.attachments && messaging.message.attachments.length){
      const imgs = messaging.message.attachments.filter(function(a){ return a.type === 'image'; });
      if(imgs.length){
        if(!order.pendingImageReply){
          order.pendingImageReply = true;
          order.imageBatch = [];
          await saveState(senderId, state);
        }
        for(const att of imgs){
          const code = await readImageCodeWithGemini(att.payload.url);
          if(code && !(order.codes || []).includes(code)){
            if(!order.codes) order.codes = [];
            order.codes.push(code);
            if(!order.imageBatch) order.imageBatch = [];
            order.imageBatch.push(code);
          }
          order.lastImageAt = Date.now();
          await saveState(senderId, state);
        }
        setTimeout(async function(){
          try{
            const fresh = await getState(senderId);
            const o = fresh.order;
            if(!o.pendingImageReply) return;
            if(Date.now() - (o.lastImageAt || 0) < 3500) return;
            if(!o.codes || !o.codes.length){
              o.pendingImageReply = false;
              await saveState(senderId, fresh);
              return await sendText(senderId, 'รูปนี้ชัดมากจ้ะคุณพี่ คุณพี่ชอบตัวนี้ใช่ไหมจ้ะ บอกเลขรหัสมาหน่อยนะจ้ะ เช่น A01');
            }
            o.qty = o.codes.length;
            const calc = calcTotal(o.qty, o.remote);
            o.total = calc.total;
            const freeTxt = o.qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
            const prod = productNameFromCodes(o.codes);
            const reply = prod + ' ' + o.codes.join('+') + ' รวม ' + o.qty + ' ชุด = ' + calc.total + '.-' + freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
            o.pendingImageReply = false;
            o.imageBatch = [];
            o.stage = 'await_address';
            fresh.history.push({ role: 'user', text: '[ส่งรูปมา ' + o.codes.length + ' รูป]' }, { role: 'model', text: reply });
            await saveState(senderId, fresh);
            await sendText(senderId, reply);
          } catch(e){ console.log('image batch error', e.message); }
        }, 4000);
        return;
      }
    }
    const userText = messaging.message && messaging.message.text;
    if(!userText) return;
    const lower = userText.toLowerCase();
    const _trimmed = userText.trim();
    const _isDotOnly = /^[.\s…!?:;]+$/.test(_trimmed);
    const _isShortGreeting = ['สวัสดี','hi','hello','สนใจ','ดูหน่อย','มีอะไรบ้าง','ขอดูหน่อย','สวัสดีค่ะ','สวัสดีครับ','ทัก','.','..','...'].some(function(k){ return _trimmed.toLowerCase() === k; });
    const _isSingleLetterFirst = ['A','B','D'].includes(_trimmed.toUpperCase());
    const wantsImages = ['ขอดูรูป','ดูสินค้า','ขอดูสินค้า','ดูชุด'].some(function(k){ return lower.includes(k); }) || _isDotOnly || _isShortGreeting;
    const isWelcome = (history.length === 0 && !_isSingleLetterFirst) || wantsImages;
    if(isWelcome){
      await sendWelcomeSequence(senderId);
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งรูป + โปรโมชั่น 3 ก้อน]' });
      await saveState(senderId, state);
      return;
    }
    STATS.skipped += 1; saveStats();
    if(_isSingleLetterFirst){
      const _prod = _trimmed.toUpperCase() === 'D' ? 'ชุดเดรสคอกลม' : 'ชุดนอนแขนระบาย';
      const _replyLetter = 'ได้จ้า อยากได้ ' + _prod + ' รหัส ' + _trimmed.toUpperCase() + ' ตัวไหนดีจ้ะ😘\n\nพิมพ์มาแบบ ' + _trimmed.toUpperCase() + '01 แบบนี้ได้เลยจ้า\n\nคุณพี่รับกี่ชุดดีจ้ะ😘';
      history.push({ role: 'user', text: userText }, { role: 'model', text: _replyLetter }); await saveState(senderId, state); return await sendText(senderId, _replyLetter);
    }
    if(isCOD(userText)){
      order.payment = 'cod';
      if(!order.phone || !order.address){
        const replyNeedAddr = 'ได้จ้า เก็บปลายทางนะจ้ะ😘\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘';
        order.stage = 'await_address';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าพิมพ์ ปท -> ปลายทาง ขอที่อยู่]' }); await saveState(senderId, state); return await sendText(senderId, replyNeedAddr);
      }
      order.stage = 'await_phone_confirm';
      await sendText(senderId, 'ได้จ้า เก็บปลายทางต้องติดต่อได้นะจ้ะ😘'); await sleep(400);
      await sendText(senderId, formatPhone(order.phone) + '\n\n👆👆รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ🥰');
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าพิมพ์ ปท -> ปลายทาง ส่งเช็คเบอร์]' }); await saveState(senderId, state); return;
    }
    if(isTransfer(userText) && (order.stage === 'await_payment' || order.stage === 'await_address' || order.stage === 'idle' || !order.stage)){
      if(order.qty && order.phone){
        order.payment = 'transfer'; order.stage = 'await_transfer_confirm';
        const totalT = order.total || 0;
        await sendText(senderId, 'ได้จ้า'); await sleep(400);
        await sendText(senderId, 'ธนาคาร ออมสิน ▶\n020475444160\nพิพัฒน์ รู้ประกอบกิจ✅'); await sleep(400);
        await sendText(senderId, 'ยอด ' + totalT + '.-จ้า'); await sleep(400);
        await sendText(senderId, 'กราบขอบพระคุณที่ให้ความไว้วางใจค่า😘');
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งเลขบัญชีโอนเงิน]' }); await saveState(senderId, state); return;
      }
    }
    if(lower.includes('มีค่าส่ง') || lower.includes('ค่าส่งเท่า') || lower.includes('ค่าส่งกี่') || lower.includes('ค่าส่งไหม') || lower.includes('ค่าส่งมั้ย') || lower.includes('เสียค่าส่ง') || lower.includes('จ่ายค่าส่ง') || lower.includes('ค่าส่งด้วย') || lower.includes('ส่งฟรี') || lower.includes('กี่ชุดส่งฟรี') || lower.includes('กี่ชุดถึงส่งฟรี') || lower.includes('กี่ชุดถึงจะส่งฟรี') || lower.includes('ส่งฟรีหรือ') || lower.includes('ฟรีค่าส่ง') || lower.includes('ค่าส่ง')){
      await sendText(senderId, '4 ชุดส่งให้ฟรีจ้า');
      await sleep(400);
      if((order.qty && order.qty > 0) || (order.codes && order.codes.length) || (order.colors && order.colors.length)){
        const _qty = order.qty || (order.codes && order.codes.length) || (order.colors && order.colors.length) || 0;
        const _calc = calcTotal(_qty, order.remote);
        order.total = _calc.total;
        let _prod = 'ชุดนอนแขนระบาย';
        let _codesStr = '';
        if(order.codes && order.codes.length){ _prod = productNameFromCodes(order.codes); _codesStr = order.codes.join('+'); }
        else if(order.colors && order.colors.length){ _codesStr = order.colors.join('+'); }
        const _freeTxt = _qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
        const _reply2 = _prod + ' ' + _codesStr + ' รวม ' + _qty + ' ชุด = ' + _calc.total + '.-' + _freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
        order.stage = 'await_address';
        await sendText(senderId, _reply2);
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ตอบค่าส่ง 2 ก้อน - มีออเดอร์แล้ว] 4 ชุดส่งให้ฟรีจ้า / ' + _reply2 }); await saveState(senderId, state); return;
      }
      await sendText(senderId, 'คุณพี่รับกี่ชุดดีจ้ะ😘');
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ตอบค่าส่ง 2 ก้อน] 4 ชุดส่งให้ฟรีจ้า / คุณพี่รับกี่ชุดดีจ้ะ😘' }); await saveState(senderId, state); return;
    }
    if(lower.includes('กี่ชุดส่งฟรี') || lower.includes('ส่งฟรีกี่ชุด') || lower.includes('กี่ชุดถึงส่งฟรี')){
      const reply = '4 ชุดส่งฟรีจ้า คุณพี่รับกี่ชุดดีจ้ะ😘';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(lower.includes('ส่งขนส่งอะไร') || lower.includes('ขนส่งอะไร') || lower.includes('ส่งของอะไร')){
      const reply = 'J&T จ้าคุณพี่😘';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(lower.includes('แจ้งที่อยู่') || lower.includes('ขอแจ้งชื่อ') || lower.includes('แจ้งชื่อและเบอร์')){
      const reply = 'ได้เลยจ้า ส่งมาได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(order.stage === 'await_phone_confirm'){
      if(isBareConfirm(userText) || lower.includes('ถูกต้อง') || lower.includes('ถูกจ้า') || lower.includes('ใช่')){
        const summary = formatOrderSummary(order);
        await sendText(senderId, summary); await sleep(600);
        order.stage = 'done';
        history.push({ role: 'user', text: userText }, { role: 'model', text: summary }); await saveState(senderId, state);
        return await sendClosing(senderId);
      }
      const phones = extractPhones(userText);
      if(phones.length){
        const sentPhone = phones[0];
        if(phones.length >= 2 && !order.phone2) order.phone2 = phones[1];
        if(sentPhone === order.phone || phones.includes(order.phone)){
          const summary = formatOrderSummary(order);
          await sendText(senderId, summary); await sleep(600);
          order.stage = 'done';
          history.push({ role: 'user', text: userText }, { role: 'model', text: summary }); await saveState(senderId, state);
          return await sendClosing(senderId);
        } else {
          const reply = 'เบอร์ที่ส่งมาไม่ตรงกับที่แจ้งตอนแรกจ้า รบกวนส่งเบอร์ ' + order.phone + ' อีกทีนะจ้ะ';
          history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
        }
      }
    }
    if(order.stage === 'await_payment' || order.stage === 'await_address'){
      if(lower.includes('โอน')){
        order.payment = 'transfer'; order.stage = 'await_transfer_confirm';
        const total = order.total || 0;
        await sendText(senderId, 'ได้จ้า'); await sleep(400);
        await sendText(senderId, 'ธนาคาร ออมสิน \u25b6\n020475444160\nพิพัฒน์ รู้ประกอบกิจ\u2705'); await sleep(400);
        await sendText(senderId, 'ยอด ' + total + '.-จ้า'); await sleep(400);
        await sendText(senderId, 'กราบขอบพระคุณที่ให้ความไว้วางใจค่า😘');
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งเลขบัญชีโอนเงิน]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('ปลายทาง') || lower.includes('cod') || lower.includes('เก็บปลายทาง') || lower.includes('ปท') || lower.includes('ปาย') || lower.includes('ปลาย')){
        order.payment = 'cod'; order.stage = 'await_phone_confirm';
        await sendText(senderId, 'ได้จ้า เก็บปลายทางต้องติดต่อได้นะจ้ะ😘'); await sleep(400);
        const p = formatPhone(order.phone);
        await sendText(senderId, p + '\n\n\uD83D\uDC46\uD83D\uDC46รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ🥰');
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งขั้นตอนปลายทาง]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('ไม่สะดวก')){
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าไม่สะดวก - ไม่ตอบ]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('สะดวก')){
        const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
    }
    if(order.stage === 'await_transfer_confirm' && (lower.includes('โอนแล้ว') || lower.includes('โอนเเล้ว'))){
      const summary = formatOrderSummary(order);
      await sendText(senderId, summary); await sleep(600);
      order.stage = 'done';
      history.push({ role: 'user', text: userText }, { role: 'model', text: summary }); await saveState(senderId, state);
      return await sendClosing(senderId);
    }
    const phonesInMsg = extractPhones(userText);
    const _hasAddrMark = userText.includes('ม.') || userText.includes('ต.') || userText.includes('อ.') || userText.includes('จ.') || userText.includes('บ้าน') || userText.includes('ซอย') || userText.includes('ถนน') || /\d{5}/.test(userText);
    const _looksAddrNoPhone = phonesInMsg.length === 0 && _hasAddrMark && (userText.split('\n').length >= 2 || userText.length > 20) && !isCOD(userText) && !isTransfer(userText) && order.stage !== 'await_payment' && order.stage !== 'await_phone_confirm';
    if(_looksAddrNoPhone){
      const _lines = userText.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
      let _name = order.name || '';
      if(_lines.length){
        const _first = _lines[0].replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g,'').trim();
        if(_first && !_first.match(/^\d/)) _name = _first;
      }
      order.name = _name;
      if(_lines.length >= 2) order.address = _lines.slice(1).join(' ').trim();
      else order.address = userText.replace(_name,'').trim();
      order.stage = 'await_phone';
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ที่อยู่มาแต่ไม่มีเบอร์ - ถามเบอร์]' }); await saveState(senderId, state);
      return await sendText(senderId, 'ขอเบอร์มือถือด้วยจ้า😘');
    }
    if(order.stage === 'await_phone' && phonesInMsg.length > 0){
      order.phone = phonesInMsg[0]; if(phonesInMsg[1]) order.phone2 = phonesInMsg[1];
      if(!order.name){
        order.stage = 'await_address';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ได้เบอร์แล้ว ขาดชื่อ - ถามชื่อ]' }); await saveState(senderId, state);
        return await sendText(senderId, 'ขอชื่อด้วยจ้า😘');
      }
      if(!order.address){
        order.stage = 'await_address';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ได้เบอร์แล้ว ขาดที่อยู่ - ถามที่อยู่]' }); await saveState(senderId, state);
        return await sendText(senderId, 'ขอที่อยู่ด้วยจ้า😘');
      }
      const _remote2 = isRemote(order.address || userText);
      order.remote = _remote2;
      if(_remote2){
        const _base2 = calcTotal(order.qty || 4, false).total;
        const _new2 = calcTotal(order.qty || 4, true).total;
        order.total = _new2;
        const _reply2 = 'ขออภัยค่า อำเภอ ที่คุณพี่อยู่เป็นพื้นที่ห่างไกล จะ+50.-\n\n' + _base2 + '+50=' + _new2 + '.-ค่า\nคุณพี่สะดวกไหมจ้ะ';
        order.stage = 'await_payment';
        history.push({ role: 'user', text: userText }, { role: 'model', text: _reply2 }); await saveState(senderId, state); return await sendText(senderId, _reply2);
      }
      order.stage = 'await_payment';
      history.push({ role: 'user', text: userText }, { role: 'model', text: 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘' }); await saveState(senderId, state); return await sendText(senderId, 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘');
    }
    const looksLikeAddress = phonesInMsg.length > 0 && (userText.includes('ม.') || userText.includes('ต.') || userText.includes('อ.') || userText.includes('จ.') || userText.includes('บ้าน') || /\d{5}/.test(userText) || userText.split('\n').length >= 2);
    if(looksLikeAddress){
      const lines = userText.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
      let name = order.name || '';
      if(lines.length){
        const first = lines[0].replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g,'').trim();
        if(first && !first.match(/^\d/)) name = first;
      }
      order.name = name; order.phone = phonesInMsg[0]; if(phonesInMsg[1]) order.phone2 = phonesInMsg[1];
      if(lines.length >= 3) order.address = lines.slice(1).join(' ').replace(order.phone,'').replace(/\(?\d{5}\)?/,'').trim();
      else order.address = userText.replace(name,'').replace(order.phone,'').trim();
      if(!order.name){
        order.stage = 'await_address';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ที่อยู่มาแต่ขาดชื่อ - ถามชื่อ]' }); await saveState(senderId, state);
        return await sendText(senderId, 'ขอชื่อด้วยจ้า😘');
      }
      if(!order.address){
        order.stage = 'await_address';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ที่อยู่มาแต่ขาดที่อยู่ - ถามที่อยู่]' }); await saveState(senderId, state);
        return await sendText(senderId, 'ขอที่อยู่ด้วยจ้า😘');
      }
      const remote = isRemote(userText);
      order.remote = remote;
      if(remote){
        const baseTotal = order.total || calcTotal(order.qty || 4, false).total;
        const newTotal = baseTotal + 50;
        order.total = newTotal;
        const reply = 'ขออภัยค่า อำเภอ ที่คุณพี่อยู่เป็นพื้นที่ห่างไกล จะ+50.-\n\n' + baseTotal + '+50=' + newTotal + '.-ค่า\nคุณพี่สะดวกไหมจ้ะ';
        order.stage = 'await_payment';
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
      const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
      order.stage = 'await_payment';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    const codes = extractCodes(userText);
    if(codes.length){
      order.codes = codes; order.qty = codes.length;
      const calc = calcTotal(order.qty, order.remote);
      order.total = calc.total;
      const prod = productNameFromCodes(codes);
      const reply = 'ได้เลยจ้า\n' + prod + ' ' + codes.join('+') + ' รวม ' + order.qty + ' ชุด=' + calc.total + '.-จ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      order.stage = 'await_address';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    const _colors = extractColors(userText);
    const _hasCodesInMsg = extractCodes(userText).length > 0;
    if(_colors.length && !_hasCodesInMsg && !isCOD(userText) && !isTransfer(userText)){
      order.colors = _colors;
      order.qty = _colors.length;
      let _prodName = 'ชุดนอนแขนระบาย';
      if(order.codes && order.codes.length && productNameFromCodes(order.codes).includes('เดรส')) _prodName = 'ชุดเดรสคอกลม';
      const _calc = calcTotal(order.qty, order.remote);
      order.total = _calc.total;
      const _freeTxt = order.qty >= 4 ? 'ส่งฟรีค่า' : 'จ้า';
      const _replyColor = _prodName + ' ' + _colors.join('+') + '  รวม ' + order.qty + ' ชุด = ' + _calc.total + '.-' + _freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
      order.stage = 'await_address';
      history.push({ role: 'user', text: userText }, { role: 'model', text: _replyColor }); await saveState(senderId, state); return await sendText(senderId, _replyColor);
    }
    const qty = extractQty(userText);
    if(qty){
      order.qty = qty;
      if(order.codes && order.codes.length) order.qty = order.codes.length;
      const calc = calcTotal(order.qty, order.remote);
      order.total = calc.total;
      let reply = '';
      if(order.codes && order.codes.length){
        const prod = productNameFromCodes(order.codes);
        reply = 'ได้เลยจ้า\n' + prod + ' ' + order.codes.join('+') + ' รวม ' + order.qty + ' ชุด=' + calc.total + '.-จ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      } else if(qty >= 4){
        reply = 'ได้เลยจ้า ' + calc.total + '.-ส่งฟรีจ้า😘\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      } else {
        reply = (qty*69+50) + '.-จ้า\n\nแจ้งสี(กรณีที่ลค.ยังไม่ได้แจ้งสี) และที่อยู่ได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      }
      order.stage = 'await_address';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(lower.includes('ราคา') && lower.includes('รวมส่ง')){
      const reply = 'ใช่จ้า';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    const reply = await askAI(userText, history);
    history.push({ role: 'user', text: userText }, { role: 'model', text: reply });
    await saveState(senderId, state);
    await sendText(senderId, reply);
  } catch(e){ console.log('webhook error', e.message); }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', function(){ console.log('Running on ' + PORT + ' BASE_URL=' + BASE_URL + ' hasToken=' + (!!PAGE_ACCESS_TOKEN) + ' hasGemini=' + (!!GEMINI_API_KEY)); console.log('Web check: ' + BASE_URL + '/  | JSON: ' + BASE_URL + '/check  | Status: ' + BASE_URL + '/status'); });
