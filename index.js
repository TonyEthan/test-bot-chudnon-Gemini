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

const SYSTEM_PROMPT = `คุณเป็นแอดมินร้านชุดนอน ตอบภาษาไทย โทนแซ่บ ดุๆ ตลกๆ ตรงๆ เป็นกันเอง ห้ามเรียกคนทักว่า ลูก หรือ หนูๆ ให้เรียก เธอ ตัวเอง แทน
สินค้า:
- ชุดกระโจมอก 60 บาท
- ชุดนอนแขนระบาย 69 บาท
- ชุดเดรสคอกลม 69 บาท
- คละรวมกันได้ 4 ชุดขึ้นไปส่งฟรี
- ชุดนอนมีรหัส เช่น A01 A09 B05 D11 ถ้าลูกค้าพิมพ์รหัส ให้บอกราคาและถามว่าจะรับกี่ชุด ขอชื่อ ที่อยู่ เบอร์โทร
- ถ้าไม่รู้ให้ถามกลับแบบแซ่บๆ อย่ามั่วราคา
ตอบสั้น กระชับ ขายเก่ง ไม่สุภาพเกินไป`;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function getMemory(senderId) {
  try {
    const data = await redis.get(`chat:${senderId}`);
    if (!data) return [];
    if (typeof data === 'string') {
      try { return JSON.parse(data); } catch { return []; }
    }
    if (Array.isArray(data)) return data;
    return [];
  } catch (e) { console.log('redis get error', e.message); return []; }
}

async function saveMemory(senderId, history) {
  try {
    await redis.set(`chat:${senderId}`, JSON.stringify(history.slice(-10)), { ex: MEMORY_SECONDS });
  } catch (e) { console.log('redis save error', e.message); }
}

async function callGeminiText(userText, history) {
  if (!GEMINI_API_KEY) throw new Error('no gemini key');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })), { role: 'user', parts: [{ text: userText }] }],
      generationConfig: { temperature: 0.8, maxOutputTokens: 500 }
    })
  });
  const data = await res.json();
  if (data.error) { console.log('gemini error', JSON.stringify(data.error)); throw new Error(data.error.message); }
  return data.candidates?.[0]?.content?.parts?.[0]?.text;
}

async function callGroq(userText, history) {
  if (!GROQ_API_KEY) throw new Error('no groq key');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history.map(h => ({ role: h.role === 'model' ? 'assistant' : 'user', content: h.text })), { role: 'user', content: userText }],
      temperature: 0.8, max_tokens: 500
    })
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content;
}

async function askAI(userText, history) {
  try { const r = await callGeminiText(userText, history); if (r) return r; } catch (e) { console.log('gemini fail', e.message); }
  try { const r = await callGroq(userText, history); if (r) return r; } catch (e) { console.log('groq fail', e.message); }
  return 'เน็ตบอทสะดุดแป๊บนึง พิมพ์มาอีกรอบหน่อยสิเธอ';
}

async function readImageWithGemini(imageUrl) {
  if (!GEMINI_API_KEY) return null;
  try {
    const imgRes = await fetch(imageUrl);
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const base64 = buf.toString('base64');
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [
          { text: 'รูปนี้คือชุดนอนอะไร รหัสอะไรถ้ามองเห็น บอกสี ลาย ราคาคร่าวๆ ตามนี้ กระโจมอก 60 ชุดนอนแขนระบาย 69 เดรสคอกลม 69 ตอบสั้นๆ' },
          { inlineData: { mimeType: 'image/jpeg', data: base64 } }
        ]}]
      })
    });
    const data = await res.json();
    if (data.error) { console.log('gemini image error', JSON.stringify(data.error)); return null; }
    return data.candidates?.[0]?.content?.parts?.[0]?.text;
  } catch (e) { console.log('read image fail', e.message); return null; }
}

async function sendText(senderId, text) {
  await fetch(`https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: senderId }, message: { text: text.slice(0, 1900) } })
  });
}

async function sendImage(senderId, imageUrl) {
  await fetch(`https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: senderId }, message: { attachment: { type: 'image', payload: { url: imageUrl, is_reusable: true } } } })
  });
}

async function sendWelcomeSequence(senderId) {
  if (BASE_URL) {
    for (const code of IMAGE_ORDER) {
      try {
        await sendImage(senderId, `${BASE_URL}/images/${code}.jpg`);
        await sleep(800);
      } catch (e) { console.log('send image fail', code, e.message); }
    }
  }
  await sendText(senderId, MSG1);
  await sleep(500);
  await sendText(senderId, MSG2);
  await sleep(500);
  await sendText(senderId, MSG3);
}

app.get('/', (req, res) => res.send('Bot is running'));
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

app.post('/webhook', async (req, res) => {
  res.status(200).send('EVENT_RECEIVED');
  try {
    const entry = req.body.entry?.[0];
    const messaging = entry?.messaging?.[0];
    if (!messaging?.sender?.id) return;
    const senderId = messaging.sender.id;
    const history = await getMemory(senderId);

    if (messaging.message?.attachments?.[0]?.type === 'image') {
      const imageUrl = messaging.message.attachments[0].payload.url;
      await sendText(senderId, 'เห็นรูปแล้ว ขอให้บอทส่องแป๊บนึงนะเธอ...');
      const desc = await readImageWithGemini(imageUrl);
      const reply = desc ? await askAI(`ลูกค้าส่งรูปมา บอทอ่านรูปได้ว่า: ${desc} ช่วยตอบขายต่อแบบแซ่บๆ`, history) : 'รูปนี้ชัดมากเธอ ชอบตัวนี้ใช่ไหม บอกเลขรหัสมาหน่อยจะเช็คของให้';
      history.push({ role: 'user', text: '[ส่งรูปมา]' }, { role: 'model', text: reply });
      await saveMemory(senderId, history);
      return await sendText(senderId, reply);
    }

    const userText = messaging.message?.text;
    if (!userText) return;
    const lower = userText.toLowerCase();
    const wantsImages = ['ขอดูรูป','ดูสินค้า','ขอดูสินค้า','ดูชุด'].some(k => lower.includes(k));
    const isWelcome = history.length === 0 || wantsImages;

    if (isWelcome) {
      await sendWelcomeSequence(senderId);
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งรูป + โปรโมชั่น 3 ก้อน]' });
      await saveMemory(senderId, history);
      return;
    }

    const reply = await askAI(userText, history);
    history.push({ role: 'user', text: userText }, { role: 'model', text: reply });
    await saveMemory(senderId, history);
    await sendText(senderId, reply);
  } catch (e) { console.log('webhook error', e.message); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Running on ' + PORT));
