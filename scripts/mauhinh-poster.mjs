// 07/12/2026 – Poster bán hàng do Gemini dựng TRỌN bố cục, học bố cục các bài Boss đã đăng; trang trí theo mùa/xu hướng (mua.mjs)
// (logo trái trên, nhãn đỏ, tiêu đề vàng 3D, ruy băng chữ viết tay, ảnh vòm tràn mép, thẻ giá, dải quyền lợi, linh vật, tuyết, chân hotline).
// Sau đó máy dán đè LOGO GỐC (file thương hiệu) và QR GỐC để không sai; Claude kiểm chữ/giá từng ảnh trước khi trình Boss.
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { khoaGemini } from './lib.mjs';
import { chuanBi } from './khung.mjs';
import { muaHomNay, apXuHuong, MASCOT } from './mua.mjs';

const API = 'https://generativelanguage.googleapis.com/v1beta';
const OUT = 'demo/mau-poster/'; fs.mkdirSync(OUT, { recursive: true });
const b64 = (p) => fs.readFileSync(p).toString('base64');
// 07/12/2026: Boss chốt nền luôn navy nhưng trang trí ĐỔI THEO MÙA / XU HƯỚNG (scripts/mua.mjs), không Noel quanh năm.
const MUA_NAY = apXuHuong(muaHomNay());
const [MASCOT_FILE, MASCOT_TA] = MASCOT[MUA_NAY.mascot] || MASCOT.thuong;
const REF = [['assets/ref/post-tandinh.jpg', 'image/jpeg'], ['assets/ref/post-govap.jpg', 'image/jpeg'], [MASCOT_FILE, 'image/png']];
const NHAN = MUA_NAY.mau === 'red' ? 'red pill label with gold border' : 'deep navy pill label with thin gold border and gold text';

const CHUNG = `You are a senior Vietnamese social-media ad designer for Oni Office (premium serviced offices, Ho Chi Minh City).
Images 1 and 2 are OUR OWN approved posts: copy ONLY their layout grid, depth and richness — deep navy velvet background with a soft central glow, gold 3D headline, ${NHAN}, cream ribbon banner with script text, big arch photo bleeding off the left edge with gold frame, cream info cards with gold borders, benefit icon strip, footer bar.
Do NOT copy their Christmas decorations unless the season below is Christmas${MUA_NAY.mascot === 'noel' ? '' : ' (this post is NOT Christmas: no snow, no Christmas trees, no Santa items anywhere)'}. SEASON DECOR for this post: ${MUA_NAY.trangtri}
Image 3 is ${MASCOT_TA}: place it bottom-left, waving, overlapping the photo. Reproduce it EXACTLY: a round cream plush blob with no ears, no horns, no animal features — never turn it into a zodiac animal or any other creature; its vest logo stays exactly as in image 3.
Do not draw any logo, brand name or signage text anywhere else (no wall logos, no 'Oni Office' text in the photo).
Background stays deep navy velvet whatever the season (brand rule). Accent colours: gold, cream${MUA_NAY.mau === 'red' ? ', festive red' : ''}.
Portrait 4:5. All Vietnamese text must be spelled EXACTLY as given, with correct diacritics, crisp and legible. Do not add any other text, prices, phone numbers or brand names.
The TOP 12% of the height, across the FULL width, must be plain empty navy velvet: no text, no label, no pill, no decor — we place our logo and the season label there ourselves. The gold headline starts below that band. In the footer leave a plain WHITE rounded square on the far right for our QR code (no QR drawn).
Footer text: left a gold circle with phone icon, "HOTLINE / ZALO" in gold small caps and below it "0932 668 642" big white bold; right side "onioffice.vn" and "sales@onioffice.vn" in light blue-grey.
Photo inside the arch: photorealistic young Vietnamese professional, natural face and hands, elegant office with navy velvet and cream tones, dressed with the season decor above. Mark nothing as AI on the image (we add our own small caption).`;

