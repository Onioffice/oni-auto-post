// 07/12/2026 – Poster bán hàng Oni (Boss duyệt hướng nền navy, trang trí theo mùa/xu hướng – mua.mjs).
// CẤU TRÚC CỐ ĐỊNH 4:5 (1856x2304) để bố cục, canh lề, giãn dòng luôn đều:
//   ĐẦU 210px: logo gốc + nhãn mùa (máy vẽ) · THÂN 1856x1856: Gemini vẽ (tiêu đề, ruy băng, ảnh vòm, thẻ giá, dải quyền lợi)
//   CHÂN 238px: hotline, web, email, QR gốc (máy vẽ) · LINH VẬT: dán file PNG thật, không cho AI vẽ (AI hay vẽ thành con vật).
// Không ghi chữ "Hình ảnh minh họa ý tưởng" trên ảnh (Boss 07/12). Claude vẫn xem từng ảnh trước khi trình Boss.
import fs from 'node:fs';
import { createCanvas, loadImage, Path2D } from '@napi-rs/canvas';
import { khoaGemini } from './lib.mjs';
import { chuanBi } from './khung.mjs';
import { muaHomNay, apXuHuong } from './mua.mjs';

const API = 'https://generativelanguage.googleapis.com/v1beta';
const OUT = 'demo/mau-poster/'; fs.mkdirSync(OUT, { recursive: true });
const b64 = (p) => fs.readFileSync(p).toString('base64');
const MUA_NAY = apXuHuong(muaHomNay());
const MASCOT_PNG = { noel: 'assets/ref/mascot-noel.png', tet: 'assets/ref/mascot-tet.png' }[MUA_NAY.mascot]
  || (fs.existsSync('assets/ref/mascot-thuong.png') ? 'assets/ref/mascot-thuong.png' : 'assets/ref/mascot-tet.png');
const REF = [['assets/ref/post-tandinh.jpg', 'image/jpeg'], ['assets/ref/post-govap.jpg', 'image/jpeg']];
const W = 1856, HEAD = 210, BODY = 1856, FOOT = 238, H = HEAD + BODY + FOOT;

const CHUNG = `You are a senior Vietnamese social-media ad designer for Oni Office (premium serviced offices, Ho Chi Minh City).
Draw ONLY the SQUARE MIDDLE BODY of a sales poster. Our logo header is added ABOVE it and our contact footer BELOW it, so:
do NOT draw any logo, brand name, phone number, website, email, QR code, footer bar, season label or pill, and NO mascot or cartoon character.
Images 1 and 2 are OUR OWN approved posts: learn their richness only — deep navy velvet background with a soft glow, gold 3D headline, cream ribbon banner with script text, big arch photo with thin gold frame, cream info cards with thin gold borders, benefit icon strip.
Do NOT copy their Christmas decorations${MUA_NAY.mascot === 'noel' ? ' unless they fit the season below' : ' (this post is NOT Christmas: no snow, no Christmas trees, no Santa items)'}. SEASON DECOR: ${MUA_NAY.trangtri}
Background: deep navy velvet edge to edge (brand rule), plain near the top and bottom edges so it blends into our header and footer. Accent colours: gold, cream${MUA_NAY.mau === 'red' ? ', festive red' : ''}.
LAYOUT (strict, square canvas):
- Margins: 5% of the width on left and right, 3% top, 3% bottom. Nothing touches or crosses an edge.
- Top 22%: headline centred (gold 3D, one line), then the ribbon centred under it with a clear gap.
- Middle: arch photo on the LEFT (from 5% to 48% of the width), right column cards from 52% to 95% of the width. Right column cards all share exactly the same left and right edges, with equal vertical gaps (2% of the height). Cards keep generous inner padding; text is vertically centred, line spacing 1.3, never touches a card edge; same font sizes for the same kind of text.
- Bottom 24%: benefit strip from 30% to 95% of the width, 4 equal cells, icon centred above a 2-line label, all labels on one baseline.
- Keep the BOTTOM-LEFT corner (left 27% × bottom 30%) free of cards and text: our mascot goes there (the photo may continue behind it).
All Vietnamese text EXACTLY as given, correct diacritics, crisp. No other text. No signage or brand text inside the photo.
Photo inside the arch: photorealistic young Vietnamese professional(s), natural face and hands, elegant office with navy and cream tones, with the season decor.`;

