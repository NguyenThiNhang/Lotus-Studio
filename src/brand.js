/* Lotus Studio — dữ liệu nhận diện hai thị trường (BRAND.md). Mỗi thị trường: bảng màu, font, câu chữ, mùa lễ, logo, kiểu WhatsApp.
   setMarket(id) gán lại các biến toàn cục mà engine (studio.js, gen.js) đọc lúc vẽ: THEMES, FONTS, FONT_IDS, LINES, SUBS, TOPS, SEASONS. */

/* Địa chỉ Worker Lotus Bot (worker/). Rỗng → app ẩn nút gọi bot, vẫn tải PPTX và có hướng dẫn. Quản trị điền sau khi deploy. */
const LOTUS_BOT_URL = 'https://lotus-bot.tmviet98.workers.dev';

const FONT_SETS = {
  serif: { head: '400 {s}px Alice, Georgia, serif', sub: 'italic 400 {s}px "UTM Avo", Jost, Arial, sans-serif', upper: true },
  sans: { head: '700 {s}px "UTM Avo", Jost, Arial, sans-serif', sub: 'italic 400 {s}px Alice, Georgia, serif', upper: true },
  script: { head: '400 {s}px "Amoresa Aged", "Great Vibes", cursive', sub: '400 {s}px "UTM Avo", Jost, Arial, sans-serif', upper: false },
  editorial: { head: '400 {s}px Alice, Georgia, serif', sub: '400 {s}px "UTM Avo", Jost, Arial, sans-serif', upper: false },
};
const th = (id, name, paper, ink, accent, font, dark) => ({ id, name, paper, ink, accent, font, ...(dark ? { dark: true } : {}) });

