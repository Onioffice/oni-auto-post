// 07/12/2026 – Poster bán hàng do Gemini dựng TRỌN bố cục, học theo đúng các bài Giáng sinh 2026 Boss đã đăng
// (logo trái trên, nhãn đỏ, tiêu đề vàng 3D, ruy băng chữ viết tay, ảnh vòm tràn mép, thẻ giá, dải quyền lợi, linh vật, tuyết, chân hotline).
// Sau đó máy dán đè LOGO GỐC (file thương hiệu) và QR GỐC để không sai; Claude kiểm chữ/giá từng ảnh trước khi trình Boss.
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { khoaGemini } from './lib.mjs';
import { chuanBi } from './khung.mjs';

const API = 'https://generativelanguage.googleapis.com/v1beta';
const OUT = 'demo/mau-poster/'; fs.mkdirSync(OUT, { recursive: true });
const b64 = (p) => fs.readFileSync(p).toString('base64');
const REF = [['assets/ref/post-tandinh.jpg', 'image/jpeg'], ['assets/ref/post-govap.jpg', 'image/jpeg'], ['assets/ref/mascot-noel.png', 'image/png']];

const CHUNG = `You are a senior Vietnamese social-media ad designer for Oni Office (premium serviced offices, Ho Chi Minh City).
Images 1 and 2 are OUR OWN approved Christmas 2026 posts: copy their exact design language, layout grid, depth and richness — deep navy velvet background with a soft central glow, gold 3D headline, red pill label with gold border, cream ribbon banner with red script text and red ribbon tails plus holly, big arch photo bleeding off the left edge with gold frame, cream info cards with gold borders, red offer bar, big price card, benefit strip with red line icons, Christmas string lights + pine branches + gold/red baubles top-right, snowy ground with small pine trees and red gift boxes at the bottom, navy footer bar.
Image 3 is our mascot "Oni" (cream plush with navy vest and Santa hat): place it bottom-left, waving, overlapping the photo and the snow, exactly this character.
Portrait 4:5. All Vietnamese text must be spelled EXACTLY as given, with correct diacritics, crisp and legible. Do not add any other text, prices, phone numbers or brand names.
Leave the TOP-LEFT logo area (about 36% width × 9% height) as plain empty navy — we place our logo there. In the footer leave a plain WHITE rounded square on the far right for our QR code (no QR drawn).
Footer text: left a gold circle with phone icon, "HOTLINE / ZALO" in gold small caps and below it "0932 668 642" big white bold; right side "onioffice.vn" and "sales@onioffice.vn" in light blue-grey.
Photo inside the arch: photorealistic young Vietnamese professional, natural face and hands, elegant office with navy velvet and cream tones, Christmas tree with gold and red ornaments. Mark nothing as AI on the image (we add our own small caption).`;

const MAU = [
  { id: 'noel-vpa-tandinh', noi: `Red pill: "ƯU ĐÃI GIÁNG SINH 2026". Headline (gold 3D, 2 lines if needed): "VĂN PHÒNG ẢO". Ribbon script: "Địa chỉ đẹp tại P. Tân Định".
Right column cards top→bottom: address card with red pin icon "01 Nguyễn Văn Nguyễn, Phường Tân Định, TP.HCM"; red offer bar "Gói Start | 🎁 Tặng thêm 3 tháng"; price card with red tab "Giá thuê", big navy "540.000" + gold "đ/tháng", small "Chưa VAT · 594.000đ gồm VAT"; two-cell card "Hợp đồng 12 tháng trả 1 lần" | "Không cần đặt cọc".
Benefit strip with red tab "Quyền lợi gói Start": 4 icons "Địa chỉ đăng ký kinh doanh", "Lễ tân, khu tiếp khách", "Nhận thư, bưu phẩm", "Phòng họp 2 giờ/tháng".
Arch photo: a smiling young Vietnamese businesswoman in a navy blazer holding a red gift box beside a decorated Christmas tree in a cream-and-navy reception lounge.` },
  { id: 'noel-vpr-govap', noi: `Red pill: "ĐÓN NĂM MỚI 2027". Headline (gold 3D): "VĂN PHÒNG RIÊNG". Ribbon script: "Không gian riêng tại P. Gò Vấp".
Right column cards: address card "70 Đường số 8, KDC CityLand Park Hills, Phường Gò Vấp"; red bar "Phòng riêng | Từ 30 m²"; price card with red tab "Giá thuê", big navy "Liên hệ Oni", small "Nhận báo giá tốt · xem phòng trong tuần"; two-cell card "Tòa nhà có bảo vệ" | "Xuất hóa đơn VAT".
Benefit strip with red tab "Phòng riêng có gì": 4 icons "Cửa sổ, ban công đón nắng", "Đặt địa chỉ trụ sở công ty", "Hỗ trợ setup bàn ghế", "Không gian riêng tư".
Arch photo: a bright private office for 4 people with oak desks, navy velvet chairs, big window with city view, a small Christmas tree and gift boxes, a young Vietnamese team of two working happily.` },
];

