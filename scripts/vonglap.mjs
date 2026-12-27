// VÒNG LẶP SẢN XUẤT BÀI – chạy mỗi giờ trên GitHub Actions (chị chốt 09/11/2026).
// Mỗi ngày 12 khung mạng xã hội (08:00 → 19:00, cách nhau 1 tiếng) + 3 bài Website SEO. Máy luôn giữ đủ bài cho 24 giờ tới.
// Mỗi lần chạy: tìm khung trống → 1) tìm tin & xu hướng → 2) lên ý tưởng → 3) viết kịch bản → 4) kiểm lỗi chữ
// → 5) thiết kế hình → 6) kiểm lỗi hình → 7) xếp lịch → bài vào "Chờ duyệt" để chị duyệt (có nút duyệt hàng loạt).
// `node scripts/vonglap.mjs --kiem` chỉ đếm khung trống (không cần cài gói) để GitHub quyết định có chạy tiếp không.
import { homNay, layMK, opMK, ghiLoi, layCaiDat, ghiNhatKy, dungTin, webTinSan } from './lib.mjs';

// Mỗi kênh mạng xã hội 3 bài/ngày, 3 chủ đề khác nhau (chị chốt 09/11/2026 03:01)
const MXH = [['08:00', 'Threads'], ['13:00', 'Threads'], ['18:00', 'Threads'],
  ['09:00', 'LinkedIn'], ['12:00', 'LinkedIn'], ['17:00', 'LinkedIn'],
  ['10:00', 'Facebook'], ['15:00', 'Facebook'], ['20:00', 'Facebook'],
  ['11:00', 'Instagram'], ['14:00', 'Instagram'], ['19:00', 'Instagram'],
  ['08:00', 'Zalo'], ['16:00', 'Zalo'], ['21:00', 'Zalo']];
// Website: 13/12/2026 Boss chốt giảm từ 16 bài/ngày xuống 1 bài/ngày (09:00) – ít mà chất, không lặp chủ đề.
// 27/12/2026: web onioffice.com bản tĩnh trên VPS – bài Website lưu ở CRM (hàm web-tin). Máy chủ chưa cài thì tự bỏ khung Website.
const WEB = [['09:00', 'Website']];
export const LICH = [...WEB, ...MXH].sort((x, y) => x[0].localeCompare(y[0]) || (x[1] === 'Website' ? -1 : 1));
const MOI_LAN = Number(process.env.MOI_LAN || 3);          // mỗi lần chạy làm tối đa 3 bài (giữ chi phí và thời gian)
const gioVN = () => new Date(Date.now() + 7 * 3600e3);

// Zalo OA gói Tiêu chuẩn tối đa 15 bài/tháng và máy đăng 10:53 chỉ đăng Zalo thứ Ba, Năm, Bảy (25/11/2026: Rà soát phát hiện
// vòng lặp soạn Zalo 3 bài/ngày mà gần hết không được đăng) → Zalo chỉ soạn 1 bài khung 08:00 các ngày thứ Ba, Năm, Bảy (~13 bài/tháng).
const ZALO_NGAY = [2, 4, 6];
const kenhKhung = (ngay, gio, kenh) => (kenh === 'Zalo' && (gio !== '08:00' || !ZALO_NGAY.includes(new Date(ngay + 'T00:00:00Z').getUTCDay())) ? null : kenh);

// han = chỉ lấy khung trong bao nhiêu giờ tới (25/11: bỏ hàng Grok Bot – Grok thôi dùng)
export function khungTrong(posts, hang = [], han = 30) {
  const now = gioVN(), tu = new Date(now.getTime() + 2 * 3600e3), den = new Date(now.getTime() + han * 3600e3), ra = [];
  const song = posts.filter(p => !p.del && p.tt !== 'Hủy').concat(hang.map(h => ({ at: h.ngay, kenh: h.kenh })));
  for (let d = 0; d <= 2; d++) {
    const ngay = homNay(d), dem = {};
    for (const [gio, k] of LICH) {
      const kenh = kenhKhung(ngay, gio, k);
      if (!kenh) continue;
      const thu = dem[kenh] = (dem[kenh] || 0) + 1;            // khung thứ mấy của kênh này trong ngày
      const co = song.filter(p => p.at === ngay && p.kenh === kenh).length;   // bài đã có (kể cả lịch cũ) chiếm khung trước
      const t = new Date(ngay + 'T' + gio + ':00Z');           // giờ VN biểu diễn như UTC để so với now (đã +7)
      if (t < tu || t > den || co >= thu) continue;
      ra.push({ ngay, gio, kenh });
    }
  }
  return ra;
}