// ---------- US – "Colorful Creative Boutique" ----------
const US_LINES = ['FOR BRANDS ONLY', 'FROM SKETCH TO REALITY', 'WHY BRANDS CHOOSE LOTUS SMOCK', 'WHOLESALE SMOCKED CHILDRENSWEAR', 'HAND SMOCKED IN VIETNAM', 'FREE 2D MOCK-UP', 'LOW MOQ · 20 PCS/STYLE', 'READY TO SHIP', 'NEW ARRIVALS', 'CUSTOM YOUR COLLECTION', 'PRODUCTION DETAILS', 'WHOLESALE SHIPMENTS', 'CUSTOMER FEEDBACK', 'THIS OR THAT', 'YOUR DESIGN TEAM'];
const US_SUBS = ['Low MOQs · Factory-direct · Free 2D mock-ups', 'Let your boutique bloom', 'Handcrafted with the spirit of a mother', 'From sketch to reality in 45–60 days', 'lotussmock.com'];
const US_TOPS = ['For Brands Only', 'New Collection', 'Ready To Ship', 'Made To Order'];
const US_DAILY = ['lotus', 'white', 'pink', 'bubblegum', 'raspberry', 'butter', 'sky', 'mint', 'lavender', 'peach', 'navy'];
const US = {
  id: 'us', name: 'US', flag: '🇺🇸', logo: 'pink', logoOnDark: 'white', footer: 'LOTUS SMOCK FACTORY', waStyle: 'pill',
  fonts: FONT_SETS, fontIds: ['serif', 'serif', 'sans', 'script', 'editorial'],
  themes: [
    th('lotus', 'Lotus kem', '#FDFAF0', '#D3215C', '#FD87BE', 'serif'), th('white', 'Trắng', '#FFFFFF', '#D3215C', '#DB2260', 'serif'), th('pink', 'Hồng phấn', '#FDE3EE', '#D3215C', '#DB2260', 'serif'),
    th('bubblegum', 'Hồng kẹo', '#FD87BE', '#FFFFFF', '#FDFAF0', 'sans', true), th('raspberry', 'Mâm xôi', '#D3215C', '#FFFFFF', '#FDE3EE', 'serif', true), th('butter', 'Vàng bơ', '#FFF4CC', '#D3215C', '#E39B2D', 'sans'),
    th('sky', 'Xanh trời', '#DCEEF9', '#1F4E8C', '#D3215C', 'serif'), th('mint', 'Bạc hà', '#DFF3E6', '#2E7D4F', '#D3215C', 'sans'), th('lavender', 'Tím nhạt', '#ECE4F7', '#6B4FA0', '#D3215C', 'serif'),
    th('peach', 'Đào', '#FDE4D4', '#C9552C', '#D3215C', 'serif'), th('navy', 'Navy', '#011E46', '#FFFFFF', '#FD87BE', 'serif', true),
    th('valentine', 'Valentine', '#FBE0E6', '#C8102E', '#D3215C', 'script'), th('shamrock', 'St. Patrick', '#E3F2E1', '#1E7A3C', '#D3215C', 'sans'), th('easter', 'Easter', '#F3EAF9', '#7A5AA8', '#F2A4C0', 'serif'),
    th('july', '4th of July', '#FFFFFF', '#B22234', '#1F3F8C', 'sans'), th('school', 'Back to School', '#FFF7D6', '#B5452A', '#1F3F8C', 'sans'), th('summer', 'Mùa hè', '#E6F6F8', '#0B7A8A', '#F2B33D', 'sans'),
    th('halloween', 'Halloween', '#FBEFE0', '#2B2B2B', '#E8741E', 'serif'), th('xmas', 'Giáng sinh', '#F8F1E7', '#9E1B1B', '#2E6B3A', 'serif'), th('xmasred', 'Đỏ Noel', '#B5262E', '#FFFFFF', '#F8F1E7', 'serif', true),
  ],
  lines: US_LINES, subs: US_SUBS, tops: US_TOPS,
  seasons: {
    all: { name: 'Hằng ngày', pals: US_DAILY, motifs: ['lotus', 'flower', 'bow', 'dot', 'heart', 'pearl'], heads: US_LINES, subs: US_SUBS, tops: US_TOPS },
    valentine: { name: 'Valentine', pals: ['valentine', 'pink', 'white', 'lotus'], motifs: ['heart', 'bow', 'lotus'], heads: ['VALENTINE COLLECTION', 'SMOCKED WITH LOVE', 'LOVE IN EVERY STITCH'], subs: ['Plan your Valentine drop early', 'Hand smocked with love'], tops: ['Valentine’s Day', 'New Collection'] },
    stpatrick: { name: 'St. Patrick', pals: ['shamrock', 'mint', 'white'], motifs: ['shamrock', 'dot'], heads: ['ST. PATRICK’S DAY COLLECTION', 'LUCKY LITTLE LOOKS'], subs: ['Hand smocked shamrocks', 'Let your boutique bloom'], tops: ['St. Patrick’s Day', 'New Collection'] },
    easter: { name: 'Easter', pals: ['easter', 'lavender', 'butter', 'mint', 'pink'], motifs: ['egg', 'bunny', 'tulip', 'flower'], heads: ['EASTER COLLECTION', 'BUNNIES & BLOOMS', 'SPRING SMOCKED STYLES'], subs: ['Plan your Easter drop early', 'Hand smocked for spring'], tops: ['Easter', 'Spring Collection'] },
    mother: { name: 'Mother’s Day', pals: ['pink', 'lotus', 'peach', 'white'], motifs: ['lotus', 'flower', 'heart'], heads: ['MOTHER’S DAY COLLECTION', 'MAMA & MINI'], subs: ['Handcrafted with the spirit of a mother', 'Matching sets, made by hand'], tops: ['Mother’s Day', 'New Collection'] },
    july4: { name: 'Fourth of July', pals: ['july', 'sky', 'white'], motifs: ['star', 'flag', 'bunting'], heads: ['FOURTH OF JULY COLLECTION', 'PATRIOTIC SMOCKED STYLES', 'RED, WHITE & SMOCKED'], subs: ['Plan your patriotic drop early', 'Hand smocked in Vietnam'], tops: ['4th of July', 'New Collection'] },
    summer: { name: 'Mùa hè', pals: ['summer', 'butter', 'sky', 'mint', 'peach'], motifs: ['sun', 'flower', 'dot'], heads: ['SUMMER COLLECTION', 'SUNNY SMOCKED STYLES'], subs: ['Hand smocked for summer', 'Let your boutique bloom'], tops: ['Summer', 'New Collection'] },
    school: { name: 'Back to School', pals: ['school', 'butter', 'sky'], motifs: ['apple', 'star', 'dot'], heads: ['BACK TO SCHOOL COLLECTION', 'FIRST DAY LOOKS'], subs: ['Plan your back-to-school drop early', 'Hand smocked in Vietnam'], tops: ['Back to School', 'New Collection'] },
    halloween: { name: 'Halloween', pals: ['halloween', 'peach', 'navy'], motifs: ['pumpkin', 'star', 'bow'], heads: ['HALLOWEEN COLLECTION', 'LITTLE PUMPKINS', 'SPOOKY SWEET SMOCKING'], subs: ['Hand smocked pumpkins', 'Plan your Halloween drop early'], tops: ['Halloween', 'New Collection'] },
    christmas: { name: 'Giáng sinh', pals: ['xmas', 'xmasred', 'mint', 'navy'], motifs: ['star', 'snow', 'bow', 'tree'], heads: ['CHRISTMAS COLLECTION', 'HOLIDAY SMOCKED STYLES', 'MERRY & SMOCKED'], subs: ['Plan your holiday drop early', 'Hand smocked with love'], tops: ['Merry Christmas', 'Holiday Collection'] },
  },
};