async function chonModel(KEY) {
  const j = await (await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY } })).json().catch(() => ({}));
  const n = (j.models || []).map((m) => m.name.replace('models/', '')).filter((m) => /image/.test(m));
  return n.find((m) => m === 'gemini-3-pro-image') || n.find((m) => m.includes('pro-image')) || n.find((m) => m.includes('flash-image'));
}
async function ve(KEY, model, text) {
  const r = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text }, ...REF.map(([p, t]) => ({ inline_data: { mime_type: t, data: b64(p) } }))] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '4:5', imageSize: '2K' } } }) });
  const j = await r.json().catch(() => ({}));
  const p = (j?.candidates?.[0]?.content?.parts || []).find((q) => q.inlineData || q.inline_data);
  if (!p) { console.error('Gemini không vẽ được', r.status, JSON.stringify(j).slice(0, 400)); return null; }
  return Buffer.from((p.inlineData || p.inline_data).data, 'base64');
}

// tìm ô trắng (chỗ dán QR) ở góc phải dưới
function oTrang(x, W, H) {
  const X0 = Math.round(W * 0.7), Y0 = Math.round(H * 0.88), d = x.getImageData(X0, Y0, W - X0, H - Y0).data, w = W - X0;
  let a = W, b = H, c = 0, e = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) { const px = (i / 4) % w + X0, py = Math.floor(i / 4 / w) + Y0; a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); e = Math.max(e, py); n++; } }
  const o = { x: a, y: b, w: c - a, h: e - b }; return n > 2000 && Math.abs(o.w - o.h) < o.w * 0.35 ? o : null;
}

await chuanBi();
const KEY = process.env.DUNG_LAI ? '' : await khoaGemini(); if (!process.env.DUNG_LAI && !KEY) throw new Error('Thiếu khoá Gemini');
const model = process.env.DUNG_LAI ? '' : await chonModel(KEY); console.log('Dùng:', model || 'ảnh đã vẽ');
const logo = await loadImage('assets/ref/logo-nentoi.png'), qr = await loadImage('assets/ref/qr-oni.png');
for (const m of MAU) {
  for (let k = 1; k <= Number(process.env.SO_PA || 2); k++) {
    const cu = `${OUT}${m.id}-${k}-goc.png`;
    const raw = (process.env.DUNG_LAI && fs.existsSync(cu)) ? fs.readFileSync(cu) : await ve(KEY, model, CHUNG + '\n\nTHIS POST:\n' + m.noi); if (!raw) continue;
    fs.writeFileSync(`${OUT}${m.id}-${k}-goc.png`, raw);
    const img = await loadImage(raw), W = img.width, H = img.height, cv = createCanvas(W, H), x = cv.getContext('2d');
    x.drawImage(img, 0, 0);
    const lw = W * 0.34, lh = lw * logo.height / logo.width, lx = W * 0.04, ly = H * 0.025;
    { const c = x.getImageData(Math.round(W * 0.02), Math.round(ly + lh + H * 0.01), 1, 1).data; // xoá chữ logo Gemini tự vẽ (nếu có) bằng màu nền xung quanh
      x.save(); x.filter = 'blur(18px)'; x.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; x.fillRect(lx - W * 0.02, ly - H * 0.01, lw + W * 0.05, lh + H * 0.02); x.restore(); }
    x.drawImage(logo, lx, ly, lw, lh);
    const o = oTrang(x, W, H);
    const s = W * 0.12, qx = o && o.w > W * 0.06 ? o.x + (o.w - Math.min(o.w, o.h) * 0.86) / 2 : W - s - W * 0.05, qy = o && o.w > W * 0.06 ? o.y + (o.h - Math.min(o.w, o.h) * 0.86) / 2 : H - s - H * 0.025;
    const qs = o && o.w > W * 0.06 ? Math.min(o.w, o.h) * 0.86 : s;
    if (!o) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(qx - 10, qy - 10, qs + 20, qs + 20, 14); x.fill(); console.log('Không thấy ô QR – tự đặt', m.id, k); }
    x.drawImage(qr, qx, qy, qs, qs);
    x.font = `500 ${Math.round(W * 0.014)}px "Be Vietnam Pro"`; x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillText('Hình ảnh minh họa ý tưởng', W * 0.33, H * 0.875);
    fs.writeFileSync(`${OUT}${m.id}-${k}.jpg`, cv.toBuffer('image/jpeg', 92));
    console.log('Đã vẽ', m.id, k, W + 'x' + H);
  }
}
