// Weapon Ball Arena (V18 · Thánh Điện Hắc Kim) - Máy chủ Authoritative toàn diện
// Hỗ trợ đầy đủ: Kinh tế, Gacha, Thức Tỉnh, Tinh Bàn Thiên Nguyên, Ngọc Cổ Ngữ, Tháp Vô Tận 50 Tầng, Nhiệm Vụ Ngày & Chống Gian Lận HMAC
// Yêu cầu: Node.js 18 trở lên, không cần cài thêm thư viện.
// Chạy:  ADMIN_KEY=mat_khau_admin_cua_ban PORT=8080 node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;
const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

// =========================================================================
// 1. DANH MỤC GỐC DO MÁY CHỦ QUYẾT ĐỊNH (SINGLE SOURCE OF TRUTH)
// =========================================================================

// Giá các vũ khí khóa (máy chủ là nguồn duy nhất)
const LOCK_CFG = {
  "Kiếm Tiên": 300, "Tuyệt Thế Kiếm Thần": 300, "Kiếm Thánh": 300, "Kiếm Quỷ": 300, "Thiên Long Kiếm": 300,
  "Hắc Kiếm": 200, "Bạch Kiếm": 200, "Gươm thần": 200, "Muramasa": 200, "Huyết Kiếm": 200,
  "Lưỡi hái": 200, "Thương": 200, "Kiếm Hoa Anh Đào": 200, "Kiếm Ánh Trăng": 200,
  "Song Đao Tử Thần": 0,
  "Onglibus": 0,
  "Toái Thủy Vũ Trượng": 0,
  "Trượng ác mộng": 0,
  "Pháp Điển Vạn Tượng": 0,
  "Hoàng Kim Kiếm Sĩ": 0,
  "Thánh Quang Cung": 0,
  "Cung Huyết Vũ": 0,
  "Thế Giới Thụ": 0
};

// Giá đổi bằng vàng trong Gacha cũ
const GOLD_CFG = {
  'Onglibus': 250,
  'Song Đao Tử Thần': 250,
  'Toái Thủy Vũ Trượng': 250,
  'Trượng ác mộng': 350,
  'Pháp Điển Vạn Tượng': 350,
  'Hoàng Kim Kiếm Sĩ': 250,
  'Thánh Quang Cung': 250,
  'Cung Huyết Vũ': 250
};

// Cửa hàng v300 (Nguyên liệu ngày & Đổi Ấn Trùm) - máy chủ tự tính giá và kiểm tra giới hạn
const SHOP_ITEMS = [
  { id: 'sh_exp_s', tab: 'materials', name: 'Bí Kíp Võ Học Sơ Cấp (×5)', matId: 'exp_s', reward: { type: 'exp', id: 'exp_s', n: 5 }, currency: 'gold', price: 80, limit: 5, period: 'daily' },
  { id: 'sh_exp_m', tab: 'materials', name: 'Bí Kíp Võ Học Trung Cấp (×3)', matId: 'exp_m', reward: { type: 'exp', id: 'exp_m', n: 3 }, currency: 'gold', price: 140, limit: 4, period: 'daily' },
  { id: 'sh_exp_l', tab: 'materials', name: 'Bí Kíp Võ Học Thượng Đẳng (×2)', matId: 'exp_l', reward: { type: 'exp', id: 'exp_l', n: 2 }, currency: 'gold', price: 240, limit: 3, period: 'daily' },
  { id: 'sh_gem_solar', tab: 'materials', name: 'Ngọc Thái Dương (×2)', matId: 'gem_solar', reward: { type: 'mat', id: 'gem_solar', n: 2 }, currency: 'gold', price: 130, limit: 3, period: 'daily' },
  { id: 'sh_gem_lunar', tab: 'materials', name: 'Ngọc Băng Nguyệt (×2)', matId: 'gem_lunar', reward: { type: 'mat', id: 'gem_lunar', n: 2 }, currency: 'gold', price: 130, limit: 3, period: 'daily' },
  { id: 'sh_gem_abyss', tab: 'materials', name: 'Ngọc Hư Không (×2)', matId: 'gem_abyss', reward: { type: 'mat', id: 'gem_abyss', n: 2 }, currency: 'gold', price: 130, limit: 3, period: 'daily' },
  { id: 'sh_gem_storm', tab: 'materials', name: 'Ngọc Thiên Lôi (×2)', matId: 'gem_storm', reward: { type: 'mat', id: 'gem_storm', n: 2 }, currency: 'gold', price: 130, limit: 3, period: 'daily' },
  { id: 'sh_gem_dragon', tab: 'materials', name: 'Ngọc Long Hồn (×2)', matId: 'gem_dragon', reward: { type: 'mat', id: 'gem_dragon', n: 2 }, currency: 'gold', price: 130, limit: 3, period: 'daily' },
  { id: 'sh_isl_1', tab: 'materials', name: 'Tinh Thiết Đèo Tuyết (×4)', matId: 'mat_isl_1', reward: { type: 'mat', id: 'mat_isl_1', n: 4 }, currency: 'gold', price: 90, limit: 4, period: 'daily' },
  { id: 'sh_isl_2', tab: 'materials', name: 'Bạch Quang Thánh Thạch (×4)', matId: 'mat_isl_2', reward: { type: 'mat', id: 'mat_isl_2', n: 4 }, currency: 'gold', price: 95, limit: 4, period: 'daily' },
  { id: 'sh_isl_3', tab: 'materials', name: 'Huyết Tinh Vực Nam (×4)', matId: 'mat_isl_3', reward: { type: 'mat', id: 'mat_isl_3', n: 4 }, currency: 'gold', price: 100, limit: 4, period: 'daily' },
  { id: 'sh_isl_4', tab: 'materials', name: 'Cánh Hoa Vân Sơn (×4)', matId: 'mat_isl_4', reward: { type: 'mat', id: 'mat_isl_4', n: 4 }, currency: 'gold', price: 105, limit: 4, period: 'daily' },
  { id: 'sh_isl_5', tab: 'materials', name: 'Thủy Tinh Giao Mùa (×4)', matId: 'mat_isl_5', reward: { type: 'mat', id: 'mat_isl_5', n: 4 }, currency: 'gold', price: 110, limit: 4, period: 'daily' },
  { id: 'sh_isl_6', tab: 'materials', name: 'Băng Phách Tuyết Thần (×4)', matId: 'mat_isl_6', reward: { type: 'mat', id: 'mat_isl_6', n: 4 }, currency: 'gold', price: 120, limit: 4, period: 'daily' },
  { id: 'sh_isl_7', tab: 'materials', name: 'Long Lân Cổ Mạch (×4)', matId: 'mat_isl_7', reward: { type: 'mat', id: 'mat_isl_7', n: 4 }, currency: 'gold', price: 130, limit: 4, period: 'daily' },
  { id: 'sh_isl_8', tab: 'materials', name: 'Mảnh Lõi Cổ Các (×4)', matId: 'mat_isl_8', reward: { type: 'mat', id: 'mat_isl_8', n: 4 }, currency: 'gold', price: 140, limit: 4, period: 'daily' },
  { id: 'sh_ticket_g', tab: 'materials', name: 'Vé Triệu Hồi Tinh Quang (×1)', reward: { type: 'ticket', n: 1 }, currency: 'gold', price: 150, limit: 5, period: 'daily' },
  { id: 'sh_b_solar', tab: 'boss', name: 'Tàn Hỏa Nhật Thực (×2)', matId: 'mat_boss_solar', reward: { type: 'mat', id: 'mat_boss_solar', n: 2 }, currency: 'bossCoin', price: 25, limit: 5, period: 'daily' },
  { id: 'sh_b_abyss', tab: 'boss', name: 'Mảnh Ác Mộng Hư Không (×2)', matId: 'mat_boss_abyss', reward: { type: 'mat', id: 'mat_boss_abyss', n: 2 }, currency: 'bossCoin', price: 25, limit: 5, period: 'daily' },
  { id: 'sh_b_frost', tab: 'boss', name: 'Vương Miện Hàn Băng (×2)', matId: 'mat_boss_frost', reward: { type: 'mat', id: 'mat_boss_frost', n: 2 }, currency: 'bossCoin', price: 25, limit: 5, period: 'daily' },
  { id: 'sh_b_dragon', tab: 'boss', name: 'Lôi Tinh Long Mạch (×2)', matId: 'mat_boss_dragon', reward: { type: 'mat', id: 'mat_boss_dragon', n: 2 }, currency: 'bossCoin', price: 25, limit: 5, period: 'daily' },
  { id: 'sh_b_reaper', tab: 'boss', name: 'Lưỡi Đao Đoạt Hồn (×2)', matId: 'mat_boss_reaper', reward: { type: 'mat', id: 'mat_boss_reaper', n: 2 }, currency: 'bossCoin', price: 25, limit: 5, period: 'daily' },
  { id: 'sh_b_ticket', tab: 'boss', name: 'Vé Triệu Hồi Cổ Đế (×2)', reward: { type: 'ticket', n: 2 }, currency: 'bossCoin', price: 40, limit: 3, period: 'daily' },
  { id: 'sh_b_relic', tab: 'boss', name: 'Rương Thánh Khí 4★+', reward: { type: 'relic', rar: 3 }, currency: 'bossCoin', price: 55, limit: 2, period: 'daily' },
  { id: 'sh_b_wep1', tab: 'boss', name: 'Thần Binh: Trượng ác mộng', reward: { type: 'weapon', name: 'Trượng ác mộng' }, currency: 'bossCoin', price: 110, limit: 1, period: 'once' },
  { id: 'sh_b_wep2', tab: 'boss', name: 'Thần Binh: Song Đao Tử Thần', reward: { type: 'weapon', name: 'Song Đao Tử Thần' }, currency: 'bossCoin', price: 110, limit: 1, period: 'once' }
];
const SHOP_MAP = Object.fromEntries(SHOP_ITEMS.map(x => [x.id, x]));

// 2 Banner Gacha Tinh Quang v300 - máy chủ tự tính giá, tự roll RNG & tự tính pity
const GACHA_BANNERS = [
  {
    id: 'banner_rateup',
    name: 'Tinh Quang Rate-Up SSR',
    ticketCost: 1,
    goldCost: 150,
    rates: { ssr: 0.02, sr: 0.12, r: 0.86 },
    pity: { srHard: 10, ssrSoft: 60, ssrHard: 80 },
    ssrPool: ['Tuyệt Thế Kiếm Thần', 'Thiên Long Kiếm', 'Kiếm Thánh', 'Kiếm Quỷ', 'Kiếm Tiên'],
    srPool: ['Hắc Kiếm', 'Bạch Kiếm', 'Gươm thần', 'Muramasa', 'Kiếm Ánh Trăng', 'Thánh Quang Cung', 'Cung Huyết Vũ'],
    matPool: ['exp_s', 'exp_m', 'gem_solar', 'gem_lunar', 'gem_abyss', 'gem_storm', 'gem_dragon']
  },
  {
    id: 'banner_standard',
    name: 'Thần Binh Vĩnh Hằng',
    ticketCost: 1,
    goldCost: 150,
    rates: { ssr: 0.02, sr: 0.12, r: 0.86 },
    pity: { srHard: 10, ssrSoft: 60, ssrHard: 80 },
    ssrPool: ['Song Đao Tử Thần', 'Onglibus', 'Trượng ác mộng', 'Pháp Điển Vạn Tượng', 'Kiếm Tiên', 'Thiên Long Kiếm'],
    srPool: ['Toái Thủy Vũ Trượng', 'Hoàng Kim Kiếm Sĩ', 'Thế Giới Thụ', 'Huyết Kiếm', 'Lưỡi hái', 'Thương', 'Kiếm Hoa Anh Đào'],
    matPool: ['exp_m', 'exp_s', 'mat_isl_1', 'mat_isl_2', 'mat_isl_3', 'mat_isl_4', 'mat_isl_5', 'mat_isl_6']
  }
];
const GACHA_BANNER_MAP = Object.fromEntries(GACHA_BANNERS.map(x => [x.id, x]));

// Nâng cấp & Thăng cảnh Chiến Binh (Lv.1-90, 6 bậc)
const ASC_CAPS = [20, 40, 50, 60, 70, 80, 90];
const EXP_BOOKS = { exp_s: 100, exp_m: 400, exp_l: 1200 };
const EXP_BOOK_IDS = new Set(['exp_s', 'exp_m', 'exp_l']);

const RECIPE_GROUPS = [
  { islandId: 'island_1', islandMatId: 'mat_isl_1', bossId: 'boss_solar', bossMatId: 'mat_boss_solar', gemId: 'gem_solar',
    names: ['Kiếm dài', 'Đại kiếm', 'Cuốc chim', 'Rìu chiến', 'Búa tạ', 'Chùy gai', 'Côn', 'Kiếm Pháp Xuất Thần'] },
  { islandId: 'island_2', islandMatId: 'mat_isl_2', bossId: 'boss_solar', bossMatId: 'mat_boss_solar', gemId: 'gem_solar',
    names: ['Trượng', 'Gươm thần', 'Kiếm Thánh', 'Kiếm Hiệp Sĩ', 'Hoàng Kim Kiếm Sĩ', 'Bạch Kiếm', 'Thánh Quang Cung', 'Nhật Thực Cổ Kiếm', 'Kim Luân Cầu', 'Thái Dương Phán Quyết'] },
  { islandId: 'island_2', islandMatId: 'mat_isl_2', bossId: 'boss_frost', bossMatId: 'mat_boss_frost', gemId: 'gem_lunar',
    names: ['Kiếm Ánh Trăng', 'Thế Giới Thụ'] },
  { islandId: 'island_3', islandMatId: 'mat_isl_3', bossId: 'boss_abyss', bossMatId: 'mat_boss_abyss', gemId: 'gem_abyss',
    names: ['Dao găm', 'Liêm đao', 'Roi xích', '3 chĩa', 'Móc câu', 'Lưỡi hái', 'Trượng ác mộng', 'Kiếm Quỷ', 'Hắc Kiếm'] },
  { islandId: 'island_3', islandMatId: 'mat_isl_3', bossId: 'boss_reaper', bossMatId: 'mat_boss_reaper', gemId: 'gem_abyss',
    names: ['Muramasa', 'Huyết Kiếm', 'Cung Huyết Vũ', 'Vô Kiếm Chi Ảnh', 'Xích Huyết Đao'] },
  { islandId: 'island_4', islandMatId: 'mat_isl_4', bossId: 'boss_reaper', bossMatId: 'mat_boss_reaper', gemId: 'gem_storm',
    names: ['Katana', 'Rapier', 'Kiếm Hoa Anh Đào', 'Kiếm Tiên', 'Tuyệt Thế Kiếm Thần', 'Chân Ý Của Kagura'] },
  { islandId: 'island_5', islandMatId: 'mat_isl_5', bossId: 'boss_solar', bossMatId: 'mat_boss_solar', gemId: 'gem_solar',
    names: ['Kiếm lửa', 'Viêm Ngục Kiếm', 'Viêm Đế Thủ Hộ'] },
  { islandId: 'island_5', islandMatId: 'mat_isl_5', bossId: 'boss_dragon', bossMatId: 'mat_boss_dragon', gemId: 'gem_storm',
    names: ['Đao', 'Quạt sắt', 'Kiếm sét', 'Oán Sét Vọng Nguyệt', 'Pháp Điển Vạn Tượng'] },
  { islandId: 'island_5', islandMatId: 'mat_isl_5', bossId: 'boss_frost', bossMatId: 'mat_boss_frost', gemId: 'gem_lunar',
    names: ['Toái Thủy Vũ Trượng', 'Cung Nhược Thủy'] },
  { islandId: 'island_6', islandMatId: 'mat_isl_6', bossId: 'boss_frost', bossMatId: 'mat_boss_frost', gemId: 'gem_lunar',
    names: ['Kiếm băng', 'Băng Phù', 'Hàn Băng Kiếm', 'Thương Thần', 'Tiêu Khí', 'Tinh Thần Lăng Kính'] },
  { islandId: 'island_7', islandMatId: 'mat_isl_7', bossId: 'boss_dragon', bossMatId: 'mat_boss_dragon', gemId: 'gem_dragon',
    names: ['Giáo', 'Thương', 'Kích', 'Cung đao', 'Đinh ba', 'Thiên Long Kiếm', 'Vũ Kiếm Long Thần', 'Thương Long Thánh Địa', 'Huyền Long Trấn Hải'] },
  { islandId: 'island_8', islandMatId: 'mat_isl_8', bossId: 'boss_reaper', bossMatId: 'mat_boss_reaper', gemId: 'gem_storm',
    names: ['Song Đao Tử Thần', 'Onglibus'] },
  { islandId: 'island_8', islandMatId: 'mat_isl_8', bossId: 'boss_abyss', bossMatId: 'mat_boss_abyss', gemId: 'gem_abyss',
    names: ['Hư Không Pháp Trượng', 'Cổ Ma Trọng Phủ', 'Đế Vương Thuật Điển'] }
];
const CHAR_RECIPES = {};
RECIPE_GROUPS.forEach(g => {
  g.names.forEach(n => {
    CHAR_RECIPES[n] = { islandId: g.islandId, islandMatId: g.islandMatId, bossId: g.bossId, bossMatId: g.bossMatId, gemId: g.gemId };
  });
});

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function getCharRecipe(weaponName) {
  if (weaponName && CHAR_RECIPES[weaponName]) return CHAR_RECIPES[weaponName];
  const h = hashStr(weaponName);
  const islIdx = 1 + (h % 8);
  const bosses = ['mat_boss_solar', 'mat_boss_abyss', 'mat_boss_frost', 'mat_boss_dragon', 'mat_boss_reaper'];
  const gems = ['gem_solar', 'gem_lunar', 'gem_abyss', 'gem_storm', 'gem_dragon'];
  return {
    islandId: 'island_' + islIdx,
    islandMatId: 'mat_isl_' + islIdx,
    bossMatId: bosses[(h >>> 3) % bosses.length],
    gemId: gems[(h >>> 6) % gems.length]
  };
}
const getAscCap = asc => ASC_CAPS[Math.max(0, Math.min(ASC_CAPS.length - 1, Number(asc) || 0))] || 90;
const xpToNext = lv => 100 + (Math.max(1, lv) - 1) * 45;
const lvGoldCost = lv => 10 + Math.max(1, lv) * 2;
const ascGoldCost = asc => 60 * ((Number(asc) || 0) + 1);
function getAscRequirements(weaponName, asc) {
  const rec = getCharRecipe(weaponName);
  const a = Math.max(0, Math.min(5, Number(asc) || 0));
  return {
    materials: {
      [rec.islandMatId]: 2 + a * 2,
      [rec.bossMatId]: 1 + a,
      [rec.gemId]: 1 + a
    },
    gold: ascGoldCost(a)
  };
}