// ---------- UK/EU – "Bright Heritage Editorial" ----------
const UK_LINES = ['Traditional Hand-Smocked Childrenswear', 'The Art of Hand Embroidery', 'Made by Hand in Vietnam', 'For UK & European Boutiques', 'Notes From the Workshop', 'Q&A', 'How To Order', 'New Collection', 'Ready To Ship', 'Free 2D Mock-Up', 'MOQ 20 Pieces per Style', 'Lead Time 45–60 Days', 'Sizes NB–12Y', 'In Her Own Words', 'Sourcing Routes'];
const UK_SUBS = ['Exclusively for UK & European boutiques', 'Hand smocked, hand embroidered, heirloom made', 'Taffeta, petticoats & Peter Pan collars', 'Diamond smocking, floral & geometric', 'lotussmock.com'];
const UK_TOPS = ['Est. 2010 · Vietnam', 'New Collection', 'Notes', 'Q&A'];
const UK_DAILY = ['heritage', 'white', 'ivory', 'navy', 'burgundy', 'olive', 'sage', 'powder', 'blush', 'gold', 'linen'];
const UK = {
  id: 'uk', name: 'UK', flag: '🇬🇧', logo: 'navy', logoOnDark: 'gold', footer: 'LOTUS SMOCK FACTORY', waStyle: 'line',
  fonts: FONT_SETS, fontIds: ['script', 'script', 'editorial', 'serif', 'sans'],
  themes: [
    th('heritage', 'Kem di sản', '#FDFAF0', '#011E46', '#F0C485', 'script'), th('white', 'Trắng', '#FFFFFF', '#011E46', '#F0C485', 'script'), th('ivory', 'Ngà', '#F7F1E6', '#011E46', '#B98E4C', 'serif'),
    th('navy', 'Navy', '#011E46', '#FFFFFF', '#F0C485', 'script', true), th('burgundy', 'Đỏ rượu', '#79000D', '#FDFAF0', '#F0C485', 'script', true), th('olive', 'Ô liu', '#4C4D3B', '#FDFAF0', '#F0C485', 'serif', true),
    th('sage', 'Xanh xám', '#E9EDE3', '#011E46', '#4C4D3B', 'serif'), th('powder', 'Xanh phấn', '#E4ECF4', '#011E46', '#79000D', 'script'), th('blush', 'Hồng nhạt', '#F7E6E6', '#011E46', '#79000D', 'script'),
    th('gold', 'Vàng nhạt', '#FBEFD9', '#011E46', '#79000D', 'serif'), th('linen', 'Vải lanh', '#EFE9DF', '#4C4D3B', '#011E46', 'serif'),
    th('valentine', 'Valentine', '#F9E6E8', '#79000D', '#011E46', 'script'), th('spring', 'Xuân / Easter', '#EEF4E6', '#4C4D3B', '#F0C485', 'script'), th('summer', 'Mùa hè', '#E7F1F4', '#011E46', '#F0C485', 'serif'),
    th('autumn', 'Thu', '#F5EADB', '#79000D', '#4C4D3B', 'serif'), th('halloween', 'Halloween', '#F3EBE0', '#2B2B2B', '#C9772B', 'serif'), th('xmas', 'Giáng sinh', '#F4ECE4', '#79000D', '#2F5D3A', 'script'),
    th('xmasnavy', 'Noel navy', '#011E46', '#FDFAF0', '#F0C485', 'script', true),
  ],
  lines: UK_LINES, subs: UK_SUBS, tops: UK_TOPS,
  seasons: {
    all: { name: 'Hằng ngày', pals: UK_DAILY, motifs: ['lotus', 'pearl', 'lace', 'bow', 'sprig', 'dot'], heads: UK_LINES, subs: UK_SUBS, tops: UK_TOPS },
    valentine: { name: 'Valentine', pals: ['valentine', 'blush', 'white'], motifs: ['heart', 'bow', 'pearl'], heads: ['Valentine Collection', 'With Love, by Hand'], subs: ['Hand smocked hearts', 'Heirloom made'], tops: ['Valentine’s', 'New Collection'] },
    easter: { name: 'Spring & Easter', pals: ['spring', 'sage', 'blush', 'powder'], motifs: ['tulip', 'egg', 'sprig', 'bunny'], heads: ['Spring Collection', 'Easter Dresses', 'A Spring Note'], subs: ['Taffeta, petticoats & Peter Pan collars', 'Hand smocked for spring'], tops: ['Spring', 'Easter'] },
    mother: { name: 'Mothering Sunday', pals: ['blush', 'gold', 'heritage'], motifs: ['lotus', 'flower', 'pearl'], heads: ['Mothering Sunday', 'Mama & Me'], subs: ['Heirloom made, by hand', 'Matching sets for the day'], tops: ['Mothering Sunday', 'New Collection'] },
    summer: { name: 'Mùa hè', pals: ['summer', 'powder', 'white', 'sage'], motifs: ['sun', 'sprig', 'dot'], heads: ['Summer Collection', 'Light Cotton Smocking'], subs: ['Hand smocked for summer', 'Exclusively for UK & European boutiques'], tops: ['Summer', 'New Collection'] },
    autumn: { name: 'Thu', pals: ['autumn', 'olive', 'gold'], motifs: ['leaf', 'sprig', 'bow'], heads: ['Autumn Collection', 'Heritage Checks & Corduroy'], subs: ['Hand smocked for autumn', 'Heirloom made'], tops: ['Autumn', 'New Collection'] },
    halloween: { name: 'Halloween', pals: ['halloween', 'autumn'], motifs: ['pumpkin', 'star', 'leaf'], heads: ['Halloween Collection', 'Little Pumpkins'], subs: ['Hand smocked pumpkins', 'Heirloom made'], tops: ['Halloween', 'New Collection'] },
    christmas: { name: 'Giáng sinh', pals: ['xmas', 'xmasnavy', 'burgundy', 'olive'], motifs: ['star', 'snow', 'tree', 'bow'], heads: ['Christmas Collection', 'Festive Smocked Dresses', 'A Christmas Note'], subs: ['Plan your Christmas collection early', 'Hand smocked, heirloom made'], tops: ['Christmas', 'Festive Collection'] },
  },
};

/** Dòng WhatsApp in lên ảnh: US "Ms. Tên +84…" (không tên thì chỉ số), UK "whatsapp: +84…". Số rỗng → ''. */
function waText(market, name, number) {
  number = (number || '').trim(); if (!number) return '';
  if (market.waStyle === 'line') return 'whatsapp: ' + number;
  name = (name || '').trim(); return (name ? 'Ms. ' + name + ' ' : '') + number;
}

const MARKETS = { us: US, uk: UK };
const MARKET_IDS = ['us', 'uk'];
let MARKET, THEMES, FONTS, FONT_IDS, LINES, SUBS, TOPS, SEASONS;
/** Chọn thị trường: gán lại các biến toàn cục mà engine đọc lúc vẽ. Trả về market đã chọn (us nếu id lạ). */
function setMarket(id) {
  const m = MARKETS[id] || MARKETS.us;
  MARKET = m; THEMES = m.themes; FONTS = m.fonts; FONT_IDS = m.fontIds; LINES = m.lines; SUBS = m.subs; TOPS = m.tops; SEASONS = m.seasons;
  return m;
}
setMarket('us');
