import type {
  Address, AppNotification, Coupon, Database, InventoryMovement, Order, OrderStatus, PaymentMethod, PointsEntry,
  Product, Review, ShoppingList, StaffRole, StoreSettings, Supplier, User,
} from '@/types';
import { seedBrands, seedCategories } from './categories';
import { buildSeedProducts } from './products';
import { mockHash, seededRandom } from '@/utils/misc';
import { addDays, round2, toISODate } from '@/utils/format';

export const DB_VERSION = 3;

export const ALL_PERMISSIONS = [
  'dashboard', 'products', 'categories', 'inventory', 'suppliers', 'orders', 'customers',
  'delivery', 'payments', 'coupons', 'reviews', 'reports', 'staff', 'settings',
] as const;

export const defaultSettings: StoreSettings = {
  storeName: 'FRESORA',
  phone: '+993 12 46-80-80',
  email: 'hello@fresora.tm',
  address: {
    tk: 'Aşgabat, Bitarap Türkmenistan şaýoly, 214',
    ru: 'Ашхабад, проспект Битарап Туркменистан, 214',
    en: '214 Bitarap Türkmenistan Avenue, Ashgabat',
  },
  workingHours: { tk: 'Her gün 08:00–22:00', ru: 'Ежедневно 08:00–22:00', en: 'Daily 08:00–22:00' },
  announcement: {
    tk: '150 TMT-den ýokary sargytlara mugt eltip bermek · Aşgabatda şol günüň özünde eltip bermek',
    ru: 'Бесплатная доставка заказов от 150 TMT · Доставка в день заказа по Ашхабаду',
    en: 'Free delivery on orders over 150 TMT · Same-day delivery across Ashgabat',
  },
  zones: [
    { id: 'ashgabat', name: { tk: 'Aşgabat', ru: 'Ашхабад', en: 'Ashgabat' }, fee: 15, freeFrom: 150, sameDay: true, active: true },
    { id: 'anew', name: { tk: 'Änew', ru: 'Анев', en: 'Änew' }, fee: 20, freeFrom: 200, sameDay: true, active: true },
    { id: 'arkadag', name: { tk: 'Arkadag şäheri', ru: 'Город Аркадаг', en: 'Arkadag City' }, fee: 25, freeFrom: 250, sameDay: false, active: true },
    { id: 'gokdepe', name: { tk: 'Gökdepe', ru: 'Гёкдепе', en: 'Gökdepe' }, fee: 30, freeFrom: 300, sameDay: false, active: true },
  ],
  slots: [
    { id: 'morning', from: '09:00', to: '12:00', capacity: 10 },
    { id: 'midday', from: '12:00', to: '15:00', capacity: 12 },
    { id: 'afternoon', from: '15:00', to: '18:00', capacity: 12 },
    { id: 'evening', from: '18:00', to: '21:00', capacity: 10 },
  ],
  loyalty: { pointsPerTmt: 1, pointValue: 0.05, welcomeBonus: 100, maxRedeemPercent: 30 },
  lowStockThreshold: 10,
  sameDayCutoffHours: 2,
};

const staffRoles: StaffRole[] = [
  { id: 'role-admin', system: true, name: { tk: 'Administrator', ru: 'Администратор', en: 'Administrator' }, permissions: [...ALL_PERMISSIONS] },
  {
    id: 'role-manager', name: { tk: 'Dükan müdiri', ru: 'Управляющий магазином', en: 'Store manager' },
    permissions: ALL_PERMISSIONS.filter((p) => p !== 'staff' && p !== 'settings'),
  },
  {
    id: 'role-operator', name: { tk: 'Operator', ru: 'Оператор', en: 'Operator' },
    permissions: ['dashboard', 'orders', 'delivery', 'inventory', 'products', 'reviews', 'customers'],
  },
  { id: 'role-courier', name: { tk: 'Kurýer', ru: 'Курьер', en: 'Courier' }, permissions: ['orders', 'delivery'] },
];