// Hệ thống Thánh Khí (máy chủ tự roll, tự tính phí nâng cấp & giá bán)
const HOLY_SLOTS = ['hoa', 'vu', 'cat', 'coc', 'mu'];
const HOLY_SLOT = {
  hoa: { n: 'Thánh Hoa', mains: ['hp', 'hpRegen'] },
  vu: { n: 'Thánh Vũ', mains: ['atkDmg', 'skDmg', 'lifesteal'] },
  cat: { n: 'Thánh Cát', mains: ['hp', 'armor', 'kbRes', 'er'] },
  coc: { n: 'Thánh Chén', mains: ['mana', 'manaRegen', 'skDmg'] },
  mu: { n: 'Thánh Miện', mains: ['atkSpd', 'moveSpd', 'atkDmg'] }
};
const HOLY_STATS = ['skDmg', 'atkDmg', 'lifesteal', 'atkSpd', 'mana', 'manaRegen', 'hp', 'armor', 'moveSpd', 'kbRes', 'hpRegen', 'er'];
const HOLY_STAT = {
  skDmg: { base: 0.028, cap: 0.32 },
  atkDmg: { base: 0.028, cap: 0.32 },
  lifesteal: { base: 0.012, cap: 0.12, lm: 0.06 },
  atkSpd: { base: 0.030, cap: 0.26, lm: 0.10 },
  mana: { base: 0.035, cap: 0.30 },
  manaRegen: { base: 0.0045, cap: 0.030, lm: 0.014 },
  hp: { base: 0.040, cap: 0.40, lm: 0.14 },
  armor: { base: 0.024, cap: 0.24, lm: 0.10 },
  moveSpd: { base: 0.030, cap: 0.25, lm: 0.10 },
  kbRes: { base: 0.050, cap: 0.50, lm: 0.16 },
  hpRegen: { base: 0.0012, cap: 0.010, lm: 0.004 },
  er: { base: 0.040, cap: 0.65, lm: 0.20 }
};
const HOLY_LINE_MAX = 4, HOLY_PCT_MAX = 0.12, HOLY_MAXLV = 10;
const holyLineMax = k => (HOLY_STAT[k] && HOLY_STAT[k].lm) || HOLY_PCT_MAX;
const HOLY_RAR = [
  { n: 'Thường', m: 1, v: 1 },
  { n: 'Hiếm', m: 1.8, v: 3 },
  { n: 'Sử thi', m: 2.8, v: 10 },
  { n: 'Thánh', m: 4, v: 20 }
];
const HOLY_SET_KEYS = ['bq', 'hn', 'lm', 'sk', 'nt', 'tv', 'mn', 'gp', 'hm', 'hh', 'sc', 'ms', 'ex'];
const HF_TIERS = [
  { n: 'Tập sự', drops: 3, gold: 30, w: [56, 25, 13, 6], sets: ['bq', 'sk'] },
  { n: 'Chinh chiến', drops: 3, gold: 45, w: [44, 28, 18, 10], sets: ['hn', 'nt'] },
  { n: 'Thánh địa', drops: 4, gold: 60, w: [32, 30, 23, 15], sets: ['lm', 'tv'] },
  { n: 'Tinh Hải', drops: 4, gold: 80, w: [22, 30, 28, 20], sets: ['mn', 'gp'] },
  { n: 'Huyết Đàn', drops: 4, gold: 105, w: [15, 27, 33, 25], sets: ['hm', 'hh'] },
  { n: 'Thần Điện', drops: 5, gold: 130, w: [9, 24, 36, 31], sets: ['sc', 'gp'] },
  { n: 'Tuyệt Duyên', drops: 5, gold: 165, w: [5, 19, 38, 38], sets: ['ms', 'ex'] }
];
const holyLvCost = pc => Math.min((pc.lv || 0) + 1, 9);
function holyUpgTotal(pc) { let t = 0; for (let i = 0; i < (pc.lv || 0); i++) t += Math.min(i + 1, 9); return t; }
function holySellPrice(pc) {
  const rar = HOLY_RAR[pc.rar] || HOLY_RAR[0];
  return Math.max(1, Math.floor(((rar.v || 0) + holyUpgTotal(pc)) / 3));
}
function createRelicServer(eco, rar, tierIdx, focusSet) {
  const H = eco.holy;
  let r = rar;
  const T = typeof tierIdx === 'number' ? HF_TIERS[tierIdx] : null;
  if (r == null && T) {
    const rnd = Math.random() * 100;
    let acc = 0; r = 0;
    for (let k = 0; k < 4; k++) { acc += T.w[k]; if (rnd < acc) { r = k; break; } }
  }
  r = Math.max(0, Math.min(HOLY_RAR.length - 1, Number(r) || 0));
  const slot = HOLY_SLOTS[Math.floor(Math.random() * HOLY_SLOTS.length)];
  const mains = HOLY_SLOT[slot].mains;
  const main = mains[Math.floor(Math.random() * mains.length)];
  const m = HOLY_RAR[r].m;
  const st = {};
  st[main] = +Math.min(holyLineMax(main), HOLY_STAT[main].base * m * (0.85 + Math.random() * 0.3)).toFixed(3);
  const subs = Math.min(r, HOLY_LINE_MAX - 1);
  const pool = HOLY_STATS.filter(k => k !== main);
  for (let s = 0; s < subs; s++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    st[k] = +Math.min(holyLineMax(k), HOLY_STAT[k].base * m * 0.5 * (0.85 + Math.random() * 0.3)).toFixed(3);
  }
  let set;
  if (focusSet && HOLY_SET_KEYS.includes(focusSet) && Math.random() < 0.65) set = focusSet;
  else if (T && T.sets && T.sets.length) set = T.sets[Math.floor(Math.random() * T.sets.length)];
  else set = HOLY_SET_KEYS[Math.floor(Math.random() * HOLY_SET_KEYS.length)];
  const pc = { id: H.nid++, slot, rar: r, set, main, lv: 0, st };
  return pc;
}
function holySubUpgradeServer(pc) {
  const full = Object.keys(pc.st || {}).length >= HOLY_LINE_MAX;
  const cand = full ? Object.keys(pc.st).filter(k => k !== pc.main) : HOLY_STATS.filter(k => k !== pc.main);
  if (!cand.length) return;
  const k = cand[Math.floor(Math.random() * cand.length)];
  const add = HOLY_STAT[k].base * (HOLY_RAR[pc.rar] || HOLY_RAR[0]).m * 0.5;
  pc.st[k] = +Math.min(holyLineMax(k), (pc.st[k] || 0) + add).toFixed(3);
}

// Thăng cảnh Nhân Vật Chính (MC Kiếm dài - Bậc II -> VIII)
const MC_TIERS = {
  2: { costGold: 60, costBadge: 15, matKey: 'iron', matNeed: 1, reqEp: ['ep1'] },
  3: { costGold: 100, costBadge: 25, matKey: 'iron', matNeed: 1, reqEp: ['ep2'] },
  4: { costGold: 140, costBadge: 35, matKey: 'iron', matNeed: 1, reqEp: ['ep3'] },
  5: { costGold: 180, costBadge: 45, matKey: 'moon', matNeed: 1, reqEp: ['ep4'] },
  6: { costGold: 230, costBadge: 60, matKey: 'moon', matNeed: 1, reqEp: ['ep5', 'ep6'] },
  7: { costGold: 290, costBadge: 80, matKey: 'moon', matNeed: 1, reqEp: ['ep7'] },
  8: { costGold: 380, costBadge: 110, matKey: 'moon', matNeed: 2, reqEp: ['ep8'] }
};

// Cửa hàng sự kiện (Huy Hiệu)
const EV_SHOP = [
  { id: 'sh_hkks', nm: 'Hoàng Kim Kiếm Sĩ', cost: 180, max: 1, wep: 'Hoàng Kim Kiếm Sĩ', rw: [{ type: 'weapon', name: 'Hoàng Kim Kiếm Sĩ' }] },
  { id: 'sh_sdtt', nm: 'Song Đao Tử Thần', cost: 220, max: 1, wep: 'Song Đao Tử Thần', rw: [{ type: 'weapon', name: 'Song Đao Tử Thần' }] },
  { id: 'sh_hack', nm: 'Hắc Kiếm', cost: 140, max: 1, wep: 'Hắc Kiếm', rw: [{ type: 'weapon', name: 'Hắc Kiếm' }] },
  { id: 'sh_bachk', nm: 'Bạch Kiếm', cost: 140, max: 1, wep: 'Bạch Kiếm', rw: [{ type: 'weapon', name: 'Bạch Kiếm' }] },
  { id: 'sh_rel3', nm: 'Rương Thánh Khí [Thánh]', cost: 90, max: 3, rw: [{ type: 'relic', rar: 3 }] },
  { id: 'sh_rel2', nm: 'Rương Thánh Khí [Sử Thi]', cost: 45, max: 5, rw: [{ type: 'relic', rar: 2 }] },
  { id: 'sh_box1', nm: 'Cục Random Sự Kiện ×1', cost: 25, max: 10, rw: [{ type: 'evBox', n: 1 }] },
  { id: 'sh_gold', nm: 'Túi 100 Vàng', cost: 35, max: 10, rw: [{ type: 'gold', n: 100 }] },
  { id: 'sh_mc_iron', nm: 'Đá Mài Hắc Thiết (MC)', cost: 20, max: 8, rw: [{ type: 'mcmat', mat: 'iron', n: 1 }, { type: 'gold', n: 35 }] },
  { id: 'sh_mc_moon', nm: 'Mảnh Dư Quang Nguyệt Thạch', cost: 45, max: 10, rw: [{ type: 'mcmat', mat: 'moon', n: 1 }, { type: 'gold', n: 60 }] },
  { id: 'sh_ticket', nm: 'Vé Triệu Hồi Tinh Quang ×2', cost: 40, max: 10, rw: [{ type: 'ticket', n: 2 }] }
];
const EV_SHOP_MAP = Object.fromEntries(EV_SHOP.map(x => [x.id, x]));

// Sự kiện v300 (Điểm danh 7 ngày, Cuối tuần, Mùa đông, Thử thách)
const EV_CHECKIN_7D = [
  { day: 1, rewards: [{ type: 'gold', n: 120 }, { type: 'exp', id: 'exp_s', n: 4 }] },
  { day: 2, rewards: [{ type: 'mat', id: 'gem_solar', n: 2 }, { type: 'ticket', n: 1 }] },
  { day: 3, rewards: [{ type: 'gold', n: 180 }, { type: 'exp', id: 'exp_m', n: 3 }] },
  { day: 4, rewards: [{ type: 'mat', id: 'gem_lunar', n: 2 }, { type: 'bossCoin', n: 20 }] },
  { day: 5, rewards: [{ type: 'ticket', n: 2 }, { type: 'exp', id: 'exp_l', n: 1 }] },
  { day: 6, rewards: [{ type: 'mat', id: 'gem_dragon', n: 3 }, { type: 'gold', n: 300 }] },
  { day: 7, rewards: [{ type: 'ticket', n: 3 }, { type: 'exp', id: 'exp_l', n: 2 }, { type: 'relic', rar: 3 }] }
];
const EV_WEEKEND_REWARDS = [{ type: 'exp', id: 'exp_m', n: 3 }, { type: 'mat', id: 'gem_storm', n: 2 }, { type: 'gold', n: 150 }];
const EV_WINTER_REWARDS = [{ type: 'gold', n: 150 }, { type: 'ticket', n: 2 }];

const EV_STAGES_V300 = {
  bh_1: { target: 1, metric: 'bossRuns', rewards: [{ type: 'bossCoin', n: 25 }, { type: 'gold', n: 100 }] },
  bh_2: { target: 1, metric: 'bossWins', rewards: [{ type: 'ticket', n: 1 }, { type: 'exp', id: 'exp_m', n: 2 }] },
  bh_3: { target: 3, metric: 'bossWins', rewards: [{ type: 'ticket', n: 2 }, { type: 'bossCoin', n: 50 }] },
  ir_1: { target: 5, metric: 'islandClears', rewards: [{ type: 'gold', n: 150 }, { type: 'exp', id: 'exp_m', n: 2 }] },
  ir_2: { target: 15, metric: 'islandClears', rewards: [{ type: 'ticket', n: 2 }, { type: 'mat', id: 'gem_abyss', n: 2 }] },
  ir_3: { target: 30, metric: 'islandClears', rewards: [{ type: 'exp', id: 'exp_l', n: 2 }, { type: 'gold', n: 350 }] },
  ir_4: { target: 56, metric: 'islandClears', rewards: [{ type: 'ticket', n: 5 }, { type: 'relic', rar: 3 }] },
  hf_1: { target: 4, metric: 'holyPieces', rewards: [{ type: 'gold', n: 150 }] },
  hf_2: { target: 10, metric: 'holyPieces', rewards: [{ type: 'exp', id: 'exp_l', n: 2 }, { type: 'gold', n: 220 }] },
  hf_3: { target: 18, metric: 'holyPieces', rewards: [{ type: 'relic', rar: 3 }, { type: 'gold', n: 350 }] },
  mc_1: { target: 4, metric: 'mcQuestsCleared', rewards: [{ type: 'gold', n: 150 }, { type: 'exp', id: 'exp_m', n: 2 }] },
  mc_2: { target: 12, metric: 'mcQuestsCleared', rewards: [{ type: 'ticket', n: 2 }, { type: 'gold', n: 250 }] },
  mc_3: { target: 24, metric: 'mcQuestsCleared', rewards: [{ type: 'mat', id: 'gem_solar', n: 3 }, { type: 'ticket', n: 3 }] }
};

