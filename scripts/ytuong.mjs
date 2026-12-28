// CÔNG NHÂN Ý TƯỞNG – bước 1 (tìm tin, xu hướng) và bước 2 (lên ý tưởng) của vòng lặp.
// Nguồn: tin chính thống về doanh nghiệp, thuế, FDI, thị trường văn phòng + xu hướng nội dung trên mạng xã hội,
// chỉ chọn cái hợp phong cách Oni Office: cho thuê văn phòng / văn phòng ảo / phòng họp và hỗ trợ thủ tục cho doanh nghiệp Việt và FDI.
import fs from 'node:fs';
import { homNay, claude, layJSON, laySoKenh, layTin, baiGanDay, chuDeDaNhieu, soBaiLuat, layLuatMoi } from './lib.mjs';
const QUY_TAC = fs.readFileSync(new URL('../prompts/quy-tac.md', import.meta.url), 'utf8');

export const NGUON = `NGUỒN TIN ƯU TIÊN (tìm trong 72 giờ qua):
- Chính sách, thủ tục: chinhphu.vn, baochinhphu.vn, thuvienphapluat.vn, dangkykinhdoanh.gov.vn, gdt.gov.vn, mof.gov.vn, mpi.gov.vn (Bộ Tài chính sau sáp nhập).
- FDI và đầu tư: baodautu.vn, vir.com.vn (Vietnam Investment Review), vietnamnews.vn, fia.mpi.gov.vn, tin của HEPZA/TP.HCM về dự án FDI.
- Kinh doanh, khởi nghiệp: VnExpress Kinh doanh, CafeF, Tuổi Trẻ, Thanh Niên, Người Lao Động, Doanh Nhân Sài Gòn.
- Thị trường văn phòng TP.HCM: báo cáo CBRE, Savills, JLL, Cushman & Wakefield Việt Nam (coworking, văn phòng hạng B/C, văn phòng ảo).
- Xu hướng mạng xã hội: chủ đề doanh nhân/người làm tự do đang bàn (làm việc linh hoạt, khởi nghiệp nhỏ, hóa đơn điện tử, thuế hộ kinh doanh chuyển sang công ty, nhà đầu tư nước ngoài vào VN), định dạng đang hiệu quả (mẹo ngắn, checklist, câu hỏi thảo luận, hậu trường văn phòng).
KHÔNG DÙNG: tin giật gân, chính trị, tai nạn, tin đồn, chủ đề không liên quan văn phòng/doanh nghiệp, trend nhảy múa hay meme không hợp hình ảnh công ty.`;