const suppliers: Supplier[] = [
  { id: 'sup-kopetdag', name: 'Köpetdag Orchards', contact: 'Rahman Orazow', phone: '+993 65 21-44-10', email: 'supply@kopetdag-orchards.tm', address: 'Ahal welaýaty, Bäherden', categoryIds: ['cat-fruits'], leadTimeDays: 1, rating: 4.9, status: 'active' },
  { id: 'sup-meadow', name: 'Green Meadow Farms', contact: 'Jeren Saparowa', phone: '+993 65 33-71-02', email: 'orders@greenmeadow.tm', address: 'Daşoguz welaýaty, Gubadag', categoryIds: ['cat-vegetables', 'cat-fruits'], leadTimeDays: 1, rating: 4.8, status: 'active' },
  { id: 'sup-murgap', name: 'Murgap Dairy', contact: 'Gurban Myradow', phone: '+993 64 50-12-87', email: 'sales@murgapdairy.tm', address: 'Mary welaýaty, Murgap', categoryIds: ['cat-dairy'], leadTimeDays: 1, rating: 4.9, status: 'active' },
  { id: 'sup-steppe', name: 'Steppe Farm', contact: 'Batyr Allaberdiýew', phone: '+993 63 18-90-45', email: 'meat@steppefarm.tm', address: 'Lebap welaýaty, Saýat', categoryIds: ['cat-meat'], leadTimeDays: 2, rating: 4.7, status: 'active' },
  { id: 'sup-caspian', name: 'Caspian Catch', contact: 'Arslan Hojaýew', phone: '+993 62 77-31-09', email: 'fresh@caspiancatch.tm', address: 'Balkan welaýaty, Türkmenbaşy', categoryIds: ['cat-fish'], leadTimeDays: 2, rating: 4.6, status: 'active' },
  { id: 'sup-altyn', name: 'Altyn Bakery', contact: 'Ogulnabat Durdyýewa', phone: '+993 12 44-18-60', email: 'bakery@altyn.tm', address: 'Aşgabat, Görogly köçesi, 52', categoryIds: ['cat-bakery', 'cat-snacks'], leadTimeDays: 0, rating: 4.9, status: 'active' },
  { id: 'sup-spring', name: 'Pure Spring', contact: 'Merdan Garaýew', phone: '+993 65 60-25-31', email: 'office@purespring.tm', address: 'Ahal welaýaty, Gökdepe', categoryIds: ['cat-drinks'], leadTimeDays: 2, rating: 4.7, status: 'active' },
  { id: 'sup-oasis', name: 'Sweet Oasis', contact: 'Aýna Annaýewa', phone: '+993 61 42-73-58', email: 'hello@sweetoasis.tm', address: 'Aşgabat, Oguzhan köçesi, 18', categoryIds: ['cat-snacks'], leadTimeDays: 3, rating: 4.8, status: 'active' },
  { id: 'sup-terra', name: 'Terra Pantry Import', contact: 'Selbi Rejepowa', phone: '+993 12 39-55-14', email: 'import@terrapantry.tm', address: 'Aşgabat, Arçabil şaýoly, 77', categoryIds: ['cat-grains'], leadTimeDays: 7, rating: 4.5, status: 'active' },
  { id: 'sup-polar', name: 'Polar Fresh', contact: 'Kemal Täçmyradow', phone: '+993 63 81-04-62', email: 'orders@polarfresh.tm', address: 'Aşgabat, Andalyp köçesi, 9', categoryIds: ['cat-frozen'], leadTimeDays: 3, rating: 4.4, status: 'active' },
  { id: 'sup-nest', name: 'Clean Nest Distribution', contact: 'Maral Nurýagdyýewa', phone: '+993 65 90-36-17', email: 'b2b@cleannest.tm', address: 'Aşgabat, Magtymguly şaýoly, 140', categoryIds: ['cat-household'], leadTimeDays: 5, rating: 4.5, status: 'active' },
  { id: 'sup-global', name: 'Fresora Global Imports', contact: 'Dawut Berdiýew', phone: '+993 12 46-80-81', email: 'imports@fresora.tm', address: 'Aşgabat, Bitarap Türkmenistan şaýoly, 214', categoryIds: ['cat-fruits', 'cat-drinks', 'cat-dairy'], leadTimeDays: 10, rating: 4.6, status: 'paused' },
];

