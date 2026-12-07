// 07/12/2026 – Tạo 1 lần file linh vật Oni "ngày thường" (bỏ nón tiệc và que pháo) từ mascot-tet.png, nền trong suốt.
// Gemini sửa ảnh trên nền xanh lá thuần, máy tách nền. Claude xem kết quả trước khi dùng.
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { khoaGemini } from './lib.mjs';
const KEY = await khoaGemini(); if (!KEY) throw new Error('Thiếu khoá Gemini');
const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image:generateContent', { method: 'POST',
  headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
  body: JSON.stringify({ contents: [{ parts: [
    { text: 'Edit this mascot photo. Keep the character EXACTLY the same (same cream plush body, face, blush, beige scarf, navy vest with gold building logo and gold buttons, same pose with the left arm waving, same lighting and texture). Only REMOVE the star party hat (show the smooth top of the head) and REMOVE the sparkler stick (the right paw simply rests relaxed, empty). Put it on a perfectly flat pure green background #00FF00 with no shadow on the background. Same framing, full body visible.' },
    { inline_data: { mime_type: 'image/png', data: fs.readFileSync('assets/ref/mascot-tet.png').toString('base64') } }] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1', imageSize: '2K' } } }) });
const j = await r.json(); const p = (j?.candidates?.[0]?.content?.parts || []).find((q) => q.inlineData || q.inline_data);
if (!p) throw new Error('Gemini không vẽ được ' + JSON.stringify(j).slice(0, 300));
const im = await loadImage(Buffer.from((p.inlineData || p.inline_data).data, 'base64'));
const c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
const d = x.getImageData(0, 0, im.width, im.height), a = d.data;
for (let i = 0; i < a.length; i += 4) { // tách nền xanh, làm mềm viền và khử ám xanh
  const R = a[i], G = a[i + 1], B = a[i + 2], k = G - Math.max(R, B);
  if (k > 60) a[i + 3] = 0; else if (k > 20) { a[i + 3] = Math.round(255 * (60 - k) / 40); a[i + 1] = Math.max(R, B); }
}
x.putImageData(d, 0, 0);
// cắt sát nhân vật
let x0 = im.width, y0 = im.height, x1 = 0, y1 = 0;
for (let y = 0; y < im.height; y++) for (let q = 0; q < im.width; q++) if (a[(y * im.width + q) * 4 + 3] > 20) { x0 = Math.min(x0, q); y0 = Math.min(y0, y); x1 = Math.max(x1, q); y1 = Math.max(y1, y); }
const o = createCanvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0);
fs.writeFileSync('assets/ref/mascot-thuong.png', o.toBuffer('image/png')); console.log('Xong mascot-thuong', o.width, o.height);