// 36 Mốc Hành Trình Chiến Thần
const JOURNEY_MILESTONES = [
  { id: 'jm_st_1', target: 32, progKey: 'unlockedCount', rewards: [{ type: 'gold', n: 100 }, { type: 'exp', id: 'exp_s', n: 4 }] },
  { id: 'jm_st_2', target: 3, progKey: 'played', rewards: [{ type: 'gold', n: 120 }, { type: 'ticket', n: 1 }] },
  { id: 'jm_st_3', target: 5, progKey: 'wins', rewards: [{ type: 'exp', id: 'exp_m', n: 2 }, { type: 'gold', n: 150 }] },
  { id: 'jm_st_4', target: 25, progKey: 'kills', rewards: [{ type: 'gold', n: 180 }, { type: 'mat', id: 'gem_solar', n: 2 }] },
  { id: 'jm_st_5', target: 50, progKey: 'casts', rewards: [{ type: 'exp', id: 'exp_m', n: 3 }, { type: 'ticket', n: 1 }] },
  { id: 'jm_st_6', target: 25, progKey: 'wins', rewards: [{ type: 'gold', n: 320 }, { type: 'ticket', n: 2 }] },
  { id: 'jm_is_1', target: 1, progKey: 'islandClears', rewards: [{ type: 'mat', id: 'mat_isl_1', n: 3 }, { type: 'gold', n: 100 }] },
  { id: 'jm_is_2', target: 7, progKey: 'islandClears', rewards: [{ type: 'ticket', n: 1 }, { type: 'exp', id: 'exp_m', n: 2 }] },
  { id: 'jm_is_3', target: 14, progKey: 'islandClears', rewards: [{ type: 'mat', id: 'gem_lunar', n: 3 }, { type: 'gold', n: 220 }] },
  { id: 'jm_is_4', target: 28, progKey: 'islandClears', rewards: [{ type: 'ticket', n: 2 }, { type: 'exp', id: 'exp_l', n: 2 }] },
  { id: 'jm_is_5', target: 42, progKey: 'islandClears', rewards: [{ type: 'mat', id: 'mat_isl_8', n: 4 }, { type: 'starlight', n: 5 }] },
  { id: 'jm_is_6', target: 56, progKey: 'islandClears', rewards: [{ type: 'ticket', n: 5 }, { type: 'gold', n: 600 }, { type: 'relic', rar: 3 }] },
  { id: 'jm_up_1', target: 10, progKey: 'maxCharLv', rewards: [{ type: 'exp', id: 'exp_s', n: 5 }, { type: 'gold', n: 100 }] },
  { id: 'jm_up_2', target: 1, progKey: 'maxAsc', rewards: [{ type: 'mat', id: 'gem_solar', n: 2 }, { type: 'gold', n: 150 }] },
  { id: 'jm_up_3', target: 40, progKey: 'maxCharLv', rewards: [{ type: 'exp', id: 'exp_m', n: 4 }, { type: 'ticket', n: 1 }] },
  { id: 'jm_up_4', target: 3, progKey: 'maxAsc', rewards: [{ type: 'mat', id: 'gem_dragon', n: 3 }, { type: 'gold', n: 280 }] },
  { id: 'jm_up_5', target: 4, progKey: 'charsLv20', rewards: [{ type: 'exp', id: 'exp_l', n: 2 }, { type: 'ticket', n: 2 }] },
  { id: 'jm_up_6', target: 80, progKey: 'maxCharLv', rewards: [{ type: 'ticket', n: 4 }, { type: 'starlight', n: 8 }, { type: 'gold', n: 500 }] },
  { id: 'jm_bs_1', target: 1, progKey: 'bossRuns', rewards: [{ type: 'bossCoin', n: 20 }, { type: 'gold', n: 100 }] },
  { id: 'jm_bs_2', target: 1, progKey: 'bossWins', rewards: [{ type: 'bossCoin', n: 35 }, { type: 'mat', id: 'mat_boss_solar', n: 2 }] },
  { id: 'jm_bs_3', target: 5000, progKey: 'bossBestScore', rewards: [{ type: 'bossCoin', n: 45 }, { type: 'ticket', n: 1 }] },
  { id: 'jm_bs_4', target: 3, progKey: 'bossWins', rewards: [{ type: 'bossCoin', n: 60 }, { type: 'exp', id: 'exp_l', n: 2 }] },
  { id: 'jm_bs_5', target: 100, progKey: 'bossCoinsCur', rewards: [{ type: 'ticket', n: 2 }, { type: 'gold', n: 300 }] },
  { id: 'jm_bs_6', target: 5, progKey: 'uniqueBossWins', rewards: [{ type: 'ticket', n: 4 }, { type: 'bossCoin', n: 120 }, { type: 'relic', rar: 3 }] },
  { id: 'jm_gc_1', target: 1, progKey: 'gachaPulls', rewards: [{ type: 'gold', n: 100 }, { type: 'exp', id: 'exp_s', n: 3 }] },
  { id: 'jm_gc_2', target: 10, progKey: 'gachaPulls', rewards: [{ type: 'ticket', n: 2 }, { type: 'starlight', n: 2 }] },
  { id: 'jm_gc_3', target: 45, progKey: 'unlockedCount', rewards: [{ type: 'gold', n: 250 }, { type: 'exp', id: 'exp_m', n: 3 }] },
  { id: 'jm_gc_4', target: 30, progKey: 'gachaPulls', rewards: [{ type: 'ticket', n: 3 }, { type: 'starlight', n: 4 }] },
  { id: 'jm_gc_5', target: 55, progKey: 'unlockedCount', rewards: [{ type: 'ticket', n: 4 }, { type: 'gold', n: 400 }] },
  { id: 'jm_gc_6', target: 65, progKey: 'unlockedCount', rewards: [{ type: 'ticket', n: 6 }, { type: 'starlight', n: 12 }, { type: 'gold', n: 800 }] },
  { id: 'jm_hl_1', target: 3, progKey: 'holyPieces', rewards: [{ type: 'gold', n: 120 }, { type: 'exp', id: 'exp_s', n: 3 }] },
  { id: 'jm_hl_2', target: 4, progKey: 'holyEquippedSlots', rewards: [{ type: 'gold', n: 180 }, { type: 'mat', id: 'gem_abyss', n: 2 }] },
  { id: 'jm_hl_3', target: 5, progKey: 'holyRuns', rewards: [{ type: 'ticket', n: 1 }, { type: 'gold', n: 220 }] },
  { id: 'jm_hl_4', target: 12, progKey: 'holyPieces', rewards: [{ type: 'relic', rar: 3 }, { type: 'gold', n: 300 }] },
  { id: 'jm_hl_5', target: 10, progKey: 'holyWins', rewards: [{ type: 'ticket', n: 2 }, { type: 'exp', id: 'exp_l', n: 2 }] },
  { id: 'jm_hl_6', target: 12, progKey: 'holyEquippedSlots', rewards: [{ type: 'relic', rar: 3 }, { type: 'ticket', n: 3 }, { type: 'gold', n: 500 }] }
];
const JOURNEY_MAP = Object.fromEntries(JOURNEY_MILESTONES.map(x => [x.id, x]));

// Nhiệm vụ v300 (thưởng Vàng, Bí Kíp, Vé, Xu Trùm — máy chủ kiểm tra tiến độ & phát thưởng)
const QST_V300 = [
  { id: 'd_play', daily: 1, need: 3, rw: [{ type: 'gold', n: 60 }, { type: 'exp', id: 'exp_s', n: 2 }], p: q => q.d.played || 0 },
  { id: 'd_win', daily: 1, need: 2, rw: [{ type: 'gold', n: 80 }, { type: 'exp', id: 'exp_s', n: 3 }], p: q => q.d.wins || 0 },
  { id: 'd_cast', daily: 1, need: 12, rw: [{ type: 'gold', n: 50 }, { type: 'exp', id: 'exp_m', n: 1 }], p: q => q.d.casts || 0 },
  { id: 'd_kill', daily: 1, need: 8, rw: [{ type: 'gold', n: 60 }, { type: 'exp', id: 'exp_s', n: 2 }], p: q => q.d.kills || 0 },
  { id: 'd_boss', daily: 1, need: 1, rw: [{ type: 'bossCoin', n: 15 }, { type: 'gold', n: 60 }], p: q => q.d.boss || 0 },
  { id: 'd_island', daily: 1, need: 2, rw: [{ type: 'gold', n: 90 }, { type: 'exp', id: 'exp_m', n: 1 }], p: q => q.d.island || 0 },
  { id: 'd_holy', daily: 1, need: 1, rw: [{ type: 'gold', n: 70 }, { type: 'exp', id: 'exp_s', n: 2 }], p: q => q.d.holy || 0 },
  { id: 'd_gacha', daily: 1, need: 1, rw: [{ type: 'ticket', n: 1 }, { type: 'gold', n: 50 }], p: q => q.d.gacha || 0 },
  { id: 'd_mc', daily: 1, need: 1, rw: [{ type: 'gold', n: 100 }, { type: 'exp', id: 'exp_m', n: 1 }], p: q => q.d.mc || 0 },
  { id: 's_read', need: 3, rw: [{ type: 'gold', n: 80 }, { type: 'exp', id: 'exp_m', n: 1 }], p: q => (q.all.reads || []).length },
  { id: 'w_win5', need: 5, rw: [{ type: 'gold', n: 120 }, { type: 'ticket', n: 1 }], p: q => q.all.wins || 0 },
  { id: 'w_hk', need: 1, rw: [{ type: 'gold', n: 100 }, { type: 'exp', id: 'exp_m', n: 2 }], p: q => q.all.hwin || 0 },
  { id: 'w_5w', need: 5, rw: [{ type: 'gold', n: 150 }, { type: 'ticket', n: 1 }], p: q => (q.all.weps || []).length },
  { id: 'a_play20', need: 20, rw: [{ type: 'gold', n: 140 }, { type: 'exp', id: 'exp_m', n: 2 }], p: q => q.all.played || 0 },
  { id: 'a_kill50', need: 50, rw: [{ type: 'gold', n: 160 }, { type: 'ticket', n: 1 }], p: q => q.all.kills || 0 },
  { id: 'a_cast100', need: 100, rw: [{ type: 'gold', n: 180 }, { type: 'exp', id: 'exp_m', n: 2 }], p: q => q.all.casts || 0 },
  { id: 'a_read6', need: 6, rw: [{ type: 'gold', n: 120 }, { type: 'ticket', n: 1 }], p: q => (q.all.reads || []).length },
  { id: 'h_win3', need: 3, rw: [{ type: 'gold', n: 150 }, { type: 'exp', id: 'exp_m', n: 2 }], p: q => q.all.hwin || 0 },
  { id: 'w_win50', need: 50, rw: [{ type: 'gold', n: 350 }, { type: 'ticket', n: 3 }], p: q => q.all.wins || 0 },
  { id: 'w_kill200', need: 200, rw: [{ type: 'gold', n: 280 }, { type: 'ticket', n: 2 }], p: q => q.all.kills || 0 },
  { id: 'w_cast300', need: 300, rw: [{ type: 'gold', n: 280 }, { type: 'exp', id: 'exp_m', n: 4 }], p: q => q.all.casts || 0 },
  { id: 'w_read10', need: 10, rw: [{ type: 'gold', n: 200 }, { type: 'ticket', n: 2 }], p: q => (q.all.reads || []).length },
  { id: 'w_win100', need: 100, rw: [{ type: 'gold', n: 500 }, { type: 'ticket', n: 5 }], p: q => q.all.wins || 0 },
  { id: 'w_kill500', need: 500, rw: [{ type: 'gold', n: 450 }, { type: 'ticket', n: 4 }], p: q => q.all.kills || 0 },
  { id: 'w_hk5', need: 5, rw: [{ type: 'gold', n: 240 }, { type: 'ticket', n: 2 }], p: q => q.all.hwin || 0 }
];
const QST_V300_MAP = Object.fromEntries(QST_V300.map(x => [x.id, x]));

// Mã code: MÃ (viết HOA) -> phần thưởng do máy chủ phát
const CODES = {
  WEAPONBALLARENA: { gold: 200 },
  CODEHACKGAME: { gold: 10000 },
  MEMBER: { weapon: true, price: 200 },
  UPDATENEW: { gold: 500 },
  ARENAWEAPON: { boxes: 20 },
  MAYMAN: { gold: 400, boxes: 10 },
  NUMBERMEMBER: { pts: 500, gold: 100 }
};

// Nhiệm vụ cũ (giữ tương thích)
const QUESTS = [
  { id: 'd_play', daily: 1, need: 3, pts: 30, p: q => q.d.played },
  { id: 'd_kill', daily: 1, need: 10, pts: 30, p: q => q.d.kills },
  { id: 'd_cast', daily: 1, need: 15, pts: 25, p: q => q.d.casts },
  { id: 'd_win', daily: 1, need: 1, pts: 30, p: q => q.d.wins },
  { id: 'd_win10', daily: 1, need: 10, pts: 100, p: q => q.d.win400 },
  { id: 'd_read', daily: 1, need: 1, pts: 20, p: q => q.d.reads.length },
  { id: 'h_win3', need: 3, pts: 60, p: q => q.all.hwin },
  { id: 'd_weps2', daily: 1, need: 2, pts: 40, p: q => q.d.weps.length },
  { id: 's_read', need: 3, pts: 40, p: q => q.all.reads.length },
  { id: 'w_win5', need: 5, pts: 60, p: q => q.all.wins },
  { id: 'w_hk', need: 1, pts: 50, p: q => q.all.hwin },
  { id: 'w_5w', need: 5, pts: 80, p: q => q.all.weps.length },
  { id: 'a_play20', need: 20, pts: 70, p: q => q.all.played },
  { id: 'a_kill50', need: 50, pts: 80, p: q => q.all.kills },
  { id: 'a_cast100', need: 100, pts: 90, p: q => q.all.casts },
  { id: 'a_read6', need: 6, pts: 60, p: q => q.all.reads.length },
  { id: 'd_sqfight', daily: 1, need: 3, pts: 30, p: q => q.d.sqfight },
  { id: 'd_sqwin', daily: 1, need: 1, pts: 50, p: q => q.d.sqwin },
  { id: 'w_sq10', need: 10, pts: 80, p: q => q.all.sqfight },
  { id: 'w_sqwin20', need: 20, pts: 150, p: q => q.all.sqwin },
  { id: 'd_play5', daily: 1, need: 5, pts: 40, p: q => q.d.played },
  { id: 'd_win3', daily: 1, need: 3, pts: 50, p: q => q.d.wins },
  { id: 'd_kill25', daily: 1, need: 25, pts: 50, p: q => q.d.kills },
  { id: 'd_cast30', daily: 1, need: 30, pts: 40, p: q => q.d.casts },
  { id: 'w_win50', need: 50, pts: 200, p: q => q.all.wins },
  { id: 'w_kill200', need: 200, pts: 150, p: q => q.all.kills },
  { id: 'w_cast300', need: 300, pts: 150, p: q => q.all.casts },
  { id: 'w_read10', need: 10, pts: 100, p: q => q.all.reads.length },
  { id: 'w_win100', need: 100, pts: 300, p: q => q.all.wins },
  { id: 'w_kill500', need: 500, pts: 300, p: q => q.all.kills },
  { id: 'w_hk5', need: 5, pts: 120, p: q => q.all.hwin },
  { id: 'w_sq50', need: 50, pts: 200, p: q => q.all.sqfight },
  { id: 'w_pow500', need: 500, pts: 120, p: (q, u) => u.power || 0 }
];

// =========================================================================
// 2. LƯU TRỮ DỮ LIỆU (SUPABASE HOẶC data.json)
// =========================================================================
const SB_URL = process.env.SUPABASE_URL || '';
const SB_KEY = process.env.SUPABASE_KEY || '';
const USE_SB = !!(SB_URL && SB_KEY);
const sbHeaders = { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' };

let db = { users: {}, sessions: {} };

function migrateRules() {
  const hk = db.users['heoheo'];
  if (hk) {
    if (!hk.earnedSet2987) { hk.earned = 2987; hk.earnedSet2987 = true; }
    if (!hk.heoheo100kGranted) {
      hk.gold = (hk.gold || 0) + 100000;
      hk.heoheo100kGranted = true;
    }
  }
  save();
}

// ===== Thưởng top tuần =====
const WEEKLY_REWARD = [200, 150, 100];
const WEEKLY_BOARDS = [['power', 'bảng sức mạnh'], ['earned', 'bảng điểm kiếm được']];
const WEEK_MS = 7 * 86400000;
function weeklyPayout() {
  for (const [key, label] of WEEKLY_BOARDS) {
    const ranked = Object.entries(db.users)
      .filter(([k, u]) => (u[key] || 0) > 0)
      .sort((x, y) => (y[1][key] || 0) - (x[1][key] || 0))
      .slice(0, WEEKLY_REWARD.length);
    ranked.forEach(([k, u], i) => {
      const g = WEEKLY_REWARD[i];
      u.gold = (u.gold || 0) + g;
      u.topNotices = (u.topNotices || []).concat([{ text: '🏆 Nhận thưởng top server (' + label + ') hạng ' + (i + 1) + ': +' + g + ' vàng', gold: g }]);
    });
  }
}
function weeklyCheck() {
  if (!db.weekly) db.weekly = { next: Date.UTC(2026, 10, 5, 0, 0, 0) - 7 * 3600e3, n: 0 };
  let changed = false;
  while (Date.now() >= db.weekly.next) {
    weeklyPayout();
    db.weekly.next += WEEK_MS;
    db.weekly.n++;
    changed = true;
  }
  if (changed) save();
}
function payNowOnce() {
  if (db.weeklyPaidNow) return;
  weeklyPayout();
  db.weeklyPaidNow = true;
  save();
}

async function loadDb() {
  if (USE_SB) {
    const r = await fetch(SB_URL + '/rest/v1/app_state?id=eq.1&select=data', { headers: sbHeaders });
    if (!r.ok) throw new Error('Không đọc được Supabase: HTTP ' + r.status);
    const rows = await r.json();
    if (rows.length && rows[0].data) db = rows[0].data;
    console.log('Đã tải dữ liệu từ Supabase');
    return;
  }
  try { db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) {}
}

let saveChain = Promise.resolve();
function save() {
  if (USE_SB) {
    const body = JSON.stringify([{ id: 1, data: db }]);
    saveChain = saveChain
      .then(() => fetch(SB_URL + '/rest/v1/app_state?on_conflict=id', {
        method: 'POST',
        headers: { ...sbHeaders, Prefer: 'resolution=merge-duplicates' },
        body
      }))
      .then(r => { if (!r.ok) console.error('Lỗi lưu Supabase: HTTP ' + r.status); })
      .catch(e => console.error('Lỗi lưu Supabase: ' + e.message));
    return;
  }
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DATA_FILE);
}

function hashPass(pass, salt) {
  return crypto.scryptSync(pass, salt, 64).toString('hex');
}