interface SeedUser { id: string; name: string; email: string; phone: string; password: string; role: User['role']; staffRoleId?: string; days: number }

const people: SeedUser[] = [
  { id: 'u-admin', name: 'Merdan Annaýew', email: 'admin@fresora.tm', phone: '+993 65 10-20-30', password: 'admin123', role: 'admin', staffRoleId: 'role-admin', days: 400 },
  { id: 'u-manager', name: 'Gülnar Ataýewa', email: 'manager@fresora.tm', phone: '+993 65 10-20-31', password: 'manager123', role: 'staff', staffRoleId: 'role-manager', days: 380 },
  { id: 'u-operator', name: 'Aýna Orazowa', email: 'staff@fresora.tm', phone: '+993 65 10-20-32', password: 'staff123', role: 'staff', staffRoleId: 'role-operator', days: 300 },
  { id: 'u-courier1', name: 'Döwlet Berdiýew', email: 'dowlet@fresora.tm', phone: '+993 65 10-20-40', password: 'courier123', role: 'staff', staffRoleId: 'role-courier', days: 250 },
  { id: 'u-courier2', name: 'Serdar Myradow', email: 'serdar@fresora.tm', phone: '+993 65 10-20-41', password: 'courier123', role: 'staff', staffRoleId: 'role-courier', days: 180 },
  { id: 'u-aylar', name: 'Aýlar Gurbanowa', email: 'aylar@mail.tm', phone: '+993 65 48-21-90', password: 'customer123', role: 'customer', days: 210 },
  { id: 'u-c2', name: 'Merjen Hojaýewa', email: 'merjen.h@mail.tm', phone: '+993 64 11-82-37', password: 'customer123', role: 'customer', days: 190 },
  { id: 'u-c3', name: 'Batyr Saparow', email: 'batyr.saparow@mail.tm', phone: '+993 63 72-15-48', password: 'customer123', role: 'customer', days: 170 },
  { id: 'u-c4', name: 'Jeren Amanowa', email: 'jeren.a@mail.tm', phone: '+993 61 29-64-03', password: 'customer123', role: 'customer', days: 160 },
  { id: 'u-c5', name: 'Kerim Nurýagdyýew', email: 'kerim.n@mail.tm', phone: '+993 65 83-40-19', password: 'customer123', role: 'customer', days: 150 },
  { id: 'u-c6', name: 'Gülşat Durdyýewa', email: 'gulshat@mail.tm', phone: '+993 62 50-77-26', password: 'customer123', role: 'customer', days: 140 },
  { id: 'u-c7', name: 'Arslan Täçmyradow', email: 'arslan.t@mail.tm', phone: '+993 65 14-38-92', password: 'customer123', role: 'customer', days: 120 },
  { id: 'u-c8', name: 'Maral Annaýewa', email: 'maral.annayewa@mail.tm', phone: '+993 64 66-09-51', password: 'customer123', role: 'customer', days: 100 },
  { id: 'u-c9', name: 'Ogulgerek Ataýewa', email: 'ogulgerek@mail.tm', phone: '+993 63 95-21-74', password: 'customer123', role: 'customer', days: 90 },
  { id: 'u-c10', name: 'Yhlas Rejepow', email: 'yhlas.r@mail.tm', phone: '+993 61 37-82-60', password: 'customer123', role: 'customer', days: 70 },
  { id: 'u-c11', name: 'Selbi Muhammedowa', email: 'selbi.m@mail.tm', phone: '+993 65 22-91-35', password: 'customer123', role: 'customer', days: 55 },
  { id: 'u-c12', name: 'Nazar Bäşimow', email: 'nazar.b@mail.tm', phone: '+993 62 84-13-07', password: 'customer123', role: 'customer', days: 30 },
];

const streets = ['Magtymguly şaýoly', 'Görogly köçesi', 'Oguzhan köçesi', 'Arçabil şaýoly', 'Bitarap Türkmenistan şaýoly', 'Andalyp köçesi', 'Atatürk köçesi', 'Garaşsyzlyk şaýoly'];
const districts = ['Köpetdag etraby', 'Berkararlyk etraby', 'Bagtyýarlyk etraby', 'Büzmeýin etraby'];

