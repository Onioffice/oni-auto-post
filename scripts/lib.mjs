// Hàm dùng chung: gọi kho bài (Worker), Claude API, WordPress, Facebook/Instagram.
// Mọi mã bí mật lấy từ biến môi trường (GitHub Secrets) – KHÔNG ghi trong mã.
const env = (k, batBuoc = true) => { const v = process.env[k]; if (batBuoc && !v) throw new Error(`Thiếu mã bí mật ${k} (GitHub → Settings → Secrets and variables → Actions)`); return v || ''; };

export const homNay = (them = 0) => new Date(Date.now() + 7 * 3600e3 + them * 86400e3).toISOString().slice(0, 10);
export const thuTrongTuan = ymd => new Date(ymd + 'T00:00:00Z').getUTCDay(); // 0 = CN

// Chữ ký công ty cuối bài Facebook (chị chốt 07/11/2026) – máy tự gắn, Claude không tự viết
export const CHU_KY_FB = `———————-
ONI OFFICE
Optimal – Network – Innovation
Giải pháp tối ưu chi phí cho doanh nghiệp hiện đại.
📍 CS1: 01 Nguyễn Văn Nguyễn, P. Tân Định, TP.HCM
📍 CS2: 70 Đường số 8, KDC CityLand Park Hills, P. Gò Vấp, TP.HCM
🌐 www.onioffice.com
📧 sales@onioffice.vn
📞 Hotline & Zalo: 0932 668 642`;