// =========================================================================
// 3. THỜI GIAN VIỆT NAM (UTC+7) & TRẠNG THÁI KINH TẾ NGƯỜI CHƠI
// =========================================================================
const VN_OFFSET = 7 * 3600 * 1000;
function vnDayAt(ms) { return new Date(ms + VN_OFFSET).toISOString().slice(0, 10); }
function vnDay() { return vnDayAt(Date.now()); }
function vnDateInfo() {
  const d = new Date(Date.now() + VN_OFFSET);
  const dayKey = d.toISOString().slice(0, 10);
  const dow = d.getUTCDay(); // 0 CN, 5 T6, 6 T7
  const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  const weekKey = tmp.getUTCFullYear() + '-W' + String(weekNo).padStart(2, '0');
  return { dayKey, weekKey, isWeekend: dow === 5 || dow === 6 || dow === 0 };
}

function freshD() {
  return { sqfight: 0, sqwin: 0, played: 0, kills: 0, casts: 0, wins: 0, win400: 0, hwin: 0, boss: 0, island: 0, holy: 0, gacha: 0, mc: 0, weps: [], reads: [] };
}
function freshAll() {
  return { sqfight: 0, sqwin: 0, played: 0, kills: 0, casts: 0, wins: 0, win400: 0, hwin: 0, boss: 0, island: 0, holy: 0, gacha: 0, mc: 0, reads: [], weps: [] };
}
function ensureQ(u) {
  if (!u.q) u.q = { day: '', d: freshD(), all: freshAll(), dc: {}, claimed: {}, lastPlay: 0 };
  const k = vnDay();
  if (u.q.day !== k) { u.q.day = k; u.q.d = freshD(); u.q.dc = {}; }
  u.q.d = Object.assign(freshD(), u.q.d);
  u.q.all = Object.assign(freshAll(), u.q.all);
  return u.q;
}

function ensureEco(u) {
  u.gold = Math.max(0, Math.floor(Number(u.gold) || 0));
  u.unlocked = Array.isArray(u.unlocked) ? u.unlocked : [];
  if (!u.eco || typeof u.eco !== 'object') u.eco = {};
  const E = u.eco;
  if (typeof E.gachaTickets !== 'number') E.gachaTickets = 3;
  if (typeof E.bossCoins !== 'number') E.bossCoins = 0;
  if (typeof E.starlight !== 'number') E.starlight = 0;
  if (typeof E.badges !== 'number') E.badges = 0;
  if (typeof E.evBoxes !== 'number') E.evBoxes = 0;
  if (!E.materials || typeof E.materials !== 'object') E.materials = {};
  if (!E.xpBooks || typeof E.xpBooks !== 'object') E.xpBooks = { exp_s: 6, exp_m: 2, exp_l: 0 };
  E.xpBooks = Object.assign({ exp_s: 0, exp_m: 0, exp_l: 0 }, E.xpBooks);
  if (!E.ascension || typeof E.ascension !== 'object') E.ascension = {};
  if (!E.gachaPity || typeof E.gachaPity !== 'object') E.gachaPity = { ssr: 0, sr: 0 };
  if (!E.shopBought || typeof E.shopBought !== 'object') E.shopBought = {};
  if (!E.evShopBought || typeof E.evShopBought !== 'object') E.evShopBought = {};
  if (!E.journeyClaimed || typeof E.journeyClaimed !== 'object') E.journeyClaimed = {};
  if (!E.islandClears || typeof E.islandClears !== 'object') E.islandClears = {};
  if (!E.islandFarmRuns || typeof E.islandFarmRuns !== 'object') E.islandFarmRuns = {};
  if (!E.bossBoard || typeof E.bossBoard !== 'object') E.bossBoard = {};
  if (!E.bossDailyRuns || typeof E.bossDailyRuns !== 'object') E.bossDailyRuns = {};
  if (!E.events || typeof E.events !== 'object') E.events = {};
  E.events.checkin = E.events.checkin || { count: 0, lastDay: '' };
  E.events.weekendClaimed = E.events.weekendClaimed || {};
  E.events.winterClaimed = E.events.winterClaimed || {};
  E.events.stageClaimed = E.events.stageClaimed || {};
  E.events.gachaPulls = Number(E.events.gachaPulls) || 0;
  if (!E.holy || typeof E.holy !== 'object') {
    E.holy = { v: 4, pieces: [], eq: {}, stats: { runs: 0, wins: 0, drops: 0 }, tierWins: {}, sweepDaily: { day: '', count: 0 }, focusSet: '', autoSalvage: false, nid: 1 };
  }
  E.holy.pieces = Array.isArray(E.holy.pieces) ? E.holy.pieces : [];
  E.holy.eq = E.holy.eq || {};
  E.holy.stats = E.holy.stats || { runs: 0, wins: 0, drops: 0 };
  E.holy.tierWins = E.holy.tierWins || {};
  E.holy.sweepDaily = E.holy.sweepDaily || { day: '', count: 0 };
  E.holy.nid = Number(E.holy.nid) || (E.holy.pieces.reduce((mx, p) => Math.max(mx, Number(p && p.id) || 0), 0) + 1);
  if (!E.mc || typeof E.mc !== 'object') {
    E.mc = { tier: 1, mats: { iron: 0, moon: 0 }, episodes: {}, actQuests: {}, watched: {}, talked: {} };
  }
  E.mc.tier = Math.max(1, Math.min(8, Number(E.mc.tier) || 1));
  E.mc.mats = Object.assign({ iron: 0, moon: 0 }, E.mc.mats || {});
  E.mc.episodes = E.mc.episodes || {};
  E.mc.actQuests = E.mc.actQuests || {};
  E.mc.watched = E.mc.watched || {};
  E.mc.talked = E.mc.talked || {};
  if (!E.lastPve || typeof E.lastPve !== 'object') E.lastPve = {};
  return E;
}

function getMatCount(E, id) {
  if (EXP_BOOK_IDS.has(id)) return Math.max(0, Number(E.xpBooks[id]) || 0);
  return Math.max(0, Number(E.materials[id]) || 0);
}
function addMat(E, id, delta) {
  const d = Math.trunc(Number(delta) || 0);
  if (EXP_BOOK_IDS.has(id)) {
    E.xpBooks[id] = Math.max(0, (Number(E.xpBooks[id]) || 0) + d);
  } else {
    E.materials[id] = Math.max(0, (Number(E.materials[id]) || 0) + d);
  }
}
function consumeMats(E, map) {
  const entries = Object.entries(map || {}).filter(([, q]) => (Number(q) || 0) > 0);
  for (const [id, q] of entries) {
    if (getMatCount(E, id) < Number(q)) return false;
  }
  for (const [id, q] of entries) addMat(E, id, -Math.trunc(Number(q)));
  return true;
}

function grantEcoRewards(u, list) {
  const E = ensureEco(u);
  const logs = [];
  for (const it of (list || [])) {
    if (!it) continue;
    const t = it.type || it.k || it.kind;
    const qty = Math.max(1, Math.trunc(Number(it.n ?? it.qty ?? it.count ?? 1)));
    if (t === 'gold' || t === 'pts') {
      u.gold += qty;
      logs.push('🪙 +' + qty + ' Vàng');
    } else if (t === 'ticket' || t === 'gachaTicket') {
      E.gachaTickets += qty;
      logs.push('🎫 +' + qty + ' Vé Triệu Hồi');
    } else if (t === 'bossCoin') {
      E.bossCoins += qty;
      logs.push('👹 +' + qty + ' Xu Trùm');
    } else if (t === 'starlight') {
      E.starlight += qty;
      logs.push('✨ +' + qty + ' Tinh Quang');
    } else if (t === 'badge') {
      E.badges += qty;
      logs.push('🎖️ +' + qty + ' Huy Hiệu');
    } else if (t === 'evBox' || t === 'box') {
      E.evBoxes += qty;
      logs.push('🎁 +' + qty + ' Cục Random Sự Kiện');
    } else if (t === 'exp') {
      const bid = EXP_BOOK_IDS.has(it.id) ? it.id : 'exp_s';
      addMat(E, bid, qty);
      logs.push('📘 +' + qty + ' ' + (bid === 'exp_l' ? 'Bí Kíp Thượng Đẳng' : bid === 'exp_m' ? 'Bí Kíp Trung Cấp' : 'Bí Kíp Sơ Cấp'));
    } else if (t === 'mat') {
      if (it.id) {
        addMat(E, String(it.id), qty);
        logs.push('💠 +' + qty + ' ' + it.id);
      }
    } else if (t === 'mcmat') {
      const mk = it.mat === 'moon' ? 'moon' : 'iron';
      E.mc.mats[mk] = (E.mc.mats[mk] || 0) + qty;
      logs.push(mk === 'moon' ? '🌙 +' + qty + ' Mảnh Dư Quang' : '🪨 +' + qty + ' Đá Mài Hắc Thiết');
    } else if (t === 'relic') {
      const rar = Math.max(0, Math.min(3, Number(it.rar != null ? it.rar : 2)));
      const pc = createRelicServer(E, rar);
      E.holy.pieces.push(pc);
      E.holy.stats.drops = (E.holy.stats.drops || 0) + 1;
      logs.push('⚜️ ' + HOLY_RAR[pc.rar].n + ' ' + HOLY_SLOT[pc.slot].n);
    } else if (t === 'weapon') {
      const wn = String(it.name || '');
      if (wn) {
        if (u.unlocked.includes(wn)) {
          u.gold += 250;
          logs.push('⚔️ ' + wn + ' (đã có → +250 🪙)');
        } else {
          u.unlocked.push(wn);
          logs.push('⚔️ Mở khóa: ' + wn);
        }
      }
    }
  }
  return logs;
}

// Tính chỉ số tiến độ của người chơi trực tiếp trên máy chủ (để duyệt mốc Hành Trình / Sự Kiện)
function computeMetrics(u) {
  const q = ensureQ(u);
  const E = ensureEco(u);
  const unlockedCount = (u.admin ? Object.keys(LOCK_CFG).length : u.unlocked.length) + 47;
  let maxCharLv = 1, maxAsc = 0, charsLv20 = 0;
  for (const p of Object.values(E.ascension || {})) {
    if (!p) continue;
    const lv = Number(p.lv) || 1;
    const asc = Number(p.asc) || 0;
    if (lv > maxCharLv) maxCharLv = lv;
    if (asc > maxAsc) maxAsc = asc;
    if (lv >= 20) charsLv20++;
  }
  let islandClears = 0;
  for (const v of Object.values(E.islandClears || {})) if (Number(v) > 0) islandClears++;
  let bossRuns = 0, bossWins = 0, bossBestScore = 0;
  const uniqueBossSet = new Set();
  for (const dayObj of Object.values(E.bossBoard || {})) {
    for (const [bid, rec] of Object.entries(dayObj || {})) {
      if (!rec) continue;
      bossRuns += Number(rec.runs) || 1;
      if (rec.won) { bossWins++; uniqueBossSet.add(bid); }
      if ((Number(rec.bestScore) || 0) > bossBestScore) bossBestScore = Number(rec.bestScore);
    }
  }
  let holyEquippedSlots = 0;
  for (const slots of Object.values(E.holy.eq || {})) {
    for (const pid of Object.values(slots || {})) if (pid != null) holyEquippedSlots++;
  }
  const mcQuestsCleared = Object.values(E.mc.actQuests || {}).filter(Boolean).length
    + Object.values(E.mc.episodes || {}).filter(Boolean).length;
  return {
    unlockedCount,
    played: q.all.played || 0,
    wins: q.all.wins || 0,
    kills: q.all.kills || 0,
    casts: q.all.casts || 0,
    islandClears,
    maxCharLv,
    maxAsc,
    charsLv20,
    bossRuns,
    bossWins,
    bossBestScore,
    bossCoinsCur: E.bossCoins || 0,
    uniqueBossWins: uniqueBossSet.size,
    gachaPulls: E.events.gachaPulls || 0,
    holyPieces: (E.holy.pieces || []).length,
    holyEquippedSlots,
    holyRuns: (E.holy.stats && E.holy.stats.runs) || 0,
    holyWins: (E.holy.stats && E.holy.stats.wins) || 0,
    mcQuestsCleared
  };
}

function send(res, code, obj) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
  });
  res.end(JSON.stringify(obj));
}
const fail = (res, code, msg) => send(res, code, { error: msg });

const BODY_MAX = 400000;
function readBody(req) {
  return new Promise((ok, bad) => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > BODY_MAX) { req.destroy(); bad(new Error('Dữ liệu quá lớn')); } });
    req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch (e) { bad(new Error('Dữ liệu không hợp lệ')); } });
  });
}

function dailyLogin(u) {
  const today = vnDay();
  const yest = vnDayAt(Date.now() - 86400000);
  const L = u.login || (u.login = { days: 0, last: '', claimed: false });
  if (L.last === today) return;
  L.days = L.last === yest ? L.days + 1 : 1;
  L.last = today;
  if (L.days >= 5 && !L.claimed) {
    L.claimed = true;
    u.unlocked = u.unlocked || [];
    if (!u.unlocked.includes('Thế Giới Thụ')) u.unlocked.push('Thế Giới Thụ');
  }
}

function view(u) {
  const q = ensureQ(u);
  const eco = ensureEco(u);
  return {
    user: u.name,
    pts: u.pts || 0,
    spent: u.spent || 0,
    unlocked: u.admin ? Object.keys(LOCK_CFG) : u.unlocked,
    admin: !!u.admin,
    squad: u.squad || null,
    power: u.power || 0,
    earned: u.earned || 0,
    gold: u.gold || 0,
    gachaPity: (u.gacha && u.gacha.pity) || 0,
    gachaPity2: (u.gacha && u.gacha.pity2) || 0,
    gachaPity3: (u.gacha && u.gacha.pity3) || 0,
    topNotices: u.topNotices || [],
    boxes: u.boxes || 0,
    loginDays: (u.login && u.login.days) || 0,
    loginClaimed: !!(u.login && u.login.claimed),
    quests: { day: q.day, d: q.d, all: q.all, dc: q.dc, claimed: q.claimed },
    eco: {
      gachaTickets: eco.gachaTickets,
      bossCoins: eco.bossCoins,
      starlight: eco.starlight,
      badges: eco.badges,
      evBoxes: eco.evBoxes,
      materials: eco.materials,
      xpBooks: eco.xpBooks,
      ascension: eco.ascension,
      gachaPity: eco.gachaPity,
      shopBought: eco.shopBought,
      evShopBought: eco.evShopBought,
      journeyClaimed: eco.journeyClaimed,
      islandClears: eco.islandClears,
      islandFarmRuns: eco.islandFarmRuns,
      bossBoard: eco.bossBoard,
      bossDailyRuns: eco.bossDailyRuns,
      events: eco.events,
      holy: eco.holy,
      mc: eco.mc
    }
  };
}

const SESSION_DAYS = 30;
const MAX_FAILS = 5;
const LOCK_MINUTES = 1;

function fightOf(u) {
  const k = vnDay();
  if (!u.fight || u.fight.day !== k) u.fight = { day: k, count: 0, last: 0, opp: {} };
  return u.fight;
}

function auth(req) {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const s = db.sessions[t];
  if (!s || typeof s !== 'object') { if (s) { delete db.sessions[t]; save(); } return null; }
  if (s.exp < Date.now() || !db.users[s.ln]) { delete db.sessions[t]; save(); return null; }
  return { token: t, u: db.users[s.ln] };
}

function newSession(u) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { ln: u.name.toLowerCase(), exp: Date.now() + SESSION_DAYS * 86400000 };
  save();
  return token;
}

// Áp dụng sự kiện tiến độ (có giới hạn chống spam)
function applyEvent(u, ev) {
  const q = ensureQ(u), A = q.all, D = q.d, now = Date.now();
  const k = String(ev.k || '');
  const n = Math.max(0, Math.min(30, Math.floor(Number(ev.n) || 0)));
  const v = String(ev.v || '').slice(0, 40);
  const add = (key, amt) => { if (amt > 0) { A[key] = (A[key] || 0) + amt; D[key] = (D[key] || 0) + amt; } };
  switch (k) {
    case 'played':
      if (now - q.lastPlay < 10000 || D.played >= 60) return;
      q.lastPlay = now; A.played++; D.played++; return;
    case 'kills': {
      const a = Math.min(n, 25 * Math.max(1, A.played) - A.kills);
      add('kills', Math.min(a, 25 * Math.max(1, D.played) - D.kills)); return;
    }
    case 'casts': {
      const a = Math.min(n, 60 * Math.max(1, A.played) - A.casts);
      add('casts', Math.min(a, 60 * Math.max(1, D.played) - D.casts)); return;
    }
    case 'wins': {
      const a = Math.min(n, A.played - A.wins);
      add('wins', Math.min(a, D.played - D.wins)); return;
    }
    case 'win400': {
      const a = Math.min(n, A.wins - A.win400);
      add('win400', Math.min(a, D.wins - D.win400)); return;
    }
    case 'hwin': {
      const a = Math.min(n, A.wins - A.hwin);
      add('hwin', Math.min(a, D.wins - D.hwin)); return;
    }
    case 'boss':
      add('boss', Math.min(n, Math.max(0, 10 - (D.boss || 0)))); return;
    case 'island':
      add('island', Math.min(n, Math.max(0, 40 - (D.island || 0)))); return;
    case 'mc':
      add('mc', Math.min(n, Math.max(0, 30 - (D.mc || 0)))); return;
    case 'read':
      if (!v) return;
      if (!A.reads.includes(v) && A.reads.length < 50) A.reads.push(v);
      if (!D.reads.includes(v) && D.reads.length < 20) D.reads.push(v);
      return;
    case 'wep':
      if (!v) return;
      if (!A.weps.includes(v) && A.weps.length < 100) A.weps.push(v);
      if (!D.weps.includes(v) && D.weps.length < 40) D.weps.push(v);
      return;
  }
}

