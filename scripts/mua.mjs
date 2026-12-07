// 07/12/2026 – Lịch MÙA & DỊP cho ảnh bài đăng Oni (Boss: nền luôn navy, nhưng trang trí đổi theo mùa và xu hướng, không Noel quanh năm).
// Mỗi mùa: khoảng ngày (MM-DD), nhãn trên poster, trang trí (tiếng Anh cho Gemini), linh vật và màu nhãn.
// Dịp âm lịch chỉ ghi ngày khi đã chắc (Tết Đinh Mùi 2027 = 06/02/2027); dịp khác ghi theo tháng, không in ngày lên ảnh.
// Xu hướng trong ngày (tin thị trường, luật mới…) truyền qua XU_HUONG → thay nhãn và trang trí, vẫn giữ nền navy.

export const MUA = [
  { id: 'noel', tu: '12-01', den: '12-25', nhan: 'ƯU ĐÃI GIÁNG SINH', mascot: 'noel', mau: 'red',
    trangtri: 'Christmas: soft falling snow, a decorated tree with gold and red ornaments, holly and red ribbons, gift boxes.' },
  { id: 'cuoinam', tu: '12-26', den: '01-20', nhan: 'ĐÓN NĂM MỚI', mascot: 'tet', mau: 'gold',
    trangtri: 'New Year: gold confetti, elegant fireworks bokeh, champagne-gold sparkles, a clean calendar page turning to the new year. No Christmas items.' },
  { id: 'tet', tu: '01-21', den: '02-16', nhan: 'XUÂN ĐINH MÙI 2027', mascot: 'tet', mau: 'red',
    trangtri: 'Vietnamese Lunar New Year: yellow apricot (mai) and pink peach (đào) blossoms, red lucky envelopes with gold, small red lanterns, a calligraphy-style mood. No Christmas items, no snow.' },
  { id: 'khaixuan', tu: '02-17', den: '03-15', nhan: 'KHAI XUÂN – KHỞI NGHIỆP', mascot: 'thuong', mau: 'gold',
    trangtri: 'Fresh start of the business year: a few apricot blossom branches, sunrise light, a new company signboard being unveiled, opening ribbon. No snow.' },
  { id: 'xuan', tu: '03-16', den: '04-24', nhan: 'MÙA MỞ RỘNG VĂN PHÒNG', mascot: 'thuong', mau: 'gold',
    trangtri: 'Spring business season: fresh green plants, bright natural morning light, a growing team moving into a new office. No holiday items.' },
  { id: 'le304', tu: '04-25', den: '05-05', nhan: 'ƯU ĐÃI LỄ 30/4 – 1/5', mascot: 'thuong', mau: 'red',
    trangtri: 'Holiday mood: subtle red and gold accents, light summer sunshine, travel-ready yet professional. Do not draw flags or political symbols.' },
  { id: 'he', tu: '05-06', den: '07-15', nhan: 'BỨT TỐC GIỮA NĂM', mascot: 'thuong', mau: 'gold',
    trangtri: 'Summer: bright daylight through big windows, tropical green plants, cool iced coffee on the desk, energetic productive mood.' },
  { id: 'cuoiquy3', tu: '07-16', den: '08-25', nhan: 'ƯU ĐÃI MÙA THU', mascot: 'thuong', mau: 'gold',
    trangtri: 'Early autumn: warm golden-hour light, a few amber leaves, calm focused work mood.' },
  { id: 'trungthu', tu: '08-26', den: '09-30', nhan: 'MÙA TRĂNG RẰM', mascot: 'thuong', mau: 'gold',
    trangtri: 'Mid-Autumn festival: a big soft full moon glow, star-shaped and round paper lanterns in gold and red, mooncake gift boxes. No date text.' },
  { id: 'thang10', tu: '10-01', den: '10-31', nhan: 'TRI ÂN KHÁCH HÀNG', mascot: 'thuong', mau: 'red',
    trangtri: 'Customer appreciation: elegant flower bouquets (roses, lilies) in cream and red, thank-you gift boxes, warm light.' },
  { id: 'thang11', tu: '11-01', den: '11-30', nhan: 'SĂN ƯU ĐÃI CUỐI NĂM', mascot: 'thuong', mau: 'red',
    trangtri: 'Year-end deal season: gold price-tag shapes, shopping-style sparkle, gift boxes with navy ribbons. No Christmas items yet.' },
];

const md = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const trong = (x, tu, den) => (tu <= den ? x >= tu && x <= den : x >= tu || x <= den);

// Mùa của một ngày (mặc định hôm nay, giờ Việt Nam). MUA_EP=<id> ép chọn mùa khi cần làm trước.
export function muaHomNay(d = new Date(Date.now() + 7 * 3600e3)) {
  if (process.env.MUA_EP) { const e = MUA.find((m) => m.id === process.env.MUA_EP); if (e) return e; }
  const x = md(new Date(d.toISOString().slice(0, 10) + 'T00:00:00'));
  return MUA.find((m) => trong(x, m.tu, m.den)) || MUA[MUA.length - 1];
}

// Xu hướng trong ngày (chữ ngắn tiếng Việt, ví dụ "Luật Doanh nghiệp sửa đổi có hiệu lực") → ghi đè nhãn, trang trí trung tính.
export function apXuHuong(mua, xh = process.env.XU_HUONG) {
  const t = String(xh || '').trim();
  if (!t) return mua;
  return { ...mua, id: mua.id + '-xh', nhan: t.toUpperCase().slice(0, 40), mau: 'gold',
    trangtri: `Topical business news theme ("${t}"): clean editorial look, a document or tablet showing a headline graphic (no readable extra text), subtle season hint: ${mua.trangtri}` };
}

export const MASCOT = {
  noel: ['assets/ref/mascot-noel.png', 'our mascot "Oni" (cream plush, navy vest with gold building logo, Santa hat) – keep exactly this character'],
  tet: ['assets/ref/mascot-tet.png', 'our mascot "Oni" (cream plush, navy vest with gold building logo, beige scarf, star party hat, sparkler) – keep exactly this character'],
  thuong: ['assets/ref/mascot-tet.png', 'our mascot "Oni" (cream plush, navy vest with gold building logo, beige scarf) – keep exactly this character but REMOVE the party hat and the sparkler; instead it holds a small item that fits the season'],
};
