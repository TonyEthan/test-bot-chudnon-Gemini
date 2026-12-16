const express = require('express');
const path = require('path');
const { Redis } = require('@upstash/redis');
const app = express();
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'images')));

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'test1234';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const BASE_URL = (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
const redis = Redis.fromEnv();
const MEMORY_SECONDS = 72 * 60 * 60;

const IMAGE_ORDER = ['a01','a03','a09','a11','b01','b03','b05','b07','d01','d03','d05','d07','dressmix','krajom1','review1','review2','review3','review4'];

const MSG1 = "ชุดนอนแขนระบาย \u2705\nผ้านิ่มใส่สบาย สีไม่ตก \n\u25b6 มีกระเป๋า 2 ข้างใส่ของได้จริง\n\u25b6 อกฟรีไซส์ 34 ยืดได้ถึง 52 นิ้ว\n\u25b6 ความยาว 42 นิ้ว \n\n2 ชุด 69x2=138 +ค่าส่ง 50.-\n4 ชุด 69x4=276.- ส่งฟรี\u2728\n10 ชุด 69x10=690.-ส่งฟรี\u2728\u2728\nปลายทางไม่บวกเพิ่ม\u2705\n\nด่วน\u2757\u2757สินค้ามีจำนวนจำกัด";
const MSG2 = "คละรวมกันได้นะจ้ะ\u2764\u2764\n\u25b6 ชุดกระโจมอก 60.-\n\u25b6 ชุดนอนแขนระบาย 69.-\n\u25b6 ชุดเดรสคอกลม 69.-\n\n4 ชุดขึ้นไปส่งฟรี \u2705\u2728";
const MSG3 = "คุณพี่รับกี่ชุดดีจ้ะ\uD83D\uDE18";

const SYSTEM_PROMPT = "คุณเป็นแอดมินร้านชุดนอน ตอบภาษาไทย สุภาพ เรียกลูกค้าว่า คุณพี่ เท่านั้น ห้ามเรียก ลูก หนูๆ เธอ ตัวเอง ห้ามใช้คำว่า จัดไป๊ะ อ่านหนังสือออกไหม ถามแปลก ปิดการขายจ้าแม่ ยั่วๆ ห้ามแซ่บ ดุ ตลก ห้ามแต่งประโยคเอง ให้ตอบตามสคริปต์ร้านเท่านั้น สินค้า: กระโจมอก 60, ชุดนอนแขนระบาย 69, ชุดเดรสคอกลม 69, คละได้ 4 ชุดขึ้นไปส่งฟรี รหัส A และ B คือ ชุดนอนแขนระบาย, รหัส ด คือ ชุดเดรสคอกลม ปท. ปท ปายทอง ปายทาง หมายถึง เก็บเงินปลายทาง ตอบสั้น กระชับ";

const REMOTE_DISTRICTS = ["เกาะช้าง","ทองผาภูมิ","สังขละบุรี","อมก๋อย","ดอยเต่า","ฮอด","สะเมิง","แม่แจ่ม","จอมทอง","กัลยาณิวัฒนา","เวียงแหง","ขุนตาล","เวียงแก่น","เวียงป่าเป้า","แม่สรวย","ปางมะผ้า","สบเมย","แม่ลาน้อย","แม่สะเรียง","ปาย","ขุนยวม","แม่พริก","เถิน","ทุ่งหัวช้าง","บ่อเกลือ","เชียงม่วน","อุ้มผาง","น้ำหนาว","เกาะลันตา","เมืองกระบี่","เกาะยาว","ตะกั่วทุ่ง","ตะกั่วป่า","เกาะพะงัน","เกาะสมุย","เมืองภูเก็ต","ภูเก็ต","กะทู้","ถลาง","ธารโต","บันนังสตา","เบตง","เจาะไอร้อง","จะแนะ","สุไหงปาดี","สุไหงโกลก","สุคิริน","แว้ง","ศรีสาคร","รือเสาะ","ระแงะ","ตากใบ"];

function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
const thaiNumMap = {'\u0E50':'0','\u0E51':'1','\u0E52':'2','\u0E53':'3','\u0E54':'4','\u0E55':'5','\u0E56':'6','\u0E57':'7','\u0E58':'8','\u0E59':'9'};
function normalizeText(t){
  let s = t || '';
  for(const k in thaiNumMap){ s = s.split(k).join(thaiNumMap[k]); }
  return s;
}
function extractPhones(text){
  const m = normalizeText(text).match(/0\d[-\s]?\d{3}[-\s]?\d{4}/g) || [];
  const out = [];
  for(const p of m){ const c = p.replace(/[-\s]/g,''); if(!out.includes(c)) out.push(c); }
  return out;
}
function extractCodes(text){
  const s = normalizeText(text);
  const codes = [];
  const re = /(A|B|D|\u0E40\u0E2D|\u0E1A\u0E35|\u0E14\u0E35|\u0E14|\u0E04|\u0E15)\s*0*(\d{1,3})/gi;
  let m;
  while((m = re.exec(s)) !== null){
    let letter = m[1].toUpperCase();
    if(letter === '\u0E40\u0E2D') letter = 'A';
    if(letter === '\u0E1A\u0E35') letter = 'B';
    if(letter === '\u0E14\u0E35' || letter === '\u0E14' || letter === '\u0E04' || letter === '\u0E15') letter = 'D';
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
function isRemote(address){
  if(!address) return false;
  const raw = String(address);
  const norm = raw.replace(/[\s\.\-]/g,'');
  for(const d of REMOTE_DISTRICTS){
    const dn = d.replace(/[\s\.\-]/g,'');
    if(raw.includes(d) || norm.includes(dn)) return true;
  }
  if(raw.includes('ภูเก็ต') || norm.includes('ภูเก็ต')) return true;
  return false;
}
function isCODChoice(lower){
  if(!lower) return false;
  if(lower.includes('ปลายทาง') || lower.includes('cod') || lower.includes('เก็บปลายทาง') || lower.includes('ปายทอง') || lower.includes('ปายทาง')) return true;
  const s = String(lower).trim();
  if(s === 'ปท' || s === 'ปท.' || s === 'ปทจ้า' || s === 'ปทครับ' || s === 'ปทค่ะ') return true;
  if(/[^\u0E00-\u0E7F]ปท[^\u0E00-\u0E7F]/.test(' ' + s + ' ')) return true;
  if(s.startsWith('ปท.') || s.startsWith('ปท ') || s.endsWith(' ปท') || s.endsWith(' ปท.')) return true;
  if(s.startsWith('ปทจ้า') || s.startsWith('ปทครับ') || s.startsWith('ปทค่ะ') || s.startsWith('เอาปท') || s.startsWith('เอา ปท')) return true;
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
function displayCode(code){
  if(!code) return code;
  const s = String(code).trim().toUpperCase();
  if(s[0] === 'D') return '\u0E14' + s.slice(1);
  return s;
}
function displayCodes(codes){
  if(!codes || !codes.length) return '';
  return codes.map(displayCode).join(' + ');
}
function formatOrderSummary(order){
  const codes = order.codes || [];
  const ab = codes.filter(function(c){ return c[0]==='A' || c[0]==='B'; });
  const dd = codes.filter(function(c){ return c[0]==='D'; });
  let prodPart = '';
  if(ab.length && dd.length) prodPart = 'ชุดนอนแขนระบาย ' + displayCodes(ab) + ' + ชุดเดรสคอกลม ' + displayCodes(dd);
  else if(dd.length) prodPart = 'ชุดเดรสคอกลม ' + displayCodes(dd);
  else if(ab.length) prodPart = 'ชุดนอนแขนระบาย ' + displayCodes(ab);
  else prodPart = productNameFromCodes(codes) + ' ' + displayCodes(codes);
  const total = order.total || 0;
  if(order.payment === 'transfer'){
    return (order.name||'') + '\n' + (order.phone||'') + '\n' + (order.address||'') + '\n\n***' + prodPart + ' รวม ' + order.qty + ' ชุด โอนเเล้ว';
  }
  let s = (order.name||'') + '\nCod ' + total + '\n' + (order.phone||'') + '\n' + (order.address||'');
  if(order.phone2){
    s += '\n\n***เบอร์สำรอง ' + order.phone2 + ' ' + prodPart + ' รวม ' + order.qty + ' ชุด=' + total + '.-ปท';
  } else {
    s += '\n\n***' + prodPart + ' รวม ' + order.qty + ' ชุด=' + total + '.-ปท';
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
  return 'เน็ตบอทสะดุดแป๊บนึง พิมพ์มาอีกรอบหน่อยนะจ้ะคุณพี่';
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
function parseCodeFromGeminiText(txt){
  if(!txt) return null;
  let s = String(txt);
  for(const k in thaiNumMap){ s = s.split(k).join(thaiNumMap[k]); }
  s = s.replace(/ด/g, 'D').replace(/ต/g, 'D').replace(/ค/g, 'D');
  const m = s.match(/([ABD])\s*[-.]?\s*0*(\d{1,3})/i);
  if(!m) return null;
  const letter = m[1].toUpperCase();
  const num = m[2].padStart(2,'0');
  return letter + num;
}
let geminiImageQueue = Promise.resolve();
async function readImageCodeWithGemini(imageUrl){
  const task = async function(){
    try{
      const imgRes = await fetch(imageUrl);
      if(!imgRes.ok){ console.log('[GEMINI-IMAGE] fetch image fail status=' + imgRes.status); return null; }
      const buf = globalThis.Buffer.from(await imgRes.arrayBuffer());
      const base64 = buf.toString('base64');
      const prompts = [
        'ที่มุมบนขวาของรูปมีรหัสสินค้า 1 ตัว เช่น A19 B05 ด91 รหัสนี้มี 2 แบบ แบบแรกอยู่ในป้ายสี่เหลี่ยมสีแดง แบบที่สองเป็นตัวหนังสือสีดำหรือสีแดงพิมพ์บนพื้นขาวโดยตรง ไม่มีป้าย อ่านตัวอักษรกับตัวเลขที่มุมบนขวาให้ได้ ตัวอักษรตัวแรกอาจเป็น A B หรือ ด (ด เด็ก ถ้าเป็นชุดเดรส) ตอบแค่รหัสตัวเดียว เช่น ด91 ห้ามตอบคำอื่น ห้ามตอบว่าไม่เห็น ห้ามตอบ NOCODE',
        'ดูที่มุมบนขวาของรูปให้ดีๆ ไม่ต้องหาป้ายแดงก็ได้ ถ้าเป็นตัวหนังสือสีดำพิมพ์บนพื้นขาวโดยตรงไม่มีป้ายก็อ่านตัวนั้น ตัวอักษรตัวแรกกับตัวเลข 2 ตัวคืออะไร ตอบแค่รหัสตัวเดียว เช่น ด91'
      ];
      for(let i = 0; i < prompts.length; i++){
        try{
          const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompts[i] }, { inlineData: { mimeType: 'image/jpeg', data: base64 } }] }] })
          });
          const data = await res.json();
          if(data.error){
            console.log('[GEMINI-IMAGE] api error try=' + (i+1) + ' ' + JSON.stringify(data.error).slice(0,300));
            if(data.error.code === 429){ await sleep(2000); continue; }
            continue;
          }
          const txt = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts ? data.candidates[0].content.parts[0].text : '';
          console.log('[GEMINI-IMAGE] try=' + (i+1) + ' raw=' + String(txt).slice(0,120).replace(/\n/g,' '));
          const code = parseCodeFromGeminiText(txt);
          if(code) return code;
        } catch(e){ console.log('[GEMINI-IMAGE] try fail', e.message); await sleep(800); }
      }
      return null;
    } catch(e){ console.log('read image code fail', e.message); return null; }
  };
  geminiImageQueue = geminiImageQueue.then(task, task);
  return geminiImageQueue;
}
async function readImageCodeWithRetry(imageUrl){
  return await readImageCodeWithGemini(imageUrl);
}
const imageTimers = new Map();
async function flushImageBatch(senderId){
  try{
    const key = 'imgbatch:' + senderId;
    const raw = await redis.lrange(key, 0, -1);
    if(!raw || !raw.length) return;
    const readCodes = [];
    let noCodeCount = 0;
    for(const c of raw){
      if(!c || c === 'NOCODE'){ noCodeCount += 1; continue; }
      const n = String(c).trim().toUpperCase().replace(/ด/g,'D').replace(/ต/g,'D').replace(/ค/g,'D');
      if(n && !readCodes.includes(n)) readCodes.push(n);
    }
    await redis.del(key);
    if(imageTimers.has(senderId)){ clearTimeout(imageTimers.get(senderId)); imageTimers.delete(senderId); }
    const fresh = await getState(senderId);
    const o = fresh.order;
    if(!o.codes) o.codes = [];
    for(const c of readCodes){ if(!o.codes.includes(c)) o.codes.push(c); }
    if(!o.codes.length){
      fresh.history.push({ role: 'user', text: '[ส่งรูปมา ' + raw.length + ' รูป]' }, { role: 'model', text: 'อ่านป้ายไม่ออก' });
      await saveState(senderId, fresh);
      return await sendText(senderId, 'รูปนี้ชัดมากจ้ะคุณพี่ คุณพี่ชอบตัวนี้ใช่ไหมจ้ะ บอกเลขรหัสมาหน่อยนะจ้ะ เช่น A01');
    }
    o.qty = o.codes.length;
    const calc = calcTotal(o.qty, o.remote);
    o.total = calc.total;
    const freeTxt = o.qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
    const prod = productNameFromCodes(o.codes);
    let reply = 'ชุดนอนแขนระบาย ' + displayCodes(o.codes) + ' รวม ' + o.qty + ' ชุด = ' + calc.total + '.-' + freeTxt;
    if(prod.includes('เดรสคอกลม')){
      const ab = o.codes.filter(function(c){ return c[0]==='A' || c[0]==='B'; });
      const dd = o.codes.filter(function(c){ return c[0]==='D'; });
      const parts = [];
      if(ab.length) parts.push('ชุดนอนแขนระบาย ' + displayCodes(ab));
      if(dd.length) parts.push('ชุดเดรสคอกลม ' + displayCodes(dd));
      reply = parts.join(' + ') + ' รวม ' + o.qty + ' ชุด = ' + calc.total + '.-' + freeTxt;
    }
    if(noCodeCount > 0){
      reply += '\n\nอ่านได้ ' + readCodes.length + ' จาก ' + raw.length + ' รูปจ้ะคุณพี่ รูปที่อ่านป้ายไม่ออก ' + noCodeCount + ' รูป ช่วยพิมพ์รหัสป้ายแดงของรูปนั้นมาหน่อยนะจ้ะ เช่น A01';
    }
    reply += '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
    o.stage = 'await_address';
    fresh.history.push({ role: 'user', text: '[ส่งรูปมา ' + raw.length + ' รูป]' }, { role: 'model', text: reply });
    await saveState(senderId, fresh);
    await sendText(senderId, reply);
  } catch(e){ console.log('image batch error', e.message); }
}
async function sendText(senderId, text){
  await fetch('https://graph.facebook.com/v19.0/me/messages?access_token=' + PAGE_ACCESS_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: { id: senderId }, message: { text: text.slice(0,1900) } }) });
}
async function sendImage(senderId, imageUrl){
  await fetch('https://graph.facebook.com/v19.0/me/messages?access_token=' + PAGE_ACCESS_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: { id: senderId }, message: { attachment: { type: 'image', payload: { url: imageUrl, is_reusable: true } } } }) });
}
async function sendWelcomeSequence(senderId){
  if(BASE_URL){
    for(const code of IMAGE_ORDER){
      try{ await sendImage(senderId, BASE_URL + '/images/' + code + '.jpg'); await sleep(800); } catch(e){ console.log('send image fail', code, e.message); }
    }
  }
  await sendText(senderId, MSG1); await sleep(500); await sendText(senderId, MSG2); await sleep(500); await sendText(senderId, MSG3);
}
async function sendClosing(senderId){
  await sendText(senderId, '\uD83D\uDCCCท่านที่สั่งเก็บปลายทาง และมีความรับผิดชอบในการรับสินค้า\uD83D\uDC9E\uD83D\uDC9E\n\nขอให้สุขภาพแข็งแรง ปลอดภัยจากสิ่งอันตรายทั้งปวง มีเงิน มีทองใช้ตลอด ขอให้เจริญ ยิ่งๆขึ้นไปค่า\uD83D\uDE4F\uD83D\uDE4F\uD83D\uDE4F\uD83D\uDE0D\uD83D\uDE18');
  await sleep(500);
  try{ if(BASE_URL) await sendImage(senderId, BASE_URL + '/images/addline.jpg'); } catch(e){ console.log('addline fail', e.message); }
  await sleep(500);
  await sendText(senderId, 'แอดไลน์ เพิ่มเพื่อน \nรับโปรโมชั่นพิเศษ\u2728\u2728\n\nและอัพเดตลายๆใหม่ๆก่อนใครจ้ะ\u2764\u2764\u2764');
}
app.get('/', function(req,res){ res.send('Bot is running'); });
app.get('/webhook', function(req,res){
  const mode = req.query['hub.mode']; const token = req.query['hub.verify_token']; const challenge = req.query['hub.challenge'];
  if(mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});
app.post('/webhook', async function(req,res){
  res.status(200).send('EVENT_RECEIVED');
  try{
    const entries = (req.body && req.body.entry) || [];
    for(const entry of entries){
      const msgs = (entry && entry.messaging) || [];
      for(const messaging of msgs){
        await handleOneMessaging(messaging);
      }
    }
  } catch(e){ console.log('webhook error', e.message); }
});
async function handleOneMessaging(messaging){
  try{
    if(!messaging || !messaging.sender || !messaging.sender.id) return;
    const senderId = messaging.sender.id;
    const state = await getState(senderId);
    const history = state.history;
    const order = state.order;
    if(messaging.message && messaging.message.attachments && messaging.message.attachments.length){
      const imgs = messaging.message.attachments.filter(function(a){ return a.type === 'image'; });
      if(imgs.length){
        if(imageTimers.has(senderId)) clearTimeout(imageTimers.get(senderId));
        for(const att of imgs){
          const code = await readImageCodeWithRetry(att.payload.url);
          try{ await redis.rpush('imgbatch:' + senderId, code || 'NOCODE'); await redis.expire('imgbatch:' + senderId, 300); } catch(e){ console.log('imgbatch rpush fail', e.message); }
          console.log('[IMAGE] Sender=' + senderId + ' read=' + (code || 'NOCODE') + ' total_queued=' + imgs.length);
        }
        if(imageTimers.has(senderId)) clearTimeout(imageTimers.get(senderId));
        imageTimers.set(senderId, setTimeout(function(){ flushImageBatch(senderId); }, 6000));
        await saveState(senderId, state);
        return;
      }
    }
    const userText = messaging.message && messaging.message.text;
    if(!userText) return;
    const lower = userText.toLowerCase();
    const wantsImages = ['ขอดูรูป','ดูสินค้า','ขอดูสินค้า','ดูชุด'].some(function(k){ return lower.includes(k); });
    const isWelcome = history.length === 0 || wantsImages;
    if(isWelcome){
      await sendWelcomeSequence(senderId);
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งรูป + โปรโมชั่น 3 ก้อน]' });
      await saveState(senderId, state);
      return;
    }
    if(lower.includes('กี่ชุดส่งฟรี') || lower.includes('ส่งฟรีกี่ชุด') || lower.includes('กี่ชุดถึงส่งฟรี')){
      const reply = '4 ชุดส่งฟรีจ้า คุณพี่รับกี่ชุดดีจ้ะ\uD83D\uDE18';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(lower.includes('ส่งขนส่งอะไร') || lower.includes('ขนส่งอะไร') || lower.includes('ส่งของอะไร')){
      const reply = 'J&T จ้าคุณพี่\uD83D\uDE18';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(lower.includes('แจ้งที่อยู่') || lower.includes('ขอแจ้งชื่อ') || lower.includes('แจ้งชื่อและเบอร์')){
      const reply = 'ได้เลยจ้า ส่งมาได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC\uD83D\uDE18';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    if(order.stage === 'await_phone_confirm'){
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
        await sendText(senderId, 'กราบขอบพระคุณที่ให้ความไว้วางใจค่า\uD83D\uDE18');
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งเลขบัญชีโอนเงิน]' }); await saveState(senderId, state); return;
      }
      if(isCODChoice(lower)){
        order.payment = 'cod'; order.stage = 'await_phone_confirm';
        await sendText(senderId, 'ได้จ้า เก็บปลายทางต้องติดต่อได้นะจ้ะ\uD83D\uDE18'); await sleep(400);
        const p = order.phone || '08x-xxx-xxxx';
        await sendText(senderId, p + '\n\n\uD83D\uDC46\uD83D\uDC46รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ\u263A\uD83E\uDD70');
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งขั้นตอนปลายทาง]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('ไม่สะดวก')){
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าไม่สะดวก - ไม่ตอบ]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('สะดวก')){
        const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ\uD83D\uDE18';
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
    const looksLikeAddress = phonesInMsg.length > 0 && (userText.includes('ม.') || userText.includes('ต.') || userText.includes('อ.') || userText.includes('จ.') || userText.includes('บ้าน') || /\d{5}/.test(userText) || userText.split('\n').length >= 2);
    if(looksLikeAddress){
      const lines = userText.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
      let name = order.name || '';
      if(lines.length){
        const first = lines[0].replace(/0\d{9}/g,'').trim();
        if(first && !first.match(/^\d/)) name = first;
      }
      order.name = name; order.phone = phonesInMsg[0]; if(phonesInMsg[1]) order.phone2 = phonesInMsg[1];
      if(lines.length >= 3) order.address = lines.slice(1).join(' ').replace(order.phone,'').replace(/\(?\d{5}\)?/,'').trim();
      else order.address = userText.replace(name,'').replace(order.phone,'').trim();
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
      const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ\uD83D\uDE18';
      order.stage = 'await_payment';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    const codes = extractCodes(userText);
    if(codes.length){
      order.codes = codes; order.qty = codes.length;
      const calc = calcTotal(order.qty, order.remote);
      order.total = calc.total;
      const prod = productNameFromCodes(codes);
      const reply = 'ได้เลยจ้า\n' + prod + ' ' + displayCodes(codes) + ' รวม ' + order.qty + ' ชุด=' + calc.total + '.-จ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC\uD83D\uDE18\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      order.stage = 'await_address';
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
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
        reply = 'ได้เลยจ้า\n' + prod + ' ' + displayCodes(order.codes) + ' รวม ' + order.qty + ' ชุด=' + calc.total + '.-จ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC\uD83D\uDE18\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      } else if(qty >= 4){
        reply = 'ได้เลยจ้า ' + calc.total + '.-ส่งฟรีจ้า\uD83D\uDE18\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC\uD83D\uDE18\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
      } else {
        reply = (qty*69+50) + '.-จ้า\n\nแจ้งสี(กรณีที่ลค.ยังไม่ได้แจ้งสี) และที่อยู่ได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC\uD83D\uDE18\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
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
}
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', function(){ console.log('Running on ' + PORT); });