// Vòng quay cũ (giữ tương thích)
const BAN1 = ['Onglibus', 'Song Đao Tử Thần', 'Toái Thủy Vũ Trượng'];
const BAN2 = ['Trượng ác mộng', 'Pháp Điển Vạn Tượng', 'Hoàng Kim Kiếm Sĩ'];
const BAN3 = ['Thánh Quang Cung', 'Cung Huyết Vũ'];
const POOLS = { 1: BAN1, 2: BAN2, 3: BAN3 };
const WEP_RATE = 0.008, BONUS_RATE = 0.01, PITY = 85;
function rollPulls(u, n, banner) {
  const g = u.gacha || (u.gacha = { pity: 0 });
  u.unlocked = u.unlocked || [];
  const pool = POOLS[banner] || BAN1;
  const pk = banner === 3 ? 'pity3' : banner === 2 ? 'pity2' : 'pity';
  g[pk] = g[pk] || 0;
  const owns = w => u.unlocked.includes(w);
  const results = [];
  for (let i = 0; i < n; i++) {
    const missing = pool.filter(w => !owns(w));
    let hit = null, forced = false, pityGold = false;
    g[pk]++;
    if (g[pk] >= PITY) {
      if (missing.length) { hit = missing[Math.floor(Math.random() * missing.length)]; forced = true; }
      else pityGold = true;
    } else if (missing.length) {
      const got = missing.filter(() => Math.random() < WEP_RATE);
      if (got.length) hit = got[Math.floor(Math.random() * got.length)];
    }
    if (hit) {
      u.unlocked.push(hit); g[pk] = 0;
      results.push({ kt: true, name: hit, forced, dup: false, bonus: 0 });
    } else if (pityGold) {
      u.gold = (u.gold || 0) + 100; g[pk] = 0;
      results.push({ kt: false, v: 100, bonus: 100, pity: true });
    } else if (!missing.length && Math.random() < BONUS_RATE) {
      u.gold = (u.gold || 0) + 100;
      results.push({ kt: false, v: 100, bonus: 100 });
    } else {
      const v = Math.random() < 0.6 ? 1 : 2;
      u.gold = (u.gold || 0) + v;
      results.push({ kt: false, v });
    }
  }
  return results;
}

// ===== Nạp tiền SePay =====
const PAY_KEY = process.env.PAY_WEBHOOK_KEY || '';
const GOLD_PER_1000 = Number(process.env.GOLD_PER_1000) || 100;
function matchAccount(content) {
  const text = String(content || '').toLowerCase();
  let best = null;
  for (const u of Object.values(db.users)) {
    const n = u.name.toLowerCase();
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(^|[^\\p{L}\\p{N}_])' + esc + '($|[^\\p{L}\\p{N}_])', 'u');
    if (re.test(text) && (!best || n.length > best.name.length)) best = u;
  }
  return best;
}

const STORE_MAX = 50000; // Chỉ cho phép lưu cài đặt giao diện nhẹ, KHÔNG lưu tiền/đồ

