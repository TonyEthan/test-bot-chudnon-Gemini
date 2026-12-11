const express = require('express');
const path = require('path');
const { Redis } = require('@upstash/redis');
const app = express();
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'images')));

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'test1234';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const BASE_URL = (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
const redis = Redis.fromEnv();
const MEMORY_SECONDS = 72 * 60 * 60;

const IMAGE_ORDER = ['a01','a03','a09','a11','b01','b03','b05','b07','d01','d03','d05','d07','dressmix','krajom1','review1','review2','review3','review4'];

const MSG1 = `ชุดนอนแขนระบาย ✅
ผ้านิ่มใส่สบาย สีไม่ตก 
▶ มีกระเป๋า 2 ข้างใส่ของได้จริง
▶ อกฟรีไซส์ 34 ยืดได้ถึง 52 นิ้ว
▶ ความยาว 42 นิ้ว 

2 ชุด 69×2=138 +ค่าส่ง 50.-
4 ชุด 69×4=276.- ส่งฟรี💥
10 ชุด 69×10=690.-ส่งฟรี💥💥
ปลายทางไม่บวกเพิ่ม✅

ด่วน❗❗สินค้ามีจำนวนจำกัด`;
const MSG2 = `คละรวมกันได้นะจ้ะ❤❤
▶ ชุดกระโจมอก 60.-
▶ ชุดนอนแขนระบาย 69.-
▶ ชุดเดรสคอกลม 69.-

4 ชุดขึ้นไปส่งฟรี ✅💥`;
const MSG3 = `คุณพี่รับกี่ชุดดีจ้ะ😘`;

const SYSTEM_PROMPT = `คุณเป็นแอดมินร้านชุดนอน ตอบภาษาไทย โทนแซ่บ ดุๆ ตลกๆ ตรงๆ เป็นกันเอง ห้ามเรียกคนทักว่า ลูก หรือ หนูๆ ให้เรียก เธอ ตัวเอง คุณพี่ แทน
สินค้า: กระโจมอก 60, ชุดนอนแขนระบาย 69, ชุดเดรสคอกลม 69, คละได้ 4 ชุดขึ้นไปส่งฟรี
รหัส A และ B คือ ชุดนอนแขนระบาย, รหัส D คือ ชุดเดรสคอกลม
ถ้าไม่รู้ให้ถามกลับแบบแซ่บๆ อย่ามั่วราคา ตอบสั้น กระชับ`;

const REMOTE_DISTRICTS = ["เกาะช้าง","ทองผาภูมิ","สังขละบุรี","อมก๋อย","ดอยเต่า","ฮอด","สะเมิง","แม่แจ่ม","จอมทอง","กัลยาณิวัฒนา","เวียงแหง","ขุนตาล","เวียงแก่น","เวียงป่าเป้า","แม่สรวย","ปางมะผ้า","สบเมย","แม่ลาน้อย","แม่สะเรียง","ปาย","ขุนยวม","แม่พริก","เถิน","ทุ่งหัวช้าง","บ่อเกลือ","เชียงม่วน","อุ้มผาง","น้ำหนาว","เกาะลันตา","เมืองกระบี่","เกาะยาว","ตะกั่วทุ่ง","ตะกั่วป่า","เกาะพะงัน","เกาะสมุย","เมืองภูเก็ต","กะทู้","ถลาง","ธารโต","บันนังสตา","เบตง","เจาะไอร้อง","จะแนะ","สุไหงปาดี","สุไหงโกลก","สุคิริน","แว้ง","ศรีสาคร","รือเสาะ","ระแงะ","ตากใบ"];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const thaiNumMap = {'๐':'0','๑':'1','๒':'2','๓':'3','๔':'4','๕':'5','๖':'6','๗':'7','๘':'8','๙':'9'};

function normalizeText(t){
  let s = t || '';
  for(const k in thaiNumMap) s = s.split(k).join(thaiNumMap[k]);
  return s;
}
function extractPhones(text){
  const m = normalizeText(text).match(/0\d[-\s]?\d{3}[-\s]?\d{4}/g) || [];
  return [...new Set(m.map(p=>p.replace(/[-\s]/g,'')))];
}
function extractCodes(text){
  const s = normalizeText(text);
  const codes = [];
  // A03, B05, D11, เอ03, บี05, ดี11, ด11
  const re = /(A|B|D|เอ|บี|ดี|ด)\s*0*(\d{1,3})/gi;
  let m;
  while((m = re.exec(s)) !== null){
    let letter = m[1].toUpperCase();
    if(letter==='เอ') letter='A';
    if(letter==='บี') letter='B';
    if(letter==='ดี' || letter==='ด') letter='D';
    const num = m[2].padStart(2,'0');
    const code = letter + num;
    if(!codes.includes(code)) codes.push(code);
  }
  return codes;
}
function extractQty(text){
  const s = normalizeText(text);
  const m = s.match(/(?:รับ|เอา|เปลี่ยนเป็นรับ|เปลี่ยนเป็น|เพิ่มเป็น)\s*(\d+)\s*ชุด/) || s.match(/(\d+)\s*ชุด/);
  if(m) return parseInt(m[1],10);
  const words = {'หนึ่ง':1,'สอง':2,'สาม':3,'สี่':4,'ห้า':5,'หก':6,'เจ็ด':7,'แปด':8,'เก้า':9,'สิบ':10};
  for(const w in words){ if(s.includes(w+' ชุด') || s.includes('รับ '+w)) return words[w]; }
  return null;
}
function isRemote(address){
  if(!address) return false;
  return REMOTE_DISTRICTS.some(d=>address.includes(d));
}
function calcTotal(qty, remote){
  const base = qty * 69;
  let shipping = qty >= 4 ? 0 : 50;
  let remoteFee = remote ? 50 : 0;
  return { base, shipping, remoteFee, total: base + shipping + remoteFee };
}
function productNameFromCodes(codes){
  if(!codes || !codes.length) return 'ชุดนอนแขนระบาย';
  const hasAB = codes.some(c=>c[0]==='A'||c[0]==='B');
  const hasD = codes.some(c=>c[0]==='D');
  if(hasAB && hasD) return 'ชุดนอนแขนระบาย + ชุดเดรสคอกลม';
  if(hasD) return 'ชุดเดรสคอกลม';
  return 'ชุดนอนแขนระบาย';
}
function formatOrderSummary(order){
  const codesStr = order.codes && order.codes.length ? order.codes.join('+') : '';
  const prod = productNameFromCodes(order.codes);
  const total = order.total ?? 0;
  if(order.payment==='transfer'){
    return `${order.name||''}\n${order.phone||''}\n${order.address||''}\n\n***${prod} ${codesStr} รวม ${order.qty} ชุด โอนเเล้ว`;
  }
  // COD
  let s = `${order.name||''}\nCod ${total}\n${order.phone||''}\n${order.address||''}`;
  if(order.phone2) s += `\n\n***เบอร์สำรอง ${order.phone2} ${prod} ${codesStr} รวม ${order.qty} ชุด=${total}.-ปท`;
  else s += `\n\n***${prod} ${codesStr} รวม ${order.qty} ชุด=${total}.-ปท`;
  return s;
}

async function getState(senderId){
  try{
    const data = await redis.get(`chat:${senderId}`);
    if(!data) return { history:[], order:{ qty:0, codes:[], stage:'idle' } };
    if(Array.isArray(data)) return { history:data, order:{ qty:0, codes:[], stage:'idle' } };
    if(typeof data==='string'){
      try{ const p=JSON.parse(data); if(Array.isArray(p)) return { history:p, order:{ qty:0, codes:[], stage:'idle' } }; return { history:p.history||[], order:p.order||{ qty:0, codes:[], stage:'idle' } }; }catch{ return { history:[], order:{ qty:0, codes:[], stage:'idle' } }; }
    return { history:data.history||[], order:data.order||{ qty:0, codes:[], stage:'idle' } };
  }catch(e){ console.log('redis get error',e.message); return { history:[], order:{ qty:0, codes:[], stage:'idle' } }; }
}
async function saveState(senderId, state){
  try{ await redis.set(`chat:${senderId}`, JSON.stringify({ history: state.history.slice(-10), order: state.order }), { ex: MEMORY_SECONDS }); }catch(e){ console.log('redis save error',e.message); }
}

async function callGeminiText(userText, history){
  if(!GEMINI_API_KEY) throw new Error('no gemini key');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
    method:'POST', headers:{ 'Content-Type':'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({ systemInstruction:{ parts:[{ text: SYSTEM_PROMPT }] }, contents:[...history.map(h=>({ role:h.role, parts:[{ text:h.text }] })), { role:'user', parts:[{ text:userText }] }], generationConfig:{ temperature:0.8, maxOutputTokens:500 } })
  });
  const data = await res.json();
  if(data.error){ console.log('gemini error',JSON.stringify(data.error)); throw new Error(data.error.message); }
  return data.candidates?.[0]?.content?.parts?.[0]?.text;
}
async function askAI(userText, history){
  try{ const r = await callGeminiText(userText, history); if(r) return r; }catch(e){ console.log('gemini fail',e.message); }
  return 'เน็ตบอทสะดุดแป๊บนึง พิมพ์มาอีกรอบหน่อยสิเธอ';
}
async function readImageWithGemini(imageUrl){
  if(!GEMINI_API_KEY) return null;
  try{
    const imgRes = await fetch(imageUrl); const buf = Buffer.from(await imgRes.arrayBuffer()); const base64 = buf.toString('base64');
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
      method:'POST', headers:{ 'Content-Type':'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({ contents:[{ parts:[{ text:'รูปนี้คือชุดนอนอะไร รหัสอะไรถ้ามองเห็น บอกสี ลาย ราคาคร่าวๆ ตามนี้ กระโจมอก 60 ชุดนอนแขนระบาย 69 เดรสคอกลม 69 ตอบสั้นๆ' },{ inlineData:{ mimeType:'image/jpeg', data:base64 } }] }] })
    });
    const data = await res.json(); if(data.error) return null;
    return data.candidates?.[0]?.content?.parts?.[0]?.text;
  }catch(e){ console.log('read image fail',e.message); return null; }
}
async function sendText(senderId, text){
  await fetch(`https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ recipient:{ id:senderId }, message:{ text: text.slice(0,1900) } }) });
}
async function sendImage(senderId, imageUrl){
  await fetch(`https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ recipient:{ id:senderId }, message:{ attachment:{ type:'image', payload:{ url:imageUrl, is_reusable:true } } } }) });
}
async function sendWelcomeSequence(senderId){
  if(BASE_URL){
    for(const code of IMAGE_ORDER){ try{ await sendImage(senderId, `${BASE_URL}/images/${code}.jpg`); await sleep(800); }catch(e){ console.log('send image fail',code,e.message); } }
  }
  await sendText(senderId, MSG1); await sleep(500); await sendText(senderId, MSG2); await sleep(500); await sendText(senderId, MSG3);
}
async function sendClosing(senderId){
  await sendText(senderId, `📌ท่านที่สั่งเก็บปลายทาง และมีความรับผิดชอบในการรับสินค้า💞💞\n\nขอให้สุขภาพแข็งแรง ปลอดภัยจากสิ่งอันตรายทั้งปวง มีเงิน มีทองใช้ตลอด ขอให้เจริญ ยิ่งๆขึ้นไปค่า🙏🙏🙏🥰😘`);
  await sleep(500);
  try{ if(BASE_URL) await sendImage(senderId, `${BASE_URL}/images/addline.jpg`); }catch(e){ console.log('addline fail',e.message); }
  await sleep(500);
  await sendText(senderId, `แอดไลน์ เพิ่มเพื่อน \nรับโปรโมชั่นพิเศษ💥💥\n\nและอัพเดตลายๆใหม่ๆก่อนใครจ้ะ❤❤❤`);
}