// ---------- Kho bài ----------
// 24/11/2026 (Boss duyệt): bài + việc chị giao nằm ở kho CRM (Supabase, hàm mkt-api) – 1 kho duy nhất.
// Các thứ khác (công tắc, cổng Grok, nhật ký, Sổ lỗi web) vẫn ở Cloudflare Worker.
// Máy tự xin mã OIDC của GitHub cho đúng repo này → không có khóa bí mật nào cho kho CRM.
export const CRM_URL = 'https://crm.onioffice.com/functions/v1/mkt-api';
const DUNG_CRM = true;
// 25/11/2026 (Boss duyệt gộp bảng điều khiển vào CRM): công tắc, nhật ký máy, Sổ lỗi, báo cáo tuần cũng đọc/ghi ở CRM.
// 25/11 chiều: bỏ Grok Bot (chị không dùng nữa) → Agent Thu thập tin ghi kho tin ở CRM (/api/tin);
// số các kênh (Search Console…) do máy chủ Apps Script gửi thẳng về CRM (/api/gsc).
// Còn ở Cloudflare: chỉ /api/app/keys (số sức khỏe kênh oni_mks cho báo cáo tuần).
const VE_CRM = ['/api/caidat', '/api/nhatky', '/api/soloi', '/api/baocao', '/api/gsc', '/api/tin', '/api/tin/dung'];
let _oidc = '', _oidcHet = 0;
export async function maOIDC() {
  if (_oidc && Date.now() < _oidcHet) return _oidc;
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!u || !t) throw new Error('Thiếu quyền id-token (file workflow cần "permissions: id-token: write")');
  const r = await fetch(u + '&audience=oni-crm-mkt', { headers: { authorization: 'bearer ' + t } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.value) throw new Error('Không xin được mã OIDC của GitHub: ' + r.status);
  _oidc = j.value; _oidcHet = Date.now() + 4 * 60e3; return _oidc;
}
export async function crm(duong, opt = {}, lan = 1) {
  if (lan > 1) await new Promise(s => setTimeout(s, 1500 * lan));
  const r = await fetch(CRM_URL + duong, { ...opt, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await maOIDC(), ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && [429, 500, 502, 503, 504].includes(r.status) && lan < 4) return crm(duong, opt, lan + 1);
  if (!r.ok) throw new Error(`Kho CRM lỗi ${r.status}: ${j.loi || ''}`);
  return j;
}
// 06/12/2026: khoá Gemini – ưu tiên khoá GitHub, không có thì lấy ở CRM (Kết nối & Khoá API, Giám đốc tự dán).
export async function khoaGemini() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  try { const j = await crm('/api/khoa/gemini'); return j.key || ''; } catch (e) { console.error('Không lấy được khoá Gemini ở CRM:', e.message); return ''; }
}
async function kho(duong, opt = {}, lan = 1) {
  if (DUNG_CRM && (duong.startsWith('/api/mk') || VE_CRM.includes(duong.split('?')[0]))) return crm(duong, opt);
  // Cloudflare KV chỉ cho ghi 1 lần/giây vào cùng một khóa → ghi dồn dập bị lỗi 500/429: đợi rồi thử lại
  if (lan > 1) await new Promise(s => setTimeout(s, 1500 * lan));
  const r = await fetch(env('ONI_API_URL').replace(/\/$/, '') + duong, { ...opt, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env('ONI_API_KEY'), ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && [429, 500, 503].includes(r.status) && lan < 4) return kho(duong, opt, lan + 1);
  if (!r.ok) throw new Error(`Kho bài lỗi ${r.status}: ${j.loi || ''}`);
  return j;
}
// Kiểm trùng chủ đề (24/11/2026): bỏ chữ khuôn mẫu, so tỉ lệ từ khóa chung (giống hàm mkt_khoa/mkt_jac trong CRM)
const TU_BO = new Set('viec can nen chuan bi truoc sau khi dieu buoc cau hoi nhanh cho tai o oni office va cua de hay gap the nao tp hcm tphcm gi la mot nhung cac voi ve tu den trong ngay biet xem lam theo thu su that hieu ra soat kiem tra quyet dinh cong ty story fb ig carousel moi gom bao lau nhieu khong ban minh nguoi gon dien duoc luu y meo tham quan buoi nhu nay neu vi sao ma'.split(' '));
export const tuKhoa = s => String(s || '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !/^\d+$/.test(w) && !TU_BO.has(w));
export function giongNhau(a, b) { const A = new Set(tuKhoa(a)), B = new Set(tuKhoa(b)); if (!A.size || !B.size) return 0; let c = 0; A.forEach(w => { if (B.has(w)) c++; }); return c / new Set([...A, ...B]).size; }
// Tiêu đề bài đã lên website (100 bài gần nhất) – để không đăng lại chủ đề đã có trên web, kể cả bài đăng tay
export async function wpTieuDeDaDang() {
  try { return ((await crm('/api/webtin')).posts || []).map(x => ({ tieude: x.tieude, ngay: x.ngay, link: x.link })); } catch { return []; }
}
export const layBai = async () => (await kho('/api/posts')).posts || [];
export const themBai = posts => kho('/api/posts', { method: 'POST', body: JSON.stringify({ posts }) });
export const suaBai = (ma, o) => kho('/api/posts/' + ma, { method: 'PUT', body: JSON.stringify(o) });
// Dữ liệu Marketing của app (giống hệt app Oni Hub): bài ở MK.posts, việc chị giao ở MK.ai.lenh
export const layMK = async () => (await kho('/api/mk')).mk || { posts: [], ai: {} };
export const opMK = async (...ops) => (await kho('/api/mk/op', { method: 'POST', body: JSON.stringify({ ops }) })).kq || [];
export const layLenh = async () => (await kho('/api/lenh')).lenh || [];
export const suaLenh = (id, o) => kho('/api/lenh/' + id, { method: 'PUT', body: JSON.stringify(o) });
// Kho tin của Agent Thu thập tin (CRM): tin chưa dùng → bước Ý tưởng chọn → đánh dấu đã dùng
export const layTin = async (n = 40) => (await kho('/api/tin?n=' + n)).tin || [];
export const ghiTin = (tin, kq) => kho('/api/tin', { method: 'POST', body: JSON.stringify({ tin, kq }) });
export const dungTin = dung => dung.length ? kho('/api/tin/dung', { method: 'POST', body: JSON.stringify({ dung }) }) : null;
// Số các kênh (Search Console, Google Business, Zalo, Meta, Threads) – máy chủ Apps Script gửi về CRM mỗi sáng 6:45
export const laySoKenh = async () => (await kho('/api/gsc')).gsc || {};
export const layCaiDat = async () => (await kho('/api/caidat')).caidat || {};
export async function ghiNhatKy(viec, kq) { try { await kho('/api/nhatky', { method: 'POST', body: JSON.stringify({ viec, kq }) }); } catch (e) { console.error('Không ghi được nhật ký:', e.message); } }
export async function ghiLoi(viec, loai, loi, sua = 'Chưa', ma = '') {
  console.error(`[Sổ lỗi] ${viec} | ${loai} | ${loi}`);
  try { await kho('/api/soloi', { method: 'POST', body: JSON.stringify({ viec, loai, loi, sua, ma }) }); } catch (e) { console.error('Không ghi được Sổ lỗi:', e.message); }
}

// ---------- Claude API ----------
export const MODEL = process.env.ONI_MODEL || 'claude-sonnet-5-5';
// Kiểm lỗi bài bot ngoài (Grok Bot) nộp: dùng Haiku cho rẻ; Haiku lỗi thì tự quay về MODEL
export const MODEL_KIEM = process.env.ONI_MODEL_KIEM || 'claude-haiku-5-5';
export async function claude({ system, messages, max_tokens = 8000, tools, model }) {
  if (model && model !== MODEL) {
    try { return await claude1({ system, messages, max_tokens, tools, model }); }
    catch (e) { console.error(`Mô hình ${model} lỗi (${e.message.slice(0, 120)}) – dùng ${MODEL}`); }
  }
  return claude1({ system, messages, max_tokens, tools, model: MODEL });
}
// Viết bài dài có thể quá 5 phút mới trả lời → bỏ giới hạn chờ mặc định của fetch
const KHONG_HEN_GIO = await import('undici').then(u => new u.Agent({ headersTimeout: 0, bodyTimeout: 0 })).catch(() => undefined);
async function claude1({ system, messages, max_tokens, tools, model }) {
  for (let lan = 1; lan <= 3; lan++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens, system, messages, ...(tools ? { tools } : {}) })
    });
    const j = await r.json();
    if (r.ok) {
      // 17/12/2026: mô hình mới có suy nghĩ (thinking) tính vào max_tokens → bài bị cắt giữa chừng, JSON hỏng. Hết chỗ thì gấp đôi rồi hỏi lại.
      if (j.stop_reason === 'max_tokens' && lan < 3 && max_tokens < 64000) {
        console.error(`Claude hết chỗ viết (${max_tokens} token) – thử lại với ${Math.min(max_tokens * 2, 64000)}`, JSON.stringify(j.usage || {}));
        max_tokens = Math.min(max_tokens * 2, 64000); continue;
      }
      const txt = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
      if (txt.trim() || lan === 3) { if (!txt.trim()) console.error('Claude trả rỗng:', j.stop_reason, JSON.stringify(j.usage || {}), (j.content || []).map(b => b.type).join(',')); return txt; }
      console.error('Claude trả rỗng, thử lại:', j.stop_reason, JSON.stringify(j.usage || {}), (j.content || []).map(b => b.type).join(','));
      continue;
    }
    if (lan === 3 || ![429, 500, 529].includes(r.status)) throw new Error(`Claude API lỗi ${r.status}: ${j.error?.message || ''}`);
    await new Promise(s => setTimeout(s, 15000 * lan));
  }
}
export function layJSON(text) {
  const thu = [];
  const f = text.match(/```(?:json)?\s*([\s\S]*?)```/); if (f) thu.push(f[1]);
  const i = text.indexOf('{'), j = text.lastIndexOf('}'); if (i >= 0 && j > i) thu.push(text.slice(i, j + 1));
  // 02/12/2026: Claude hay xuống dòng/tab thật bên trong chuỗi → JSON.parse hỏng. Thử bản đã thoát ký tự điều khiển trong chuỗi.
  const sua = t => { let o = '', trong = false, esc = false;
    for (const c of t) {
      if (trong) {
        if (esc) { o += c; esc = false; continue; }
        if (c === '\\') { o += c; esc = true; continue; }
        if (c === '"') { trong = false; o += c; continue; }
        if (c === '\n') { o += '\\n'; continue; }
        if (c === '\r') continue;
        if (c === '\t') { o += '\\t'; continue; }
        o += c;
      } else { if (c === '"') trong = true; o += c; }
    }
    return o.replace(/,\s*([}\]])/g, '$1'); };
  for (const t of [...thu, ...thu.map(sua)]) { try { return JSON.parse(t); } catch (e) {} }
  throw new Error('Claude không trả về JSON: ' + text.replace(/\s+/g, ' ').slice(0, 300));
}