// =========================================================================
// 4. TẤT CẢ CÁC ROUTE API DO MÁY CHỦ QUYẾT ĐỊNH
// =========================================================================
const routes = {
  // Trả bảng giá & cấu hình chuẩn từ máy chủ để client hiển thị đúng 100%
  '/api/catalog': async (req, res) => {
    send(res, 200, {
      lockCfg: LOCK_CFG,
      goldCfg: GOLD_CFG,
      shopItems: SHOP_ITEMS,
      gachaBanners: GACHA_BANNERS,
      evShop: EV_SHOP,
      mcTiers: MC_TIERS,
      holyMaxLv: HOLY_MAXLV,
      ascCaps: ASC_CAPS
    });
  },

  // --- MUA HÀNG CỬA HÀNG V300 (Nguyên liệu & Ấn Trùm) ---
  '/api/shop/buy': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để mua hàng');
    const itemId = String(b.itemId || '');
    const it = SHOP_MAP[itemId];
    if (!it) return fail(res, 400, 'Vật phẩm không tồn tại trên máy chủ');
    const E = ensureEco(a.u);
    const { dayKey } = vnDateInfo();
    const bKey = it.period === 'daily' ? `${dayKey}:${it.id}` : `once:${it.id}`;
    const used = Number(E.shopBought[bKey]) || 0;
    if (used >= (it.limit || 99)) return fail(res, 400, 'Đã hết lượt mua vật phẩm này');
    if (it.reward && it.reward.type === 'weapon' && a.u.unlocked.includes(it.reward.name)) {
      return fail(res, 400, 'Bạn đã sở hữu Thần Binh này rồi');
    }
    // Máy chủ tự tính giá, bỏ qua hoàn toàn giá client gửi lên
    const price = it.price;
    if (it.currency === 'bossCoin') {
      if (E.bossCoins < price) return fail(res, 400, 'Không đủ Xu Trùm (cần ' + price + ' Xu Trùm)');
      E.bossCoins -= price;
    } else {
      if (a.u.gold < price) return fail(res, 400, 'Không đủ Vàng (cần ' + price + ' Vàng)');
      a.u.gold -= price;
    }
    E.shopBought[bKey] = used + 1;
    const logs = grantEcoRewards(a.u, [it.reward]);
    save();
    send(res, 200, { ...view(a.u), logs, item: { id: it.id, name: it.name, price, currency: it.currency } });
  },

  // --- QUAY GACHA TINH QUANG V300 (Server tự trừ vé/vàng, tự roll RNG, tự tính pity) ---
  '/api/gacha/v3': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để quay Triệu Hồi');
    const banner = GACHA_BANNER_MAP[String(b.bannerId || '')];
    if (!banner) return fail(res, 400, 'Banner triệu hồi không hợp lệ');
    const count = Number(b.count) === 10 ? 10 : 1;
    const E = ensureEco(a.u);
    const tCost = banner.ticketCost * count;
    const gCost = banner.goldCost * count;
    let paidDesc = '';
    if (E.gachaTickets >= tCost) {
      E.gachaTickets -= tCost;
      paidDesc = '-' + tCost + ' 🎫';
    } else if (a.u.gold >= gCost) {
      a.u.gold -= gCost;
      paidDesc = '-' + gCost + ' 🪙';
    } else {
      return fail(res, 400, 'Không đủ tài nguyên (cần ' + tCost + ' Vé Triệu Hồi hoặc ' + gCost + ' Vàng)');
    }

    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const pityCfg = banner.pity;
    const results = [];
    for (let i = 0; i < count; i++) {
      E.gachaPity.ssr = (E.gachaPity.ssr || 0) + 1;
      E.gachaPity.sr = (E.gachaPity.sr || 0) + 1;
      const curSsr = E.gachaPity.ssr;
      const ssrRate = curSsr >= pityCfg.ssrHard
        ? 1
        : curSsr >= pityCfg.ssrSoft
          ? Math.min(1, 0.02 + (curSsr - pityCfg.ssrSoft + 1) * 0.049)
          : banner.rates.ssr;
      const srRate = banner.rates.sr;
      const r = Math.random();
      if (r < ssrRate) {
        E.gachaPity.ssr = 0;
        E.gachaPity.sr = 0;
        const wName = pick(banner.ssrPool);
        const isNew = !a.u.unlocked.includes(wName);
        if (isNew) {
          a.u.unlocked.push(wName);
        } else {
          grantEcoRewards(a.u, [{ type: 'starlight', n: 10 }, { type: 'exp', id: 'exp_l', n: 2 }]);
        }
        results.push({ rar: 5, kind: 'weapon', name: wName, isNew, dupTxt: isNew ? 'MỚI!' : '+10 ✨ +2 📕' });
      } else if (E.gachaPity.sr >= pityCfg.srHard || r < (ssrRate + srRate)) {
        E.gachaPity.sr = 0;
        const wName = pick(banner.srPool);
        const isNew = !a.u.unlocked.includes(wName);
        if (isNew) {
          a.u.unlocked.push(wName);
        } else {
          grantEcoRewards(a.u, [{ type: 'starlight', n: 3 }, { type: 'exp', id: 'exp_m', n: 2 }]);
        }
        results.push({ rar: 4, kind: 'weapon', name: wName, isNew, dupTxt: isNew ? 'MỚI!' : '+3 ✨ +2 📗' });
      } else {
        const mId = pick(banner.matPool);
        const qty = mId.startsWith('exp_') ? 2 : 1;
        grantEcoRewards(a.u, [{ type: mId.startsWith('exp_') ? 'exp' : 'mat', id: mId, n: qty }]);
        results.push({ rar: 3, kind: 'mat', id: mId, qty });
      }
    }
    E.events.gachaPulls = (E.events.gachaPulls || 0) + count;
    const q = ensureQ(a.u);
    q.d.gacha = (q.d.gacha || 0) + count;
    q.all.gacha = (q.all.gacha || 0) + count;
    save();
    send(res, 200, { ...view(a.u), results, paidDesc });
  },

  // --- NÂNG CẤP CHIẾN BINH BẰNG 1 BÍ KÍP ---
  '/api/upgrade/book': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để nâng cấp');
    const weapon = String(b.weapon || '').trim().slice(0, 60);
    const bookId = String(b.bookId || '');
    if (!weapon) return fail(res, 400, 'Chiến binh không hợp lệ');
    if (LOCK_CFG[weapon] !== undefined && !a.u.admin && !a.u.unlocked.includes(weapon)) {
      return fail(res, 403, 'Bạn chưa mở khóa chiến binh này');
    }
    const bookXp = EXP_BOOKS[bookId];
    if (!bookXp) return fail(res, 400, 'Loại bí kíp không hợp lệ');
    const E = ensureEco(a.u);
    if (getMatCount(E, bookId) < 1) return fail(res, 400, 'Không đủ bí kíp võ học');
    const prog = E.ascension[weapon] || (E.ascension[weapon] = { lv: 1, asc: 0, xp: 0 });
    const cap = getAscCap(prog.asc);
    if (prog.lv >= cap) return fail(res, 400, 'Đã đạt giới hạn cấp ' + cap + '. Hãy Thăng Cảnh!');
    const goldCost = lvGoldCost(prog.lv);
    if (a.u.gold < goldCost) return fail(res, 400, 'Không đủ ' + goldCost + ' Vàng');
    a.u.gold -= goldCost;
    addMat(E, bookId, -1);
    prog.xp += bookXp;
    while (prog.lv < cap && prog.xp >= xpToNext(prog.lv)) {
      prog.xp -= xpToNext(prog.lv);
      prog.lv += 1;
    }
    if (prog.lv >= cap) prog.xp = 0;
    save();
    send(res, 200, { ...view(a.u), prog, goldCost });
  },

  // --- NÂNG CẤP NHANH 1 CẤP CHIẾN BINH ---
  '/api/upgrade/level': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để nâng cấp');
    const weapon = String(b.weapon || '').trim().slice(0, 60);
    if (!weapon) return fail(res, 400, 'Chiến binh không hợp lệ');
    if (LOCK_CFG[weapon] !== undefined && !a.u.admin && !a.u.unlocked.includes(weapon)) {
      return fail(res, 403, 'Bạn chưa mở khóa chiến binh này');
    }
    const E = ensureEco(a.u);
    const prog = E.ascension[weapon] || (E.ascension[weapon] = { lv: 1, asc: 0, xp: 0 });
    const cap = getAscCap(prog.asc);
    if (prog.lv >= cap) return fail(res, 400, 'Đã đạt giới hạn cấp ' + cap + '. Hãy Thăng Cảnh!');
    const needXp = Math.max(1, xpToNext(prog.lv) - prog.xp);
    const goldCost = lvGoldCost(prog.lv);
    if (a.u.gold < goldCost) return fail(res, 400, 'Không đủ ' + goldCost + ' Vàng');
    const have = { exp_l: getMatCount(E, 'exp_l'), exp_m: getMatCount(E, 'exp_m'), exp_s: getMatCount(E, 'exp_s') };
    if (have.exp_l * 1200 + have.exp_m * 400 + have.exp_s * 100 < needXp) {
      return fail(res, 400, 'Không đủ bí kíp võ học để tăng cấp');
    }
    const spend = { exp_l: 0, exp_m: 0, exp_s: 0 };
    let rem = needXp;
    while (rem >= 1200 && have.exp_l > spend.exp_l) { spend.exp_l++; rem -= 1200; }
    while (rem >= 400 && have.exp_m > spend.exp_m) { spend.exp_m++; rem -= 400; }
    while (rem > 0 && have.exp_s > spend.exp_s) { spend.exp_s++; rem -= 100; }
    if (rem > 0 && have.exp_m > spend.exp_m) { spend.exp_m++; rem -= 400; }
    if (rem > 0 && have.exp_l > spend.exp_l) { spend.exp_l++; rem -= 1200; }
    if (!consumeMats(E, spend)) return fail(res, 400, 'Không đủ bí kíp võ học');
    a.u.gold -= goldCost;
    prog.xp += spend.exp_l * 1200 + spend.exp_m * 400 + spend.exp_s * 100;
    while (prog.lv < cap && prog.xp >= xpToNext(prog.lv)) {
      prog.xp -= xpToNext(prog.lv);
      prog.lv += 1;
    }
    if (prog.lv >= cap) prog.xp = 0;
    save();
    send(res, 200, { ...view(a.u), prog, goldCost });
  },

  // --- THĂNG CẢNH (ĐỘT PHÁ) CHIẾN BINH ---
  '/api/upgrade/ascend': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để thăng cảnh');
    const weapon = String(b.weapon || '').trim().slice(0, 60);
    if (!weapon) return fail(res, 400, 'Chiến binh không hợp lệ');
    if (LOCK_CFG[weapon] !== undefined && !a.u.admin && !a.u.unlocked.includes(weapon)) {
      return fail(res, 403, 'Bạn chưa mở khóa chiến binh này');
    }
    const E = ensureEco(a.u);
    const prog = E.ascension[weapon] || (E.ascension[weapon] = { lv: 1, asc: 0, xp: 0 });
    if (prog.asc >= 6) return fail(res, 400, 'Đã đạt Thăng Cảnh tối đa');
    const cap = getAscCap(prog.asc);
    if (prog.lv < cap) return fail(res, 400, 'Cần đạt cấp ' + cap + ' trước khi Thăng Cảnh');
    const reqAsc = getAscRequirements(weapon, prog.asc);
    if (a.u.gold < reqAsc.gold) return fail(res, 400, 'Không đủ ' + reqAsc.gold + ' Vàng');
    for (const [mid, qty] of Object.entries(reqAsc.materials)) {
      if (getMatCount(E, mid) < qty) return fail(res, 400, 'Thiếu nguyên liệu thăng cảnh (' + mid + ')');
    }
    if (!consumeMats(E, reqAsc.materials)) return fail(res, 400, 'Thiếu nguyên liệu thăng cảnh');
    a.u.gold -= reqAsc.gold;
    prog.asc += 1;
    save();
    send(res, 200, { ...view(a.u), prog, goldCost: reqAsc.gold });
  },

  // --- CƯỜNG HÓA THÁNH KHÍ ---
  '/api/holy/upgrade': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để cường hóa Thánh Khí');
    const id = Number(b.id);
    const E = ensureEco(a.u);
    const pc = E.holy.pieces.find(x => x && x.id === id);
    if (!pc) return fail(res, 404, 'Không tìm thấy món Thánh Khí này');
    if ((pc.lv || 0) >= HOLY_MAXLV) return fail(res, 400, 'Thánh Khí đã đạt cấp tối đa');
    const cost = holyLvCost(pc);
    if (a.u.gold < cost) return fail(res, 400, 'Không đủ Vàng (cần ' + cost + ', đang có ' + a.u.gold + ')');
    a.u.gold -= cost;
    pc.lv = (pc.lv || 0) + 1;
    if (pc.lv % 2 === 0) holySubUpgradeServer(pc);
    const q = ensureQ(a.u);
    q.d.holy = (q.d.holy || 0) + 1;
    q.all.holy = (q.all.holy || 0) + 1;
    save();
    send(res, 200, { ...view(a.u), piece: pc, cost });
  },

  // --- BÁN THÁNH KHÍ ---
  '/api/holy/sell': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để bán Thánh Khí');
    const id = Number(b.id);
    const E = ensureEco(a.u);
    const idx = E.holy.pieces.findIndex(x => x && x.id === id);
    if (idx < 0) return fail(res, 404, 'Không tìm thấy món Thánh Khí này');
    const pc = E.holy.pieces[idx];
    const price = holySellPrice(pc);
    for (const wName of Object.keys(E.holy.eq)) {
      for (const s of HOLY_SLOTS) {
        if (E.holy.eq[wName] && E.holy.eq[wName][s] === id) E.holy.eq[wName][s] = null;
      }
    }
    E.holy.pieces.splice(idx, 1);
    a.u.gold += price;
    save();
    send(res, 200, { ...view(a.u), price });
  },

  // --- TRANG BỊ / THÁO / CÀI ĐẶT THÁNH KHÍ ---
  '/api/holy/equip': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ');
    const E = ensureEco(a.u);
    const action = String(b.action || 'equip');
    if (action === 'settings') {
      if (b.focusSet !== undefined) {
        const fsVal = String(b.focusSet || '');
        E.holy.focusSet = HOLY_SET_KEYS.includes(fsVal) ? fsVal : '';
      }
      if (typeof b.autoSalvage === 'boolean') E.holy.autoSalvage = b.autoSalvage;
      save();
      return send(res, 200, view(a.u));
    }
    const weapon = String(b.weapon || '').trim().slice(0, 60);
    if (!weapon) return fail(res, 400, 'Chiến binh không hợp lệ');
    if (action === 'unequip') {
      const slot = String(b.slot || '');
      if (E.holy.eq[weapon] && HOLY_SLOTS.includes(slot)) E.holy.eq[weapon][slot] = null;
      save();
      return send(res, 200, view(a.u));
    }
    const pieceId = Number(b.pieceId);
    const pc = E.holy.pieces.find(x => x && x.id === pieceId);
    if (!pc) return fail(res, 404, 'Không tìm thấy món Thánh Khí');
    for (const wName of Object.keys(E.holy.eq)) {
      if (E.holy.eq[wName] && E.holy.eq[wName][pc.slot] === pieceId) E.holy.eq[wName][pc.slot] = null;
    }
    E.holy.eq[weapon] = E.holy.eq[weapon] || {};
    E.holy.eq[weapon][pc.slot] = pieceId;
    save();
    send(res, 200, view(a.u));
  },

  // --- CÀY / CÀN QUÉT BÍ CẢNH THÁNH KHÍ (Server roll đồ & cộng vàng) ---
  '/api/holy/farm': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để nhận thưởng Bí Cảnh');
    const tier = Math.floor(Number(b.tier));
    if (!(tier >= 0 && tier < HF_TIERS.length)) return fail(res, 400, 'Tầng Bí Cảnh không hợp lệ');
    const E = ensureEco(a.u);
    const isSweep = !!b.isSweep;
    const draw = !!b.draw;
    const won = isSweep ? true : (!draw && !!b.won);
    const today = vnDay();
    if (E.holy.sweepDaily.day !== today) E.holy.sweepDaily = { day: today, count: 0 };
    if (isSweep) {
      if (!((E.holy.tierWins && E.holy.tierWins[tier]) >= 1)) {
        return fail(res, 400, 'Hãy thắng tầng này ít nhất 1 lần để mở Càn Quét Nhanh');
      }
      if (E.holy.sweepDaily.count >= 5) return fail(res, 400, 'Đã dùng hết 5/5 lượt Càn Quét Nhanh hôm nay');
      E.holy.sweepDaily.count++;
    } else {
      const now = Date.now();
      if (now - (E.lastPve.holy || 0) < 10000) return fail(res, 429, 'Thao tác quá nhanh, vui lòng chờ vài giây');
      E.lastPve.holy = now;
    }
    const T = HF_TIERS[tier];
    E.holy.stats.runs = (E.holy.stats.runs || 0) + 1;
    let goldWon = 0, salvCnt = 0, salvGold = 0;
    const drops = [];
    if (won) {
      E.holy.stats.wins = (E.holy.stats.wins || 0) + 1;
      E.holy.tierWins[tier] = (E.holy.tierWins[tier] || 0) + 1;
      goldWon = T.gold;
      a.u.gold += goldWon;
      const focusSet = HOLY_SET_KEYS.includes(b.focusSet) ? b.focusSet : (E.holy.focusSet || '');
      const autoSalvage = typeof b.autoSalvage === 'boolean' ? b.autoSalvage : !!E.holy.autoSalvage;
      for (let k = 0; k < T.drops; k++) {
        const pc = createRelicServer(E, null, tier, focusSet);
        E.holy.stats.drops = (E.holy.stats.drops || 0) + 1;
        if (autoSalvage && pc.rar <= 1) {
          const sg = pc.rar === 0 ? 15 : 30;
          salvCnt++; salvGold += sg; a.u.gold += sg;
        } else {
          E.holy.pieces.push(pc);
          drops.push(pc);
        }
      }
    }
    const q = ensureQ(a.u);
    q.d.holy = (q.d.holy || 0) + 1;
    q.all.holy = (q.all.holy || 0) + 1;
    if (isSweep) { q.d.played++; q.all.played++; q.d.wins++; q.all.wins++; }
    save();
    send(res, 200, { ...view(a.u), drops, salvCnt, salvGold, goldWon });
  },

  // --- THĂNG CẢNH NHÂN VẬT CHÍNH (MC KIẾM DÀI) ---
  '/api/mc/upgrade': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để thăng cảnh MC');
    const targetTier = Math.floor(Number(b.targetTier));
    const useMat = !!b.useMat;
    const E = ensureEco(a.u);
    if (targetTier !== E.mc.tier + 1 || !MC_TIERS[targetTier]) {
      return fail(res, 400, 'Cảnh giới thăng cấp không hợp lệ');
    }
    const cfg = MC_TIERS[targetTier];
    if (a.u.gold < cfg.costGold) return fail(res, 400, 'Không đủ ' + cfg.costGold + ' Vàng');
    if (useMat) {
      if ((E.mc.mats[cfg.matKey] || 0) < cfg.matNeed) return fail(res, 400, 'Không đủ nguyên liệu rèn MC');
      E.mc.mats[cfg.matKey] -= cfg.matNeed;
    } else {
      if (E.badges < cfg.costBadge) return fail(res, 400, 'Không đủ ' + cfg.costBadge + ' Huy Hiệu Sự Kiện');
      E.badges -= cfg.costBadge;
    }
    a.u.gold -= cfg.costGold;
    E.mc.tier = targetTier;
    save();
    send(res, 200, { ...view(a.u), tier: targetTier });
  },

  // --- CỬA HÀNG SỰ KIỆN (HUY HIỆU) ---
  '/api/event/shop': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để đổi quà sự kiện');
    const itemId = String(b.itemId || '');
    const it = EV_SHOP_MAP[itemId];
    if (!it) return fail(res, 400, 'Vật phẩm sự kiện không hợp lệ');
    const E = ensureEco(a.u);
    const bought = Number(E.evShopBought[it.id]) || 0;
    if (bought >= it.max) return fail(res, 400, 'Đã hết lượt đổi vật phẩm này');
    if (it.wep && a.u.unlocked.includes(it.wep)) return fail(res, 400, 'Bạn đã sở hữu Thần Binh này rồi');
    if (E.badges < it.cost) return fail(res, 400, 'Không đủ Huy Hiệu (cần ' + it.cost + ' Huy Hiệu)');
    E.badges -= it.cost;
    E.evShopBought[it.id] = bought + 1;
    const logs = grantEcoRewards(a.u, it.rw);
    save();
    send(res, 200, { ...view(a.u), logs });
  },

  // --- MỞ CỤC RANDOM SỰ KIỆN (Server roll RNG) ---
  '/api/event/openbox': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để mở Cục Random');
    const E = ensureEco(a.u);
    if (E.evBoxes <= 0) return fail(res, 400, 'Bạn chưa có Cục Random Sự Kiện nào');
    E.evBoxes -= 1;
    const roll = Math.random();
    let logs = [];
    if (roll < 0.08) {
      const locked = Object.keys(LOCK_CFG).filter(w => !a.u.unlocked.includes(w));
      if (locked.length) {
        const pick = locked[Math.floor(Math.random() * locked.length)];
        logs = grantEcoRewards(a.u, [{ type: 'weapon', name: pick }]);
      }
    }
    if (!logs.length) {
      if (roll < 0.36) {
        const rar = Math.random() < 0.2 ? 3 : 2;
        logs = grantEcoRewards(a.u, [{ type: 'relic', rar }, { type: 'badge', n: 10 }]);
      } else if (roll < 0.68) {
        const g = 35 + Math.floor(Math.random() * 66);
        logs = grantEcoRewards(a.u, [{ type: 'gold', n: g }, { type: 'badge', n: 12 }]);
      } else {
        logs = grantEcoRewards(a.u, [{ type: 'exp', id: 'exp_m', n: 2 }, { type: 'gold', n: 45 }]);
      }
    }
    save();
    send(res, 200, { ...view(a.u), logs });
  },

  // --- NHẬN THƯỞNG SỰ KIỆN / ĐIỂM DANH / MỐC HÀNH TRÌNH / NHIỆM VỤ V300 ---
  '/api/event/claim': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ để nhận thưởng');
    const E = ensureEco(a.u);
    const kind = String(b.kind || '');
    const id = String(b.id || '');
    const { dayKey, weekKey } = vnDateInfo();

    if (kind === 'checkin') {
      const chk = E.events.checkin;
      if (chk.count >= 7) return fail(res, 400, 'Đã hoàn thành đủ 7 ngày điểm danh');
      if (chk.lastDay === dayKey) return fail(res, 400, 'Hôm nay bạn đã điểm danh rồi');
      const d = EV_CHECKIN_7D[chk.count];
      if (!d) return fail(res, 400, 'Ngày điểm danh không hợp lệ');
      chk.count += 1;
      chk.lastDay = dayKey;
      const logs = grantEcoRewards(a.u, d.rewards);
      save();
      return send(res, 200, { ...view(a.u), logs, day: d.day });
    }

    if (kind === 'weekend') {
      if (E.events.weekendClaimed[weekKey]) return fail(res, 400, 'Bạn đã nhận gói tiếp tế tuần này rồi');
      E.events.weekendClaimed[weekKey] = Date.now();
      const logs = grantEcoRewards(a.u, EV_WEEKEND_REWARDS);
      save();
      return send(res, 200, { ...view(a.u), logs });
    }

    if (kind === 'winter') {
      if (E.events.winterClaimed[weekKey]) return fail(res, 400, 'Bạn đã nhận quà Lễ Hội Mùa Đông tuần này rồi');
      if ((E.events.checkin.count || 0) < 3) return fail(res, 400, 'Cần điểm danh đủ 3 ngày để nhận quà này');
      E.events.winterClaimed[weekKey] = Date.now();
      const logs = grantEcoRewards(a.u, EV_WINTER_REWARDS);
      save();
      return send(res, 200, { ...view(a.u), logs });
    }

    if (kind === 'stage') {
      const st = EV_STAGES_V300[id];
      if (!st) return fail(res, 400, 'Mốc sự kiện không hợp lệ');
      if (E.events.stageClaimed[id]) return fail(res, 400, 'Đã nhận mốc này rồi');
      const m = computeMetrics(a.u);
      if (!a.u.admin && (m[st.metric] || 0) < st.target) return fail(res, 400, 'Chưa đạt điều kiện mốc sự kiện');
      E.events.stageClaimed[id] = Date.now();
      const logs = grantEcoRewards(a.u, st.rewards);
      save();
      return send(res, 200, { ...view(a.u), logs });
    }

    if (kind === 'journey' || kind === 'journey_all') {
      const m = computeMetrics(a.u);
      const targets = kind === 'journey_all'
        ? JOURNEY_MILESTONES.filter(ms => !E.journeyClaimed[ms.id] && (a.u.admin || (m[ms.progKey] || 0) >= ms.target))
        : [JOURNEY_MAP[id]].filter(Boolean);
      if (!targets.length) return fail(res, 400, 'Không có mốc hành trình nào đủ điều kiện nhận');
      const logs = [];
      for (const ms of targets) {
        if (E.journeyClaimed[ms.id]) {
          if (kind === 'journey') return fail(res, 400, 'Mốc hành trình này đã nhận rồi');
          continue;
        }
        if (!a.u.admin && (m[ms.progKey] || 0) < ms.target) return fail(res, 400, 'Chưa đạt điều kiện mốc hành trình');
        E.journeyClaimed[ms.id] = Date.now();
        logs.push(...grantEcoRewards(a.u, ms.rewards));
      }
      save();
      return send(res, 200, { ...view(a.u), logs, count: targets.length });
    }

    if (kind === 'quest') {
      const q = ensureQ(a.u);
      const Q = QST_V300_MAP[id];
      if (!Q) return fail(res, 400, 'Nhiệm vụ không hợp lệ');
      const done = Q.daily ? !!q.dc[Q.id] : !!q.claimed[Q.id];
      if (done) return fail(res, 400, 'Nhiệm vụ này đã nhận thưởng rồi');
      if (!a.u.admin && (Q.p(q) || 0) < Q.need) return fail(res, 400, 'Chưa hoàn thành nhiệm vụ');
      if (Q.daily) q.dc[Q.id] = 1; else q.claimed[Q.id] = 1;
      const logs = grantEcoRewards(a.u, Q.rw);
      save();
      return send(res, 200, { ...view(a.u), logs });
    }

    return fail(res, 400, 'Loại nhận thưởng không hợp lệ');
  },

  // --- PHÁT THƯỞNG PVE ĐƯỢC MÁY CHỦ KIỂM SOÁT (Quần Đảo, Trùm Ngày, Hành Trình MC) ---
  '/api/pve/reward': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Vui lòng đăng nhập tài khoản máy chủ');
    const E = ensureEco(a.u);
    const mode = String(b.mode || '');
    const now = Date.now();
    const { dayKey, isWeekend } = vnDateInfo();
    const q = ensureQ(a.u);

    if (mode === 'island') {
      if (now - (E.lastPve.island || 0) < 8000) return fail(res, 429, 'Thao tác quá nhanh');
      const stageId = String(b.stageId || '').slice(0, 40);
      const islandIdx = Math.max(1, Math.min(8, Math.floor(Number(b.islandIdx) || 1)));
      if (!stageId) return fail(res, 400, 'Ải không hợp lệ');
      E.lastPve.island = now;
      const first = !(E.islandClears[stageId] > 0);
      E.islandClears[stageId] = (E.islandClears[stageId] || 0) + 1;
      const farmKey = dayKey + ':isl_' + islandIdx;
      E.islandFarmRuns[farmKey] = (E.islandFarmRuns[farmKey] || 0) + 1;
      const mul = isWeekend ? 2 : 1;
      const rw = [
        { type: 'gold', n: (first ? 65 : 35) + islandIdx * 8 },
        { type: 'mat', id: 'mat_isl_' + islandIdx, n: (first ? 3 : 2) * mul },
        { type: 'exp', id: islandIdx >= 5 ? 'exp_m' : 'exp_s', n: first ? 2 : 1 }
      ];
      q.d.island = (q.d.island || 0) + 1;
      q.all.island = (q.all.island || 0) + 1;
      const logs = grantEcoRewards(a.u, rw);
      save();
      return send(res, 200, { ...view(a.u), logs });
    }

    if (mode === 'boss') {
      if (now - (E.lastPve.boss || 0) < 10000) return fail(res, 429, 'Thao tác quá nhanh');
      const bossId = String(b.bossId || 'boss_solar');
      const bossMatMap = {
        boss_solar: ['mat_boss_solar', 'gem_solar'],
        boss_abyss: ['mat_boss_abyss', 'gem_abyss'],
        boss_frost: ['mat_boss_frost', 'gem_lunar'],
        boss_dragon: ['mat_boss_dragon', 'gem_dragon'],
        boss_reaper: ['mat_boss_reaper', 'gem_storm']
      };
      const drops = bossMatMap[bossId];
      if (!drops) return fail(res, 400, 'Trùm không hợp lệ');
      const dailyKey = dayKey + ':' + bossId;
      if ((E.bossDailyRuns[dailyKey] || 0) >= 5) return fail(res, 400, 'Đã hết lượt săn Trùm này hôm nay');
      E.lastPve.boss = now;
      E.bossDailyRuns[dailyKey] = (E.bossDailyRuns[dailyKey] || 0) + 1;
      const won = !!b.won;
      const score = Math.max(0, Math.min(500000, Math.floor(Number(b.score) || 0)));
      E.bossBoard[dayKey] = E.bossBoard[dayKey] || {};
      const prev = E.bossBoard[dayKey][bossId] || { bestScore: 0, won: false, runs: 0 };
      E.bossBoard[dayKey][bossId] = {
        bestScore: Math.max(prev.bestScore || 0, score),
        won: !!(prev.won || won),
        runs: (prev.runs || 0) + 1
      };
      const rw = won
        ? [{ type: 'bossCoin', n: 30 }, { type: 'gold', n: 90 }, { type: 'mat', id: drops[0], n: 2 }, { type: 'mat', id: drops[1], n: 1 }]
        : [{ type: 'bossCoin', n: 12 }, { type: 'gold', n: 35 }, { type: 'mat', id: drops[0], n: 1 }];
      q.d.boss = (q.d.boss || 0) + 1;
      q.all.boss = (q.all.boss || 0) + 1;
      const logs = grantEcoRewards(a.u, rw);
      save();
      return send(res, 200, { ...view(a.u), logs });
    }

    if (mode === 'mc_clear') {
      if (now - (E.lastPve.mc || 0) < 8000) return fail(res, 429, 'Thao tác quá nhanh');
      const epId = String(b.epId || '').slice(0, 20);
      const questId = b.questId ? String(b.questId).slice(0, 30) : '';
      if (!epId) return fail(res, 400, 'Hồi không hợp lệ');
      E.lastPve.mc = now;
      let first = false;
      if (questId) {
        first = !E.mc.actQuests[questId];
        E.mc.actQuests[questId] = true;
      } else {
        first = !E.mc.episodes[epId];
        E.mc.episodes[epId] = true;
      }
      const epNum = parseInt(epId.replace(/\D+/g, ''), 10) || 1;
      const matKey = epNum >= 5 ? 'moon' : 'iron';
      const rw = first
        ? [{ type: 'gold', n: questId ? 45 : 90 }, { type: 'mcmat', mat: matKey, n: 1 }, { type: 'badge', n: questId ? 15 : 30 }]
        : [{ type: 'gold', n: 20 }, { type: 'badge', n: 8 }];
      q.d.mc = (q.d.mc || 0) + 1;
      q.all.mc = (q.all.mc || 0) + 1;
      const logs = grantEcoRewards(a.u, rw);
      save();
      return send(res, 200, { ...view(a.u), logs, first });
    }

    return fail(res, 400, 'Chế độ PvE không hợp lệ');
  },

  // --- CÁC ENDPOINT CŨ (GIỮ NGUYÊN TƯƠNG THÍCH & ĐỒNG BỘ VIEW MỚI) ---
  '/api/box': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const n = Number(b.n) === 10 ? 10 : 1;
    const cost = 10 * n;
    if ((a.u.pts || 0) - (a.u.spent || 0) < cost) return fail(res, 400, 'Không đủ điểm (cần ' + cost + ' điểm)');
    a.u.spent = (a.u.spent || 0) + cost;
    a.u.boxes = (a.u.boxes || 0) + n;
    save();
    send(res, 200, view(a.u));
  },

  '/api/squad': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const sq = Array.isArray(b.squad) ? b.squad : [];
    if (sq.length !== 4) return fail(res, 400, 'Đội phải có đúng 4 bóng');
    const clean = sq.map(x => ({ w: String(x.w || '').slice(0, 40), hp: Math.floor(Number(x.hp)) }));
    if (clean.some(x => !x.w || !(x.hp >= 20 && x.hp <= 1500))) return fail(res, 400, 'Dữ liệu đội không hợp lệ');
    a.u.squad = clean;
    save();
    send(res, 200, view(a.u));
  },

  '/api/gacha': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const n = Number(b.n) === 10 ? 10 : 1;
    if ((a.u.boxes || 0) < n) return fail(res, 400, 'Không đủ cục random (đang có ' + (a.u.boxes || 0) + ')');
    a.u.boxes -= n;
    const bn = Number(b.banner);
    const results = rollPulls(a.u, n, [1, 2, 3].includes(bn) ? bn : 1);
    save();
    send(res, 200, { ...view(a.u), results });
  },

  '/api/match': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const arr = Object.values(db.users).filter(u => u !== a.u && u.squad && u.squad.length === 4);
    if (!arr.length) return fail(res, 404, 'Chưa có đối thủ. Hãy lưu đội của bạn, hoặc chờ người khác lưu đội.');
    const u = arr[Math.floor(Math.random() * arr.length)];
    send(res, 200, { opp: { user: u.name, squad: u.squad } });
  },

  '/api/rank': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const all = Object.values(db.users);
    const top = key => all.slice().sort((x, y) => (y[key] || 0) - (x[key] || 0)).slice(0, 20)
      .map(u => ({ user: u.name, power: u.power || 0, earned: u.earned || 0 }));
    const rankOf = key => all.filter(u => (u[key] || 0) > (a.u[key] || 0)).length + 1;
    send(res, 200, {
      power: top('power'),
      earned: top('earned'),
      me: { power: a.u.power || 0, earned: a.u.earned || 0, powerRank: rankOf('power'), earnedRank: rankOf('earned') }
    });
  },

  '/api/opponents': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const arr = Object.values(db.users).filter(u => u !== a.u && u.squad && u.squad.length === 4);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    send(res, 200, { opps: arr.slice(0, 5).map(u => ({ user: u.name, squad: u.squad })) });
  },

  '/api/fight': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const f = fightOf(a.u);
    const now = Date.now();
    if (now - f.last < 60000) return fail(res, 429, 'Chờ ' + Math.ceil((60000 - (now - f.last)) / 1000) + ' giây rồi đấu tiếp');
    if (f.count >= 10) return fail(res, 400, 'Hết lượt đấu hôm nay (tối đa 10 trận)');
    const oppName = String(b.opp || '').trim().toLowerCase();
    const opp = db.users[oppName];
    if (!opp || opp === a.u || !opp.squad) return fail(res, 400, 'Đối thủ không hợp lệ');
    const draw = !!b.draw;
    const won = !draw && !!b.won;
    f.last = now;
    f.count++;
    let reward = 0, dpow = 0, note = '';
    if (draw) note = 'Hòa: không nhận và không mất điểm, sức mạnh';
    else if (f.opp[oppName]) note = 'Đã thưởng đối thủ này hôm nay';
    else {
      f.opp[oppName] = 1;
      const before = a.u.power || 0;
      if (won) {
        reward = 100;
        a.u.pts = (a.u.pts || 0) + reward;
        a.u.gold = (a.u.gold || 0) + reward;
        a.u.earned = (a.u.earned || 0) + reward;
        a.u.power = before + 100;
        dpow = 100;
      } else {
        reward = -50;
        a.u.earned = Math.max(0, (a.u.earned || 0) - 50);
        a.u.pts = Math.max(a.u.spent || 0, (a.u.pts || 0) - 50);
        a.u.power = Math.max(0, before - 100);
        dpow = a.u.power - before;
      }
    }
    const q = ensureQ(a.u);
    q.d.sqfight++; q.all.sqfight++;
    if (won) { q.d.sqwin++; q.all.sqwin++; }
    save();
    send(res, 200, { ...view(a.u), reward, dpow, won, note, topReward: null });
  },

  '/api/register': async (req, res, b) => {
    const name = String(b.user || '').trim();
    const pass = String(b.pass || '');
    if (name.length < 3 || name.length > 16) return fail(res, 400, 'Tên phải từ 3 đến 16 ký tự');
    if (pass.length < 6) return fail(res, 400, 'Mật khẩu phải có ít nhất 6 ký tự');
    const ln = name.toLowerCase();
    if (db.users[ln]) return fail(res, 400, 'Tên này đã có người dùng');
    const salt = crypto.randomBytes(16).toString('hex');
    db.users[ln] = { name, salt, hash: hashPass(pass, salt), pts: 0, spent: 0, gold: 0, unlocked: [], codes: [], admin: false, q: null };
    ensureEco(db.users[ln]);
    const token = newSession(db.users[ln]);
    send(res, 200, { token, ...view(db.users[ln]) });
  },

  '/api/login': async (req, res, b) => {
    const ln = String(b.user || '').trim().toLowerCase();
    const u = db.users[ln];
    if (!u) return fail(res, 401, 'Sai tên hoặc mật khẩu');
    if (u.lockUntil && u.lockUntil > Date.now()) {
      const mins = Math.ceil((u.lockUntil - Date.now()) / 60000);
      return fail(res, 429, 'Đăng nhập sai quá nhiều lần. Thử lại sau ' + mins + ' phút.');
    }
    const h = Buffer.from(hashPass(String(b.pass || ''), u.salt), 'hex');
    if (!crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex'))) {
      u.fails = (u.fails || 0) + 1;
      if (u.fails >= MAX_FAILS) { u.lockUntil = Date.now() + LOCK_MINUTES * 60000; u.fails = 0; }
      save();
      return fail(res, 401, 'Sai tên hoặc mật khẩu');
    }
    u.fails = 0; u.lockUntil = 0;
    dailyLogin(u);
    ensureEco(u);
    const token = newSession(u);
    send(res, 200, { token, ...view(u) });
  },

  '/api/state': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    dailyLogin(a.u);
    ensureEco(a.u);
    save();
    send(res, 200, view(a.u));
  },

  '/api/sync': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    send(res, 200, view(a.u));
  },

  '/api/progress': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const events = Array.isArray(b.events) ? b.events.slice(0, 50) : [];
    events.forEach(ev => applyEvent(a.u, ev || {}));
    save();
    send(res, 200, view(a.u));
  },

  '/api/claim': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const q = ensureQ(a.u);
    const id = String(b.id || '');
    if (id === 'all') {
      if (!a.u.admin) return fail(res, 403, 'Chỉ admin mới nhận tất cả');
    }
    const targets = id === 'all' ? QUESTS : [QUESTS.find(x => x.id === id)];
    if (!targets[0]) return fail(res, 400, 'Nhiệm vụ không hợp lệ');
    let got = 0;
    for (const Q of targets) {
      const done = Q.daily ? !!q.dc[Q.id] : !!q.claimed[Q.id];
      if (done) { if (id !== 'all') return fail(res, 400, 'Đã nhận thưởng rồi'); continue; }
      if (!a.u.admin && (Q.p(q, a.u) || 0) < Q.need) return fail(res, 400, 'Chưa hoàn thành nhiệm vụ');
      if (Q.daily) q.dc[Q.id] = 1; else q.claimed[Q.id] = 1;
      a.u.pts = (a.u.pts || 0) + Q.pts;
      a.u.earned = (a.u.earned || 0) + Q.pts;
      got++;
    }
    if (id === 'all' && !got) return fail(res, 400, 'Không còn nhiệm vụ nào để nhận');
    save();
    send(res, 200, view(a.u));
  },

  '/api/buy': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const weapon = String(b.weapon || '');
    const price = LOCK_CFG[weapon];
    if (price === undefined) return fail(res, 400, 'Vũ khí không hợp lệ');
    if (!price) return fail(res, 400, 'Vũ khí này chỉ nhận từ 🎲 Quay random');
    if (a.u.unlocked.includes(weapon)) return fail(res, 400, 'Vũ khí này đã mở rồi');
    if ((a.u.pts || 0) - (a.u.spent || 0) < price) return fail(res, 400, 'Không đủ điểm');
    a.u.spent = (a.u.spent || 0) + price;
    a.u.unlocked.push(weapon);
    save();
    send(res, 200, view(a.u));
  },

  '/api/goldbuy': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const weapon = String(b.weapon || '');
    const price = GOLD_CFG[weapon];
    if (price === undefined) return fail(res, 400, 'Vũ khí này không đổi bằng vàng');
    if (a.u.unlocked.includes(weapon)) return fail(res, 400, 'Vũ khí này đã mở rồi');
    if ((a.u.gold || 0) < price) return fail(res, 400, 'Không đủ vàng (cần ' + price + ' vàng)');
    a.u.gold -= price;
    a.u.unlocked.push(weapon);
    save();
    send(res, 200, view(a.u));
  },

  '/api/redeem': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const key = String(b.code || '').trim().toUpperCase();
    const cfg = CODES[key];
    if (cfg === undefined) return fail(res, 400, 'Mã không hợp lệ');
    a.u.codes = a.u.codes || [];
    if (a.u.codes.includes(key)) return fail(res, 400, 'Tài khoản này đã dùng mã này rồi');
    let reward;
    if (typeof cfg === 'number') {
      reward = cfg;
      a.u.gold = (a.u.gold || 0) + cfg;
      a.u.pts = (a.u.pts || 0) + cfg;
      a.u.earned = (a.u.earned || 0) + cfg;
    } else if (cfg.weapon) {
      const pool = Object.keys(LOCK_CFG).filter(w => LOCK_CFG[w] === cfg.price && !a.u.unlocked.includes(w));
      if (!pool.length) return fail(res, 400, 'Bạn đã có hết vũ khí giá ' + cfg.price + ' điểm');
      reward = pool[Math.floor(Math.random() * pool.length)];
      a.u.unlocked.push(reward);
    } else {
      const parts = [];
      if (cfg.pts) { a.u.pts = (a.u.pts || 0) + cfg.pts; a.u.earned = (a.u.earned || 0) + cfg.pts; parts.push(cfg.pts + ' điểm'); }
      if (cfg.boxes) { a.u.boxes = (a.u.boxes || 0) + cfg.boxes; parts.push(cfg.boxes + ' lượt roll'); }
      if (cfg.gold) { a.u.gold = (a.u.gold || 0) + cfg.gold; parts.push(cfg.gold + ' vàng'); }
      reward = parts.join(', ');
    }
    a.u.codes.push(key);
    save();
    send(res, 200, { ...view(a.u), reward, rewardText: (typeof cfg === 'object' && !cfg.weapon) ? reward : undefined });
  },

  '/api/topseen': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    a.u.topNotices = [];
    save();
    send(res, 200, view(a.u));
  },

  '/api/admin': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    if (String(b.key || '') !== ADMIN_KEY) return fail(res, 403, 'Sai mã admin');
    a.u.admin = true;
    save();
    send(res, 200, view(a.u));
  },

  // CHỐNG GIAN LẬN: /api/store/put không còn cho phép ghi đè vàng, túi đồ, vũ khí hay nâng cấp
  '/api/store/get': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    send(res, 200, { data: a.u.uiPrefs || null, at: a.u.uiPrefsAt || 0 });
  },

  '/api/store/put': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const data = b.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(res, 400, 'Dữ liệu không hợp lệ');
    const safePrefs = {};
    for (const k of ['qual', 'speed', 'cineAuto', 'movieAuto', 'hubHero']) {
      if (data[k] !== undefined) safePrefs[k] = data[k];
    }
    if (JSON.stringify(safePrefs).length > STORE_MAX) return fail(res, 413, 'Dữ liệu quá lớn');
    a.u.uiPrefs = safePrefs;
    a.u.uiPrefsAt = Date.now();
    save();
    send(res, 200, { ok: true, at: a.u.uiPrefsAt });
  },

  '/api/webhook/payment': async (req, res, b) => {
    const key = String(req.headers.authorization || '').replace(/^(Apikey|Bearer)\s+/i, '').trim();
    if (!PAY_KEY || key !== PAY_KEY) return fail(res, 401, 'Sai khóa');
    const txId = String(b.id || '');
    const amount = Math.floor(Number(b.transferAmount) || 0);
    const isIn = String(b.transferType || 'in') === 'in';
    if (!txId || !isIn || amount <= 0) return send(res, 200, { ok: false, msg: 'Bỏ qua' });
    db.payments = db.payments || {};
    if (db.payments[txId]) return send(res, 200, { ok: true, dup: true });
    const u = matchAccount(b.content);
    if (!u) {
      db.payments[txId] = { user: null, amount, content: String(b.content || '').slice(0, 200), at: Date.now() };
      save();
      return send(res, 200, { ok: false, msg: 'Không khớp tài khoản' });
    }
    const gold = Math.floor(amount / 1000) * GOLD_PER_1000;
    u.gold = (u.gold || 0) + gold;
    db.payments[txId] = { user: u.name, amount, gold, at: Date.now() };
    save();
    send(res, 200, { ok: true, user: u.name, gold });
  },

  '/api/deposits': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const list = Object.entries(db.payments || {})
      .filter(([id, p]) => p && p.user === a.u.name && p.gold > 0)
      .map(([id, p]) => ({ ref: id.slice(-6), amount: p.amount, gold: p.gold, at: p.at }))
      .sort((x, y) => y.at - x.at)
      .slice(0, 50);
    send(res, 200, { deposits: list });
  }
};