const MAU = [
  { id: 'vpa-tandinh', noi: `Headline: "VĂN PHÒNG ẢO". Ribbon script: "Địa chỉ đẹp tại P. Tân Định".
Right column cards top→bottom: address card with pin icon "01 Nguyễn Văn Nguyễn, Phường Tân Định, TP.HCM"; offer bar "Gói Start | 🎁 Tặng thêm 3 tháng"; price card with tab "Giá thuê", big navy "540.000" + gold "đ/tháng", small "Chưa VAT · 594.000đ gồm VAT"; two-cell card "Hợp đồng 12 tháng trả 1 lần" | "Không cần đặt cọc".
Benefit strip with tab "Quyền lợi gói Start": 4 icons "Địa chỉ đăng ký kinh doanh", "Lễ tân, khu tiếp khách", "Nhận thư, bưu phẩm", "Phòng họp 2 giờ/tháng".
Arch photo: a smiling young Vietnamese businesswoman in a navy blazer at a cream-and-navy reception lounge, with the season decor.` },
  { id: 'vpr-govap', noi: `Headline: "VĂN PHÒNG RIÊNG". Ribbon script: "Không gian riêng tại P. Gò Vấp".
Right column cards: address card "70 Đường số 8, KDC CityLand Park Hills, Phường Gò Vấp"; offer bar "Phòng riêng | Từ 30 m²"; price card with tab "Giá thuê", big navy "Liên hệ Oni", small "Nhận báo giá tốt · xem phòng trong tuần"; two-cell card "Tòa nhà có bảo vệ" | "Xuất hóa đơn VAT".
Benefit strip with tab "Phòng riêng có gì": 4 icons "Cửa sổ, ban công đón nắng", "Đặt địa chỉ trụ sở công ty", "Hỗ trợ setup bàn ghế", "Không gian riêng tư".
Arch photo: a bright private office for 4 people with oak desks, navy velvet chairs, big window with city view, a young Vietnamese team of two working happily, with the season decor.` },
].map((m) => ({ ...m, id: MUA_NAY.id + '-' + m.id }));
console.log('Mùa:', MUA_NAY.id, '·', MUA_NAY.nhan);

function veNhan(x, cy) { // nhãn mùa do máy vẽ, canh phải, cùng hàng logo
  const fs_ = Math.round(W * 0.029); x.font = `800 ${fs_}px "Be Vietnam Pro"`;
  const tw = x.measureText(MUA_NAY.nhan).width, pw = tw + fs_ * 2.2, ph = fs_ * 2.1, px = W * 0.95 - pw, py = cy - ph / 2;
  const g = x.createLinearGradient(0, py, 0, py + ph);
  if (MUA_NAY.mau === 'red') { g.addColorStop(0, '#C8282E'); g.addColorStop(1, '#8E1418'); } else { g.addColorStop(0, '#17284F'); g.addColorStop(1, '#0C1A37'); }
  x.save(); x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.fillStyle = g; x.beginPath(); x.roundRect(px, py, pw, ph, ph / 2); x.fill(); x.restore();
  x.lineWidth = 4; x.strokeStyle = '#D9B46A'; x.beginPath(); x.roundRect(px, py, pw, ph, ph / 2); x.stroke();
  const tg = x.createLinearGradient(0, py, 0, py + ph); tg.addColorStop(0, '#F6E3B0'); tg.addColorStop(1, '#D9B46A');
  x.fillStyle = MUA_NAY.mau === 'red' ? '#FFF3D6' : tg; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(MUA_NAY.nhan, px + fs_ * 1.1, cy + fs_ * 0.05); x.textBaseline = 'alphabetic';
}
async function chonModel(KEY) {
  const j = await (await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY } })).json().catch(() => ({}));
  const n = (j.models || []).map((m) => m.name.replace('models/', '')).filter((m) => /image/.test(m));
  return n.find((m) => m === 'gemini-3-pro-image') || n.find((m) => m.includes('pro-image')) || n.find((m) => m.includes('flash-image'));
}
async function ve(KEY, model, text) {
  const r = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text }, ...REF.map(([p, t]) => ({ inline_data: { mime_type: t, data: b64(p) } }))] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1', imageSize: '2K' } } }) });
  const j = await r.json().catch(() => ({}));
  const p = (j?.candidates?.[0]?.content?.parts || []).find((q) => q.inlineData || q.inline_data);
  if (!p) { console.error('Gemini không vẽ được', r.status, JSON.stringify(j).slice(0, 400)); return null; }
  return Buffer.from((p.inlineData || p.inline_data).data, 'base64');
}