async function main() {
  const [M, cd] = await Promise.all([layMK(), layCaiDat()]);
  const webSan = await webTinSan();
  const trong = khungTrong(M.posts || [], [], 30).filter(k => k.kenh !== 'Website' || webSan);
  if (process.argv.includes('--kiem')) { console.log(trong.length); return; }
  if (cd.vonglap === false) { console.log('Chị đang tắt vòng lặp.'); return; }
  if (!trong.length) { console.log('24 giờ tới đã đủ bài.'); return; }
  const ID = { Website: 'web', Facebook: 'fb', Instagram: 'ig', LinkedIn: 'li', Threads: 'th', Zalo: 'zl', TikTok: 'tt', Email: 'em' };
  const lam = trong.filter(k => cd['bot_' + ID[k.kenh]] !== false).slice(0, MOI_LAN);   // bot kênh nào chị tắt thì bỏ khung đó
  if (!lam.length) { console.log('Các khung trống thuộc bot đang tắt.'); return; }
  await opMK({ op: 'batDau' });
  const { soanBai } = await import('./soan.mjs');
  const { yTuongCho } = await import('./ytuong.mjs');
  // 1) + 2) Lấy tin trong kho của Agent Thu thập tin & lên ý tưởng cho cả lô (kho ít tin thì tự tìm thêm)
  let ys = [];
  try { ys = await yTuongCho(lam, M.posts || []); }
  catch (e) { await ghiLoi('Vòng lặp – Ý tưởng', '1. Chạy hỏng', e.message, 'Chưa'); await ghiNhatKy('Vòng lặp', 'Lỗi: lên ý tưởng – ' + e.message); throw e; }
  const xong = [], dung = [];
  for (const k of lam) {
    const y = ys.find(x => x.ngay === k.ngay && x.gio === k.gio) || ys.find(x => x.kenh === k.kenh) || {};
    const brief = [y.yTuong, y.hookTin && 'TIÊU ĐỀ BẮT BUỘC = NGUYÊN VĂN TIÊU ĐỀ TIN GỐC (máy sẽ tự gắn, không được đổi): «' + y.hookTin + '». Nội dung bài phải bám ĐÚNG những gì tin gốc nói (số hiệu, mốc ngày, con số, đối tượng áp dụng); không đổi sự thật, không lái sang chủ đề khác. Nhận định riêng của Oni (nếu có) để ở mục cuối, ghi rõ là nhận định, rồi mới tới Oni hỗ trợ gì.', y.tieuDe && 'Tiêu đề dự kiến: ' + y.tieuDe, y.goc && 'Góc viết: ' + y.goc, y.nguon?.length && 'Nguồn: ' + y.nguon.join(' ')].filter(Boolean).join('\n') || `Bài ${k.kenh} hữu ích cho doanh nghiệp đang tìm văn phòng / cần hỗ trợ thủ tục.`;
    try {
      const r = await soanBai({ ngay: k.ngay, kenhs: [k.kenh], yTuong: brief, gio: k.gio, timTin: false, tieuDeCo: y.hookTin || '' });
      if (+y.tin && r.ra?.length) dung.push({ id: +y.tin, cho: `${r.ma || ''} ${k.ngay} ${k.gio} ${k.kenh}`.trim() });
      xong.push(`${k.ngay.slice(8)}/${k.ngay.slice(5, 7)} ${k.gio} ${k.kenh}: ${r.ra[0]?.tt || 'không ra bài'}`);
    } catch (e) { await ghiLoi('Soạn bài ' + k.kenh, '1. Chạy hỏng', e.message, 'Chưa', k.ngay); xong.push(`${k.gio} ${k.kenh}: lỗi`); }
  }
  try { await dungTin(dung); } catch (e) { console.error('Không đánh dấu được tin đã dùng:', e.message); }
  const kq = `Làm ${lam.length}/${trong.length} khung trống (dùng ${dung.length} tin trong kho) – ` + xong.join('; ');
  await ghiNhatKy('Vòng lặp', kq); await opMK({ op: 'nhatKy', viec: 'Vòng lặp soạn bài', ct: kq });
  console.log(kq);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(async e => { console.error(e); process.exit(1); });