// =========================================================================
// V18 AUTHORITATIVE ENGINE: BATTLE HMAC · TINH BÀN · CỔ NGỮ · THÁP 50 · QUESTS
// =========================================================================
const V18_HMAC_SECRET = process.env.V18_HMAC_SECRET || crypto.createHash('sha256').update(String(ADMIN_KEY) + '::WBA_V18_SECRET_2026').digest('hex');
const _v18ActiveMatches = new Map(); // matchId -> { user, mode, squad, nonce, startedAt, used }
const _v18RateMap = new Map();       // ip -> [timestamps]

const V18_TALENTS = {
  atk:  { max: 10, baseCost: 25, step: 18 },
  hp:   { max: 10, baseCost: 25, step: 18 },
  mana: { max: 10, baseCost: 30, step: 20 },
  crit: { max: 10, baseCost: 30, step: 22 },
  life: { max: 10, baseCost: 30, step: 22 },
  luck: { max: 10, baseCost: 20, step: 15 }
};
const V18_RELIC_SLOTS = ['fire', 'stone', 'wind', 'moon'];
const V18_RELIC_SETS  = ['dragon', 'light', 'shadow', 'celest'];
const V18_RARITIES = [
  { id: 'common', mult: 1.0,  weight: 45 },
  { id: 'rare',   mult: 1.45, weight: 32 },
  { id: 'epic',   mult: 2.0,  weight: 17 },
  { id: 'mythic', mult: 2.8,  weight: 6 }
];
const V18_DAILY_DEFS = [
  { id: 'dq_match',  target: 2, rwGold: 120, rwEss: 45 },
  { id: 'dq_win',    target: 2, rwGold: 180, rwEss: 65 },
  { id: 'dq_talent', target: 1, rwGold: 100, rwEss: 50 },
  { id: 'dq_relic',  target: 1, rwGold: 120, rwEss: 55 },
  { id: 'dq_tower',  target: 1, rwGold: 220, rwEss: 85 },
  { id: 'dq_anime',  target: 1, rwGold: 90,  rwEss: 40 }
];
const V18_SHOP_SPEND = {
  awaken_soul_2: { gold: 120, essence: 0, desc: 'Tụ Hồn Thức Tỉnh (+2)' },
  essence_pack:  { gold: 150, essence: 0, giveEssence: 60, desc: 'Gói 60 Tinh Hoa Thiên Nguyên' },
  relic_key:     { gold: 100, essence: 0, forgeMinRarity: 'rare', desc: 'Chìa Khóa Rèn Ngọc Hiếm' }
};