const MAU = [
  { id: 'vpa-tandinh', noi: `Headline (gold 3D, 2 lines if needed): "VĂN PHÒNG ẢO". Ribbon script: "Địa chỉ đẹp tại P. Tân Định".
Right column cards top→bottom: address card with pin icon "01 Nguyễn Văn Nguyễn, Phường Tân Định, TP.HCM"; offer bar "Gói Start | 🎁 Tặng thêm 3 tháng"; price card with tab "Giá thuê", big navy "540.000" + gold "đ/tháng", small "Chưa VAT · 594.000đ gồm VAT"; two-cell card "Hợp đồng 12 tháng trả 1 lần" | "Không cần đặt cọc".
Benefit strip with tab "Quyền lợi gói Start": 4 icons "Địa chỉ đăng ký kinh doanh", "Lễ tân, khu tiếp khách", "Nhận thư, bưu phẩm", "Phòng họp 2 giờ/tháng".
Arch photo: a smiling young Vietnamese businesswoman in a navy blazer at a cream-and-navy reception lounge, with the season decor.` },
  { id: 'vpr-govap', noi: `Headline (gold 3D): "VĂN PHÒNG RIÊNG". Ribbon script: "Không gian riêng tại P. Gò Vấp".
Right column cards: address card "70 Đường số 8, KDC CityLand Park Hills, Phường Gò Vấp"; offer bar "Phòng riêng | Từ 30 m²"; price card with tab "Giá thuê", big navy "Liên hệ Oni", small "Nhận báo giá tốt · xem phòng trong tuần"; two-cell card "Tòa nhà có bảo vệ" | "Xuất hóa đơn VAT".
Benefit strip with tab "Phòng riêng có gì": 4 icons "Cửa sổ, ban công đón nắng", "Đặt địa chỉ trụ sở công ty", "Hỗ trợ setup bàn ghế", "Không gian riêng tư".
Arch photo: a bright private office for 4 people with oak desks, navy velvet chairs, big window with city view, a young Vietnamese team of two working happily, with the season decor.` },
].map((m) => ({ ...m, id: MUA_NAY.id + '-' + m.id }));
console.log('Mùa:', MUA_NAY.id, '·', MUA_NAY.nhan);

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

// tìm ô trắng (chỗ dán QR) ở góc phải dưới: tách từng mảng trắng liền nhau, chọn mảng gần vuông nhất (bỏ qua tuyết)
function oTrang(x, W, H) {
  const X0 = Math.round(W * 0.65), Y0 = Math.round(H * 0.8), w = W - X0, h = H - Y0, d = x.getImageData(X0, Y0, w, h).data, S = 4;
  const gw = Math.floor(w / S), gh = Math.floor(h / S), g = new Uint8Array(gw * gh), seen = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let q = 0; q < gw; q++) { const k = ((y * S + 2) * w + q * S + 2) * 4; g[y * gw + q] = d[k] > 240 && d[k + 1] > 240 && d[k + 2] > 240 ? 1 : 0; }
  let best = null;
  for (let st = 0; st < g.length; st++) {
    if (!g[st] || seen[st]) continue;
    const st2 = [st]; seen[st] = 1; let a = gw, b = gh, c = 0, e = 0, n = 0;
    while (st2.length) { const v = st2.pop(), vx = v % gw, vy = (v - vx) / gw; n++; a = Math.min(a, vx); b = Math.min(b, vy); c = Math.max(c, vx); e = Math.max(e, vy);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = vx + dx, ny = vy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue; const t = ny * gw + nx; if (g[t] && !seen[t]) { seen[t] = 1; st2.push(t); } } }
    const bw = (c - a + 1) * S, bh = (e - b + 1) * S, fill = n * S * S / (bw * bh);
    if (bw > W * 0.06 && Math.abs(bw - bh) < bw * 0.25 && fill > 0.8 && (!best || bw * bh > best.w * best.h)) best = { x: X0 + a * S, y: Y0 + b * S, w: bw, h: bh };
  }
  return best;
}

