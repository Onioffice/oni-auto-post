// CÔNG NHÂN SỬA BÀI (chị chốt 09/11/2026): bài chị bấm "Cần sửa" (hoặc máy kiểm chưa đạt) → bot đọc lý do,
// viết lại cả chữ lẫn hình theo đúng lý do + luật, kiểm lỗi lại, ghi đè đúng bài cũ (giữ mã, giờ đăng) → về lại "Chờ BOSS".
// Mỗi bài tối đa 3 lần tự sửa (chị chốt 25/11/2026: Rà soát trả về đến khi đạt); quá 3 lần thì báo kẹt, chờ chị xem.
// `node scripts/suabai.mjs --dem` chỉ đếm số bài cần sửa.
import { LA_LUAT, layMK, homNay, ghiNhatKy, opMK, ghiLoi, layCaiDat } from './lib.mjs';
const MOI_LAN = Number(process.env.SUA_MOI_LAN || 4);
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

async function main() {
  const [M, cd] = await Promise.all([layMK(), layCaiDat()]);
  // SUA_MA (chạy tay): "MKT-…; MKT-…: lời dặn" (lời dặn "chỉ hình" = giữ nguyên chữ) → chỉ làm các bài này, kể cả bài đã kẹt quá 3 lần hoặc đang Chờ duyệt (không đụng bài Đã duyệt / Đã đăng)
  const chon = new Map(String(process.env.SUA_MA || '').split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(s => { const i = s.indexOf(':'); return i < 0 ? [s, ''] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; }));
  // 01/01/2027: bài bị máy đăng trả về sát giờ thường qua ngày trước khi tới lượt sửa → vẫn làm lại bài trễ tối đa 3 ngày (bài gọi đích danh thì không giới hạn).
  // Làm xong bài về "Chờ duyệt", Giám đốc Đổi ngày rồi Duyệt. Bài còn kịp ngày được làm trước.
  const nay = homNay(), tre = p => (p.at || '') < nay;
  const ds = (M.posts || []).filter(p => !p.del && p.ma && (chon.size ? chon.has(p.ma) && ['Cần sửa', 'Chờ duyệt'].includes(p.tt) : p.tt === 'Cần sửa' && (p.at || '') >= homNay(-3) && (p.lanSua || 0) < 3))
    .sort((a, b) => tre(a) - tre(b) || (a.at + a.gio).localeCompare(b.at + b.gio));
  if (process.argv.includes('--dem')) { console.log(cd.suabai === false ? 0 : ds.length); return; }
  if (cd.suabai === false) { console.log('Công tắc sửa bài đang tắt'); return; }
  if (!ds.length) { console.log('Không có bài cần sửa.'); return; }
  const { soanBai } = await import('./soan.mjs');
  const ket = [];
  for (const p of ds.slice(0, chon.size || MOI_LAN)) {
    const lyChi = (String(p.note || '').match(/Chị: ([^|]+)/g) || []).map(s => s.slice(5).trim());
    // Chị dặn kiểm trùng: máy đã kiểm trùng trước khi soạn; bài tới được bước này là KHÔNG trùng → viết lại cho đạt, không bỏ trống
    // 28/12/2026: đọc MỌI lý do trong ghi chú (cả "Máy không đăng: …", "Kiểm lần 2…"), trước đây chỉ đọc "Lỗi kiểm:" nên bot không biết phải sửa gì
    const doan = String(p.note || '').split(/\s*\|\s*/).map(s => s.replace(/^Việc chị giao\.\s*/, '').trim());
    const lyMay = doan.filter(s => s && !/^(Nguồn:|Chị:|Đã kiểm lỗi: Đạt)/.test(s)).join('\n- Máy: ');
    const nguonCu = doan.filter(s => s.startsWith('Nguồn:')).join(' ');
    // Bài chỉ hỏng hình (chữ đã được duyệt) → giữ nguyên chữ, chỉ làm hình mới
    const dan = chon.get(p.ma) || '';
    const chiHinh = /^chỉ hình/i.test(dan) || !lyChi.some(s => !/hình/i.test(s)) && !dan && /hình[^.|]*(không mở được|onioffice\.vn|404|khung navy)|thiếu hình|hình cũ/i.test(p.note || '') && !/Lỗi kiểm:|từ cấm|nội bộ|ký tự|trùng/i.test(p.note || '');
    const luat = LA_LUAT.test(p.tieude || '');
    const yeuCau = `LÀM LẠI bài ${p.ma} kênh ${p.kenh} đăng ${p.at} ${p.gio}. Bài cũ CHƯA ĐẠT, phải viết lại từ đầu cho đạt.
LÝ DO PHẢI SỬA (làm đúng từng ý, đây là ưu tiên số 1):
${lyChi.length ? lyChi.map(s => '- Chị Giám đốc: ' + s).join('\n') : ''}${lyMay ? '\n- Máy: ' + lyMay.slice(0, 1500) : ''}${dan ? '\n- Lời dặn riêng: ' + dan : ''}${chiHinh ? '\n- Chữ bài này đã duyệt: GIỮ NGUYÊN tiêu đề và nội dung, chỉ soạn lại chữ trên hình cho khớp bài.' : ''}
- Nếu chị dặn "kiểm trùng / trùng thì xóa": máy đã kiểm trong kho, bài này KHÔNG trùng bài nào → vẫn phải viết ra bài hoàn chỉnh (đổi góc nhìn cho khác hẳn bài cũ nếu cần).
- Bài phải bám đúng dịch vụ Oni theo LUẬT SỐ 1 (nếu bài cũ lạc đề thì đổi sang chủ đề dịch vụ Oni gần nhất).
${luat ? 'BÀI LUẬT: tìm trên mạng để đối chiếu lại số hiệu, điều/khoản, số ngày, ngày hiệu lực theo văn bản ĐANG có hiệu lực trước khi viết; bài cũ có thể ghi sai (kể cả ở tiêu đề) thì phải sửa.\n' : ''}${nguonCu ? nguonCu + '\n' : ''}BÀI CŨ (để biết chỗ sai, không chép lại phần sai):
Tiêu đề: ${p.tieude}
Nội dung: ${txt(p.nd).slice(0, 2500)}`;
    try {
      const r = await soanBai({ ngay: p.at, kenhs: [p.kenh], yeuCau, gio: p.gio, timTin: luat && !chiHinh, thayMa: p.ma, giuChu: chiHinh ? { tieude: p.tieude, nd: p.nd, tag: p.tag || '' } : null });
      if (r.ra?.[0]) console.log(`--- ${p.ma} ${p.kenh}\n${r.ra[0].tieude}\n${txt(r.ra[0].nd)}\nHình: ${r.ra[0].anh}\n${r.ra[0].note}`);
      if (!r.ra?.length) {   // 25/11: không ra bài (VD Claude cho là trùng) → vẫn tính 1 lần sửa để không lặp mãi; đủ 3 lần thì báo chị
        await opMK({ op: 'canSua', ma: p.ma, tang: '1', ly: `Rà soát: lần ${(p.lanSua || 0) + 1} làm lại không ra bài (có thể trùng chủ đề) – chị xem: giữ thì sửa yêu cầu, trùng thì bấm Hủy` });
      }
      ket.push(`${p.ma} ${p.kenh}: ${r.ra[0]?.tt || 'chưa ra bài (tính 1 lần sửa)'}`);
    } catch (e) { await ghiLoi('Sửa bài ' + p.ma, '1. Chạy hỏng', e.message, 'Chưa', p.at); ket.push(`${p.ma}: lỗi`); }
  }
  const ket3 = (M.posts || []).filter(p => !chon.has(p.ma) && !p.del && p.tt === 'Cần sửa' && (p.lanSua || 0) >= 3 && (p.at || '') >= homNay());
  if (ket3.length) await ghiLoi('Rà soát bài', '3. Kẹt sau 3 lần sửa', ket3.slice(0, 8).map(p => `${p.ma} ${p.kenh} ${p.at}`).join('; '), 'Chưa – cần Giám đốc xem');
  const kq = `Làm lại ${ket.length}/${ds.length} bài cần sửa${ket3.length ? ` · ${ket3.length} bài kẹt quá 3 lần (báo Giám đốc)` : ''} – ` + ket.join('; ');
  await ghiNhatKy('Sửa bài', kq); await opMK({ op: 'nhatKy', viec: 'Bot sửa bài theo chị', ct: kq }); console.log(kq);
}
main().catch(e => { console.error(e); process.exit(1); });