function v18TodayStr() {
  const d = new Date(Date.now() + 7 * 3600 * 1000); // VN UTC+7
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}

function v18CheckRate(req, limitPerMin) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
  const now = Date.now();
  const arr = (_v18RateMap.get(ip) || []).filter(ts => now - ts < 60000);
  if (arr.length >= limitPerMin) return false;
  arr.push(now);
  _v18RateMap.set(ip, arr);
  return true;
}

function ensureV18(u) {
  if (!u.v18 || typeof u.v18 !== 'object') {
    u.v18 = {
      v: 18,
      essence: 180,
      talents: { atk: 0, hp: 0, mana: 0, crit: 0, life: 0, luck: 0 },
      relics: [
        { uid: 'r_init_1', slot: 'fire',  set: 'dragon', rarity: 'rare', lv: 1 },
        { uid: 'r_init_2', slot: 'stone', set: 'light',  rarity: 'rare', lv: 1 }
      ],
      equipped: { fire: 'r_init_1', stone: 'r_init_2', wind: null, moon: null },
      towerFloor: 1,
      towerBest: 0,
      dailyDate: v18TodayStr(),
      dailyProg: {},
      dailyClaimed: {},
      totalWins: 0,
      totalMatches: 0
    };
  }
  const s = u.v18;
  if (!s.talents) s.talents = { atk: 0, hp: 0, mana: 0, crit: 0, life: 0, luck: 0 };
  if (!Array.isArray(s.relics)) s.relics = [];
  if (!s.equipped) s.equipped = { fire: null, stone: null, wind: null, moon: null };
  if (s.dailyDate !== v18TodayStr()) {
    s.dailyDate = v18TodayStr();
    s.dailyProg = {};
    s.dailyClaimed = {};
  }
  return s;
}

function v18RelicVal(r) {
  const rar = V18_RARITIES.find(x => x.id === r.rarity) || V18_RARITIES[0];
  return Math.round((8 + (r.lv || 0) * 3.5) * rar.mult);
}

function v18ForgeRelic(minRarity) {
  const slot = V18_RELIC_SLOTS[crypto.randomInt(0, V18_RELIC_SLOTS.length)];
  const set  = V18_RELIC_SETS[crypto.randomInt(0, V18_RELIC_SETS.length)];
  let rarity = minRarity || 'common';
  if (!minRarity) {
    const tot = V18_RARITIES.reduce((a, b) => a + b.weight, 0);
    let roll = crypto.randomInt(0, tot);
    for (const r of V18_RARITIES) {
      roll -= r.weight;
      if (roll < 0) { rarity = r.id; break; }
    }
  }
  return {
    uid: 'r_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex'),
    slot, set, rarity, lv: 0
  };
}

function v18AddDaily(s, id, delta) {
  const def = V18_DAILY_DEFS.find(x => x.id === id);
  if (!def) return;
  s.dailyProg[id] = Math.min(def.target, (s.dailyProg[id] || 0) + (delta || 1));
}

function v18CalcCP(u) {
  const s = ensureV18(u);
  const t = s.talents;
  let cp = 1200 + (s.towerBest || 0) * 65;
  cp += (t.atk || 0) * 60 + (t.hp || 0) * 87 + (t.mana || 0) * 48 + (t.crit || 0) * 90 + (t.life || 0) * 98 + (t.luck || 0) * 20;
  for (const sl of V18_RELIC_SLOTS) {
    const r = s.relics.find(x => x.uid === s.equipped[sl]);
    if (r) cp += v18RelicVal(r) * 14;
  }
  return Math.round(cp);
}

function v18SignTicket(matchId, user, nonce, mode) {
  return crypto.createHmac('sha256', V18_HMAC_SECRET)
    .update(`${matchId}|${user}|${nonce}|${mode}`)
    .digest('hex');
}

function v18View(u) {
  const s = ensureV18(u);
  return Object.assign({}, s, {
    gold: Math.floor(u.gold || 0),
    cp: v18CalcCP(u),
    serverTime: Date.now()
  });
}

// Cleanup expired battle sessions every 5 minutes
setInterval(() => {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [k, v] of _v18ActiveMatches.entries()) {
    if (v.startedAt < cutoff) _v18ActiveMatches.delete(k);
  }
}, 5 * 60 * 1000).unref();

// --- V17/V18 AUTHORITATIVE ROUTES ---
Object.assign(routes, {
  '/api/battle/start': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const mode = String(b.mode || 'pvp').slice(0, 32);
    const squad = Array.isArray(b.squad) ? b.squad.slice(0, 6).map(x => String(x).slice(0, 40)) : ['Kiếm dài'];
    const matchId = 'm_' + Date.now().toString(36) + '_' + crypto.randomBytes(6).toString('hex');
    const nonce = crypto.randomBytes(12).toString('hex');
    const ticket = v18SignTicket(matchId, a.u.name, nonce, mode);
    _v18ActiveMatches.set(matchId, { user: a.u.name, mode, squad, nonce, startedAt: Date.now(), used: false });
    send(res, 200, { matchId, nonce, ticket, mode, serverTime: Date.now() });
  },

  '/api/battle/submit': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const matchId = String(b.matchId || '');
    const nonce = String(b.nonce || '');
    const ticket = String(b.ticket || '');
    const sess = _v18ActiveMatches.get(matchId);
    if (!sess || sess.used || sess.user !== a.u.name || sess.nonce !== nonce) {
      return fail(res, 403, 'Phiên trận đấu không hợp lệ hoặc đã được sử dụng');
    }
    const expected = v18SignTicket(matchId, a.u.name, nonce, sess.mode);
    if (ticket !== expected) return fail(res, 403, 'Chữ ký xác thực trận đấu không khớp');

    const elapsedSec = (Date.now() - sess.startedAt) / 1000;
    const durationSec = Number(b.durationSec) || 0;
    const damageDealt = Math.max(0, Math.floor(Number(b.damageDealt) || 0));
    if (elapsedSec < 1.0 || durationSec < 1.0) {
      return fail(res, 400, 'Thời gian trận đấu quá ngắn (nghi vấn tăng tốc bất thường)');
    }
    if (damageDealt > 500000) {
      return fail(res, 400, 'Sát thương vượt ngưỡng hợp lệ của máy chủ');
    }

    sess.used = true;
    const s = ensureV18(a.u);
    const won = !!b.won;
    s.totalMatches = (s.totalMatches || 0) + 1;
    v18AddDaily(s, 'dq_match', 1);

    const luckMult = 1 + ((s.talents.luck || 0) * 6) / 100;
    const rwGold = Math.round((won ? 45 : 15) * luckMult);
    const rwEss  = Math.round((won ? 18 : 6)  * luckMult);
    const rwTidal = won ? 2 : 1;
    if (won) {
      s.totalWins = (s.totalWins || 0) + 1;
      v18AddDaily(s, 'dq_win', 1);
    }
    a.u.gold = Math.floor((a.u.gold || 0) + rwGold);
    s.essence = Math.min(999999, (s.essence || 0) + rwEss);
    save();
    send(res, 200, {
      verified: true,
      won,
      reward: { gold: rwGold, essence: rwEss, tidalEssence: rwTidal },
      v18: v18View(a.u)
    });
  },

  '/api/currency/spend': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const itemId = String(b.itemId || '');
    const cfg = V18_SHOP_SPEND[itemId];
    if (!cfg) return fail(res, 400, 'Vật phẩm chi tiêu không hợp lệ');
    if ((a.u.gold || 0) < cfg.gold) return fail(res, 400, 'Không đủ Vàng');
    const s = ensureV18(a.u);
    a.u.gold = Math.floor((a.u.gold || 0) - cfg.gold);
    let extra = {};
    if (cfg.giveEssence) {
      s.essence = Math.min(999999, (s.essence || 0) + cfg.giveEssence);
      extra.essenceGained = cfg.giveEssence;
    }
    if (cfg.forgeMinRarity) {
      const nr = v18ForgeRelic(cfg.forgeMinRarity);
      s.relics.push(nr);
      v18AddDaily(s, 'dq_relic', 1);
      extra.relic = nr;
    }
    save();
    send(res, 200, Object.assign({ ok: true, itemId, gold: a.u.gold, v18: v18View(a.u) }, extra));
  },

  '/api/v18/state': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    send(res, 200, { ok: true, version: 'V18.0', v18: v18View(a.u) });
  },

  '/api/v18/talent/upgrade': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const tid = String(b.talentId || '');
    const def = V18_TALENTS[tid];
    if (!def) return fail(res, 400, 'Nhánh Tinh Bàn không hợp lệ');
    const s = ensureV18(a.u);
    const lv = s.talents[tid] || 0;
    if (lv >= def.max) return fail(res, 400, 'Nhánh Tinh Bàn đã đạt cấp tối đa');
    const cost = def.baseCost + lv * def.step;
    if (s.essence < cost) return fail(res, 400, 'Chưa đủ Tinh Hoa Thiên Nguyên');
    s.essence -= cost;
    s.talents[tid] = lv + 1;
    v18AddDaily(s, 'dq_talent', 1);
    save();
    send(res, 200, { ok: true, talentId: tid, level: s.talents[tid], cost, v18: v18View(a.u) });
  },

  '/api/v18/talent/reset': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    let refund = 0;
    for (const [tid, def] of Object.entries(V18_TALENTS)) {
      const lv = s.talents[tid] || 0;
      for (let i = 0; i < lv; i++) refund += def.baseCost + i * def.step;
      s.talents[tid] = 0;
    }
    s.essence = Math.min(999999, (s.essence || 0) + refund);
    save();
    send(res, 200, { ok: true, refund, v18: v18View(a.u) });
  },

  '/api/v18/relic/forge': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    if (s.essence < 35) return fail(res, 400, 'Cần 35 Tinh Hoa để Rèn Ngọc Cổ Ngữ');
    if (s.relics.length >= 120) return fail(res, 400, 'Kho Ngọc đã đầy (120/120), hãy rã bớt Ngọc Thường');
    s.essence -= 35;
    const relic = v18ForgeRelic(null);
    s.relics.push(relic);
    v18AddDaily(s, 'dq_relic', 1);
    save();
    send(res, 200, { ok: true, relic, v18: v18View(a.u) });
  },

  '/api/v18/relic/equip': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    if (b.auto) {
      for (const sl of V18_RELIC_SLOTS) {
        const best = s.relics.filter(r => r.slot === sl).sort((x, y) => v18RelicVal(y) - v18RelicVal(x))[0];
        if (best) s.equipped[sl] = best.uid;
      }
      save();
      return send(res, 200, { ok: true, auto: true, v18: v18View(a.u) });
    }
    const uid = String(b.uid || '');
    const r = s.relics.find(x => x.uid === uid);
    if (!r) return fail(res, 404, 'Không tìm thấy Ngọc Cổ Ngữ');
    s.equipped[r.slot] = r.uid;
    save();
    send(res, 200, { ok: true, slot: r.slot, uid: r.uid, v18: v18View(a.u) });
  },

  '/api/v18/relic/enhance': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    const uid = String(b.uid || '');
    const r = s.relics.find(x => x.uid === uid);
    if (!r) return fail(res, 404, 'Không tìm thấy Ngọc Cổ Ngữ');
    if ((r.lv || 0) >= 10) return fail(res, 400, 'Ngọc đã đạt cấp tối đa (+10)');
    const cost = 20 + (r.lv || 0) * 15;
    if (s.essence < cost) return fail(res, 400, 'Chưa đủ Tinh Hoa để cường hóa');
    s.essence -= cost;
    r.lv = (r.lv || 0) + 1;
    v18AddDaily(s, 'dq_relic', 1);
    save();
    send(res, 200, { ok: true, relic: r, cost, v18: v18View(a.u) });
  },

  '/api/v18/relic/salvage': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    const eqSet = new Set(Object.values(s.equipped || {}));
    const keep = [];
    let count = 0, gain = 0;
    for (const r of s.relics) {
      if (r.rarity === 'common' && !eqSet.has(r.uid)) { count++; gain += 15; }
      else keep.push(r);
    }
    s.relics = keep;
    s.essence = Math.min(999999, (s.essence || 0) + gain);
    save();
    send(res, 200, { ok: true, salvaged: count, essenceGained: gain, v18: v18View(a.u) });
  },

  '/api/v18/tower/claim': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    const fl = Math.floor(Number(b.floor) || 0);
    if (fl < 1 || fl > 50 || fl !== s.towerFloor) {
      return fail(res, 400, 'Chỉ có thể nhận thưởng cho tầng hiện tại (' + s.towerFloor + ')');
    }
    const isBoss = fl % 5 === 0;
    const luckMult = 1 + ((s.talents.luck || 0) * 6) / 100;
    const rwGold = Math.round((75 + fl * 18 + (isBoss ? 150 : 0)) * luckMult);
    const rwEss  = Math.round((30 + fl * 6  + (isBoss ? 60  : 0)) * luckMult);
    a.u.gold = Math.floor((a.u.gold || 0) + rwGold);
    s.essence = Math.min(999999, (s.essence || 0) + rwEss);
    if (fl > s.towerBest) s.towerBest = fl;
    if (s.towerFloor < 50) s.towerFloor = fl + 1;
    let bonusRelic = null;
    if (isBoss) {
      bonusRelic = v18ForgeRelic(fl >= 20 ? 'epic' : 'rare');
      s.relics.push(bonusRelic);
    }
    v18AddDaily(s, 'dq_tower', 1);
    save();
    send(res, 200, { ok: true, floor: fl, reward: { gold: rwGold, essence: rwEss, bonusRelic }, v18: v18View(a.u) });
  },

  '/api/v18/quest/claim': async (req, res, b) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    const list = b.claimAll ? V18_DAILY_DEFS : V18_DAILY_DEFS.filter(q => q.id === String(b.id || ''));
    let rwGold = 0, rwEss = 0, claimed = [];
    for (const q of list) {
      if ((s.dailyProg[q.id] || 0) >= q.target && !s.dailyClaimed[q.id]) {
        s.dailyClaimed[q.id] = true;
        rwGold += q.rwGold;
        rwEss += q.rwEss;
        claimed.push(q.id);
      }
    }
    if (!claimed.length) return fail(res, 400, 'Chưa có nhiệm vụ nào đủ điều kiện nhận thưởng');
    a.u.gold = Math.floor((a.u.gold || 0) + rwGold);
    s.essence = Math.min(999999, (s.essence || 0) + rwEss);
    save();
    send(res, 200, { ok: true, claimed, reward: { gold: rwGold, essence: rwEss }, v18: v18View(a.u) });
  },

  '/api/v18/anime/watched': async (req, res) => {
    const a = auth(req);
    if (!a) return fail(res, 401, 'Phiên đăng nhập đã hết hạn');
    const s = ensureV18(a.u);
    v18AddDaily(s, 'dq_anime', 1);
    save();
    send(res, 200, { ok: true, v18: v18View(a.u) });
  }
});

async function startServer() {
  await loadDb();
  migrateRules();
  weeklyCheck();
  payNowOnce();
  setInterval(weeklyCheck, 60000);
  http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    const pathname = req.url.split('?')[0];
    if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('ok');
    }
    if (req.method === 'GET' && pathname === '/api/health') {
      return send(res, 200, {
        ok: true,
        name: 'Weapon Ball Arena · Thánh Điện Hắc Kim',
        version: 'V18.0',
        uptimeSec: Math.round(process.uptime()),
        users: Object.keys(db.users || {}).length,
        endpoints: Object.keys(routes).length
      });
    }
    if (req.method === 'GET' && pathname === '/game') {
      const gameHtml = path.join(__dirname, 'Weapon_Ball_Arena_Thanh_Dien_Hac_Kim.html');
      if (fs.existsSync(gameHtml)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return fs.createReadStream(gameHtml).pipe(res);
      }
    }
    if (req.method === 'GET' && pathname === '/api/catalog') {
      return routes['/api/catalog'](req, res, {});
    }
    const rlLimit = (pathname === '/api/login' || pathname === '/api/register') ? 25 : 160;
    if (!v18CheckRate(req, rlLimit)) return fail(res, 429, 'Quá nhiều yêu cầu, vui lòng thử lại sau 1 phút');
    weeklyCheck();
    const handler = routes[pathname];
    if (req.method !== 'POST' || !handler) return fail(res, 404, 'Không tìm thấy');
    try {
      const body = await readBody(req);
      await handler(req, res, body);
    } catch (e) {
      fail(res, 400, e.message || 'Lỗi máy chủ');
    }
  }).listen(PORT, () => console.log('Weapon Ball Arena server chạy tại cổng ' + PORT));
}
startServer().catch(e => { console.error(e.message); process.exit(1); });
