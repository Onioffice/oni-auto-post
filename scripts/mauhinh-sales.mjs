// 07/12/2026 – Mẫu bài "đậm chất sales" (Boss gửi mẫu Giáng sinh 2026 của Oni làm chuẩn):
// logo to, nhãn đỏ chiến dịch, tiêu đề vàng nổi, băng ruy-băng chữ viết tay, ảnh AI trong khung vòm,
// thẻ địa chỉ, dải ưu đãi đỏ, thẻ giá to (kèm giá gồm VAT), dải quyền lợi có biểu tượng, chân hotline + web + QR.
// 07/12/2026 Boss chốt: NỀN LUÔN NAVY (nền kem không nổi) – kem be chỉ dùng cho thẻ, ruy băng. Tông: navy nhung + kem be (bao lì xì & hộp lịch Tết 2027). Ảnh do Gemini vẽ. Chạy tay → demo/mau-sales/.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { chuanBi } from './khung.mjs';
import { khoaGemini } from './lib.mjs';

const API = 'https://generativelanguage.googleapis.com/v1beta';
const OUT = 'demo/mau-sales/'; fs.mkdirSync(OUT, { recursive: true });
const K = { navy: '#0C1A37', navy2: '#18294F', kem: '#EDE5D3', kem2: '#F6F1E6', vang: '#C9A24E', vangS: '#F3DDA0', vangT: '#8A6420', do: '#C8222F', do2: '#E0404A', chu: '#13213F' };
const REF = ['assets/ref/lixi2027.jpg', 'assets/ref/hoplich2027.jpg'].map((p) => fs.readFileSync(p).toString('base64'));
const STYLE = 'Photorealistic advertising photo for a premium serviced-office brand in Ho Chi Minh City. Palette: deep navy velvet and cream-beige velvet with brushed-gold accents, warm natural light, elegant and cheerful. Realistic hands and faces. Absolutely no text, letters, logos or signage.';

const MAU = [
  { id: 'vpa-tandinh', nen: 'navy', pill: 'ƯU ĐÃI CUỐI NĂM 2026', tieude: 'VĂN PHÒNG ẢO', ruybang: 'Địa chỉ đẹp tại P. Tân Định',
    anh: 'A smiling young Vietnamese businesswoman in a navy blazer and white shirt, holding a smartphone, standing in an elegant reception lounge with a navy velvet sofa, cream walls and gold details. Half-body portrait, subject on the right half, soft background.',
    diachi: ['01 Nguyễn Văn Nguyễn,', 'Phường Tân Định, TP.HCM'], uudai: ['Gói Basic', 'Tặng thêm 1 tháng'],
    gia: '350.000', giaVat: 'Chưa VAT · 385.000đ gồm VAT', phu: [['clock', 'Hợp đồng 12 tháng', 'trả 1 lần'], ['unlock', 'Không cần', 'đặt cọc']],
    loi: 'Quyền lợi văn phòng ảo', ql: [['pin', 'Địa chỉ đăng ký', 'kinh doanh'], ['mail', 'Nhận thư,', 'bưu phẩm'], ['receipt', 'Xuất hóa đơn', 'VAT'], ['file', 'Hỗ trợ thủ tục', 'thành lập DN']] },
  { id: 'vpa-govap', nen: 'navy', pill: 'ĐÓN NĂM MỚI 2027', tieude: 'VĂN PHÒNG ẢO', ruybang: 'Địa chỉ đẹp tại P. Gò Vấp',
    anh: 'A cheerful young Vietnamese businessman in a white shirt and navy trousers giving a thumbs-up while holding a laptop, in a bright modern office with cream walls, oak desks, navy velvet chairs and brass pendant lamps. Half-body portrait, subject on the right half.',
    diachi: ['70 Đường số 8, KDC CityLand', 'Park Hills, Phường Gò Vấp'], uudai: ['Gói 12 tháng', 'Tặng thêm 3 tháng'],
    gia: '499.000', giaVat: 'Chưa VAT · 548.900đ gồm VAT', phu: [['clock', 'Ưu đãi đến hết', '31/01/2027'], ['unlock', 'Không cần', 'đặt cọc']],
    loi: 'Quyền lợi văn phòng ảo', ql: [['pin', 'Địa chỉ đăng ký', 'kinh doanh'], ['door', 'Bảng tên công ty', 'tại tòa nhà'], ['mail', 'Nhận thư,', 'bưu phẩm'], ['receipt', 'Xuất hóa đơn', 'VAT']] },
];

