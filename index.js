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
const REVIEW_IMAGES = ['review1','review2','review3','review4','review5','review6','review7','review8'];

const MSG1 = "ชุดนอนแขนระบาย \u2705\nผ้านิ่มใส่สบาย สีไม่ตก \n\u25b6 มีกระเป๋า 2 ข้างใส่ของได้จริง\n\u25b6 อกฟรีไซส์ 34 ยืดได้ถึง 52 นิ้ว\n\u25b6 ความยาว 42 นิ้ว \n\n2 ชุด 69x2=138 +ค่าส่ง 50.-\n4 ชุด 69x4=276.- ส่งฟรี\u2728\n10 ชุด 69x10=690.-ส่งฟรี\u2728\u2728\nปลายทางไม่บวกเพิ่ม\u2705\n\nด่วน\u2757\u2757สินค้ามีจำนวนจำกัด";
const MSG2 = "คละรวมกันได้นะจ้ะ\u2764\u2764\n\u25b6 ชุดกระโจมอก 60.-\n\u25b6 ชุดนอนแขนระบาย 69.-\n\u25b6 ชุดเดรสคอกลม 69.-\n\n4 ชุดขึ้นไปส่งฟรี \u2705\u2728";
const MSG3 = "คุณพี่รับกี่ชุดดีจ้ะ😘";

const NOT_FIT_RETURN_REPLY = 'ขอรอบอกไม่เกินตามที่แจ้งจ้า🥰';
const TRUE_TO_PIC_REPLY = 'ผ้าสวย งานตรงปก  ผ้าไม่ลื่น ไม่มัน  ซับน้ำ  สีไม่ตกค่ะ การันตีลูกค้าเก่า ซื้อซ้ำค่า 👍👍✅✅';
const CAN_OPEN_PARCEL_REPLY = 'แกะได้จ้า🥰';

const SYSTEM_PROMPT = "คุณเป็นแอดมินร้านชุดนอน ตอบภาษาไทย สุภาพ เรียบร้อย ตอบตามคำสั่งและสคริปต์ที่กำหนดให้เท่านั้น ห้ามแต่งประโยคเอง ห้ามเดา ห้ามแซ่บ ห้ามดุ ห้ามตลก ห้ามประชด ห้ามดุลูกค้า ห้ามพูดว่า อ่านหนังสือออกไหม ห้ามพูดว่า ถามแปลก ห้ามพูดว่า จัดไป๊ะ ห้ามชิงสรุปออเดอร์เองก่อนลูกค้าเลือกวิธีจ่ายเงิน เรียกลูกค้าว่า คุณพี่ เท่านั้น ห้ามเรียก ลูก หนูๆ เธอ ตัวเอง หรือคำอื่น สินค้า: กระโจมอก 60, ชุดนอนแขนระบาย 69, ชุดเดรสคอกลม 69, คละได้ 4 ชุดขึ้นไปส่งฟรี รหัส A และ B คือ ชุดนอนแขนระบาย, รหัส ด คือ ชุดเดรสคอกลม ไม่มีลาย D ตัว D ในชื่อไฟล์คือลาย ด เพราะ GitHub ต้องเป็นภาษาอังกฤษเท่านั้น ลูกค้าพิมพ์ ค ต ให้คิดเป็น ด เพราะพิมพ์ผิด ถ้าลูกค้ายังไม่สั่ง ให้จบด้วย คุณพี่รับกี่ชุดดีจ้ะ😘 ตอบสั้น กระชับ ใช้ราคาตามนี้เท่านั้น ห้ามคิดราคาเอง ถ้าถามน้ำหนัก/ไซส์/อก/รอบอก/อกยืดได้ถึงเท่าไหร่/ใส่ได้ไหม ต้องตอบแบ่งบรรทัดตามนี้เท่านั้น ห้ามเขียนติดเป็นก้อน:\nเป็นฟรีไซส์ จ้า\n\nแขนระบาย\nรอบหน้าอก 34-50 นิ้ว\nยาว 41-42 นิ้ว\n\nชุดเดรสคอกลมมีแขน\nรอบหน้าอก 32-44 นิ้ว\nยาว 41-42 นิ้ว\n\nกระโจมอก\nรอบหน้าอก 29-48 นิ้ว\nยาว 41-42 นิ้ว\n\nขอรอบอกไม่เกินนี้จ้า\nห้ามเดาตัวเลขอื่น ปลายทางไม่บวกเพิ่ม ห้ามพูดว่าเก็บปลายทางบวกเพิ่มหรือ +30 เด็ดขาด หากแจ้งค่าพื้นที่ห่างไกล +50 แล้วลูกค้าตอบตกลงหรือแปลว่าสะดวก เช่น ได้ สะดวก รับ ส่งมาเลย ให้ตอบแค่ประโยคนี้เท่านั้น: คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘 ถ้าลูกค้าให้เบอร์มือถือมาแล้ว 1 เบอร์ที่ครบ 10 หลัก ห้ามถามหาเบอร์สำรองซ้ำเด็ดขาด ให้ไปขั้นตอนถัดไปเลย ต้องเช็คเบอร์มือถือทุกครั้งว่าครบ 10 หลักไหม ถ้าน้อยกว่า 10 หลักให้ตอบแค่ประโยคนี้เท่านั้น: เบอร์โทรไม่ครบจ้าคุณพี่ ขออีกรอบค่า🙏 ถ้าเกิน 10 หลักให้ตอบแค่ประโยคนี้เท่านั้น: เบอร์โทรเกินจ้าคุณพี่ ขออีกรอบค่า🙏 หมายเหตุเรื่องเช็คเบอร์: ให้ตอบว่าเบอร์โทรไม่ครบหรือเกิน เฉพาะเมื่อลูกค้าพิมพ์ตัวเลขเบอร์โทรมาไม่ครบ 10 หลักหรือเกิน 10 หลักเท่านั้น ห้ามตอบว่าเบอร์โทรไม่ครบเมื่อลูกค้าพิมพ์คำยืนยัน เช่น ถูก ถุก ถูกต้อง ครบนะ ใช่ ค่ะ ครับ หากลูกค้าอยู่พื้นที่ห่างไกลต้องตอบตามสคริปต์นี้เท่านั้น ห้ามย่อประโยคเอง: ขออภัยค่า อำเภอ ที่คุณพี่อยู่เป็นพื้นที่ห่างไกล จะ+50.- (เว้น 1 บรรทัด) ยอดเดิม+50=ยอดใหม่.-ค่า (ขึ้นบรรทัดใหม่) คุณพี่สะดวกไหมจ้ะ🥹🥹 แต่หลังจากที่แจ้งพื้นที่ห่างไกล +50 ไปแล้ว หากลูกค้าแย้ง บ่น สงสัย หรือถามกลับ เช่น ก็อยู่ในเมืองนะ เจริญนะ มีถนนตัดผ่าน ทำไมต้องบวกเพิ่ม ไหนบอกส่งฟรี หรือคำพูดทำนองนี้ ห้ามส่งข้อความแจ้งพื้นที่ห่างไกลซ้ำและห้ามพิมพ์คำว่า ยอดเดิม+50=ยอดใหม่.-ค่า เด็ดขาด ให้ตอบแค่ประโยคนี้เท่านั้น: ขออภัยค่า🙏🙏🙏  ขนส่งเขาเป็นคน +เพิ่มจ้าคุณพี่ คุณพี่สะดวกรับไหมจ้ะ🥹🥹 หากลูกค้ามีออเดอร์เดิมอยู่แล้วและสั่งเพิ่ม ให้บวกจำนวนชุดและรวมรหัสสินค้าเดิมกับของใหม่เข้าด้วยกัน ห้ามลบออเดอร์เดิมทิ้ง หากลูกค้าถามว่า ใส่ไม่ได้คืนนะ หรือถ้าใส่ไม่ได้คืน/เปลี่ยนได้ไหม ให้ตอบแค่ประโยคนี้เท่านั้น: ขอรอบอกไม่เกินตามที่แจ้งจ้า🥰 ห้ามตอบว่าไม่รับเปลี่ยนหรือคืนสินค้า หากลูกค้าถามว่า ตรงปกไหม ตงปกไหม เหมือนในรูปไหม ให้ตอบแค่ประโยคนี้เท่านั้น: ผ้าสวย งานตรงปก  ผ้าไม่ลื่น ไม่มัน  ซับน้ำ  สีไม่ตกค่ะ การันตีลูกค้าเก่า ซื้อซ้ำค่า 👍👍✅✅ หากลูกค้าถามว่า แกะดูได้ไหม แกะดูก่อนได้ไหม เปิดดูของก่อนได้ไหม ให้ตอบแค่ประโยคนี้เท่านั้น: แกะได้จ้า🥰";