const PHONE = new Path2D('M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z');
function veChan(x) {
  const top = HEAD + BODY, bh = FOOT, M = W * 0.045, cy = top + bh / 2;
  const g = x.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#13234A'); g.addColorStop(1, '#0A1530');
  x.fillStyle = g; x.fillRect(0, top, W, bh);
  const lg = x.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(217,180,106,0)'); lg.addColorStop(0.5, '#E8CC8A'); lg.addColorStop(1, 'rgba(217,180,106,0)');
  x.save(); x.shadowColor = 'rgba(232,204,138,0.7)'; x.shadowBlur = 14; x.fillStyle = lg; x.fillRect(0, top - 2, W, 4); x.restore();
  // nút gọi vàng
  const r = bh * 0.27, ix = M + r; const gg = x.createLinearGradient(0, cy - r, 0, cy + r); gg.addColorStop(0, '#F3DDA4'); gg.addColorStop(1, '#B98E45');
  x.fillStyle = gg; x.beginPath(); x.arc(ix, cy, r, 0, Math.PI * 2); x.fill();
  x.save(); const sc = r * 1.05 / 24; x.translate(ix - 12 * sc, cy - 12 * sc); x.scale(sc, sc); x.strokeStyle = '#0C1A37'; x.lineWidth = 2.2; x.lineJoin = 'round'; x.stroke(PHONE); x.restore();
  // hotline
  const tx = ix + r + W * 0.025, f1 = W * 0.021, f2 = W * 0.046, gap = f1 * 0.55, hTot = f1 + gap + f2 * 0.78;
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = `700 ${f1}px "Be Vietnam Pro"`; x.fillStyle = '#E2C27E'; x.letterSpacing = `${f1 * 0.08}px`;
  x.fillText('HOTLINE / ZALO', tx, cy - hTot / 2 + f1 * 0.8); x.letterSpacing = '0px';
  x.font = `800 ${f2}px "Be Vietnam Pro"`; x.fillStyle = '#FFFFFF'; x.fillText('0932 668 642', tx, cy + hTot / 2);
  // QR trên thẻ trắng
  const qs = bh * 0.7, pad = qs * 0.07, qx = W - M - qs, qy = cy - qs / 2;
  x.save(); x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 16; x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(qx, qy, qs, qs, qs * 0.1); x.fill(); x.restore();
  x.drawImage(QR, qx + pad, qy + pad, qs - pad * 2, qs - pad * 2);
  // web + email, canh phải sát QR
  const f3 = W * 0.024, rx = qx - W * 0.03, lh = f3 * 1.5;
  x.textAlign = 'right'; x.font = `500 ${f3}px "Be Vietnam Pro"`; x.fillStyle = '#C3CCE0';
  x.fillText('onioffice.vn', rx, cy - lh / 2 + f3 * 0.35); x.fillText('sales@onioffice.vn', rx, cy + lh / 2 + f3 * 0.35);
  x.textAlign = 'left';
}
const KEY = process.env.DUNG_LAI ? '' : await khoaGemini(); if (!process.env.DUNG_LAI && !KEY) throw new Error('Thiếu khoá Gemini');
const model = process.env.DUNG_LAI ? '' : await chonModel(KEY); console.log('Dùng:', model || 'ảnh đã vẽ');
await chuanBi();
const logo = await loadImage('assets/ref/logo-nentoi.png'), QR = await loadImage('assets/ref/qr-oni.png'), MASCOT = await loadImage(MASCOT_PNG);
for (const m of MAU) {
  for (let k = 1; k <= Number(process.env.SO_PA || 2); k++) {
    const cu = `${OUT}${m.id}-${k}-goc.png`;
    const raw = (process.env.DUNG_LAI && fs.existsSync(cu)) ? fs.readFileSync(cu) : await ve(KEY, model, CHUNG + '\n\nTHIS POST:\n' + m.noi);
    if (!raw) continue;
    fs.writeFileSync(cu, raw);
    const img = await loadImage(raw), cv = createCanvas(W, H), x = cv.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.fillStyle = '#0C1A37'; x.fillRect(0, 0, W, H);
    x.drawImage(img, 0, HEAD, W, BODY);
    // đầu: nền navy hoà vào thân
    const hg = x.createLinearGradient(0, 0, 0, HEAD + 70); hg.addColorStop(0, '#0A1530'); hg.addColorStop(HEAD / (HEAD + 70), 'rgba(12,26,55,0.92)'); hg.addColorStop(1, 'rgba(12,26,55,0)');
    x.fillStyle = hg; x.fillRect(0, 0, W, HEAD + 70);
    const lw = W * 0.33, lh = lw * logo.height / logo.width, lx = W * 0.05, ly = (HEAD - lh) / 2;
    x.drawImage(logo, lx, ly, lw, lh);
    veNhan(x, ly + lh / 2);
    // linh vật thật, góc trái dưới, đứng trên vạch chân trang
    const mh = BODY * 0.31, mw = mh * MASCOT.width / MASCOT.height;
    x.save(); x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 30; x.shadowOffsetY = 10; x.drawImage(MASCOT, W * 0.035, HEAD + BODY - mh + 6, mw, mh); x.restore();
    veChan(x);
    fs.writeFileSync(`${OUT}${m.id}-${k}.jpg`, cv.toBuffer('image/jpeg', 92));
    console.log('Đã vẽ', m.id, k, W + 'x' + H);
  }
}
