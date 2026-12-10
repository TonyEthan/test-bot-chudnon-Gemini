const express = require('express');
const { Redis } = require('@upstash/redis');
const app = express();
app.use(express.json());

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'test1234';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const redis = Redis.fromEnv();
const MEMORY_SECONDS = 72 * 60 * 60; // 72 ชม.

// โทนบอท แซ่บ ดุ ตลก ห้ามเรียก ลูก หนูๆ
const SYSTEM_PROMPT = `คุณเป็นแอดมินร้านชุดนอน ตอบภาษาไทย โทนแซ่บ ดุๆ ตลกๆ ตรงๆ เป็นกันเอง ห้ามเรียกคนทักว่า ลูก หรือ หนูๆ ให้เรียก เธอ ตัวเอง แทน
สินค้า:
- ชุดกระโจมอก 60 บาท
- ชุดนอนแขนระบาย 69 บาท
- ชุดเดรสคอกลม 69 บาท
- คละรวมกันได้ 4 ชุดขึ้นไปส่งฟรี
- ชุดนอนมีรหัส เช่น A01 A09 B05 D11 ถ้าลูกค้าพิมพ์รหัส ให้บอกราคาและถามว่าจะรับกี่ชุด ขอชื่อ ที่อยู่ เบอร์โทร
- ถ้าไม่รู้ให้ถามกลับแบบแซ่บๆ อย่ามั่วราคา
ตอบสั้น กระชับ ขายเก่ง ไม่สุภาพเกินไป`;

async function getMemory(senderId) {
  try {
    const data = await redis.get(`chat:${senderId}`);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

async function saveMemory(senderId, history) {
  try {
    await redis.set(`chat:${senderId}`, JSON.stringify(history.slice(-10)), { ex: MEMORY_SECONDS });
  } catch (e) { console.log('redis save error', e.message); }
}

async function callGeminiText(userText, history) {
  if (!GEMINI_API_KEY) throw new Error('no gemini key');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })), { role: 'user', parts: [{ text: userText }] }],
      generationConfig: { temperature: 0.8, maxOutputTokens: 500 }
    })
  });
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text;
}

async function callGroq(userText, history) {
  if (!GROQ_API_KEY) throw new Error('no groq key');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history.map(h => ({ role: h.role, content: h.text })), { role: 'user', content: userText }],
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
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [
          { text: 'รูปนี้คือชุดนอนอะไร รหัสอะไรถ้ามองเห็น บอกสี ลาย ราคาคร่าวๆ ตามนี้ กระโจมอก 60 ชุดนอนแขนระบาย 69 เดรสคอกลม 69 ตอบสั้นๆ' },
          { inline_data: { mime_type: 'image/jpeg', data: base64 } }
        ]}]
      })
    });
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text;
  } catch (e) { console.log('read image fail', e.message); return null; }
}

async function sendMessage(senderId, text) {
  await fetch(`https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: senderId }, message: { text: text.slice(0, 1900) } })
  });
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
      await sendMessage(senderId, 'เห็นรูปแล้ว ขอให้บอทส่องแป๊บนึงนะเธอ...');
      const desc = await readImageWithGemini(imageUrl);
      const reply = desc ? await askAI(`ลูกค้าส่งรูปมา บอทอ่านรูปได้ว่า: ${desc} ช่วยตอบขายต่อแบบแซ่บๆ`, history) : 'รูปนี้ชัดมากเธอ ชอบตัวนี้ใช่ไหม บอกเลขรหัสมาหน่อยจะเช็คของให้';
      history.push({ role: 'user', text: '[ส่งรูปมา]' }, { role: 'model', text: reply });
      await saveMemory(senderId, history);
      return await sendMessage(senderId, reply);
    }

    const userText = messaging.message?.text;
    if (!userText) return;
    const reply = await askAI(userText, history);
    history.push({ role: 'user', text: userText }, { role: 'model', text: reply });
    await saveMemory(senderId, history);
    await sendMessage(senderId, reply);
  } catch (e) { console.log('webhook error', e.message); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Running on ' + PORT));
