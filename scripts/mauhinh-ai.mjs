// 06/12/2026 – Hình mẫu bộ nhận diện mới (Boss chốt: navy nhung + kem be nhung, đúng tông bao lì xì & hộp lịch Tết 2027).
// Gemini vẽ ảnh nền (không chữ, không logo) theo ảnh tham chiếu lì xì/hộp lịch; Claude-bot ghép khung chữ, logo, chú thích AI.
// Chạy tay: workflow "Vẽ hình mẫu AI" → kết quả ở demo/mau-ai/ để chị duyệt. Chưa dùng cho bài đăng thật.
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { chuanBi } from './khung.mjs';
import { khoaGemini } from './lib.mjs';

let KEY = '';
const API = 'https://generativelanguage.googleapis.com/v1beta';
const OUT = 'demo/mau-ai/'; fs.mkdirSync(OUT, { recursive: true });
const K = { navy: '#0C1A37', navy2: '#16264A', kem: '#E9E1CE', kem2: '#F3EEE3', vang: '#C8A96A', vang2: '#E2CB97' };
const REF = ['assets/ref/lixi2027.jpg', 'assets/ref/hoplich2027.jpg'].map((p) => fs.readFileSync(p).toString('base64'));

const STYLE = 'Photorealistic editorial interior photograph for a premium serviced-office brand in Ho Chi Minh City. ' +
  'Colour palette strictly matches the reference images: deep navy velvet (#0C1A37) and cream-beige velvet (#E9E1CE), with small brushed-gold / brass accents. ' +
  'Plush velvet upholstery, warm cream walls, light oak wood, soft natural window light, calm and elegant mood. ' +
  'People are young Vietnamese professionals, smart-casual, natural friendly expressions, realistic hands and faces. ' +
  'Absolutely no text, no letters, no logos, no signage, no watermarks anywhere in the image.';

const MAU = [
  { id: 'facebook', W: 1080, H: 1350, ar: '4:5', theme: 'navy', scene: 'A bright reception lounge: a young Vietnamese receptionist in a navy blazer hands an envelope of mail to a young businessman; navy velvet sofa and cream velvet armchairs, brass floor lamp.',
    eyebrow: 'VĂN PHÒNG ẢO · TÂN ĐỊNH', t: ['Địa chỉ trụ sở', 'chuyên nghiệp'], sub: 'Nhận thư hộ · Lễ tân · Phòng họp khi cần', cta: 'Nhắn Zalo tư vấn' },
  { id: 'instagram', W: 1080, H: 1350, ar: '4:5', theme: 'navy', scene: 'A small meeting room: four young Vietnamese professionals discussing around an oak table, navy velvet chairs, cream walls, brass pendant lights, a large screen on the wall turned off.',
    eyebrow: 'PHÒNG HỌP THEO GIỜ', t: ['Gặp đối tác', 'đúng tầm'], sub: 'Màn hình lớn · Trà nước · Lễ tân đón khách', cta: 'Đặt lịch xem phòng' },
  { id: 'website', W: 1200, H: 675, ar: '16:9', theme: 'navy', scene: 'A private office for a small team of three young Vietnamese founders working at oak desks, one navy velvet accent wall, cream velvet chairs, large window with a soft city view.',
    eyebrow: 'VĂN PHÒNG TRỌN GÓI', t: ['Vào làm ngay,', 'không lo thiết lập'], sub: 'Nội thất sẵn · Internet · Lễ tân · 2 cơ sở TP.HCM', cta: 'Xem bảng giá' },
  { id: 'linkedin', W: 1200, H: 627, ar: '16:9', theme: 'navy', scene: 'A young Vietnamese entrepreneur signing company registration documents with a friendly consultant in a cream velvet lounge corner with navy cushions and a brass desk lamp.',
    eyebrow: 'THÀNH LẬP DOANH NGHIỆP', t: ['Trụ sở đầu tiên', 'cho công ty mới'], sub: 'Địa chỉ đăng ký kinh doanh + hỗ trợ thủ tục', cta: 'Tư vấn miễn phí' },
];

async function chonModel() {
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY } });
  const j = await r.json().catch(() => ({}));
  const ds = (j.models || []).map((m) => ({ n: m.name.replace('models/', ''), g: m.supportedGenerationMethods || [] }));
  const anh = ds.filter((m) => /image/.test(m.n) && m.g.includes('generateContent')).map((m) => m.n);
  console.log('Model vẽ ảnh có sẵn:', anh.join(', ') || '(không có)', '| imagen:', ds.filter((m) => /imagen/.test(m.n)).map((m) => m.n).join(', '));
  const uu = ['pro-image', 'flash-image'];
  for (const u of uu) { const m = anh.filter((x) => x.includes(u)).sort().reverse()[0]; if (m) return { kieu: 'gemini', m }; }
  const im = ds.find((m) => /imagen-4/.test(m.n));
  return im ? { kieu: 'imagen', m: im.n } : null;
}