async function dTren(buf) { // tỉ lệ điểm sáng (chữ/trang trí) trong dải trên 11% – logo và nhãn của Oni được dán vào đây
  const im = await loadImage(buf), W = im.width, H = Math.round(im.height * 0.11), c = createCanvas(W, H), x = c.getContext('2d');
  x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data; let n = 0;
  for (let i = 0; i < d.length; i += 16) if (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] > 150 || Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 90) n++; // chữ sáng hoặc nhãn màu (đỏ)
  return n / (d.length / 16);
}
const KEY = process.env.DUNG_LAI ? '' : await khoaGemini(); if (!process.env.DUNG_LAI && !KEY) throw new Error('Thiếu khoá Gemini');
const model = process.env.DUNG_LAI ? '' : await chonModel(KEY); console.log('Dùng:', model || 'ảnh đã vẽ');
await chuanBi();
const logo = await loadImage('assets/ref/logo-nentoi.png'), qr = await loadImage('assets/ref/qr-oni.png');
for (const m of MAU) {
  for (let k = 1; k <= Number(process.env.SO_PA || 2); k++) {
    const cu = `${OUT}${m.id}-${k}-goc.png`;
    let raw = (process.env.DUNG_LAI && fs.existsSync(cu)) ? fs.readFileSync(cu) : null;
    let tot = null; // giữ bản tốt nhất; 3 lần vẫn sai thì đánh dấu CAN-VE-LAI, không đưa vào bài
    for (let lan = 1; !raw && lan <= 3; lan++) { // máy tự kiểm: dải trên cùng phải trống (để logo + nhãn), sai thì vẽ lại tối đa 3 lần
      const r = await ve(KEY, model, CHUNG + '\n\nTHIS POST:\n' + m.noi); if (!r) break;
      const t = await dTren(r); console.log('Lần', lan, m.id, 'dải trên', (t * 100).toFixed(2) + '%');
      if (!tot || t < tot.t) tot = { r, t };
      if (t < 0.012) raw = r;
    }
    if (!raw && tot) { raw = tot.r; console.log('CAN-VE-LAI', m.id, 'dải logo chưa sạch – không dùng đăng bài'); fs.writeFileSync(`${OUT}${m.id}-${k}.CAN-VE-LAI`, String(tot.t)); }
    if (!raw) continue;
    fs.writeFileSync(`${OUT}${m.id}-${k}-goc.png`, raw);
    const img = await loadImage(raw), W = img.width, H = img.height, cv = createCanvas(W, H), x = cv.getContext('2d');
    x.drawImage(img, 0, 0);
    const lw = W * 0.34, lh = lw * logo.height / logo.width, lx = W * 0.04, ly = H * 0.025;
    { const c = x.getImageData(Math.round(W * 0.02), Math.round(ly + lh + H * 0.01), 1, 1).data; // xoá chữ logo Gemini tự vẽ (nếu có) bằng màu nền xung quanh
      x.save(); x.filter = 'blur(18px)'; x.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; x.fillRect(lx - W * 0.02, ly - H * 0.01, lw + W * 0.05, lh + H * 0.02); x.restore(); }
    x.drawImage(logo, lx, ly, lw, lh);
    { // nhãn mùa do máy vẽ, cùng hàng với logo (bên phải) – không bao giờ đè logo
      const fs_ = Math.round(W * 0.03); x.font = `800 ${fs_}px "Be Vietnam Pro"`;
      const tw = x.measureText(MUA_NAY.nhan).width, pw = tw + fs_ * 2.2, ph = fs_ * 2.1, px = W * 0.95 - pw, py = ly + lh / 2 - ph / 2;
      const g = x.createLinearGradient(0, py, 0, py + ph);
      if (MUA_NAY.mau === 'red') { g.addColorStop(0, '#C8282E'); g.addColorStop(1, '#8E1418'); } else { g.addColorStop(0, '#17284F'); g.addColorStop(1, '#0C1A37'); }
      x.save(); x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 18; x.shadowOffsetY = 6;
      x.fillStyle = g; x.beginPath(); x.roundRect(px, py, pw, ph, ph / 2); x.fill(); x.restore();
      x.lineWidth = Math.max(3, W * 0.0025); x.strokeStyle = '#D9B46A'; x.beginPath(); x.roundRect(px, py, pw, ph, ph / 2); x.stroke();
      const tg = x.createLinearGradient(0, py, 0, py + ph); tg.addColorStop(0, '#F6E3B0'); tg.addColorStop(1, '#D9B46A');
      x.fillStyle = MUA_NAY.mau === 'red' ? '#FFF3D6' : tg; x.textBaseline = 'middle'; x.fillText(MUA_NAY.nhan, px + fs_ * 1.1, py + ph / 2 + fs_ * 0.05); x.textBaseline = 'alphabetic';
    }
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