async function tuKhoa() {               // từ khóa khách đang tìm trên Google (Search Console) – máy chủ Apps Script gửi về CRM mỗi sáng
  try {
    const g = (await laySoKenh()).gsc || {};
    const ds = g.q || g.queries || g.kw || g.rows || [];
    return JSON.stringify(ds).slice(0, 3500);
  } catch (e) { return ''; }
}
// 25/11/2026: ý tưởng lấy từ KHO TIN do Agent Thu thập tin gom sẵn (thay Grok Bot); kho ít tin thì mới tự tìm thêm.
export async function yTuongCho(khung, posts) {
  const kw = khung.some(k => k.kenh === 'Website') ? await tuKhoa() : '';
  const kho = await layTin(40).catch(() => []);
  const khoTxt = kho.map(t => `#${t.id} [${t.loai}${t.kenh?.length ? ' · ' + t.kenh.join('/') : ''}${t.tuKhoa ? ' · từ khóa: ' + t.tuKhoa : ''}] ${t.tieuDe} – ${t.tomTat}${t.yTuong ? ' Gợi ý: ' + t.yTuong : ''}${t.nguon ? ' (' + t.nguon + ')' : ''}`).join('\n');
  // 13/12/2026: nhìn lại 60 ngày (trước chỉ 60 bài ≈ 2 ngày nên bot quên và viết lại chủ đề cũ)
  const ganDay = baiGanDay(posts, 60), daNhieu = chuDeDaNhieu(posts, 30);
  const luatTuan = soBaiLuat(posts, 7), luat = await layLuatMoi(25);
  const luatTxt = luat.map(l => `- ${l.so_hieu} [${l.loai_thay_doi}${l.muc_do ? ' · ' + l.muc_do : ''}] ${l.tom_tat}${l.nguon_url ? ' (' + l.nguon_url + ')' : ''}`).join('\n');
  const canLuat = luatTuan < 3 ? Math.min(khung.length, 3 - luatTuan) : (khung.length >= 3 ? 1 : 0);
  const t = await claude({
    max_tokens: 6000, system: QUY_TAC,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: kho.length >= 6 ? 2 : 5 }],
    messages: [{ role: 'user', content: `Hôm nay ${homNay()}. Em là công nhân "Ý tưởng" của Oni Office (cho thuê văn phòng, văn phòng ảo, phòng họp tại TP.HCM – CS1 Tân Định, CS2 Gò Vấp; hỗ trợ thủ tục doanh nghiệp cho doanh nghiệp Việt và nhà đầu tư FDI).
${kho.length ? `KHO TIN do Agent Thu thập tin đã tìm và kiểm nguồn – ƯU TIÊN dùng, mỗi tin chỉ dùng cho 1 bài, ghi số #id vào "tin":
${khoTxt}
Chỉ tự tìm thêm trên mạng khi kho không có tin hợp khung đó.` : NGUON}
${luatTxt ? `
DANH MỤC VĂN BẢN PHÁP LUẬT MỚI (robot Pháp lý của Oni đã đối chiếu – dùng đúng số hiệu, ngày hiệu lực như ghi):
${luatTxt}
` : ''}
BẮT BUỘC CHỦ ĐỀ LUẬT MỚI: 7 ngày qua mới có ${luatTuan} bài về luật/thuế/văn bản mới (cần tối thiểu 3 bài/tuần). Trong lô này ít nhất ${canLuat} ý tưởng phải là tin luật, nghị định, thông tư, quyết định, thuế, hóa đơn MỚI ban hành hoặc sắp có hiệu lực (lấy từ danh mục trên, kho tin nhóm chinh_sach, hoặc tự tìm trên vanban.chinhphu.vn, chinhphu.vn, baochinhphu.vn, congbao.chinhphu.vn, mof.gov.vn, gdt.gov.vn, dangkykinhdoanh.gov.vn). Ghi số hiệu văn bản vào "yTuong" và link vào "nguon". Không có văn bản thật thì không bịa.

Cần ý tưởng cho các khung giờ sau (mỗi khung một bài, KHÁC CHỦ ĐỀ nhau, không trùng các bài gần đây). Cùng một kênh trong cùng một ngày (VD Facebook 3 bài/ngày) phải là 3 chủ đề khác hẳn nhau, không chỉ đổi góc viết:
${khung.map(k => `- ${k.ngay} ${k.gio} – ${k.kenh}`).join('\n')}

Tiêu đề 60 ngày gần đây (không lặp chủ đề/góc nhìn, không viết lại cùng việc chỉ đổi chữ):
${ganDay || '(chưa có)'}
${daNhieu ? `Chủ đề đã viết quá nhiều trong 30 ngày – KHÔNG chọn lại (trừ khi có văn bản pháp luật mới thay đổi thủ tục): ${daNhieu}` : ''}
Mỗi ý tưởng một nội dung riêng, ghi kèm "tieuDe" dự kiến. Ý tưởng lấy từ tin trong kho thì "tieuDe" GIỮ NGUYÊN VĂN tiêu đề của tin (câu hook của trang nguồn), và "yTuong" phải là viết lại đúng nội dung tin đó – không đổi sang chủ đề hay góc khác. Tiêu đề nói đúng ý bài, không trùng/na ná tiêu đề nào ở trên, đổi kiểu tiêu đề (tin mới, hỏi – đáp, so sánh, hiểu lầm – sự thật, tình huống); kiểu "N việc/N bước" tối đa 1 trong 5.

BÀI WEBSITE (SEO): 1 bài/ngày, nhắm 1 từ khóa chính khác hẳn các bài 60 ngày qua; ưu tiên bài tin luật/thuế mới có từ khóa người ta đang tìm (VD "nghị định 393/2026 giấy phép lao động"), sau đó mới tới từ khóa có lượt hiển thị nhưng vị trí còn thấp, hoặc từ khóa dài chưa có bài (VD: "thuê văn phòng ảo quận 1", "địa chỉ đăng ký kinh doanh Gò Vấp", "thủ tục thành lập công ty vốn nước ngoài", "phòng họp theo giờ Tân Định"). Ghi từ khóa chính vào "goc". Không trùng từ khóa bài website cũ.
${kw ? 'Số liệu từ khóa Search Console của onioffice.vn (để chọn từ khóa): ' + kw : ''}
Hợp giọng từng kênh: Threads = câu hỏi/trao đổi ngắn; LinkedIn = góc nhìn chuyên môn song ngữ (hợp FDI); Website = bài kiến thức đầy đủ; Facebook/Zalo/Instagram = mẹo, lợi ích, không gian Oni.
Tin nhóm [seo] là GHI CHÚ NỘI BỘ: chỉ lấy chủ đề khách quan tâm, tự đặt "tieuDe" mới cho khách đọc; KHÔNG đưa lượt hiển thị, lượt nhấp, vị trí Google, chữ «Từ khóa…» hay «Học thị trường» vào tiêu đề/nội dung.
Không bịa số liệu, giá, ưu đãi. Tin có số liệu phải ghi nguồn.
Trả lời DUY NHẤT khối:
\`\`\`json
{"ytuong":[{"ngay":"YYYY-MM-DD","gio":"HH:MM","kenh":"…","tieuDe":"tiêu đề dự kiến, đúng ý bài","yTuong":"1–2 câu nói rõ bài viết gì, cho ai","goc":"góc viết / định dạng","nguon":["https://…"],"tin":123}]}
\`\`\`` }]
  });
  // 28/12/2026: tin nhóm "seo" (từ khóa, học thị trường) là ghi chú nội bộ → không lấy tiêu đề của nó làm tiêu đề bài
  // 13/12/2026 (Boss): bài làm từ tin trong kho phải giữ đúng câu hook của tin (mốc ngày, con số, số hiệu) trong tiêu đề
  return (layJSON(t).ytuong || []).map(y => ({ ...y, hookTin: (kho.find(k => String(k.id) === String(y.tin) && k.loai !== 'seo') || {}).tieuDe || '' }));
}