app.get('/', (req,res)=>res.send('Bot is running'));
app.get('/webhook', (req,res)=>{
  const mode=req.query['hub.mode']; const token=req.query['hub.verify_token']; const challenge=req.query['hub.challenge'];
  if(mode==='subscribe' && token===VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

app.post('/webhook', async (req,res)=>{
  res.status(200).send('EVENT_RECEIVED');
  try{
    const entry = req.body.entry?.[0]; const messaging = entry?.messaging?.[0];
    if(!messaging?.sender?.id) return;
    const senderId = messaging.sender.id;
    const state = await getState(senderId);
    const history = state.history; const order = state.order;

    // รูปภาพ
    if(messaging.message?.attachments?.[0]?.type==='image'){
      const imageUrl = messaging.message.attachments[0].payload.url;
      await sendText(senderId, 'เห็นรูปแล้ว ขอให้บอทส่องแป๊บนึงนะเธอ...');
      const desc = await readImageWithGemini(imageUrl);
      const reply = desc ? await askAI(`ลูกค้าส่งรูปมา บอทอ่านรูปได้ว่า: ${desc} ช่วยตอบขายต่อแบบแซ่บๆ`, history) : 'รูปนี้ชัดมากเธอ ชอบตัวนี้ใช่ไหม บอกเลขรหัสมาหน่อยจะเช็คของให้';
      history.push({ role:'user', text:'[ส่งรูปมา]' }, { role:'model', text:reply });
      await saveState(senderId, state);
      return await sendText(senderId, reply);
    }

    const userText = messaging.message?.text;
    if(!userText) return;
    const lower = userText.toLowerCase();
    const norm = normalizeText(userText);
    const wantsImages = ['ขอดูรูป','ดูสินค้า','ขอดูสินค้า','ดูชุด'].some(k=>lower.includes(k));
    const isWelcome = history.length===0 || wantsImages;
    if(isWelcome){
      await sendWelcomeSequence(senderId);
      history.push({ role:'user', text:userText }, { role:'model', text:'[ส่งรูป + โปรโมชั่น 3 ก้อน]' });
      await saveState(senderId, state);
      return;
    }

    // ===== สคริปต์ตามที่คุณเขียน =====
    // 1. กี่ชุดส่งฟรี
    if(lower.includes('กี่ชุดส่งฟรี') || lower.includes('ส่งฟรีกี่ชุด') || lower.includes('กี่ชุดถึงส่งฟรี')){
      const reply = `4 ชุดส่งฟรีจ้า คุณพี่รับกี่ชุดดีจ้ะ😘`;
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    // 2. ส่งขนส่งอะไร
    if(lower.includes('ส่งขนส่งอะไร') || lower.includes('ขนส่งอะไร') || lower.includes('ส่งของอะไร') || lower.includes('ส่งบริษัทอะไร')){
      const reply = `J&T จ้าคุณพี่😘`;
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    // 3. ขอแจ้งที่อยู่ / แจ้งชื่อ
    if(lower.includes('แจ้งที่อยู่') || lower.includes('ขอแจ้งชื่อ') || lower.includes('แจ้งชื่อและเบอร์')){
      const reply = `ได้เลยจ้า ส่งมาได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘`;
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    // 4. เช็คเบอร์โทร - อยู่ในขั้นตอนยืนยันเบอร์
    if(order.stage==='await_phone_confirm'){
      const phones = extractPhones(userText);
      if(phones.length){
        const sentPhone = phones[0];
        // ถ้ามี 2 เบอร์ เบอร์ที่ 2 คือเบอร์สำรอง
        if(phones.length>=2 && !order.phone2) order.phone2 = phones[1];
        if(sentPhone===order.phone || phones.includes(order.phone)){
          const summary = formatOrderSummary(order);
          await sendText(senderId, summary);
          await sleep(600);
          order.stage='done';
          history.push({ role:'user', text:userText }, { role:'model', text:summary }); await saveState(senderId, state);
          return await sendClosing(senderId);
        } else {
          const reply = `เบอร์ที่ส่งมาไม่ตรงกับที่แจ้งตอนแรกจ้า รบกวนส่งเบอร์ ${order.phone} อีกทีนะจ้ะ`;
          history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
        }
      }
    }
    // 5. โอนเงิน / ปลายทาง
    if(order.stage==='await_payment' || order.stage==='await_address'){
      if(lower.includes('โอน')){
        order.payment='transfer'; order.stage='await_transfer_confirm';
        const total = order.total || 0;
        await sendText(senderId, `ได้จ้า`); await sleep(400);
        await sendText(senderId, `ธนาคาร ออมสิน ▶\n020475444160\nพิพัฒน์ รู้ประกอบกิจ✅`); await sleep(400);
        await sendText(senderId, `ยอด ${total}.-จ้า`); await sleep(400);
        await sendText(senderId, `กราบขอบพระคุณที่ให้ความไว้วางใจค่า😘`);
        history.push({ role:'user', text:userText }, { role:'model', text:'[ส่งเลขบัญชีโอนเงิน]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('ปลายทาง') || lower.includes('cod') || lower.includes('เก็บปลายทาง')){
        order.payment='cod'; order.stage='await_phone_confirm';
        await sendText(senderId, `ได้จ้า เก็บปลายทางต้องติดต่อได้นะจ้ะ😘`); await sleep(400);
        const p = order.phone || '08x-xxx-xxxx';
        await sendText(senderId, `${p}\n\n👆👆รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ☺🥰`);
        history.push({ role:'user', text:userText }, { role:'model', text:'[ส่งขั้นตอนปลายทาง]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('ไม่สะดวก')){
        // ไม่ต้องตอบอะไรตามสคริปต์
        history.push({ role:'user', text:userText }, { role:'model', text:'[ลูกค้าไม่สะดวก - ไม่ตอบ]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('สะดวก')){
        const reply = `คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘`;
        history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
    }
    // 6. โอนแล้ว (ส่งสลิป / พิมพ์ว่าโอนแล้ว)
    if(order.stage==='await_transfer_confirm' && (lower.includes('โอนแล้ว') || lower.includes('โอนเเล้ว') || lower.includes('โอนเงินแล้ว'))){
      const summary = formatOrderSummary(order);
      await sendText(senderId, summary); await sleep(600);
      order.stage='done';
      history.push({ role:'user', text:userText }, { role:'model', text:summary }); await saveState(senderId, state);
      return await sendClosing(senderId);
    }
    // 7. ที่อยู่ - มีเบอร์ + ที่อยู่ + ชื่อ
    const phonesInMsg = extractPhones(userText);
    const looksLikeAddress = phonesInMsg.length>0 && (userText.includes('ม.') || userText.includes('ต.') || userText.includes('อ.') || userText.includes('จ.') || userText.includes('บ้าน') || /\d{5}/.test(userText) || userText.split('\n').length>=2);
    if(looksLikeAddress){
      // แยกชื่อ = บรรทัดแรกที่ไม่ใช่เบอร์
      const lines = userText.split('\n').map(s=>s.trim()).filter(Boolean);
      let name = order.name || '';
      let addr = userText;
      if(lines.length){
        const first = lines[0].replace(/0\d{9}/g,'').trim();
        if(first && !first.match(/^\d/)) name = first;
      }
      order.name = name; order.phone = phonesInMsg[0]; if(phonesInMsg[1]) order.phone2 = phonesInMsg[1];
      order.address = userText.replace(/\(?\d{5}\)?/,'').replace(order.phone,'').trim();
      // เก็บที่อยู่แบบเต็มไว้สรุปงาน ใช้ข้อความเดิมลบเบอร์ออกบางส่วนก็ได้ แต่เก็บแบบเต็มตามสคริปต์
      order.address = userText.split('\n').slice(1).join(' ').replace(order.phone,'').trim() || userText;
      // ถ้าข้อความมีบรรทัดแรกเป็นชื่อ ให้ที่อยู่คือบรรทัดที่เหลือ
      if(lines.length>=3) order.address = lines.slice(1).join(' ').replace(order.phone,'').replace(/\(?\d{5}\)?/,'').trim();
      else order.address = userText.replace(name,'').replace(order.phone,'').trim();
      // เช็คพื้นที่ห่างไกล
      const remote = isRemote(userText);
      order.remote = remote;
      if(remote){
        const { total } = calcTotal(order.qty || 4, true);
        // ถ้ายังไม่มี qty ให้ใช้ 4 เป็นค่าเริ่มต้นตามตัวอย่าง แต่ถ้ามี qty แล้วใช้ qty นั้น
        const baseTotal = order.total || total;
        const newTotal = baseTotal + 50;
        order.total = newTotal;
        const reply = `ขออภัยค่า อำเภอ ที่คุณพี่อยู่เป็นพื้นที่ห่างไกล จะ+50.-\n\n${baseTotal}+50=${newTotal}.-ค่า\nคุณพี่สะดวกไหมจ้ะ`;
        order.stage='await_payment';
        history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
      const reply = `คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘`;
      order.stage='await_payment';
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    // 8. รหัสสินค้า A03 A19 หรือ เอ03
    const codes = extractCodes(userText);
    if(codes.length){
      order.codes = codes; order.qty = codes.length;
      const { total } = calcTotal(order.qty, order.remote);
      order.total = total;
      const prod = productNameFromCodes(codes);
      const reply = `ได้เลยจ้า\n${prod} ${codes.join('+')} รวม ${order.qty} ชุด=${total}.-จ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀`;
      order.stage='await_address';
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    // 9. จำนวนชุด รับ 2 ชุด / เปลี่ยนเป็น 4 ชุด
    const qty = extractQty(userText);
    if(qty){
      order.qty = qty;
      // ถ้ามีรหัสอยู่แล้ว ให้คำนวณจากรหัสแทน
      if(order.codes && order.codes.length) order.qty = order.codes.length;
      const { total } = calcTotal(order.qty, order.remote);
      order.total = total;
      let reply = '';
      if(order.codes && order.codes.length){
        const prod = productNameFromCodes(order.codes);
        reply = `ได้เลยจ้า\n${prod} ${order.codes.join('+')} รวม ${order.qty} ชุด=${total}.-จ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀`;
      } else if(qty>=4){
        reply = `ได้เลยจ้า ${total}.-ส่งฟรีจ้า😘\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀`;
      } else {
        const base = qty*69; const ship = 50;
        reply = `${base+ship}.-จ้า\n\nแจ้งสี(กรณีที่ลค.ยังไม่ได้แจ้งสี) และที่อยู่ได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀`;
      }
      order.stage='await_address';
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    // 10. ราคา 276 รวมส่งฟรี?
    if(lower.includes('ราคา') && lower.includes('รวมส่ง')){
      const reply = `ใช่จ้า`;
      history.push({ role:'user', text:userText }, { role:'model', text:reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }

    // นอกสคริปต์ ใช้ Gemini
    const reply = await askAI(userText, history);
    history.push({ role:'user', text:userText }, { role:'model', text:reply });
    await saveState(senderId, state);
    await sendText(senderId, reply);
  }catch(e){ console.log('webhook error', e.message); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>console.log('Running on '+PORT));