function addressFor(index: number): Address {
  return {
    id: `addr-${index}`,
    label: index % 3 === 0 ? 'Iş' : 'Öý',
    zoneId: index % 7 === 3 ? 'anew' : index % 11 === 5 ? 'arkadag' : 'ashgabat',
    district: districts[index % districts.length],
    street: streets[index % streets.length],
    house: String(10 + ((index * 7) % 90)),
    apartment: String(1 + ((index * 13) % 60)),
    isDefault: true,
  };
}

const reviewSeeds: [string, string, number, string][] = [
  ['p-red-apples', 'Merjen H.', 5, 'Örän süýji we şireli almalar, çagalarym gaty halady!'],
  ['p-red-apples', 'Андрей К.', 5, 'Хрустящие, сладкие, ни одного помятого яблока. Возьму ещё.'],
  ['p-red-apples', 'Selbi M.', 4, 'Good apples, a couple were smaller than expected but taste is great.'],
  ['p-strawberries', 'Jeren A.', 5, 'Ýertudana gaty hoşboý, ertesi günem täzeligini saklady.'],
  ['p-strawberries', 'Ольга В.', 5, 'Ароматная клубника, как с грядки. Спасибо за аккуратную упаковку!'],
  ['p-pomegranates', 'Batyr S.', 5, 'Iri we ýakut ýaly narlar. Şiresi ajaýyp.'],
  ['p-pomegranates', 'Emily R.', 5, 'The best pomegranates I have had — deep red and so sweet.'],
  ['p-farm-milk', 'Aýlar G.', 5, 'Hakyky oba süýdi ýaly tagamy bar. Her hepde sargyt edýärin.'],
  ['p-farm-milk', 'Наталья П.', 5, 'Настоящее молоко, вкус детства. Сливки собираются сверху.'],
  ['p-farm-milk', 'Kerim N.', 4, 'Tasty milk, the bottle could be easier to open.'],
  ['p-eggs', 'Gülşat D.', 5, 'Sarysy ýagty, ýumurtgalar iri. Gaty gowy.'],
  ['p-eggs', 'Тимур А.', 5, 'Крупные яйца, ни одного разбитого. Доставка вовремя.'],
  ['p-sourdough', 'Arslan T.', 5, 'Gabygy gytyrdaýar, içi ýumşak. Aşgabatda iň gowy çörek.'],
  ['p-sourdough', 'Sarah L.', 5, 'Proper sourdough with a beautiful crust. Lasts for days.'],
  ['p-croissants', 'Maral A.', 5, 'Edil Pariždäki ýaly kruassanlar!'],
  ['p-croissants', 'Ирина С.', 4, 'Очень вкусные и слоёные, хотелось бы чуть крупнее.'],
  ['p-mountain-honey', 'Ogulgerek A.', 5, 'Dag otlarynyň ysy gelýär. Hakyky bal.'],
  ['p-mountain-honey', 'Михаил Д.', 5, 'Густой ароматный мёд, не засахаривается. Рекомендую.'],
  ['p-samsa', 'Yhlas R.', 5, 'Öýde bişirilen ýaly samsa, peçde 20 minutda taýýar.'],
  ['p-samsa', 'Daniel M.', 5, 'Flaky pastry and juicy filling. Great to keep in the freezer.'],
  ['p-green-tea', 'Nazar B.', 5, 'Gök çaýyň iň gowusy, reňki we ysy ajaýyp.'],
  ['p-green-tea', 'Елена Т.', 5, 'Мягкий вкус, без горечи. Заказываю постоянно.'],
  ['p-basmati-rice', 'Merjen H.', 5, 'Palow üçin iň gowy tüwi, dänesi dänesine.'],
  ['p-ribeye', 'Batyr S.', 5, 'Mermer ýaly et, gaty ýumşak boldy.'],
  ['p-ribeye', 'James W.', 5, 'Excellent marbling, cooked beautifully medium-rare.'],
  ['p-chicken-breast', 'Jeren A.', 4, 'Täze we arassa et. Gaplamasy gowy.'],
  ['p-tomatoes', 'Selbi M.', 5, 'Hakyky pomidor tagamy! Salat üçin ajaýyp.'],
  ['p-tomatoes', 'Светлана К.', 4, 'Ароматные томаты, пара штук были мягковаты.'],
  ['p-dark-chocolate', 'Kerim N.', 5, 'Ajy şokoladyň muşdaklary üçin — örän gowy.'],
  ['p-olive-oil', 'Gülşat D.', 5, 'Zeýtun ýagy hoşboý, biraz ajyrak — hakyky extra virgin.'],
  ['p-coffee-beans', 'Arslan T.', 5, 'Fresh roast, rich chocolatey cup. My new favourite.'],
  ['p-mandarins', 'Aýlar G.', 5, 'Gaty süýji, aňsat arassalanýar. Çagalar üçin iň gowusy.'],
  ['p-mandarins', 'Олег Н.', 4, 'Сладкие, почти без косточек. Отличный выбор к Новому году.'],
  ['p-avocados', 'Maral A.', 4, 'Iki gün garaşdym, soň ajaýyp boldy.'],
  ['p-laundry-gel', 'Ogulgerek A.', 5, 'Ysy ýakymly, eşikler ýumşak.'],
  ['p-salmon-fillet', 'Kate P.', 5, 'Beautiful fillet, no bones. Please restock soon!'],
  ['p-salmon-fillet', 'Yhlas R.', 5, 'Losos gaty täze geldi, ýene garaşýarys.'],
  ['p-aged-cheese', 'Nazar B.', 5, 'Gaty peýniriň tagamy hozuňky ýaly. Şerap bilen ajaýyp.'],
  ['p-greek-yogurt', 'Ирина С.', 5, 'Густой и сливочный, как в Греции.'],
  ['p-watermelon', 'Batyr S.', 5, 'Lebap garpyzy — tomsuň iň gowy sowgady!'],
];

