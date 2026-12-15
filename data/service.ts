export const hotels = ["An Nhiên Hotel", "Mộc Lan Resort", "Hạ Long Bay Hotel"];
export const sources = ["Google Maps", "Agoda", "Booking.com"];
export const aspects = [
  "Vệ sinh",
  "Wifi",
  "Cách âm",
  "Nhân viên",
  "Vị trí",
  "Ăn sáng",
];
export const labels = ["Tích cực", "Tiêu cực", "Trung lập"];
export const actions = [
  "Kiểm tra sàn và phòng tắm trước khi giao phòng",
  "Đo tốc độ mạng tại từng tầng vào giờ cao điểm",
  "Kiểm tra khe cửa và tiếng ồn hành lang",
  "Rà soát lịch trực quầy lễ tân",
  "Cập nhật hướng dẫn đường vào khách sạn",
  "Kiểm tra lịch bổ sung món nóng",
];
const negative = [
  "Sàn phòng còn bụi khi nhận phòng.",
  "Wifi yếu vào buổi tối.",
  "Đêm nghe rõ tiếng ngoài hành lang.",
  "NV hỗ trợ hơi chậm.",
  "Đường vào ks khó tìm.",
  "Đồ ăn sáng ko nóng.",
];
const bySource = [
  negative,
  [
    "Nhà tắm chưa được dọn kỹ.",
    "Wifi trong phòng hay ngắt kết nối.",
    "Tiếng nói chuyện từ phòng bên khá rõ.",
    "Mình phải chờ khá lâu mới có NV hỗ trợ.",
    "Khó tìm lối vào ks vào buổi tối.",
    "Món nóng buổi sáng được bổ sung hơi chậm.",
  ],
  [
    "Lúc nhận phòng vẫn còn tóc trên sàn.",
    "Buổi tối mạng chập chờn nên ko họp online được.",
    "Phòng sát thang máy khá ồn.",
    "NV phản hồi yêu cầu thêm khăn hơi lâu.",
    "Xe khó tiếp cận cổng ks.",
    "Đồ ăn sáng nguội khi mình xuống dùng bữa.",
  ],
];
const positive = [
  "Phòng rất sạch.",
  "Wifi nhanh và ổn định.",
  "Phòng yên tĩnh.",
  "NV hỗ trợ nhiệt tình.",
  "Ks gần bãi biển.",
  "Bữa sáng rất ngon.",
];
export type Mention = { aspect: number; sentiment: number; quote: string };
export type Review = {
  mentions: Mention[];
  id: string;
  hotel: number;
  month: number;
  day: number;
  source: number;
  aspect: number;
  sentiment: number;
  score: number;
  text: string;
  normalized: string;
};
export function getReviews(hotel: number, month: number): Review[] {
  let seed = hotel * 37 + month;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = 1250 - hotel * 170 - (11 - month) * 55;
  return Array.from({ length: n }, (_, i) => {
    const source = i % 10 < 5 ? 0 : i % 10 < 8 ? 1 : 2;
    const day = 1 + Math.floor(random() * (month === 10 ? 31 : 30));
    const sentiment =
      (i * 37) % n < n * (0.74 - hotel * 0.03)
        ? 0
        : (i * 37) % n < n * 0.9
          ? 1
          : 2;
    const aspect =
      (Math.floor(random() ** (sentiment === 1 ? 2 : 1) * 6) + hotel) % 6;
    const first =
      sentiment === 1
        ? bySource[source][aspect]
        : sentiment === 0
          ? positive[aspect]
          : aspects[aspect] + " ở mức bình thường.";
    const mentions: Mention[] = [{ aspect, sentiment, quote: first }];
    if (i % 4 === 0 || (day === 30 && month === 11 && i % 3 === 0)) {
      const other = aspect === 3 ? 5 : 3;
      const polarity = sentiment === 1 ? 0 : 1;
      mentions.push({
        aspect: other,
        sentiment: polarity,
        quote: (polarity ? bySource[source] : positive)[other],
      });
    }
    const text = mentions.map((x) => x.quote).join(" ");
    return {
      mentions,
      id: [hotel, month, i].join("-"),
      hotel,
      month,
      day,
      source,
      aspect,
      sentiment,
      score: [9, 5, 7][sentiment] + Number(random() < 0.24),
      text,
      normalized: text
        .replace(/\bnv\b/gi, "Nhân viên")
        .replace(/\bks\b/gi, (word) =>
          word === "Ks" ? "Khách sạn" : "khách sạn",
        )
        .replace(/\bko\b/g, "không"),
    };
  }).sort((a, b) => b.day - a.day);
}
export function analyze(rows: Review[]) {
  return aspects
    .map((name, i) => {
      const list = rows.flatMap((r) =>
        r.mentions
          .filter((t) => t.aspect === i)
          .map((t) => ({ score: r.score, sentiment: t.sentiment })),
      );
      const counts = labels.map(
        (_, s) => list.filter((r) => r.sentiment === s).length,
      );
      const mean = (items: { score: number }[]) =>
        items.reduce((a, r) => a + r.score, 0) / items.length;
      const delta = [0, 1].map((s) =>
        counts[s] && counts[2]
          ? (
              mean(list.filter((r) => r.sentiment === s)) -
              mean(list.filter((r) => r.sentiment === 2))
            ).toFixed(2)
          : "—",
      );
      return {
        name,
        i,
        counts,
        delta,
        total: list.length,
        priority: Math.round((100 * counts[1]) / (list.length || 1)),
      };
    })
    .sort((a, b) => b.priority - a.priority);
}