// biểu tượng nét (kiểu lucide) – vẽ bằng SVG
const ICON = {
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  door: '<path d="M4 22V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v18"/><path d="M2 22h20M15 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
};
const icon = (k, mau, s) => loadImage(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${mau}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`));

const F = (w, s, f = 'Be Vietnam Pro') => `${w} ${s}px "${f}"`;
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
const giua = (x, t, cx, y) => x.fillText(t, cx - x.measureText(t).width / 2, y);
const cover = (x, img, X, Y, w, h, fx = 0.5) => { const s = Math.max(w / img.width, h / img.height); const sw = w / s, sh = h / s; x.drawImage(img, (img.width - sw) * fx, (img.height - sh) / 2, sw, sh, X, Y, w, h); };

async function fontViet() {
  const f = path.resolve('fonts/DancingScript.ttf');
  if (!fs.existsSync(f)) { const r = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/dancingscript/DancingScript%5Bwght%5D.ttf'); if (r.ok) fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
  if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, 'Dancing Script');
}
async function chonModel(KEY) {
  const j = await (await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY } })).json().catch(() => ({}));
  const n = (j.models || []).map((m) => m.name.replace('models/', '')).filter((m) => /image/.test(m));
  return n.find((m) => m === 'gemini-3-pro-image') || n.find((m) => m.includes('pro-image')) || n.find((m) => m.includes('flash-image'));
}
async function ve(KEY, model, prompt) {
  const r = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text: 'Attached: our brand reference (navy velvet + cream + gold). Match palette and premium feel only; do not copy their content. ' + STYLE + ' Scene: ' + prompt }, ...REF.map((d) => ({ inline_data: { mime_type: 'image/jpeg', data: d } }))] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '3:4' } } }) });
  const j = await r.json().catch(() => ({}));
  const p = (j?.candidates?.[0]?.content?.parts || []).find((q) => q.inlineData || q.inline_data);
  if (!p) { console.error('Gemini không vẽ được', r.status, JSON.stringify(j).slice(0, 300)); return null; }
  return Buffer.from((p.inlineData || p.inline_data).data, 'base64');
}

function tieuDeVang(x, t, cx, y, size) { // chữ vàng nổi 3D như mẫu Giáng sinh
  x.font = F(800, size);
  for (let i = 7; i > 0; i--) { x.fillStyle = i > 3 ? '#4A3510' : K.vangT; giua(x, t, cx + i * 0.6, y + i); }
  const g = x.createLinearGradient(0, y, 0, y + size); g.addColorStop(0, '#FFF0C2'); g.addColorStop(0.45, '#E2BE6A'); g.addColorStop(1, '#A9792A');
  x.fillStyle = g; giua(x, t, cx, y);
}

async function ghep(m, anh, logo, qr) {
  const W = 1080, H = 1350, navy = m.nen === 'navy';
  const cv = createCanvas(W, H), x = cv.getContext('2d'); x.textBaseline = 'top';
  const g = x.createRadialGradient(W * 0.5, H * 0.28, 20, W * 0.5, H * 0.5, H * 0.85);
  g.addColorStop(0, navy ? '#1F3364' : '#FBF7EE'); g.addColorStop(1, navy ? K.navy : '#E6DCC5'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // logo
  if (logo) { const h = 92, w = logo.width * h / logo.height; x.drawImage(logo, 44, 34, w, h); }
  // nhãn đỏ chiến dịch
  x.font = F(800, 26); const pt = m.pill.split('').join(String.fromCharCode(8202)); const pw = x.measureText(pt).width + 80;
  x.fillStyle = K.do; rr(x, W / 2 - pw / 2, 146, pw, 52, 26); x.fill(); x.strokeStyle = K.vangS; x.lineWidth = 2; x.stroke();
  x.fillStyle = '#fff'; giua(x, pt, W / 2, 158);
  // tiêu đề
  tieuDeVang(x, m.tieude, W / 2, 214, 112);
  // ruy băng
  const ry = 352, rw = 820; x.fillStyle = K.do; x.beginPath(); x.moveTo(W / 2 - rw / 2 - 60, ry + 6); x.lineTo(W / 2 - rw / 2 + 20, ry + 6); x.lineTo(W / 2 - rw / 2 + 20, ry + 70); x.lineTo(W / 2 - rw / 2 - 60, ry + 70); x.lineTo(W / 2 - rw / 2 - 30, ry + 38); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(W / 2 + rw / 2 + 60, ry + 6); x.lineTo(W / 2 + rw / 2 - 20, ry + 6); x.lineTo(W / 2 + rw / 2 - 20, ry + 70); x.lineTo(W / 2 + rw / 2 + 60, ry + 70); x.lineTo(W / 2 + rw / 2 + 30, ry + 38); x.closePath(); x.fill();
  x.fillStyle = K.kem2; rr(x, W / 2 - rw / 2, ry - 4, rw, 84, 22); x.fill(); x.strokeStyle = K.vang; x.lineWidth = 3; x.stroke();
  x.fillStyle = K.do; x.font = F(700, 50, 'Dancing Script'); giua(x, m.ruybang, W / 2, ry + 6);
  // ảnh trong khung vòm bên trái
  const ax = -10, ay = 462, aw = 500, ah = 520;
  x.save(); x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + aw - ah / 2, ay); x.arc(ax + aw - ah / 2, ay + ah / 2, ah / 2, -Math.PI / 2, Math.PI / 2); x.lineTo(ax, ay + ah); x.closePath();
  x.clip(); cover(x, anh, ax, ay, aw, ah, 0.7); x.restore();
  x.strokeStyle = K.vang; x.lineWidth = 6; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + aw - ah / 2, ay); x.arc(ax + aw - ah / 2, ay + ah / 2, ah / 2, -Math.PI / 2, Math.PI / 2); x.lineTo(ax, ay + ah); x.stroke();
  x.font = F(500, 17); const cap = 'Hình ảnh minh họa ý tưởng'; x.fillStyle = 'rgba(12,26,55,0.6)'; rr(x, 20, ay + ah - 40, x.measureText(cap).width + 20, 28, 8); x.fill(); x.fillStyle = '#F6F1E6'; x.fillText(cap, 30, ay + ah - 35);
  // cột phải: thẻ thông tin
  const cx0 = 520, cw = W - cx0 - 44;
  const the = (y, h, fill = K.kem2) => { x.fillStyle = fill; rr(x, cx0, y, cw, h, 22); x.fill(); x.strokeStyle = K.vang; x.lineWidth = 3; x.stroke(); };
  the(462, 104); x.drawImage(await icon('pin', K.do, 44), cx0 + 26, 492);
  x.fillStyle = K.chu; x.font = F(700, 25); x.fillText(m.diachi[0], cx0 + 88, 482); x.fillText(m.diachi[1], cx0 + 88, 518);
  // dải ưu đãi đỏ
  const ug = x.createLinearGradient(0, 584, 0, 666); ug.addColorStop(0, K.do2); ug.addColorStop(1, '#A81B26');
  x.fillStyle = ug; rr(x, cx0, 584, cw, 82, 22); x.fill(); x.strokeStyle = K.vangS; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#fff'; x.font = F(700, 25); x.fillText(m.uudai[0], cx0 + 24, 610);
  const sep = cx0 + 34 + x.measureText(m.uudai[0]).width; x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(sep, 598, 2, 54);
  x.drawImage(await icon('gift', '#FFE2A8', 32), sep + 16, 609); x.fillStyle = '#fff'; x.font = F(800, 31); x.fillText(m.uudai[1], sep + 58, 606, cx0 + cw - sep - 70);
  // thẻ giá
  the(698, 166); x.font = F(700, 24); const gl = 'Giá thuê', gw = x.measureText(gl).width + 56; x.fillStyle = K.do; rr(x, cx0 + cw / 2 - gw / 2, 680, gw, 42, 21); x.fill(); x.fillStyle = '#fff'; giua(x, gl, cx0 + cw / 2, 688);
  let gs = 84; x.font = F(700, 28); const dv = ' đ/tháng', dw = x.measureText(dv).width;
  for (; gs > 50; gs -= 2) { x.font = F(800, gs); if (x.measureText(m.gia).width + dw <= cw - 48) break; }
  const gn = x.measureText(m.gia).width, gx = cx0 + cw / 2 - (gn + dw) / 2; x.fillStyle = K.chu; x.fillText(m.gia, gx, 728 + (84 - gs) / 2); x.fillStyle = K.vangT; x.font = F(700, 28); x.fillText(dv, gx + gn, 772);
  x.fillStyle = '#6B5530'; x.font = F(600, 22); giua(x, m.giaVat, cx0 + cw / 2, 826);
  // 2 ô phụ
  the(884, 98); const half = cw / 2;
  for (let i = 0; i < 2; i++) { const [ic, a, b] = m.phu[i], ox = cx0 + i * half; x.drawImage(await icon(ic, K.do, 40), ox + 22, 912); x.fillStyle = K.chu; x.font = F(700, 21); x.fillText(a, ox + 74, 904, half - 84); x.fillText(b, ox + 74, 934, half - 84); }
  x.fillStyle = 'rgba(201,162,78,0.6)'; x.fillRect(cx0 + half, 900, 2, 66);
  // dải quyền lợi
  const qy = 1020, qx = 44, qw = W - 88; x.fillStyle = K.kem2; rr(x, qx, qy, qw, 150, 22); x.fill(); x.strokeStyle = K.vang; x.lineWidth = 3; x.stroke();
  x.font = F(800, 25); const lw = x.measureText(m.loi).width + 64; x.fillStyle = K.do; rr(x, W / 2 - lw / 2, qy - 24, lw, 48, 24); x.fill(); x.fillStyle = '#fff'; giua(x, m.loi, W / 2, qy - 13);
  const cot = qw / 4;
  for (let i = 0; i < 4; i++) { const [ic, a, b] = m.ql[i], ox = qx + i * cot; x.drawImage(await icon(ic, K.do, 42), ox + cot / 2 - 21, qy + 34); x.fillStyle = K.chu; x.font = F(700, 20); giua(x, a, ox + cot / 2, qy + 86); giua(x, b, ox + cot / 2, qy + 112); if (i) { x.fillStyle = 'rgba(201,162,78,0.55)'; x.fillRect(ox, qy + 30, 2, 100); } }
  // chân
  const fy = 1196; x.fillStyle = K.navy; x.fillRect(0, fy, W, H - fy); x.fillStyle = K.vang; x.fillRect(0, fy, W, 3);
  x.fillStyle = K.vang; x.beginPath(); x.arc(110, fy + 77, 52, 0, Math.PI * 2); x.fill(); x.drawImage(await icon('phone', K.navy, 46), 87, fy + 54);
  x.fillStyle = K.vangS; x.font = F(700, 24); x.fillText('HOTLINE / ZALO', 182, fy + 28); x.fillStyle = '#fff'; x.font = F(800, 56); x.fillText('0932 668 642', 180, fy + 60);
  x.fillStyle = '#C9D2E6'; x.font = F(600, 26); const wv = 'onioffice.vn', ev = 'sales@onioffice.vn';
  x.fillText(wv, W - 210 - x.measureText(wv).width, fy + 40); x.fillText(ev, W - 210 - x.measureText(ev).width, fy + 86);
  if (qr) { x.fillStyle = '#fff'; rr(x, W - 186, fy + 12, 142, 142, 14); x.fill(); x.drawImage(qr, W - 178, fy + 20, 126, 126); }
  return cv.toBuffer('image/jpeg', 92);
}

await chuanBi(); await fontViet();
const THU = process.env.ANH_THU || ''; // chạy thử bố cục bằng 1 ảnh có sẵn, không gọi Gemini
const KEY = (THU || process.env.DUNG_LAI) ? '' : await khoaGemini(); if (!THU && !process.env.DUNG_LAI && !KEY) throw new Error('Thiếu khoá Gemini');
const model = (THU || process.env.DUNG_LAI) ? '' : await chonModel(KEY); console.log('Dùng:', model || 'ảnh thử');
let logo = null; try { const r = await fetch('https://onioffice.vn/wp-content/uploads/2026/01/LogoOnihub.png'); if (r.ok) logo = await loadImage(Buffer.from(await r.arrayBuffer())); } catch (e) { /* bỏ qua */ }
const qr = fs.existsSync('assets/ref/qr-oni.png') ? await loadImage('assets/ref/qr-oni.png') : null;
for (const m of MAU) {
  for (let k = 1; k <= Number(process.env.SO_PA || 2); k++) {
    const cu = `${OUT}${m.id}-${k}-anh.jpg`; // DUNG_LAI=1: ghép lại bằng ảnh đã vẽ, không gọi Gemini (không tốn phí)
    const b = THU ? fs.readFileSync(THU) : (process.env.DUNG_LAI && fs.existsSync(cu)) ? fs.readFileSync(cu) : await ve(KEY, model, m.anh); if (!b) continue;
    fs.writeFileSync(`${OUT}${m.id}-${k}-anh.jpg`, b);
    fs.writeFileSync(`${OUT}${m.id}-${k}.jpg`, await ghep(m, await loadImage(b), logo, qr));
    console.log('Đã vẽ', m.id, k);
  }
}