export function createSeedDatabase(now = new Date()): Database {
  const rand = seededRandom(20261201);
  const products = buildSeedProducts(now);
  const productById = new Map(products.map((p) => [p.id, p]));

  const users: User[] = people.map((p, i) => ({
    id: p.id,
    role: p.role,
    staffRoleId: p.staffRoleId,
    name: p.name,
    email: p.email,
    phone: p.phone,
    passwordHash: mockHash(p.password),
    createdAt: addDays(now, -p.days).toISOString(),
    status: 'active',
    addresses: p.role === 'customer' ? [addressFor(i)] : [],
    loyaltyPoints: 0,
    marketingOptIn: i % 2 === 0,
  }));
  const aylar = users.find((u) => u.id === 'u-aylar')!;
  aylar.addresses = [
    { id: 'addr-aylar-home', label: 'Öý', zoneId: 'ashgabat', district: 'Köpetdag etraby', street: 'Görogly köçesi', house: '48', apartment: '17', note: 'Domofon 17', isDefault: true },
    { id: 'addr-aylar-work', label: 'Iş', zoneId: 'ashgabat', district: 'Berkararlyk etraby', street: 'Bitarap Türkmenistan şaýoly', house: '120', apartment: '4-nji gat' },
  ];
  users.find((u) => u.id === 'u-c11')!.status = 'blocked';
  const customers = users.filter((u) => u.role === 'customer');
  const couriers = users.filter((u) => u.staffRoleId === 'role-courier');

  const coupons: Coupon[] = [
    { id: 'cp-fresh10', code: 'FRESH10', type: 'percent', value: 10, minOrder: 100, usedCount: 184, active: true,
      description: { tk: '100 TMT-den ýokary sargytlara 10% arzanladyş', ru: 'Скидка 10% на заказы от 100 TMT', en: '10% off orders over 100 TMT' } },
    { id: 'cp-welcome15', code: 'WELCOME15', type: 'percent', value: 15, minOrder: 80, usageLimit: 1000, usedCount: 327, active: true,
      description: { tk: 'Ilkinji sargydyňyza 15% arzanladyş', ru: 'Скидка 15% на первый заказ', en: '15% off your first order' } },
    { id: 'cp-freedel', code: 'FREEDEL', type: 'free_delivery', value: 0, minOrder: 60, usedCount: 96, active: true,
      expiresAt: toISODate(addDays(now, 45)),
      description: { tk: '60 TMT-den ýokary sargytlara mugt eltip bermek', ru: 'Бесплатная доставка для заказов от 60 TMT', en: 'Free delivery on orders over 60 TMT' } },
    { id: 'cp-save20', code: 'SAVE20', type: 'fixed', value: 20, minOrder: 200, usedCount: 58, active: true,
      description: { tk: '200 TMT-den ýokary sargytlara 20 TMT arzanladyş', ru: '20 TMT скидки на заказы от 200 TMT', en: '20 TMT off orders over 200 TMT' } },
    { id: 'cp-summer25', code: 'SUMMER25', type: 'percent', value: 25, minOrder: 150, usedCount: 212, active: true,
      expiresAt: toISODate(addDays(now, -70)),
      description: { tk: 'Tomus aksiýasy — 25% arzanladyş', ru: 'Летняя акция — скидка 25%', en: 'Summer sale — 25% off' } },
  ];

  // ── Orders: deterministic history for the last ~75 days so dashboards show real data.
  const weighted = products.filter((p) => p.status === 'active').flatMap((p) => Array(Math.max(1, Math.round(p.soldCount / 300))).fill(p) as Product[]);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const orders: Order[] = [];
  const ledger: PointsEntry[] = [];
  let counter = 10240;
  const slotIds = defaultSettings.slots.map((s) => s.id);

  const makeOrder = (customer: User, daysAgo: number, forcedStatus?: OrderStatus): Order => {
    counter += 1;
    const created = addDays(now, -daysAgo);
    created.setHours(8 + Math.floor(rand() * 13), Math.floor(rand() * 60), 0, 0);
    if (created > now) created.setTime(now.getTime() - 3_600_000 * (1 + rand() * 3));
    const count = 2 + Math.floor(rand() * 6);
    const chosen = new Map<string, number>();
    while (chosen.size < count) {
      const p = pick(weighted);
      if (p.stock === 0 && rand() > 0.3) continue;
      chosen.set(p.id, 1 + Math.floor(rand() * (p.unit === 'kg' || p.unit === 'pcs' ? 3 : 2)));
    }
    const items = [...chosen.entries()].map(([pid, qty]) => {
      const p = productById.get(pid)!;
      const unitPrice = round2(p.price * (1 - (p.discountPercent ?? 0) / 100));
      return { productId: pid, name: p.name, image: p.images[0], unit: p.unit, unitSize: p.unitSize, unitPrice, originalPrice: p.price, quantity: qty };
    });
    const subtotal = round2(items.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
    const savings = round2(items.reduce((s, i) => s + (i.originalPrice - i.unitPrice) * i.quantity, 0));
    const address = customer.addresses[0];
    const zone = defaultSettings.zones.find((z) => z.id === address.zoneId)!;
    let couponCode: string | undefined;
    let couponDiscount = 0;
    if (rand() < 0.18 && subtotal >= 100) {
      couponCode = 'FRESH10';
      couponDiscount = round2(subtotal * 0.1);
    }
    const deliveryFee = subtotal >= zone.freeFrom ? 0 : zone.fee;
    const total = round2(subtotal - couponDiscount + deliveryFee);
    const r = rand();
    const method: PaymentMethod = r < 0.5 ? 'cash' : r < 0.85 ? 'card_on_delivery' : 'online_card';
    let status: OrderStatus = forcedStatus ?? (daysAgo >= 2 ? (rand() < 0.06 ? 'cancelled' : 'delivered') : (['pending', 'confirmed', 'packed', 'shipped'] as OrderStatus[])[Math.floor(rand() * 4)]);
    if (daysAgo === 0 && !forcedStatus) status = rand() < 0.5 ? 'pending' : 'confirmed';
    const flow: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];
    const steps = status === 'cancelled' ? ['pending', 'cancelled'] as OrderStatus[] : flow.slice(0, flow.indexOf(status) + 1);
    const history = steps.map((s, i) => ({ status: s, at: new Date(Math.min(now.getTime(), created.getTime() + i * 3_000_000 + (s === 'delivered' ? 6 * 3_600_000 : 0))).toISOString() }));
    const deliveryDate = toISODate(addDays(created, daysAgo >= 1 ? Math.min(daysAgo, Math.floor(rand() * 2)) : 0));
    const paymentStatus = status === 'delivered' ? 'paid' : status === 'cancelled' ? (method === 'online_card' ? 'refunded' : 'unpaid') : method === 'online_card' ? 'awaiting' : 'unpaid';
    const pointsEarned = status === 'cancelled' ? 0 : Math.floor(total * defaultSettings.loyalty.pointsPerTmt);
    const number = `FR-${counter}`;
    if (pointsEarned > 0 && status === 'delivered') {
      ledger.push({ id: `pl-${number}`, userId: customer.id, delta: pointsEarned, reason: 'order', orderNumber: number, at: history[history.length - 1].at });
      customer.loyaltyPoints += pointsEarned;
    }
    return {
      id: `o-${counter}`,
      number,
      userId: customer.id,
      customer: { name: customer.name, phone: customer.phone, email: customer.email },
      items,
      subtotal,
      savings,
      couponCode,
      couponDiscount,
      pointsRedeemed: 0,
      pointsDiscount: 0,
      deliveryFee,
      total,
      address: { zoneId: address.zoneId, district: address.district, street: address.street, house: address.house, apartment: address.apartment, note: address.note },
      delivery: { date: deliveryDate, slotId: pick(slotIds), courierId: ['shipped', 'delivered'].includes(status) ? pick(couriers).id : undefined },
      payment: { method, status: paymentStatus, ...(method === 'online_card' ? { cardBrand: 'Visa', cardLast4: String(1000 + Math.floor(rand() * 8999)) } : {}) },
      substitution: (['similar', 'call', 'remove'] as const)[Math.floor(rand() * 3)],
      status,
      history,
      pointsEarned,
      createdAt: created.toISOString(),
    };
  };

  for (const c of customers) {
    ledger.push({ id: `pl-welcome-${c.id}`, userId: c.id, delta: defaultSettings.loyalty.welcomeBonus, reason: 'welcome', at: c.createdAt });
    c.loyaltyPoints += defaultSettings.loyalty.welcomeBonus;
  }
  // Busier recent weeks, a few orders per day.
  for (let day = 74; day >= 0; day--) {
    const perDay = day <= 14 ? 2 + Math.floor(rand() * 3) : 1 + Math.floor(rand() * 2);
    for (let i = 0; i < perDay; i++) {
      const customer = pick(customers.filter((c) => c.id !== 'u-aylar' && c.status === 'active'));
      orders.push(makeOrder(customer, day));
    }
  }
  // The signature customer's own history.
  [62, 41, 27, 13, 6].forEach((d) => orders.push(makeOrder(aylar, d, 'delivered')));
  orders.push(makeOrder(aylar, 0, 'shipped'));
  orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  orders.forEach((o, i) => {
    o.number = `FR-${10241 + i}`;
    o.id = `o-${10241 + i}`;
  });

  const reviews: Review[] = reviewSeeds.map(([productId, author, rating, comment], i) => ({
    id: `rv-${i + 1}`,
    productId,
    author,
    rating,
    comment,
    createdAt: addDays(now, -(3 + ((i * 5) % 80))).toISOString(),
    status: 'published',
  }));
  reviews.push(
    { id: 'rv-p1', productId: 'p-cookies', author: 'Daýanç O.', rating: 4, comment: 'Kökeler tagamly, ýöne biraz gaty süýji.', createdAt: addDays(now, -1).toISOString(), status: 'pending' },
    { id: 'rv-p2', productId: 'p-spring-water', author: 'Анна Л.', rating: 5, comment: 'Вкусная мягкая вода, удобно заказывать упаковкой.', createdAt: now.toISOString(), status: 'pending' },
  );

  const shoppingLists: ShoppingList[] = [
    { id: 'sl-weekly', userId: 'u-aylar', name: 'Hepdelik zerur harytlar', frequency: 'weekly', nextDate: toISODate(addDays(now, 3)), createdAt: addDays(now, -60).toISOString(),
      items: [{ productId: 'p-farm-milk', quantity: 2 }, { productId: 'p-eggs', quantity: 1 }, { productId: 'p-sourdough', quantity: 1 }, { productId: 'p-bananas', quantity: 1 }, { productId: 'p-tomatoes', quantity: 1 }, { productId: 'p-cucumbers', quantity: 1 }] },
    { id: 'sl-breakfast', userId: 'u-aylar', name: 'Ertirlik', frequency: 'biweekly', nextDate: toISODate(addDays(now, 9)), createdAt: addDays(now, -30).toISOString(),
      items: [{ productId: 'p-rolled-oats', quantity: 1 }, { productId: 'p-mountain-honey', quantity: 1 }, { productId: 'p-greek-yogurt', quantity: 2 }, { productId: 'p-coffee-beans', quantity: 1 }, { productId: 'p-strawberries', quantity: 1 }] },
  ];

  const inventoryLog: InventoryMovement[] = products
    .filter((_, i) => i % 3 === 0)
    .map((p, i) => ({ id: `inv-${i}`, productId: p.id, delta: 20 + ((i * 17) % 60), reason: 'restock', note: 'Weekly delivery', at: addDays(now, -(1 + (i % 12))).toISOString(), by: 'u-operator' }));

  const shipped = orders.find((o) => o.userId === 'u-aylar' && o.status === 'shipped')!;
  const notifications: AppNotification[] = [
    { id: 'n-1', audience: 'u-aylar', type: 'order', key: 'notifications.orderStatus', params: { number: shipped.number, status: 'shipped' }, link: `/account/orders/${shipped.id}`, createdAt: addDays(now, 0).toISOString(), read: false },
    { id: 'n-2', audience: 'u-aylar', type: 'promo', key: 'notifications.promoWeekly', params: { code: 'FRESH10' }, link: '/offers', createdAt: addDays(now, -2).toISOString(), read: false },
    { id: 'n-3', audience: 'u-aylar', type: 'system', key: 'notifications.listReminder', params: { name: 'Hepdelik zerur harytlar' }, link: '/account/lists', createdAt: addDays(now, -4).toISOString(), read: true },
    ...products.filter((p) => p.stock <= p.lowStockThreshold).map((p, i): AppNotification => ({
      id: `n-stock-${i}`, audience: 'admin', type: 'stock', key: p.stock === 0 ? 'notifications.outOfStock' : 'notifications.lowStock',
      params: { productId: p.id, stock: p.stock }, link: '/admin/inventory', createdAt: addDays(now, -(i % 3)).toISOString(), read: false,
    })),
  ];

  const lastOrder = orders[orders.length - 1];
  return {
    version: DB_VERSION,
    seededAt: now.toISOString(),
    categories: seedCategories,
    brands: seedBrands,
    products,
    suppliers,
    users,
    staffRoles,
    orders,
    coupons,
    reviews,
    notifications,
    shoppingLists,
    inventoryLog,
    pointsLedger: ledger,
    messages: [
      { id: 'msg-1', name: 'Bahar Orazowa', email: 'bahar.o@mail.tm', phone: '+993 65 31-20-44', subject: 'Korporatiw sargyt', message: 'Salam! Ofisimiz üçin her hepde miwe sebetlerini sargyt etmek isleýäris. Şertleriňizi iberip bilersiňizmi?', createdAt: addDays(now, -1).toISOString(), status: 'new' },
      { id: 'msg-2', name: 'Игорь Петров', email: 'igor.p@mail.tm', subject: 'Доставка в Аркадаг', message: 'Здравствуйте, доставляете ли вы в Аркадаг в выходные дни?', createdAt: addDays(now, -3).toISOString(), status: 'answered' },
    ],
    subscribers: customers.filter((c) => c.marketingOptIn).map((c) => ({ email: c.email, createdAt: c.createdAt })),
    settings: defaultSettings,
    counters: { order: Number(lastOrder.number.slice(3)) },
  };
}