async function ve(model, prompt, ar) {
  if (model.kieu === 'gemini') {
    const r = await fetch(`${API}/models/${model.m}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'The two attached images are our brand reference (Tet 2027 envelope and calendar box). Match their navy velvet + cream beige + gold palette and premium feel, but do NOT copy the goat, clouds or any text from them. Create a NEW photo: ' + prompt }, ...REF.map((d) => ({ inline_data: { mime_type: 'image/jpeg', data: d } }))] }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: ar } },
      }),
    });
    const j = await r.json().catch(() => ({}));
    const p = (j?.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData || x.inline_data);
    if (!r.ok || !p) { console.error('Gemini không vẽ được', r.status, JSON.stringify(j).slice(0, 300)); return null; }
    return Buffer.from((p.inlineData || p.inline_data).data, 'base64');
  }
  const r = await fetch(`${API}/models/${model.m}:predict`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: ar === '4:5' ? '3:4' : ar } }),
  });
  const j = await r.json().catch(() => ({}));
  const b = j?.predictions?.[0]?.bytesBase64Encoded;
  if (!r.ok || !b) { console.error('Imagen không vẽ được', r.status, JSON.stringify(j).slice(0, 300)); return null; }
  return Buffer.from(b, 'base64');
}

const F = (w, s) => `${w} ${s}px "Be Vietnam Pro"`;
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
const cover = (x, img, X, Y, w, h) => { const s = Math.max(w / img.width, h / img.height); const sw = w / s, sh = h / s; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, X, Y, w, h); };
function nenNhung(x, W, H, navy) {
  const g = x.createRadialGradient(W * 0.35, H * 0.3, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
  g.addColorStop(0, navy ? K.navy2 : K.kem2); g.addColorStop(1, navy ? K.navy : K.kem);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}
function song(x, cx, cy, R, fill, line) { // vòng sóng giống bao lì xì
  x.save(); x.beginPath(); x.arc(cx, cy, R, Math.PI, 0); x.closePath(); x.fillStyle = fill; x.fill();
  x.strokeStyle = line; x.lineWidth = 1.5; for (let r = R - 14; r > R * 0.35; r -= 14) { x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.stroke(); }
  x.restore();
}
async function logo(navy) {
  try { const r = await fetch('https://onioffice.vn/wp-content/uploads/2026/01/LogoOnihub.png'); if (r.ok) return await loadImage(Buffer.from(await r.arrayBuffer())); } catch (e) { /* bỏ qua */ }
  return null;
}

async function ghep(m, anh, lg) {
  const { W, H } = m, navy = m.theme === 'navy', doc = H > W;
  const cv = createCanvas(W, H), x = cv.getContext('2d');
  nenNhung(x, W, H, navy);
  const chu = navy ? K.kem : K.navy, phu = navy ? 'rgba(233,225,206,0.78)' : 'rgba(12,26,55,0.72)';
  x.strokeStyle = K.vang; x.lineWidth = 1.5; rr(x, 18, 18, W - 36, H - 36, 18); x.stroke();
  x.textBaseline = 'top';
  let ax, ay, aw, ah;
  if (doc) { ax = 70; ay = 190; aw = W - 140; ah = 610; } else { ax = Math.round(W * 0.52); ay = 52; aw = W - ax - 52; ah = H - 104; }
  // song trang trí dưới
  if (doc) { song(x, 160, H + 40, 260, navy ? K.navy2 : K.kem2, navy ? 'rgba(200,169,106,0.35)' : 'rgba(200,169,106,0.6)'); song(x, W - 120, H + 60, 230, navy ? K.kem : K.navy, navy ? 'rgba(12,26,55,0.25)' : 'rgba(200,169,106,0.45)'); }
  // ảnh trong khung vòm
  x.save(); const top = Math.min(aw / 2, 200);
  x.beginPath(); x.moveTo(ax, ay + top); x.arcTo(ax, ay, ax + top, ay, top); x.lineTo(ax + aw - top, ay); x.arcTo(ax + aw, ay, ax + aw, ay + top, top); x.lineTo(ax + aw, ay + ah - 18); x.arcTo(ax + aw, ay + ah, ax + aw - 18, ay + ah, 18); x.lineTo(ax + 18, ay + ah); x.arcTo(ax, ay + ah, ax, ay + ah - 18, 18); x.closePath();
  x.clip(); cover(x, anh, ax, ay, aw, ah); x.restore();
  x.save(); x.strokeStyle = K.vang; x.lineWidth = 4;
  x.beginPath(); x.moveTo(ax, ay + top); x.arcTo(ax, ay, ax + top, ay, top); x.lineTo(ax + aw - top, ay); x.arcTo(ax + aw, ay, ax + aw, ay + top, top); x.lineTo(ax + aw, ay + ah - 18); x.arcTo(ax + aw, ay + ah, ax + aw - 18, ay + ah, 18); x.lineTo(ax + 18, ay + ah); x.arcTo(ax, ay + ah, ax, ay + ah - 18, 18); x.closePath(); x.stroke(); x.restore();
  // chú thích AI ở góc ảnh
  x.font = F(500, doc ? 20 : 15); const cap = 'Hình ảnh minh họa ý tưởng'; const cw = x.measureText(cap).width + 20;
  x.fillStyle = 'rgba(12,26,55,0.55)'; rr(x, ax + aw - cw - 14, ay + ah - (doc ? 44 : 34), cw, doc ? 30 : 24, 8); x.fill();
  x.fillStyle = '#F3EEE3'; x.fillText(cap, ax + aw - cw - 4, ay + ah - (doc ? 39 : 30));
  // logo
  const lx = doc ? 70 : 56, ly = doc ? 70 : 52;
  if (lg) { const h = doc ? 70 : 52, w = lg.width * h / lg.height; x.drawImage(lg, lx, ly, w, h); }
  else { x.font = F(800, doc ? 38 : 28); x.fillStyle = navy ? K.vang2 : K.navy; x.fillText('ONI OFFICE', lx, ly + 10); }
  // chữ
  let ty = doc ? ay + ah + 44 : 150; const tx = doc ? 70 : 56, rong = doc ? W - 140 : ax - 56 - 40;
  x.font = F(700, doc ? 24 : 17); x.fillStyle = K.vang; x.fillText(m.eyebrow.split('').join(String.fromCharCode(8202)), tx, ty); ty += doc ? 44 : 34;
  x.fillStyle = chu; x.font = F(800, doc ? 66 : 44);
  for (const d of m.t) { x.fillText(d, tx, ty); ty += doc ? 78 : 54; }
  x.fillStyle = K.vang; x.fillRect(tx, ty + 6, 70, 3); ty += doc ? 30 : 26;
  x.font = F(500, doc ? 28 : 19); x.fillStyle = phu; x.fillText(m.sub, tx, ty, rong); ty += doc ? 60 : 44;
  x.font = F(700, doc ? 28 : 19); const pw = x.measureText(m.cta).width + (doc ? 64 : 44), ph = doc ? 64 : 46;
  x.fillStyle = navy ? K.vang : K.navy; rr(x, tx, ty, pw, ph, ph / 2); x.fill();
  x.fillStyle = navy ? K.navy : K.kem; x.fillText(m.cta, tx + (doc ? 32 : 22), ty + (doc ? 16 : 12));
  // chân
  x.font = F(600, doc ? 22 : 15); x.fillStyle = navy ? K.vang2 : K.navy;
  const chan = '0932 668 642  ·  onioffice.vn';
  if (doc) x.fillText(chan, W - 70 - x.measureText(chan).width, ty + 20); else x.fillText(chan, tx, H - 52 - 18);
  return cv.toBuffer('image/jpeg', 92);
}

KEY = await khoaGemini();
if (!KEY) throw new Error('Thiếu khoá Gemini (GitHub hoặc CRM → Kết nối & Khoá API)');
await chuanBi();
const model = await chonModel();
if (!model) throw new Error('Khóa Google AI không có model vẽ ảnh');
console.log('Dùng:', model.kieu, model.m);
const lg = await logo();
const so = Number(process.env.SO_PA || 2);
for (const m of MAU) {
  for (let k = 1; k <= so; k++) {
    const b = await ve(model, STYLE + ' Scene: ' + m.scene, m.ar);
    if (!b) continue;
    fs.writeFileSync(`${OUT}${m.id}-${k}-anh-goc.jpg`, b);
    fs.writeFileSync(`${OUT}${m.id}-${k}.jpg`, await ghep(m, await loadImage(b), lg));
    console.log('Đã vẽ', m.id, k);
  }
}