// ---------- WordPress (onioffice.vn) ----------
const wpAuth = () => 'Basic ' + Buffer.from(env('WP_USERNAME') + ':' + env('WP_APP_PASSWORD').replace(/\s+/g, '')).toString('base64');
const wpUrl = d => env('WP_URL').replace(/\/$/, '') + '/wp-json/wp/v2' + d;
// 27/12/2026: website onioffice.vn đã chuyển sang onioffice.com, chạy bản tĩnh trên VPS (Boss chốt: không dùng WordPress nữa)
// → không còn /wp-json để tải hình. Hình bài mạng xã hội tải lên kho ảnh CRM (bucket công khai mkt-phac-thao), lấy link công khai crm.onioffice.com.
const CRM_GOC = 'https://crm.onioffice.com';
// Hình PNG đổi sang JPG chất lượng 90 trước khi cất (nhẹ hơn ~4–5 lần, Facebook/Instagram nhận tốt) – Boss lo dung lượng VPS 27/12.
async function sangJpg(buf) {
  try { const { createCanvas, loadImage } = await import('@napi-rs/canvas'); const im = await loadImage(buf); const c = createCanvas(im.width, im.height), g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, im.width, im.height); g.drawImage(im, 0, 0); return await c.encode('jpeg', 90); }
  catch (e) { console.error('Không đổi được sang JPG, giữ PNG:', e.message); return null; }
}
export async function wpTaiAnh(buf, tenFile, alt, loai = 'image/png') {
  if (!/jpe?g/.test(loai)) { const j = await sangJpg(buf); if (j && j.length < buf.length) { buf = j; loai = 'image/jpeg'; } }
  const ten = 'bai/' + new Date().toISOString().slice(0, 7) + '/' + String(tenFile).replace(/[^a-zA-Z0-9_.-]/g, '-').replace(/\.(jpe?g|png|webp)$/i, '') + '-' + Date.now().toString(36) + (/jpe?g/.test(loai) ? '.jpg' : '.png');
  const j = await crm('/api/anh', { method: 'POST', body: JSON.stringify({ ten, b64: Buffer.from(buf).toString('base64') }) });
  if (!j.url) throw new Error('Tải ảnh lên kho CRM lỗi: không có link');
  const i = j.url.indexOf('/storage/v1/');
  return { id: null, url: i >= 0 ? CRM_GOC + j.url.slice(i) : j.url };
}
// Ảnh thật của Oni: website tĩnh onioffice.com vẫn giữ thư mục wp-content/uploads → đọc link ảnh trên các trang web rồi lọc theo tên.
const WEB_GOC = 'https://onioffice.com';
let _anhWeb = null;
async function anhTrenWeb() {
  if (_anhWeb) return _anhWeb;
  const trang = ['/', '/gioi-thieu/', '/van-phong-ao/', '/van-phong-ao-go-vap/', '/cho-ngoi-co-dinh/', '/van-phong-tron-goi/', '/van-phong-lam-viec-co-dinh/', '/phong-hop/', '/dat-phong-hop/', '/lien-he/'];
  const tap = new Set();
  for (const d of trang) {
    try { const r = await fetch(WEB_GOC + d); if (!r.ok) continue; const t = await r.text();
      for (const m of t.matchAll(/(?:https?:\/\/(?:www\.)?onioffice\.(?:com|vn))?\/?wp-content\/uploads\/[^"'\s)?,]+\.(?:jpe?g|png|webp)/gi)) tap.add(WEB_GOC + '/' + m[0].replace(/^https?:\/\/[^/]+\//, '').replace(/^\//, ''));
    } catch {}
  }
  return (_anhWeb = [...tap]);
}
export async function wpTimAnh(tu) {
  const k = String(tu || '').toLowerCase(), ds = (await anhTrenWeb()).filter(u => u.toLowerCase().includes(k));
  // ưu tiên ảnh cỡ lớn (không có hậu tố -WxH, hoặc 1024 trở lên)
  const co = u => { const m = u.match(/-(\d+)x\d+\.\w+$/); return m ? +m[1] : 99999; };
  return ds.sort((a, b) => co(b) - co(a));
}
// 27/12/2026: web mới onioffice.com (bản tĩnh trên VPS) – bài lưu ở CRM, hàm web-tin hiển thị tại https://onioffice.com/tin/<slug>/
// (cùng giao diện bài cũ, tự hiện ở trang Tin tức). anh = link hình đại diện (kho ảnh CRM).
export async function webTinSan() { try { await crm('/api/webtin/san'); return true; } catch { return false; } }
export async function wpDangBai({ tieude, html, anh, ngay, ma }) {
  const j = await crm('/api/webtin', { method: 'POST', body: JSON.stringify({ tieude, html, anh: anh || '', ngay, ma }) });
  if (!j.link) throw new Error('Đăng bài website lỗi: ' + (j.loi || 'không có link'));
  return j.link;
}

// ---------- Facebook / Instagram (Graph API) ----------
const G = 'https://graph.facebook.com/v21.0';
async function graph(duong, params, method = 'POST') {
  const body = new URLSearchParams({ ...params, access_token: env('FB_PAGE_ACCESS_TOKEN') });
  const r = method === 'GET' ? await fetch(`${G}${duong}?${body}`) : await fetch(G + duong, { method, body });
  const j = await r.json(); if (!r.ok || j.error) throw new Error('Facebook lỗi: ' + (j.error?.message || r.status));
  return j;
}
export async function fbDangAnh(anhUrl, caption) {
  const j = await graph(`/${env('FB_PAGE_ID')}/photos`, { url: anhUrl, caption, published: 'true' });
  return 'https://www.facebook.com/' + (j.post_id || j.id);
}
export async function igDangAnh(anhUrl, caption) {
  const ig = env('IG_USER_ID');
  const c = await graph(`/${ig}/media`, { image_url: anhUrl, caption });
  for (let i = 0; i < 20; i++) { // chờ Instagram xử lý ảnh
    const s = await graph(`/${c.id}`, { fields: 'status_code' }, 'GET');
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR') throw new Error('Instagram không nhận ảnh');
    await new Promise(r => setTimeout(r, 5000));
  }
  const p = await graph(`/${ig}/media_publish`, { creation_id: c.id });
  const l = await graph(`/${p.id}`, { fields: 'permalink' }, 'GET');
  return l.permalink || 'https://www.instagram.com/onioffice/';
}

// ---------- Kiểm lỗi chữ (phần máy kiểm được) ----------
const CAM = [/tư vấn\s+(pháp lý|luật|thuế|kế toán)/i, /\bsố\s*1\b/i, /100\s*%/, /đắc địa/i, /\bxịn\b/i, /rẻ nhất/i, /tốt nhất/i, /hàng đầu/i, /uy tín nhất/i, /cam kết tuyệt đối/i, /tư vấn\s+pháp luật/i, /dịch vụ pháp lý/i, /hình ảnh minh họa/i, /(?<!(ít|thống|duy|hợp|đồng|thứ|chuyên)\s)\bnhất\b(?!\s*(là|định|quán|thiết|trí))/i, /đảm bảo\s+(được\s+)?(cấp|duyệt|thành công)/i];
const NOI_BO = [/NHÁP/, /chờ chị duyệt/i, /====/, /File nguồn/i, /\bBot\b/];
// 28/12/2026: số liệu Search Console / ghi chú học thị trường là việc nội bộ, không đưa ra bài cho khách
const SO_NOI_BO = /(lượt hiển thị|chưa có nhấp|\d+\s+(lượt\s+)?nhấp|vị trí\s+(trung bình\s+|khoảng\s+)?\d+[.,]\d|search console|từ khóa thương hiệu|học thị trường\s*:)/i;
// Trích đúng chỗ sai (kèm vài chữ hai bên) để người và máy sửa đều biết sửa ở đâu
const trich = (s, r) => { const t = String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), m = t.match(r); return m ? `«${t.slice(Math.max(0, m.index - 25), m.index + m[0].length + 25).trim()}»` : ''; };
export function kiemChu(bai) {
  const loi = [], all = [bai.tieude, bai.nd, JSON.stringify(bai.hinh || {})].join('\n');
  for (const r of CAM) if (r.test(all)) loi.push('Có từ cấm ở đoạn ' + (trich(all, r) || r.source));
  for (const r of NOI_BO) if (r.test(bai.nd || '')) loi.push('Còn chữ nội bộ ở đoạn ' + (trich(bai.nd, r) || r.source));
  { const chu = [all, JSON.stringify([bai.hinhWeb, bai.hinhLI].filter(Boolean))].join('\n'); if (SO_NOI_BO.test(chu)) loi.push('Lộ số liệu/ghi chú nội bộ của Oni ở đoạn ' + trich(chu, SO_NOI_BO) + ' – bỏ hẳn, viết theo điều khách cần biết'); }
  if (/\d[\d.,]*\s*(đồng|đ(?![\p{L}])|vnđ|vnd|k(?![\p{L}])|nghìn|ngàn(?![\p{L}])|triệu|usd|\$)/iu.test(bai.nd || '')) loi.push('Caption có ghi giá (giá chỉ được để trên hình)');
  if (/Oni\s*\n\s*Office/.test(bai.nd || '')) loi.push('"Oni Office" bị tách dòng');
  const GIA = /\d[\d.,]*\s*(đồng|đ(?![\p{L}])|vnđ|vnd|k(?![\p{L}])|nghìn|ngàn(?![\p{L}])|triệu|usd|\$)|chưa VAT|gồm VAT/iu;
  if (['Facebook', 'Instagram', 'Threads', 'X'].includes(bai.kenh) && GIA.test(JSON.stringify(bai.hinh || {}) + JSON.stringify(bai.trang || []))) loi.push('Ảnh Facebook/Instagram không được ghi giá');
  const soTag = ((bai.nd || '') + ' ' + (bai.tag || '')).match(/#[\p{L}\p{N}_]+/gu)?.filter((v, i, a) => a.indexOf(v) === i).length || 0;
  if (bai.kenh === 'Facebook' && (soTag < 3 || soTag > 5)) loi.push(`Facebook cần 3–5 hashtag (đang ${soTag})`);
  if (bai.kenh === 'Instagram' && (soTag < 6 || soTag > 8)) loi.push(`Instagram cần 6–8 hashtag (đang ${soTag})`);
  if (bai.kenh === 'Facebook' && !(bai.nd || '').trimEnd().endsWith(CHU_KY_FB)) loi.push('Facebook thiếu chữ ký công ty cuối bài');
  // 28/12/2026: Threads chỉ cho tối đa 500 ký tự – máy đăng bỏ bài dài hơn, nên kiểm từ lúc soạn (chừa 20 ký tự an toàn)
  { const dai = [...((bai.nd || '') + (bai.tag ? ' ' + bai.tag : ''))].length; if (bai.kenh === 'Threads' && dai > 480) loi.push(`Threads dài ${dai} ký tự – phải rút gọn còn tối đa 480 (Threads chỉ cho 500)`);
    // 01/01/2027: LinkedIn chỉ cho 3000 ký tự (bài MKT-202612-302 dài 3089 bị máy đăng trả về)
    if (bai.kenh === 'LinkedIn' && dai > 2900) loi.push(`LinkedIn dài ${dai} ký tự – phải rút gọn cả hai phần Anh và Việt còn tối đa 2900 (LinkedIn chỉ cho 3000)`); }
  // 02/01/2027: máy đăng trả bài LinkedIn thiếu dòng ——— hoặc chỉ có tiếng Anh → bắt từ lúc soạn
  if (bai.kenh === 'LinkedIn') {
    const phan = String(bai.nd || '').split(/\n\s*—{3,}\s*\n/), viet = s => (String(s || '').match(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi) || []).length;
    if (phan.length !== 2 || phan[0].trim().length < 80 || viet(phan[1]) < 20) loi.push('LinkedIn phải có phần tiếng Anh trước, 1 dòng riêng chỉ có «———», rồi phần tiếng Việt đầy đủ');
  }
  if (/[\u{1D400}-\u{1D7FF}]/u.test(all)) loi.push('Có chữ đậm/nghiêng kiểu Unicode (gây mất dấu, lệch phông) – dùng chữ thường');
  const h = bai.hinh;
  if (h && h.cards) {
    if (h.cards.length !== 4) loi.push('Hình phải đúng 4 thẻ');
    h.cards.forEach((c, i) => { if ((c.t || '').length > 22) loi.push(`Thẻ ${i + 1}: tiêu đề quá 22 ký tự`); if ((c.s || '').length > 34) loi.push(`Thẻ ${i + 1}: dòng phụ quá 34 ký tự`); });
  }
  if (/0932\s?668\s?642/.test(all) === false && ['Facebook', 'Zalo', 'Website'].includes(bai.kenh)) loi.push('Thiếu Hotline/Zalo 0932 668 642 trong bài');
  // 13/12/2026 (Boss): cấm chữ mơ hồ; bài luật/chính sách phải ghi rõ số hiệu văn bản + cơ quan ban hành + điều/khoản
  const MO_HO = /(đối chiếu văn bản gốc|đối chiếu văn bản|xem văn bản gốc|xem chi tiết văn bản|cần kiểm|điều khoản chuyển tiếp(?!\s*(tại|theo|ở)\s*(điều|khoản))|theo quy định mới(?!\s*(tại|của)))/i;
  if (MO_HO.test(all)) loi.push('Có chữ mơ hồ ở đoạn ' + trich(all, MO_HO) + ' – phải ghi rõ số hiệu văn bản, cơ quan ban hành, điều/khoản');
  const SO_HIEU = /(\d{1,4}\/\d{4}\/[A-ZĐ]{1,5}(-[A-ZĐ0-9]{1,10})*|Luật\s+số\s+\d+\/\d{4}\/QH\d+)/;
  if (LA_LUAT.test(bai.tieude || '') || /(nghị định|thông tư|quyết định|nghị quyết|luật số)/i.test(bai.tieude || '')) {
    if (!SO_HIEU.test(bai.nd || '')) loi.push('Bài luật/chính sách thiếu số hiệu văn bản đầy đủ trong nội dung (VD 393/2026/NĐ-CP)');
    if (!/(Quốc hội|Chính phủ|Thủ tướng|Bộ\s+[A-ZĐ]|Sở\s+[A-ZĐ]|UBND|Ủy ban nhân dân|Tổng cục|Cục\s+[A-ZĐ]|Ngân hàng Nhà nước)/.test(bai.nd || '')) loi.push('Bài luật/chính sách thiếu cơ quan ban hành (Quốc hội, Chính phủ, Bộ…, Sở…)');
    if (bai.kenh === 'Website' && !/(Điều|khoản)\s+\d+/i.test(bai.nd || '')) loi.push('Bài website về luật phải nêu rõ điều/khoản áp dụng');
    const chuAnh = JSON.stringify([bai.hinh, bai.hinhWeb, bai.hinhLI].filter(Boolean));
    if (chuAnh !== '[]' && !SO_HIEU.test(chuAnh)) loi.push('Ảnh bài luật phải ghi số hiệu văn bản ĐẦY ĐỦ (VD 393/2026/NĐ-CP), không chỉ "Nghị định 393/2026"');
  }
  return loi;
}

// ===== 13/12/2026 (Boss chốt): chống trùng 60 ngày, tiêu đề riêng cho từng bài, nguồn luật mới =====
const ngayTruoc = n => new Date(Date.now() + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
const KHUON_SO = /(^|[\s:–-])\d+\s+(việc|bước|lưu ý|điều|điểm|câu hỏi|nơi|mẹo|sai lầm|lý do)\b/i;
// Danh sách tiêu đề 60 ngày (gọn, bỏ trùng) để đưa cho AI xem trước khi lên ý tưởng / viết
export function baiGanDay(posts, soNgay = 60, toiDa = 260) {
  const moc = ngayTruoc(soNgay), thay = new Set(), ra = [];
  for (const p of posts.filter(p => !p.del && p.tt !== 'Hủy' && (p.at || '') >= moc).sort((a, b) => (b.at || '').localeCompare(a.at || ''))) {
    const k = tuKhoa(p.tieude).join(' '); if (!k || thay.has(k)) continue; thay.add(k);
    ra.push(`- ${p.at} ${p.kenh}: ${String(p.tieude || '').slice(0, 90)}`); if (ra.length >= toiDa) break;
  }
  return ra.join('\n');
}
// Chủ đề đã viết nhiều trong 30 ngày (cặp từ khóa lặp ≥ 3 lần) → cấm viết thêm
export function chuDeDaNhieu(posts, soNgay = 30) {
  const moc = ngayTruoc(soNgay), dem = {};
  for (const p of posts.filter(p => !p.del && p.tt !== 'Hủy' && (p.at || '') >= moc)) {
    const w = tuKhoa(p.tieude), cap = new Set(); for (let i = 0; i < w.length - 1; i++) cap.add(w[i] + ' ' + w[i + 1]);
    cap.forEach(c => { dem[c] = (dem[c] || 0) + 1; });
  }
  return Object.entries(dem).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([c, n]) => `${c} (${n} bài)`).join(', ');
}
// Kiểm 1 tiêu đề mới: trùng/na ná bài 60 ngày, hoặc lại dùng khuôn "N việc" khi 5 bài gần nhất cùng kênh đã có
export function kiemTieuDe(tieude, kenh, posts, boMa = '') {
  const moc = ngayTruoc(60), cu = posts.filter(p => !p.del && p.tt !== 'Hủy' && (p.at || '') >= moc && p.ma !== boMa);
  const a = tuKhoa(tieude).join(' ');
  for (const p of cu) {
    if (!p.tieude) continue;
    if (tuKhoa(p.tieude).join(' ') === a) return `Tiêu đề trùng bài ${p.ma || ''} (${p.at} ${p.kenh}): «${p.tieude}»`;
    const g = giongNhau(tieude, p.tieude);
    if (g >= (p.kenh === kenh ? 0.55 : 0.7)) return `Tiêu đề na ná bài ${p.ma || ''} (${p.at} ${p.kenh}): «${p.tieude}»`;
  }
  if (KHUON_SO.test(tieude)) {
    const gan = cu.filter(p => p.kenh === kenh).sort((x, y) => ((y.at || '') + (y.gio || '')).localeCompare((x.at || '') + (x.gio || ''))).slice(0, 4);
    if (gan.some(p => KHUON_SO.test(p.tieude || ''))) return 'Lại dùng khuôn tiêu đề "N việc/N bước" trong khi 4 bài gần nhất cùng kênh đã có – đổi kiểu tiêu đề theo đúng nội dung';
  }
  return '';
}
// Bài luật/thuế/văn bản mới trong 7 ngày (để giữ tối thiểu 3 bài/tuần)
export const LA_LUAT = /(nghị định|thông tư|luật\s|quyết định|nghị quyết|NĐ-CP|TT-BTC|QĐ-TTg|\/\d{4}\/|hiệu lực|thuế|hóa đơn|văn bản mới)/i;
export const soBaiLuat = (posts, soNgay = 7) => posts.filter(p => !p.del && !['Hủy', 'Cần sửa'].includes(p.tt) && (p.at || '') >= ngayTruoc(soNgay) && LA_LUAT.test(p.tieude || '')).length;
// Danh mục văn bản mới do robot Pháp lý (06:41) ghi trong CRM. Máy chủ chưa cập nhật thì trả [] – bot tự tìm trên cổng Nhà nước.
export async function layLuatMoi(n = 25) {
  try { return (await crm('/api/luat?n=' + n)).luat || []; } catch (e) { console.log('Chưa đọc được danh mục luật trong CRM:', e.message.slice(0, 80)); return []; }
}