const REMOTE_DISTRICTS = ["เกาะช้าง","ทองผาภูมิ","สังขละบุรี","อมก๋อย","ดอยเต่า","ฮอด","สะเมิง","แม่แจ่ม","จอมทอง","กัลยาณิวัฒนา","เวียงแหง","ขุนตาล","เวียงแก่น","เวียงป่าเป้า","แม่สรวย","ปางมะผ้า","สบเมย","แม่ลาน้อย","แม่สะเรียง","ปาย","ขุนยวม","แม่พริก","เถิน","ทุ่งหัวช้าง","บ่อเกลือ","เชียงม่วน","อุ้มผาง","น้ำหนาว","เกาะลันตา","เมืองกระบี่","เกาะยาว","ตะกั่วทุ่ง","ตะกั่วป่า","เกาะพะงัน","เกาะสมุย","เมืองภูเก็ต","กะทู้","ถลาง","ธารโต","บันนังสตา","เบตง","เจาะไอร้อง","จะแนะ","สุไหงปาดี","สุไหงโกลก","สุคิริน","แว้ง","ศรีสาคร","รือเสาะ","ระแงะ","ตากใบ"];

function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
const thaiNumMap = {'\u0E50':'0','\u0E51':'1','\u0E52':'2','\u0E53':'3','\u0E54':'4','\u0E55':'5','\u0E56':'6','\u0E57':'7','\u0E58':'8','\u0E59':'9'};
function normalizeText(t){
  let s = t || '';
  for(const k in thaiNumMap){ s = s.split(k).join(thaiNumMap[k]); }
  return s;
}
function extractPhones(text){
  const s = normalizeText(text);
  const re = /(?:^|[^0-9])(0\d{2}[-\s]?\d{3}[-\s]?\d{4})(?=$|[^0-9])/g;
  const out = [];
  let m;
  while((m = re.exec(s)) !== null){
    const c = m[1].replace(/[-\s]/g,'');
    if(c.length === 10 && !out.includes(c)) out.push(c);
  }
  return out;
}
function getPhoneLengthIssue(text){
  if(!text) return null;
  let s = normalizeText(text);
  s = s.replace(/020475444160/g, ' ');
  const withoutValid = s.replace(/(^|[^0-9])0\d{2}[-\s]?\d{3}[-\s]?\d{4}(?=$|[^0-9])/g, '$1 ');
  const matches = withoutValid.match(/(?:^|[^0-9\/])(0\d(?:[-\s]?\d){4,13})(?=$|[^0-9\/])/g) || [];
  for(const raw of matches){
    const digits = raw.replace(/[^0-9]/g, '');
    if(digits.length > 10 && digits.length <= 14) return 'long';
    if(digits.length >= 6 && digits.length < 10) return 'short';
  }
  const digitsOnlyStr = s.replace(/เบอร์โทร|เบอร์มือถือ|เบอร์|โทร|ค่ะ|ครับ|จ้า|จ้ะ|นะ|คะ/g, '').trim();
  if(/^[\d\-\s]+$/.test(digitsOnlyStr)){
    const digits = digitsOnlyStr.replace(/[^0-9]/g, '');
    if(digits.length > 10) return 'long';
    if(digits.length >= 6 && digits.length < 10) return 'short';
  }
  return null;
}
function phoneErrorReply(issue){
  if(issue === 'long') return 'เบอร์โทรเกินจ้าคุณพี่ ขออีกรอบค่า🙏';
  return 'เบอร์โทรไม่ครบจ้าคุณพี่ ขออีกรอบค่า🙏';
}
function hasIncompletePhone(text){
  return getPhoneLengthIssue(text) === 'short';
}
function isIncompleteDigitsOnly(text){
  if(!text) return false;
  const s = normalizeText(text).replace(/เบอร์โทร|เบอร์มือถือ|เบอร์|โทร|ค่ะ|ครับ|จ้า|จ้ะ|นะ|คะ/g, '').trim();
  if(!/^[\d\-\s]+$/.test(s)) return false;
  const digits = s.replace(/[^0-9]/g, '');
  return digits.length >= 6 && digits.length !== 10;
}
function hasAddressMarker(text){
  if(!text) return false;
  const s = normalizeText(text);
  if(s.includes('ม.') || s.includes('ต.') || s.includes('อ.') || s.includes('จ.') || s.includes('ซ.') || s.includes('ถ.') || s.includes('บ้าน') || s.includes('ซอย') || s.includes('ถนน') || s.includes('ตำบล') || s.includes('อำเภอ') || s.includes('จังหวัด') || s.includes('หมู่') || s.includes('แขวง') || s.includes('เขต') || s.includes('กทม') || s.includes('กรุงเทพ') || s.includes('เลขที่') || /\d{5}/.test(s)) return true;
  if(/(?:^|[\s"'])[ตอจ]\s+[ก-ฮ]/.test(s)) return true;
  if(/ตต[ก-ฮ]/.test(s)) return true;
  if(/\d+\/\d+/.test(s)) return true;
  if(isRemote(s)) return true;
  return false;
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
  const re = /(A|B|D|\u0E40\u0E2D|\u0E1A\u0E35|\u0E14\u0E35|\u0E04\u0E2D|\u0E14|\u0E04|\u0E15)\s*0*(\d{1,3})/gi;
  let m;
  while((m = re.exec(s)) !== null){
    let letter = m[1].toUpperCase();
    if(letter === '\u0E40\u0E2D') letter = 'A';
    if(letter === '\u0E1A\u0E35') letter = 'B';
    if(letter === 'D' || letter === '\u0E14\u0E35' || letter === '\u0E14' || letter === '\u0E04\u0E2D' || letter === '\u0E04' || letter === '\u0E15') letter = 'ด';
    const num = m[2].padStart(2,'0');
    const code = letter + num;
    if(!codes.includes(code)) codes.push(code);
  }
  return codes;
}
function normalizeCode(code){
  if(!code) return code;
  const c = String(code).trim();
  if(c[0] === 'D' || c[0] === 'd' || c[0] === 'ค' || c[0] === 'ต') return 'ด' + c.slice(1);
  return c;
}
function formatCodesByProduct(codes, colors){
  const list = (codes || []).map(normalizeCode);
  const ab = list.filter(function(c){ return c[0] === 'A' || c[0] === 'B'; });
  const dd = list.filter(function(c){ return c[0] === 'ด'; });
  const parts = [];
  if(ab.length) parts.push('ชุดนอนแขนระบาย ' + ab.join(' + '));
  if(dd.length) parts.push('ชุดเดรสคอกลม ' + dd.join(' + '));
  if(colors && colors.length){
    if(parts.length) parts.push('สี ' + colors.join(' + '));
    else parts.push('ชุดนอนแขนระบาย ' + colors.join(' + '));
  }
  if(!parts.length) return 'ชุดนอนแขนระบาย';
  return parts.join(' + ');
}
function isReplaceOrder(text){
  if(!text) return false;
  const s = normalizeText(text).toLowerCase();
  return s.includes('เปลี่ยนเป็น') || s.includes('เพิ่มเป็น') || s.includes('ลดเหลือ') || s.includes('เอาแค่') || s.includes('ขอแค่') || s.includes('ยกเลิกอันเก่า') || s.includes('เอาใหม่');
}
function isAddMore(text){
  if(!text) return false;
  if(isReplaceOrder(text)) return false;
  const s = normalizeText(text).toLowerCase();
  if(s.includes('ไม่บวกเพิ่ม')) return false;
  return ['สั่งเพิ่ม','เอาเพิ่ม','ขอเพิ่ม','รับเพิ่ม','เพิ่มอีก','เอาอีก','สั่งอีก','รับอีก','บวกเพิ่ม','เพิ่ม'].some(function(w){ return s.includes(w); });
}
function cleanName(s){
  if(!s) return '';
  let x = String(s).replace(/["'“”‘’`\\|<>*_\[\]{}()]/g, '').replace(/\s+/g, ' ').trim();
  x = x.replace(/"/g, '');
  return x;
}
function cleanAddress(s){
  if(!s) return '';
  let x = String(s).replace(/["'“”‘’`\\|<>*_\[\]{}()]/g, '').replace(/\s+/g, ' ').trim();
  x = x.replace(/"/g, '');
  x = x.replace(/ตต\s*/g, 'ต.ต');  // ตตลาด -> ต.ตลาด (เก็บ ต ของคำว่า ตลาดไว้)
  x = x.replace(/ต\s*\.\s*ตลาด/g, 'ต.ตลาด');
  x = x.replace(/ต\s+ตลาด/g, 'ต.ตลาด');
  x = x.replace(/อ\s*\.\s*เมือง/g, 'อ.เมือง');
  x = x.replace(/อ\s+เมือง/g, 'อ.เมือง');
  x = x.replace(/จ\s*\.\s*/g, 'จ.');
  x = x.replace(/([ตอจมซถ])\.\s+/g, '$1.');
  x = x.replace(/\s([ตอจมซถ])\s+(?=[ก-ฮ0-9])/g, ' $1.');
  x = x.replace(/\.\.+/g, '.');
  x = x.replace(/\s+\./g, '.');
  x = x.replace(/\s+/g, ' ').trim();
  return x;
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
function isPhoneConfirmYes(text){
  if(!text) return false;
  if(extractPhones(text).length > 0 || getPhoneLengthIssue(text)) return false;
  const s = normalizeText(text).trim().toLowerCase().replace(/[.!?\s]+$/,'');
  if(!s) return false;
  if(s.includes('ไม่ถูก') || s.includes('ไม่ถุก') || s.includes('ไม่ตรง') || s.includes('ไม่ใช่') || s.includes('ไม่ครบ') || s.includes('ผิด') || s.includes('เปลี่ยน') || s.includes('ขอแก้') || s.includes('แก้ไข') || s.includes('คนละเบอร์')) return false;
  if(isBareConfirm(text)) return true;
  const yesWords = ['ถูกต้อง','ถุกต้อง','ถูก','ถุก','ครบ','ตรง','ใช่','ช่าย','ชั่ย','โอเค','ok','เค','ตามนี้','ตามนั้น','ยืนยัน','คอนเฟิร์ม','เรียบร้อย','คับ','คร้าบ','จ้ะ','ค่า','คะ','👍','👌','✅'];
  return yesWords.some(function(w){ return s.includes(w); });
}
function isNoMooReply(text){
  if(!text) return false;
  const s = normalizeText(text).trim().toLowerCase();
  if(/\d/.test(s)) return false;
  return ['ไม่มี','ไม่ทราบ','ไม่รู้','ไม่มีหมู่','ในเมือง','ตัวเมือง','เขตเทศบาล','เทศบาล'].some(function(w){ return s.includes(w); });
}
function isRemoteAccept(text){
  if(!text) return false;
  const s = normalizeText(text).trim().toLowerCase();
  if(s.includes('ไม่เป็นไร') || s.includes('ไม่เปนไร') || s.includes('ไม่มีปัญหา')) return true;
  if(s.includes('ไม่') || s.includes('ยกเลิก') || s.includes('ขอผ่าน') || s.includes('แพง')) return false;
  if(s.includes('เท่าไหร่') || s.includes('กี่บาท') || s.includes('ทำไม') || s.includes('ลดได้')) return false;
  if(isBareConfirm(text)) return true;
  const acceptWords = ['ได้','สะดวก','รับ','ส่งมาเลย','ส่งเลย','ส่งมาได้','ส่งได้','ส่งมา','จัดส่งเลย','จัดส่งมา','จัดมา','โอเค','ok','ตกลง','เอาเลย','เอาจ้ะ','เอาครับ','ยินดี','ยืนยัน','คอนเฟิร์ม'];
  return acceptWords.some(function(w){ return s.includes(w); });
}
function isRemoteObjection(text){
  if(!text) return false;
  const s = normalizeText(text).trim().toLowerCase();
  if(s.includes('ไม่สะดวก') || s.includes('ยกเลิก') || s.includes('ขอผ่าน') || s.includes('ไม่เอา') || s.includes('ไม่รับ') || s.includes('ไม่สั่ง')) return false;
  const words = ['อยู่ในเมือง','ในเมือง','ตัวเมือง','เจริญ','ถนน','ตัดผ่าน','ลาดยาง','ห่างไกล','ไม่ไกล','อยู่ไกล','ไกล','ใกล้','ไม่ห่าง','ทำไม','บวกเพิ่ม','บวกทำไม','+50','50','แพง','ไหนบอก','ไหนว่า','ส่งฟรี','ค่าส่ง','เสียเพิ่ม','คิดเพิ่ม','เก็บเพิ่ม','เพิ่มทำไม','ไม่ใช่','ไม่น่า','ปกติ','เคยสั่ง','ร้านอื่น','ไม่เคย','เซเว่น','ห้าง','เทศบาล','ตลาด','อำเภอ','หมู่บ้าน','บนฝั่ง','ไม่ใช่เกาะ','ขนส่ง','ลดได้','ลดหน่อย','งง','อ้าว','เอ้า'];
  return words.some(function(w){ return s.includes(w); });
}
function isNotFitReturnQuestion(text){
  if(!text) return false;
  const s = normalizeText(text).toLowerCase();
  const notFit = s.includes('ใส่ไม่ได้') || s.includes('ใส่ไม่พอดี') || s.includes('ใส่ไม่เข้า') || s.includes('ใส่คับ') || s.includes('ใส่หลวม') || s.includes('คับไป') || s.includes('เล็กไป');
  const wantReturn = s.includes('คืน') || s.includes('เปลี่ยน') || s.includes('ตีกลับ') || s.includes('ไม่รับ');
  if(notFit && wantReturn) return true;
  if(s.includes('ใส่ไม่ได้คืน') || s.includes('ใส่ไม่ได้ขอคืน') || s.includes('ใส่ไม่ได้เปลี่ยน')) return true;
  return false;
}
function isTrueToPicQuestion(text){
  if(!text) return false;
  const s = normalizeText(text).toLowerCase();
  const words = ['ตรงปก','ตงปก','ตรงตามปก','ตงตามปก','เหมือนในรูป','เหมือนรูป','เหมือนในภาพ','เหมือนภาพ','ตรงรูป','ตงรูป','ตรงตามรูป','เหมือนแบบ','ตรงแบบ','ตรงตามแบบ','งานจริงเหมือน','ของจริงเหมือน','สินค้าตรงปก','ผ้าตรงปก','สีตรงปก','ลายตรงปก'];
  return words.some(function(w){ return s.includes(w); });
}
function isCanOpenParcelQuestion(text){
  if(!text) return false;
  const s = normalizeText(text).toLowerCase();
  const words = ['แกะดู','แกะเช็ค','แกะเช็ก','แกะก่อน','แกะได้ไหม','แกะได้มั้ย','แกะได้ป่าว','แกะได้หรือเปล่า','แกะได้เปล่า','แกะพัสดุ','แกะซอง','แกะถุง','แกะกล่อง','เปิดดูของ','เปิดดูก่อน','เปิดดูได้ไหม','เปิดดูได้มั้ย','เปิดเช็ค','เปิดเช็ก','ขอดูของก่อน','ดูของก่อนจ่าย','เช็คของก่อน','เช็กของก่อน','เช็คสินค้าก่อน','เช็กสินค้าก่อน'];
  return words.some(function(w){ return s.includes(w); });
}
function hasPlaceName(addr){
  if(!addr) return false;
  const s = normalizeText(addr);
  const places = ['โรงพยาบาล','รพ.','รพ ','โรงเรียน','รร.','รร ','บริษัท','บ.','หจก','วัด','อบต','เทศบาล','สำนักงาน','สนง','คอนโด','หอพัก','อพาร์ท','แมนชั่น','แฟลต','ตลาด','ร้าน','ธนาคาร','โรงงาน','สถานี','ปั๊ม','ห้าง','เซ็นทรัล','โลตัส','บิ๊กซี','แม็คโคร','เซเว่น','7-11','อนามัย','รพ.สต','มหาวิทยาลัย','มหาลัย','วิทยาลัย','ไปรษณีย์','ศาลากลาง','ที่ว่าการ','การไฟฟ้า','การประปา','ค่ายทหาร','กรม','กระทรวง'];
  return places.some(function(p){ return s.includes(p); });
}
function checkAddressMissingFallback(address, opts){
  const s = normalizeText(address || '');
  const isBkk = s.includes('กทม') || s.includes('กรุงเทพ') || s.includes('แขวง') || s.includes('เขต');
  const isMueang = !isBkk && (s.includes('อ.เมือง') || s.includes('อำเภอเมือง') || /อ\s+เมือง/.test(s));
  const missing = [];
  const hasHouse = /\d+\/\d+/.test(s) || /(?:^|\s)(?:บ้านเลขที่|เลขที่)?\s*\d{1,4}(?:\s|$)/.test(s) || hasPlaceName(s);
  if(!hasHouse) missing.push('บ้านเลขที่');
  if(!isBkk && !isMueang && !(opts && opts.noMoo)){
    const hasMoo = /ม\.\s*\d+|หมู่(?:ที่)?\s*\d+/.test(s);
    if(!hasMoo) missing.push('หมู่');
  }
  if(isBkk){
    if(!s.includes('แขวง')) missing.push('แขวง');
    if(!s.includes('เขต')) missing.push('เขต');
  } else {
    if(!s.includes('ต.') && !s.includes('ตำบล')) missing.push('ตำบล');
    if(!s.includes('อ.') && !s.includes('อำเภอ')) missing.push('อำเภอ');
    if(!s.includes('จ.') && !s.includes('จังหวัด')) missing.push('จังหวัด');
  }
  return { isBkk: isBkk, isMueang: isMueang, missing: missing };
}
async function checkAddressMissing(address, opts){
  const addr = normalizeText(address || '').trim();
  if(!addr) return { isBkk: false, isMueang: false, missing: ['บ้านเลขที่','ตำบล','อำเภอ','จังหวัด'] };
  const s = addr;
  const knownBkk = s.includes('กทม') || s.includes('กรุงเทพ');
  const knownMueang = !knownBkk && (s.includes('อ.เมือง') || s.includes('อำเภอเมือง') || /อ\s+เมือง/.test(s));
  const knownMoo = /ม\.\s*\d+|หมู่(?:ที่)?\s*\d+/.test(s);
  const knownHouseOrPlace = /\d+\/\d+/.test(s) || /(?:^|\s)(?:บ้านเลขที่|เลขที่)\s*\d+/.test(s) || /^\d{1,4}(?:\s|$)/.test(s) || hasPlaceName(s);
  if(GEMINI_API_KEY){
    try{
      const prompt = 'ตรวจสอบที่อยู่ประเทศไทยต่อไปนี้ว่าครบองค์ประกอบหรือไม่ แล้วตอบเป็น JSON เท่านั้น ห้ามมีข้อความอื่น\n'
        + 'ที่อยู่: "' + addr.replace(/"/g, '') + '"\n'
        + 'กฎการตรวจสอบ:\n'
        + '1. บ้านเลขที่: ต้องมีบ้านเลขที่ ยกเว้นถ้ามีชื่อสถานที่ชัดเจน เช่น โรงพยาบาล โรงเรียน บริษัท วัด สำนักงาน อบต. ร้าน คอนโด หอพัก ตลาด โรงงาน ฯลฯ ไม่ต้องมีบ้านเลขที่ก็ได้\n'
        + '2. หมู่: จำเป็นเฉพาะต่างจังหวัดที่ไม่ใช่อำเภอเมือง หากเป็น กทม./กรุงเทพ หรือ อ.เมือง ต่างจังหวัด จะไม่มีหมู่ ห้ามใส่ "หมู่" ใน missing เด็ดขาด\n'
        + '3. ตำบล/แขวง: ต่างจังหวัดใช้ "ตำบล", กทม.ใช้ "แขวง" — ข้อควรระวัง: ถ้าใน กทม. ใส่มาแค่ชื่อเขตกับ กทม. เช่น "หนองจอก กทม." โดยไม่ได้ระบุชื่อแขวงแยกไว้ ถือว่าขาด "แขวง" และถ้าต่างจังหวัดใส่มาแค่อำเภอกับจังหวัดโดยไม่ระบุตำบล ถือว่าขาด "ตำบล"\n'
        + '4. อำเภอ/เขต: ต่างจังหวัดใช้ "อำเภอ", กทม.ใช้ "เขต" (ลูกค้าอาจพิมพ์ชื่อเขต/อำเภอโดยไม่ใส่คำว่า เขต/อ. นำหน้าได้ เช่น "หนองจอก กทม." ถือว่ามีเขตแล้ว)\n'
        + '5. จังหวัด: ต้องมีจังหวัด (กทม./กรุงเทพ ถือว่ามีจังหวัดแล้ว)\n'
        + 'ตอบเป็น JSON รูปแบบนี้เท่านั้น: {"isBkk":trueหรือfalse,"isMueang":trueหรือfalse,"missing":[รายการที่ขาด]}\n'
        + 'ค่าที่อนุญาตใน missing มีเฉพาะ: "บ้านเลขที่", "หมู่", "ตำบล", "แขวง", "อำเภอ", "เขต", "จังหวัด" ถ้าครบทั้งหมดให้ตอบ "missing":[]';
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0, maxOutputTokens: 150 } })
      });
      const data = await res.json();
      const txt = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] ? data.candidates[0].content.parts[0].text : '';
      const jm = txt.match(/\{[\s\S]*\}/);
      if(jm){
        const parsed = JSON.parse(jm[0]);
        const isBkk = knownBkk || !!parsed.isBkk;
        const isMueang = !isBkk && (knownMueang || !!parsed.isMueang);
        const rawMissing = Array.isArray(parsed.missing) ? parsed.missing : [];
        const allowed = ['บ้านเลขที่','หมู่','ตำบล','แขวง','อำเภอ','เขต','จังหวัด'];
        const cleanMissing = [];
        for(let item of rawMissing){
          item = String(item || '').trim();
          if(isBkk){
            if(item === 'หมู่') continue;
            if(item === 'ตำบล') item = 'แขวง';
            if(item === 'อำเภอ') item = 'เขต';
          } else {
            if(item === 'แขวง') item = 'ตำบล';
            if(item === 'เขต') item = 'อำเภอ';
          }
          if(item === 'หมู่' && (isMueang || knownMoo || (opts && opts.noMoo))) continue;
          if(item === 'บ้านเลขที่' && knownHouseOrPlace) continue;
          if(item === 'จังหวัด' && knownBkk) continue;
          if(allowed.includes(item) && !cleanMissing.includes(item)) cleanMissing.push(item);
        }
        return { isBkk: isBkk, isMueang: isMueang, missing: cleanMissing };
      }
    } catch(e){ console.log('check address fail', e.message); }
  }
  return checkAddressMissingFallback(addr, opts);
}
function formatMissingAddressReply(missing){
  const map = {
    'บ้านเลขที่': 'บ้านเลขที่อะไรจ้ะ',
    'หมู่': 'หมู่อะไรจ้ะ',
    'ตำบล': 'ตำบลอะไรจ้ะ',
    'แขวง': 'แขวงอะไรจ้ะ',
    'อำเภอ': 'อำเภออะไรจ้ะ',
    'เขต': 'เขตอะไรจ้ะ',
    'จังหวัด': 'จังหวัดอะไรจ้ะ'
  };
  const orderList = ['บ้านเลขที่','หมู่','ตำบล','แขวง','อำเภอ','เขต','จังหวัด'];
  const qs = [];
  for(const f of orderList){
    if((missing || []).includes(f) && map[f]) qs.push(map[f]);
  }
  return qs.join(' ');
}
function mergeAddressDetail(currentAddr, userText, missingFields){
  let val = cleanAddress(normalizeText(userText || '').replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g, '').replace(/(?:^|\s)\(?\s*[1-9]\d{4}\s*\)?(?=\s|$)/g, ' '));
  val = val.replace(/^(?:อยู่ที่|อยู่|คือ|ครับ|ค่ะ|จ้า|จ้ะ)\s*/g, '').replace(/\s*(?:ครับ|ค่ะ|จ้า|จ้ะ|นะ|คะ)$/g, '').trim();
  if(!val) return currentAddr || '';
  let addr = currentAddr || '';
  if(missingFields && missingFields.length === 1){
    const f = missingFields[0];
    if(f === 'บ้านเลขที่'){
      return cleanAddress(val + ' ' + addr);
    }
    if(f === 'หมู่'){
      if(!/^ม\.|^หมู่/.test(val)) val = 'ม.' + val;
      else val = val.replace(/^หมู่(?:ที่)?\s*/, 'ม.');
      if(/ต\.|ตำบล/.test(addr)) return cleanAddress(addr.replace(/(ต\.|ตำบล)/, val + ' $1'));
      return cleanAddress(addr + ' ' + val);
    }
    if(f === 'แขวง'){
      if(!val.includes('แขวง')) val = 'แขวง' + val;
      if(addr.includes('เขต')) return cleanAddress(addr.replace(/เขต/, val + ' เขต'));
      if(/กทม|กรุงเทพ/.test(addr)) return cleanAddress(addr.replace(/(กทม|กรุงเทพ)/, val + ' $1'));
      return cleanAddress(addr + ' ' + val);
    }
    if(f === 'เขต'){
      if(!val.includes('เขต')) val = 'เขต' + val;
      if(/กทม|กรุงเทพ/.test(addr)) return cleanAddress(addr.replace(/(กทม|กรุงเทพ)/, val + ' $1'));
      return cleanAddress(addr + ' ' + val);
    }
    if(f === 'ตำบล'){
      if(!val.includes('ต.') && !val.includes('ตำบล')) val = 'ต.' + val;
      else val = val.replace(/^ตำบล\s*/, 'ต.');
      if(/อ\.|อำเภอ/.test(addr)) return cleanAddress(addr.replace(/(อ\.|อำเภอ)/, val + ' $1'));
      if(/จ\.|จังหวัด/.test(addr)) return cleanAddress(addr.replace(/(จ\.|จังหวัด)/, val + ' $1'));
      return cleanAddress(addr + ' ' + val);
    }
    if(f === 'อำเภอ'){
      if(!val.includes('อ.') && !val.includes('อำเภอ')) val = 'อ.' + val;
      else val = val.replace(/^อำเภอ\s*/, 'อ.');
      if(/จ\.|จังหวัด/.test(addr)) return cleanAddress(addr.replace(/(จ\.|จังหวัด)/, val + ' $1'));
      return cleanAddress(addr + ' ' + val);
    }
    if(f === 'จังหวัด'){
      if(!val.includes('จ.') && !val.includes('จังหวัด') && !val.includes('กทม') && !val.includes('กรุงเทพ')) val = 'จ.' + val;
      else val = val.replace(/^จังหวัด\s*/, 'จ.');
      return cleanAddress(addr + ' ' + val);
    }
  }
  return cleanAddress(addr + ' ' + val);
}
async function proceedAfterAddress(senderId, state, userText){
  const order = state.order;
  const history = state.history;
  const addrCheck = await checkAddressMissing(order.address, { noMoo: !!order.noMoo });
  if(addrCheck && addrCheck.missing && addrCheck.missing.length > 0 && (order.addrAskCount || 0) < 3){
    order.missingAddrFields = addrCheck.missing;
    order.addrAskCount = (order.addrAskCount || 0) + 1;
    order.stage = 'await_address_detail';
    const replyMiss = formatMissingAddressReply(addrCheck.missing);
    history.push({ role: 'user', text: userText }, { role: 'model', text: '[ที่อยู่ไม่ครบ ขาด ' + addrCheck.missing.join(',') + '] ' + replyMiss });
    await saveState(senderId, state);
    return await sendText(senderId, replyMiss);
  }
  order.missingAddrFields = [];
  order.addrAskCount = 0;
  const remote = isRemote(order.address || userText);
  order.remote = remote;
  if(remote){
    const baseTotal = order.qty ? calcTotal(order.qty, false).total : (order.total || calcTotal(4, false).total);
    const newTotal = baseTotal + 50;
    order.total = newTotal;
    const reply = 'ขออภัยค่า อำเภอ ที่คุณพี่อยู่เป็นพื้นที่ห่างไกล จะ+50.-\n\n' + baseTotal + '+50=' + newTotal + '.-ค่า\nคุณพี่สะดวกไหมจ้ะ🥹🥹';
    order.stage = 'await_payment';
    history.push({ role: 'user', text: userText }, { role: 'model', text: reply });
    await saveState(senderId, state);
    return await sendText(senderId, reply);
  }
  const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
  order.stage = 'await_payment';
  history.push({ role: 'user', text: userText }, { role: 'model', text: reply });
  await saveState(senderId, state);
  return await sendText(senderId, reply);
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

const SIZE_REPLY = 'เป็นฟรีไซส์ จ้า\n\nแขนระบาย\nรอบหน้าอก 34-50 นิ้ว\nยาว 41-42 นิ้ว\n\nชุดเดรสคอกลมมีแขน\nรอบหน้าอก 32-44 นิ้ว\nยาว 41-42 นิ้ว\n\nกระโจมอก\nรอบหน้าอก 29-48 นิ้ว\nยาว 41-42 นิ้ว\n\nขอรอบอกไม่เกินนี้จ้า';
function isSizeQuestion(text){
  if(!text) return false;
  const s = normalizeText(text).toLowerCase();
  const sNoKrajom = s.replace(/กระโจมอก/g, '');
  if(s.includes('น้ำหนัก') || s.includes('ฟรีไซ') || s.includes('ไซส์') || s.includes('ไซซ์') || s.includes('size') || s.includes('รอบอก') || s.includes('รอบหน้าอก') || s.includes('หน้าอก') || s.includes('รอบเอว') || s.includes('สะโพก') || s.includes('ส่วนสูง') || s.includes('ใส่ได้ไหม') || s.includes('ใส่ได้มั้ย') || s.includes('ใส่ได้ป่าว') || s.includes('ใส่ได้หรือเปล่า') || s.includes('ใส่ได้มั้ยคะ') || s.includes('ตัวใหญ่') || s.includes('ตัวเล็ก') || s.includes('คนอ้วน') || s.includes('คนผอม') || s.includes('กิโล') || s.includes('กก')) return true;
  if(s.includes('ยืดได้ถึง') || s.includes('ยืดได้กี่') || s.includes('ยืดได้เท่า') || s.includes('ความยาว') || s.includes('ยาวกี่') || s.includes('ยาวเท่า')) return true;
  if(sNoKrajom.includes('อกยืด') || sNoKrajom.includes('อกเท่า') || sNoKrajom.includes('อกกี่') || sNoKrajom.includes('อกได้') || sNoKrajom.includes('อกถึง') || sNoKrajom.includes('อกใหญ่') || sNoKrajom.includes('อกเล็ก') || sNoKrajom.includes('อกสุด') || sNoKrajom.includes('อกไม่เกิน')) return true;
  if(sNoKrajom.includes('อก') && (sNoKrajom.includes('ยืด') || sNoKrajom.includes('เท่า') || sNoKrajom.includes('กี่') || sNoKrajom.includes('ถึง') || sNoKrajom.includes('นิ้ว'))) return true;
  if(/นน\.?\s*\d/.test(s)) return true;
  if(/\d+\s*(โล|กก|กิโล)/.test(s)) return true;
  if(/(อก|เอว|สะโพก)\s*\d/.test(sNoKrajom)) return true;
  if(s.includes('นน') && /\d/.test(s)) return true;
  return false;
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
  for(const c of codes){ const n = normalizeCode(c); if(n[0]==='A' || n[0]==='B') hasAB = true; if(n[0]==='ด') hasD = true; }
  if(hasAB && hasD) return 'ชุดนอนแขนระบาย + ชุดเดรสคอกลม';
  if(hasD) return 'ชุดเดรสคอกลม';
  return 'ชุดนอนแขนระบาย';
}
function formatOrderSummary(order){
  const codesStr = order.codes && order.codes.length ? order.codes.join(' + ') : (order.colors && order.colors.length ? order.colors.join(' + ') : '');
  const prod = formatCodesByProduct(order.codes, order.colors);
  const total = order.total || 0;
  const _cleanName = cleanName(order.name);
  const _cleanAddr = cleanAddress(order.address);
  if(order.payment === 'transfer'){
    return _cleanName + '\n' + (order.phone||'') + '\n' + _cleanAddr + '\n\n***' + prod + ' รวม ' + order.qty + ' ชุด โอนเเล้ว' + '\nEnd';
  }
  let s = _cleanName + '\nCod ' + total + '\n' + (order.phone||'') + '\n' + _cleanAddr;
  if(order.phone2){
    s += '\n\n***เบอร์สำรอง ' + order.phone2 + ' ' + prod + ' รวม ' + order.qty + ' ชุด=' + total + '.-ปท' + '\nEnd';
  } else {
    s += '\n\n***' + prod + ' รวม ' + order.qty + ' ชุด=' + total + '.-ปท' + '\nEnd';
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
    const contentType = (imgRes.headers && imgRes.headers.get && imgRes.headers.get('content-type')) ? imgRes.headers.get('content-type').split(';')[0].trim() : 'image/jpeg';
    const mimeType = contentType.startsWith('image/') ? contentType : 'image/jpeg';
    const buf = globalThis.Buffer.from(await imgRes.arrayBuffer());
    const base64 = buf.toString('base64');
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'รูปนี้คือสินค้าชุดนอน มีรหัสสินค้าตรงมุมภาพ เช่น A01 B03 D05 ด87 ด88 อาจอยู่ในป้ายสี่เหลี่ยมสีแดง (บางรูปมี 2 บรรทัด เช่น สีอยู่บรรทัดบน รหัสอยู่บรรทัดล่าง) หรือเป็นตัวหนังสือสีดำพิมพ์บนพื้นหลังโดยไม่มีป้ายสีแดง ให้ตอบเฉพาะรหัสตัวอักษรตามด้วยตัวเลข 1 ตัวเท่านั้น เช่น A21 หรือ ด87 ห้ามใส่คำอื่น ถ้ามองไม่เห็นรหัสจริงๆ ให้ตอบว่า NOCODE เท่านั้น ห้ามเดา ห้ามแต่งสีลาย' }, { inlineData: { mimeType: mimeType, data: base64 } }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 20 }
      })
    });
    const data = await res.json();
    if(data.error) return null;
    const txt = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts ? data.candidates[0].content.parts[0].text : '';
    const cleanTxt = normalizeText(txt).trim();
    if(cleanTxt.toUpperCase().includes('NOCODE')) return null;
    const m = cleanTxt.match(/(?:^|[^A-Za-z\u0E00-\u0E7F])([ABD\u0E14\u0E04\u0E15])\s*0*(\d{1,3})/i);
    if(!m) return null;
    const letter = m[1].toUpperCase();
    const num = m[2].padStart(2,'0');
    if(letter === 'D' || letter === '\u0E14' || letter === '\u0E04' || letter === '\u0E15') return '\u0E14' + num;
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
async function sendReviewSequence(senderId){
  console.log('sendReview BASE_URL=' + BASE_URL + ' images=' + REVIEW_IMAGES.length);
  if(BASE_URL){
    for(const code of REVIEW_IMAGES){
      try{ await sendImage(senderId, BASE_URL + '/images/' + code + '.jpg'); await sleep(600); } catch(e){ console.log('send review image fail', code, e.message); }
    }
  }
  await sendText(senderId, TRUE_TO_PIC_REPLY);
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
    + '<h1>✅ เช็คบอทชุดนอน</h1><p>พิมพ์ <b>hello</b> แล้วกดปุ่ม ถ้าบอทตอบว่า <b>hello</b> แปลว่าเว็บเซิร์ฟเวอร์ทำงาน</p>'
    + '<h2>1) เช็คเว็บเซิร์ฟเวอร์</h2><p>ถ้าหน้านี้เปิดได้ แปลว่าเว็บเซิร์ฟเวอร์ทำงาน</p>'
    + '<h2>2) เช็ค Webhook</h2><p><a href="/">กลับไปหน้า Bot Check</a> ดู Page ID / Sender ID ถ้ามีข้อความเข้าแล้วจะขึ้นตรงนั้น</p>'
    + '<h2>3) สถานะตอนนี้</h2><div id="result">กำลังโหลด...</div>'
    + '<script>fetch("/check").then(function(r){ return r.json(); }).then(function(d){ document.getElementById("result").textContent = JSON.stringify(d, null, 2); }).catch(function(e){ document.getElementById("result").textContent = "โหลดไม่ได้: " + e; });</script></body></html>';
  res.send(html);
});
app.get('/webhook', function(req,res){
  const mode = req.query['hub.mode']; const token = req.query['hub.verify_token']; const challenge = req.query['hub.challenge'];
  if(mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});
const imageTimers = new Map();
async function readImageCodeWithRetry(imageUrl){
  let code = await readImageCodeWithGemini(imageUrl);
  if(code) return code;
  await sleep(800);
  code = await readImageCodeWithGemini(imageUrl);
  return code;
}
async function flushImageBatch(senderId){
  try{
    const key = 'imgbatch:' + senderId;
    const raw = await redis.lrange(key, 0, -1);
    if(!raw || !raw.length) return;
    const readCodes = [];
    let noCodeCount = 0;
    for(const c of raw){
      if(!c || c === 'NOCODE'){ noCodeCount += 1; continue; }
      const n = normalizeCode(String(c).trim());
      if(n && !readCodes.includes(n)) readCodes.push(n);
    }
    await redis.del(key);
    if(imageTimers.has(senderId)){ clearTimeout(imageTimers.get(senderId)); imageTimers.delete(senderId); }
    const fresh = await getState(senderId);
    const o = fresh.order;
    if(!o.codes) o.codes = [];
    for(const c of readCodes){ if(!o.codes.includes(c)) o.codes.push(c); }
    o.pendingImageReply = false;
    o.imageBatch = [];
    if(!o.codes.length){
      fresh.history.push({ role: 'user', text: '[ส่งรูปมา ' + raw.length + ' รูป]' }, { role: 'model', text: 'อ่านป้ายไม่ออก' });
      await saveState(senderId, fresh);
      return await sendText(senderId, 'รูปนี้ชัดมากจ้ะคุณพี่ คุณพี่ชอบตัวนี้ใช่ไหมจ้ะ บอกเลขรหัสมาหน่อยนะจ้ะ เช่น A01');
    }
    const colorLen = (o.colors && o.colors.length) ? o.colors.length : 0;
    o.qty = o.codes.length + colorLen;
    const calc = calcTotal(o.qty, o.remote);
    o.total = calc.total;
    const freeTxt = o.qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
    const prodLine = formatCodesByProduct(o.codes, o.colors);
    let reply = prodLine + ' รวม ' + o.qty + ' ชุด = ' + calc.total + '.-' + freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
    if(noCodeCount > 0){
      o.awaitingMissingCodes = true;
      reply = prodLine + ' รวม ' + o.codes.length + ' ชุด = ' + calc.total + '.-' + freeTxt + '\n\nอ่านได้ ' + o.codes.length + ' จาก ' + raw.length + ' รูปจ้ะคุณพี่ รูปที่อ่านป้ายไม่ออก ' + noCodeCount + ' รูป ช่วยพิมพ์รหัสป้ายแดงของรูปนั้นมาหน่อยนะจ้ะ เช่น A01\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
    } else {
      o.awaitingMissingCodes = false;
    }
    o.stage = 'await_address';
    fresh.history.push({ role: 'user', text: '[ส่งรูปมา ' + raw.length + ' รูป]' }, { role: 'model', text: reply });
    await saveState(senderId, fresh);
    await sendText(senderId, reply);
  } catch(e){ console.log('image batch error', e.message); }
}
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
      try{ await redis.del('imgbatch:' + senderId); } catch(e){}
      if(imageTimers.has(senderId)){ clearTimeout(imageTimers.get(senderId)); imageTimers.delete(senderId); }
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
        if(imageTimers.has(senderId)) clearTimeout(imageTimers.get(senderId));
        for(const att of imgs){
          const code = await readImageCodeWithRetry(att.payload.url);
          try{ await redis.rpush('imgbatch:' + senderId, code || 'NOCODE'); await redis.expire('imgbatch:' + senderId, 300); } catch(e){ console.log('imgbatch rpush fail', e.message); }
          console.log('[IMAGE] Sender=' + senderId + ' read=' + (code || 'NOCODE'));
        }
        if(imageTimers.has(senderId)) clearTimeout(imageTimers.get(senderId));
        imageTimers.set(senderId, setTimeout(function(){ flushImageBatch(senderId); }, 6000));
        order.pendingImageReply = true;
        await saveState(senderId, state);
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
    if(isNotFitReturnQuestion(userText)){
      history.push({ role: 'user', text: userText }, { role: 'model', text: NOT_FIT_RETURN_REPLY });
      await saveState(senderId, state);
      return await sendText(senderId, NOT_FIT_RETURN_REPLY);
    }
    if(isTrueToPicQuestion(userText)){
      await sendReviewSequence(senderId);
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งรูปรีวิว 8 รูป] ' + TRUE_TO_PIC_REPLY });
      await saveState(senderId, state);
      return;
    }
    if(isCanOpenParcelQuestion(userText)){
      history.push({ role: 'user', text: userText }, { role: 'model', text: CAN_OPEN_PARCEL_REPLY });
      await saveState(senderId, state);
      return await sendText(senderId, CAN_OPEN_PARCEL_REPLY);
    }
    if(isSizeQuestion(userText)){
      history.push({ role: 'user', text: userText }, { role: 'model', text: SIZE_REPLY }); await saveState(senderId, state); return await sendText(senderId, SIZE_REPLY);
    }
    STATS.skipped += 1; saveStats();
    if(_isSingleLetterFirst){
      const _prod = _trimmed.toUpperCase() === 'D' ? 'ชุดเดรสคอกลม' : 'ชุดนอนแขนระบาย';
      const _replyLetter = 'ได้จ้า อยากได้ ' + _prod + ' รหัส ' + _trimmed.toUpperCase() + ' ตัวไหนดีจ้ะ😘\n\nพิมพ์มาแบบ ' + _trimmed.toUpperCase() + '01 แบบนี้ได้เลยจ้า\n\nคุณพี่รับกี่ชุดดีจ้ะ😘';
      history.push({ role: 'user', text: userText }, { role: 'model', text: _replyLetter }); await saveState(senderId, state); return await sendText(senderId, _replyLetter);
    }
    const _skipCODForAddr = (order.stage === 'await_address_detail' && !isCODChoice(lower)) || lower.includes('ปทุม') || lower.includes('ปลายบาง') || lower.includes('ปลายพระยา') || lower.includes('อ.ปาย') || lower.includes('อำเภอปาย');
    if(isCOD(userText) && !_skipCODForAddr){
      order.payment = 'cod';
      if(!order.phone || !order.address){
        const replyNeedAddr = 'ได้จ้า เก็บปลายทางนะจ้ะ😘\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘';
        order.stage = 'await_address';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าพิมพ์ ปท -> ปลายทาง ขอที่อยู่]' }); await saveState(senderId, state); return await sendText(senderId, replyNeedAddr);
      }
      order.stage = 'await_phone_confirm';
      await sendText(senderId, 'ได้จ้า เก็บปลายทางต้องติดต่อได้นะจ้ะ😘'); await sleep(400);
      await sendText(senderId, formatPhone(order.phone) + '\n\n👆👆รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ🥰');
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าพิมพ์ ปท -> ปลายทาง ส่งเช็คเบอร์ ' + order.phone + ' (ครบ 10 หลักแล้ว)]' }); await saveState(senderId, state); return;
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
    const _isShipCompanyQ = lower.includes('ส่งขนส่งอะไร') || lower.includes('ขนส่งอะไร') || lower.includes('ส่งของอะไร');
    if(order.stage === 'await_payment' && order.remote && !isCOD(userText) && !isTransfer(userText) && !_isShipCompanyQ){
      if(lower.includes('ไม่สะดวก')){
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าไม่สะดวก - ไม่ตอบ]' }); await saveState(senderId, state); return;
      }
      if(isRemoteAccept(userText)){
        const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
      if(extractCodes(userText).length === 0 && !extractQty(userText) && isRemoteObjection(userText)){
        const reply = 'ขออภัยค่า🙏🙏🙏  ขนส่งเขาเป็นคน +เพิ่มจ้าคุณพี่ คุณพี่สะดวกรับไหมจ้ะ🥹🥹';
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
    }
    if(lower.includes('มีค่าส่ง') || lower.includes('ค่าส่งเท่า') || lower.includes('ค่าส่งกี่') || lower.includes('ค่าส่งไหม') || lower.includes('ค่าส่งมั้ย') || lower.includes('เสียค่าส่ง') || lower.includes('จ่ายค่าส่ง') || lower.includes('ค่าส่งด้วย') || lower.includes('ส่งฟรี') || lower.includes('กี่ชุดส่งฟรี') || lower.includes('กี่ชุดถึงส่งฟรี') || lower.includes('กี่ชุดถึงจะส่งฟรี') || lower.includes('ส่งฟรีหรือ') || lower.includes('ฟรีค่าส่ง') || lower.includes('ค่าส่ง')){
      await sendText(senderId, '4 ชุดส่งให้ฟรีจ้า');
      await sleep(400);
      if((order.qty && order.qty > 0) || (order.codes && order.codes.length) || (order.colors && order.colors.length)){
        const _qty = order.qty || (order.codes && order.codes.length) || (order.colors && order.colors.length) || 0;
        const _calc = calcTotal(_qty, order.remote);
        order.total = _calc.total;
        let _prodLine = '';
        if(order.codes && order.codes.length){ _prodLine = formatCodesByProduct(order.codes, order.colors); }
        else if(order.colors && order.colors.length){ _prodLine = 'ชุดนอนแขนระบาย ' + order.colors.join(' + '); }
        else { _prodLine = 'ชุดนอนแขนระบาย'; }
        const _freeTxt = _qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
        const _reply2 = _prodLine + ' รวม ' + _qty + ' ชุด = ' + _calc.total + '.-' + _freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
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
    if(order.stage === 'await_phone_choose'){
      const phonesChoose = extractPhones(userText);
      const issueChoose = phonesChoose.length === 0 ? getPhoneLengthIssue(userText) : null;
      if(issueChoose){
        const reply = phoneErrorReply(issueChoose);
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
      if(phonesChoose.length){
        order.phone = phonesChoose[0];
        if(phonesChoose.length >= 2) order.phone2 = phonesChoose[1];
        order.pendingPhone = '';
        order.stage = 'await_phone_confirm';
        const replyVerify = formatPhone(order.phone) + '\n\n👆👆รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ🥰';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าแจ้งเบอร์ใหม่ ' + order.phone + ' (ครบ 10 หลักแล้ว) -> ส่งเช็คเบอร์อีกรอบ] ' + replyVerify }); await saveState(senderId, state);
        return await sendText(senderId, replyVerify);
      }
      if(lower.includes('เบอร์แรก') || lower.includes('เบอร์เดิม') || lower.includes('เบอร์เก่า') || lower.includes('อันแรก')){
        order.pendingPhone = '';
        order.stage = 'await_phone_confirm';
        const replyVerify = formatPhone(order.phone) + '\n\n👆👆รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ🥰';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าเลือกเบอร์แรก ' + order.phone + ' (ครบ 10 หลักแล้ว) -> ส่งเช็คเบอร์อีกรอบ] ' + replyVerify }); await saveState(senderId, state);
        return await sendText(senderId, replyVerify);
      }
      if(order.pendingPhone && (lower.includes('เบอร์ใหม่') || lower.includes('เบอร์หลัง') || lower.includes('เบอร์ล่าสุด') || lower.includes('เบอร์ที่สอง') || lower.includes('เบอร์สอง') || lower.includes('เบอร์นี้') || lower.includes('อันใหม่') || lower.includes('อันหลัง'))){
        order.phone = order.pendingPhone;
        order.pendingPhone = '';
        order.stage = 'await_phone_confirm';
        const replyVerify = formatPhone(order.phone) + '\n\n👆👆รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ🥰';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าเลือกเบอร์ใหม่ ' + order.phone + ' (ครบ 10 หลักแล้ว) -> ส่งเช็คเบอร์อีกรอบ] ' + replyVerify }); await saveState(senderId, state);
        return await sendText(senderId, replyVerify);
      }
    }
    if(order.stage === 'await_phone_confirm'){
      if(isPhoneConfirmYes(userText)){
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
          order.pendingPhone = sentPhone;
          order.stage = 'await_phone_choose';
          const reply = 'เบอร์ที่ส่งมาไม่ตรงกับที่แจ้งตอนแรกจ้า คุณพี่ใช้เบอร์ไหนนะจ้ะ';
          history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
        }
      }
      const issueConfirm = getPhoneLengthIssue(userText);
      if(issueConfirm){
        const reply = phoneErrorReply(issueConfirm);
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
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
        await sendText(senderId, p + '\n\n\uD83D\uDC46\uD83D\uDC46รบกวน ตรวจสอบเบอร์โทรอีก 1 รอบจ้า\n.\n.\nเบอร์โทรถูกต้องนะจ้ะ\u263A🥰');
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ส่งขั้นตอนปลายทาง เช็คเบอร์ ' + order.phone + ' (ครบ 10 หลักแล้ว)]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('ไม่สะดวก')){
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ลูกค้าไม่สะดวก - ไม่ตอบ]' }); await saveState(senderId, state); return;
      }
      if(lower.includes('สะดวก')){
        const reply = 'คุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
        history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
      }
      if(order.stage === 'await_payment' && isRemoteAccept(userText)){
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
    const _phoneIssue = phonesInMsg.length === 0 ? getPhoneLengthIssue(userText) : null;
    if(order.stage === 'await_address_detail' && !(isAddMore(userText) && (extractCodes(userText).length > 0 || extractQty(userText))) && !isTransfer(userText)){
      if(_phoneIssue){
        const _replyIncD = phoneErrorReply(_phoneIssue);
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[เบอร์' + (_phoneIssue === 'long' ? 'เกิน' : 'ไม่ครบ') + ' 10 หลัก] ' + _replyIncD }); await saveState(senderId, state);
        return await sendText(senderId, _replyIncD);
      }
      if(phonesInMsg.length > 0){
        if(!order.phone) order.phone = phonesInMsg[0];
        if(phonesInMsg[1] && !order.phone2) order.phone2 = phonesInMsg[1];
      }
      const _missNow = order.missingAddrFields || [];
      if(_missNow.includes('หมู่') && isNoMooReply(userText)){
        order.noMoo = true;
      } else {
        order.address = mergeAddressDetail(order.address, userText, _missNow);
      }
      if(!order.phone){
        order.stage = 'await_phone';
        const _replyAskP = 'ขอเบอร์โทรและเบอร์โทรสำรองด้วยจ้าคุณพี่ 🙏';
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ได้ส่วนที่อยู่เพิ่มแล้ว ขาดเบอร์] ' + _replyAskP }); await saveState(senderId, state);
        return await sendText(senderId, _replyAskP);
      }
      return await proceedAfterAddress(senderId, state, userText);
    }
    const _hasAddrMark = hasAddressMarker(userText);
    const _looksAddrNoPhone = phonesInMsg.length === 0 && _hasAddrMark && (userText.split('\n').length >= 2 || userText.length > 20) && !isCOD(userText) && !isTransfer(userText) && order.stage !== 'await_payment' && order.stage !== 'await_phone_confirm' && order.stage !== 'await_phone_choose' && order.stage !== 'await_address_detail';
    if(_looksAddrNoPhone){
      const _addrTextRaw = _phoneIssue ? normalizeText(userText).replace(/(^|[^0-9\/])0\d(?:[-\s]?\d){4,13}(?=$|[^0-9\/])/g, '$1 ').trim() : userText;
      const _lines = _addrTextRaw.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
      let _name = order.name || '';
      if(_lines.length){
        const _first = _lines[0].replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g,'').trim();
        if(_first && !_first.match(/^\d/)) _name = _first;
      }
      order.name = cleanName(_name);
      if(_lines.length >= 2) order.address = cleanAddress(_lines.slice(1).join(' ').replace(/(?:^|\s)\(?\s*[1-9]\d{4}\s*\)?(?=\s|$)/g, ' '));
      else order.address = cleanAddress(_addrTextRaw.replace(_name,'').replace(/(?:^|\s)\(?\s*[1-9]\d{4}\s*\)?(?=\s|$)/g, ' '));
      order.noMoo = false;
      order.addrAskCount = 0;
      order.stage = 'await_phone';
      if(_phoneIssue){
        const _replyInc = phoneErrorReply(_phoneIssue);
        history.push({ role: 'user', text: userText }, { role: 'model', text: '[ที่อยู่มาแต่เบอร์' + (_phoneIssue === 'long' ? 'เกิน' : 'ไม่ครบ') + ' 10 หลัก] ' + _replyInc }); await saveState(senderId, state);
        return await sendText(senderId, _replyInc);
      }
      const _replyAskPhone = 'ขอเบอร์โทรและเบอร์โทรสำรองด้วยจ้าคุณพี่ 🙏';
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[ที่อยู่มาแต่ไม่มีเบอร์ - ถามเบอร์] ' + _replyAskPhone }); await saveState(senderId, state);
      return await sendText(senderId, _replyAskPhone);
    }
    if(order.stage === 'await_phone' && phonesInMsg.length === 0 && _phoneIssue){
      const _replyInc = phoneErrorReply(_phoneIssue);
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[เบอร์' + (_phoneIssue === 'long' ? 'เกิน' : 'ไม่ครบ') + ' 10 หลัก] ' + _replyInc }); await saveState(senderId, state);
      return await sendText(senderId, _replyInc);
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
      return await proceedAfterAddress(senderId, state, userText);
    }
    if(_phoneIssue){
      const _replyInc = phoneErrorReply(_phoneIssue);
      history.push({ role: 'user', text: userText }, { role: 'model', text: '[เบอร์' + (_phoneIssue === 'long' ? 'เกิน' : 'ไม่ครบ') + ' 10 หลัก] ' + _replyInc }); await saveState(senderId, state);
      return await sendText(senderId, _replyInc);
    }
    const looksLikeAddress = phonesInMsg.length > 0 && (_hasAddrMark || userText.split('\n').length >= 2);
    if(looksLikeAddress){
      const lines = userText.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
      let name = order.name || '';
      if(lines.length){
        const first = lines[0].replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g,'').trim();
        if(first && !first.match(/^\d/)) name = first;
      }
      order.name = cleanName(name); order.phone = phonesInMsg[0]; if(phonesInMsg[1]) order.phone2 = phonesInMsg[1];
      if(lines.length >= 3) order.address = cleanAddress(lines.slice(1).join(' ').replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g,'').replace(/(?:^|\s)\(?\s*[1-9]\d{4}\s*\)?(?=\s|$)/g,' '));
      else order.address = cleanAddress(userText.replace(name,'').replace(/0\d{2}[-\s]?\d{3}[-\s]?\d{4}/g,'').replace(/(?:^|\s)\(?\s*[1-9]\d{4}\s*\)?(?=\s|$)/g,' '));
      order.noMoo = false;
      order.addrAskCount = 0;
      return await proceedAfterAddress(senderId, state, userText);
    }
    const codes = extractCodes(userText);
    if(codes.length){
      const _isAddCodes = isAddMore(userText);
      const _prevCodesLen = (order.codes && order.codes.length) ? order.codes.length : 0;
      const _prevColorsLen = (order.colors && order.colors.length) ? order.colors.length : 0;
      const _extraUnnamed = _isAddCodes ? Math.max(0, (order.qty || 0) - _prevCodesLen - _prevColorsLen) : 0;
      if(_isAddCodes){
        order.codes = (order.codes || []).concat(codes);
        order.qty = _extraUnnamed + order.codes.length + _prevColorsLen;
      } else if(order.awaitingMissingCodes && _prevCodesLen > 0 && !isReplaceOrder(userText)){
        for(const c of codes){ if(!order.codes.includes(c)) order.codes.push(c); }
        order.qty = order.codes.length + _prevColorsLen;
      } else {
        order.codes = codes;
        order.colors = [];
        order.qty = order.codes.length;
      }
      order.awaitingMissingCodes = false;
      const calc = calcTotal(order.qty, order.remote);
      order.total = calc.total;
      const prod = formatCodesByProduct(order.codes, order.colors);
      const freeTxt = order.qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
      let reply = '';
      if(_isAddCodes && order.phone && order.address && order.stage !== 'done'){
        const remoteTxt = order.remote ? ' (รวมพื้นที่ห่างไกล +50.-)' : '';
        reply = 'ได้เลยจ้า\n' + prod + ' รวม ' + order.qty + ' ชุด = ' + calc.total + '.-' + freeTxt + remoteTxt + '\n\nคุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
        order.stage = 'await_payment';
      } else {
        reply = 'ได้เลยจ้า\n' + prod + ' รวม ' + order.qty + ' ชุด = ' + calc.total + '.-' + freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
        order.stage = 'await_address';
      }
      history.push({ role: 'user', text: userText }, { role: 'model', text: reply }); await saveState(senderId, state); return await sendText(senderId, reply);
    }
    const _colors = extractColors(userText);
    const _hasCodesInMsg = extractCodes(userText).length > 0;
    if(_colors.length && !_hasCodesInMsg && !isCOD(userText) && !isTransfer(userText)){
      const _isAddColors = isAddMore(userText);
      const _prevCodesLenC = (order.codes && order.codes.length) ? order.codes.length : 0;
      const _prevColorsLenC = (order.colors && order.colors.length) ? order.colors.length : 0;
      const _extraUnnamedC = _isAddColors ? Math.max(0, (order.qty || 0) - _prevCodesLenC - _prevColorsLenC) : 0;
      if(_isAddColors){
        order.colors = (order.colors || []).concat(_colors);
        order.qty = _extraUnnamedC + _prevCodesLenC + order.colors.length;
      } else {
        order.colors = _colors;
        order.qty = _colors.length;
      }
      let _prodLineC = '';
      if(_isAddColors && _prevCodesLenC > 0){
        _prodLineC = formatCodesByProduct(order.codes, order.colors);
      } else {
        let _prodName = 'ชุดนอนแขนระบาย';
        if(order.codes && order.codes.length && formatCodesByProduct(order.codes).includes('เดรส')) _prodName = 'ชุดเดรสคอกลม';
        _prodLineC = _prodName + ' ' + order.colors.join(' + ');
      }
      const _calc = calcTotal(order.qty, order.remote);
      order.total = _calc.total;
      const _freeTxt = order.qty >= 4 ? 'ส่งฟรีค่า' : 'จ้า';
      let _replyColor = '';
      if(_isAddColors && order.phone && order.address && order.stage !== 'done'){
        const _remoteTxtC = order.remote ? ' (รวมพื้นที่ห่างไกล +50.-)' : '';
        _replyColor = _prodLineC + '  รวม ' + order.qty + ' ชุด = ' + _calc.total + '.-' + _freeTxt + _remoteTxtC + '\n\nคุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
        order.stage = 'await_payment';
      } else {
        _replyColor = _prodLineC + '  รวม ' + order.qty + ' ชุด = ' + _calc.total + '.-' + _freeTxt + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า📬😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา🚀🚀🚀';
        order.stage = 'await_address';
      }
      history.push({ role: 'user', text: userText }, { role: 'model', text: _replyColor }); await saveState(senderId, state); return await sendText(senderId, _replyColor);
    }
    const qty = extractQty(userText);
    if(qty){
      const _isAddQty = isAddMore(userText);
      const _prevQtyQ = order.qty || (order.codes && order.codes.length) || (order.colors && order.colors.length) || 0;
      if(_isAddQty && _prevQtyQ > 0){
        order.qty = _prevQtyQ + qty;
      } else {
        order.qty = qty;
        if(order.codes && order.codes.length && !isReplaceOrder(userText)) order.qty = order.codes.length;
      }
      const calc = calcTotal(order.qty, order.remote);
      order.total = calc.total;
      const _freeTxtQ = order.qty >= 4 ? 'ส่งฟรีจ้า' : 'จ้า';
      let reply = '';
      if(_isAddQty && order.phone && order.address && order.stage !== 'done'){
        const _prodQ = (order.codes && order.codes.length) ? (formatCodesByProduct(order.codes, order.colors) + ' ') : '';
        const _remoteTxtQ = order.remote ? ' (รวมพื้นที่ห่างไกล +50.-)' : '';
        reply = 'ได้เลยจ้า\n' + _prodQ + 'รวม ' + order.qty + ' ชุด = ' + calc.total + '.-' + _freeTxtQ + _remoteTxtQ + '\n\nคุณพี่สะดวกปลายทางหรือโอนดีจ้ะ😘';
        order.stage = 'await_payment';
      } else if(order.codes && order.codes.length){
        const prod = formatCodesByProduct(order.codes, order.colors);
        reply = 'ได้เลยจ้า\n' + prod + ' รวม ' + order.qty + ' ชุด = ' + calc.total + '.-' + _freeTxtQ + '\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
        order.stage = 'await_address';
      } else if(order.qty >= 4){
        reply = 'ได้เลยจ้า ' + calc.total + '.-ส่งฟรีจ้า😘\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
        order.stage = 'await_address';
      } else {
        reply = (order.qty*69+50) + '.-จ้า\n\nแจ้งสี(กรณีที่ลค.ยังไม่ได้แจ้งสี) และที่อยู่ได้เลยจ้า\n\nรบกวนขอ\nชื่อ \nเบอร์โทรและเบอร์โทรสำรอง \nที่อยู่จร้า\uD83D\uDCEC😘\n\nสินค้าส่งทันที ส่งถึงมือใน 3-4 วันจ้าา\uD83D\uDE80\uD83D\uDE80\uD83D\uDE80';
        order.stage = 'await_address';
      }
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
app.listen(PORT, '0.0.0.0', function(){ console.log('Running on ' + PORT + ' BASE_URL=' + BASE_URL + ' hasToken=' + (!!PAGE_ACCESS_TOKEN) + ' hasGemini=' + (!!GEMINI_API_KEY)); console.log('Web check: ' + BASE_URL + '/  | JSON: ' + BASE_URL + '/check  | Status: ' + BASE_URL + '/status'); });

// ===== เพิ่มจากตัว 494 (ไม่ลบของเก่าใน 690) =====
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
