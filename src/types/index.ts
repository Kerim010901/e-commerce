/**
 * Domain model shared by the UI, the mock data layer and (later) the FastAPI backend.
 * Field names intentionally mirror the planned REST/JSON contract (camelCase on the wire).
 */

export type Lang = 'tk' | 'ru' | 'en';
export type LocalizedText = Record<Lang, string>;

export type Unit = 'kg' | 'g' | 'l' | 'ml' | 'pcs';
export type ProductTag = 'organic' | 'local' | 'vegan' | 'glutenFree' | 'new' | 'farm';
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type ProductStatus = 'active' | 'draft';

export interface Nutrition {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  storage: LocalizedText;
  sortOrder: number;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  origin: LocalizedText;
  description: LocalizedText;
  featured: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: LocalizedText;
  description: LocalizedText;
  categoryId: string;
  brandId: string;
  supplierId?: string;
  images: string[];
  /** Regular shelf price in TMT for one selling unit. */
  price: number;
  /** Optional promotion, percent off the regular price. */
  discountPercent?: number;
  unit: Unit;
  unitSize: number;
  stock: number;
  lowStockThreshold: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  origin: LocalizedText;
  shelfLifeDays: number;
  storage?: LocalizedText;
  nutrition?: Nutrition;
  tags: ProductTag[];
  seasons: Season[];
  status: ProductStatus;
  createdAt: string;
}

export interface Recipe {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  image: string;
  minutes: number;
  servings: number;
  difficulty: 'easy' | 'medium';
  ingredients: { productId: string; quantity: number; note: LocalizedText }[];
  pantry: LocalizedText[];
  steps: LocalizedText[];
}

export interface SeasonalCollection {
  season: Season;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  image: string;
  productIds: string[];
}

export type Role = 'customer' | 'staff' | 'admin';
export type Permission =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'suppliers'
  | 'orders'
  | 'customers'
  | 'delivery'
  | 'payments'
  | 'coupons'
  | 'reviews'
  | 'reports'
  | 'staff'
  | 'settings';

export interface StaffRole {
  id: string;
  name: LocalizedText;
  permissions: Permission[];
  system?: boolean;
}

export interface Address {
  id: string;
  label: string;
  zoneId: string;
  district: string;
  street: string;
  house: string;
  apartment?: string;
  note?: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  role: Role;
  staffRoleId?: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
  status: 'active' | 'blocked';
  addresses: Address[];
  loyaltyPoints: number;
  marketingOptIn: boolean;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export type OrderStatus = 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cash' | 'card_on_delivery' | 'online_card';
export type PaymentStatus = 'unpaid' | 'awaiting' | 'paid' | 'refunded';
export type SubstitutionPreference = 'similar' | 'call' | 'remove';

export interface OrderItem {
  productId: string;
  name: LocalizedText;
  image: string;
  unit: Unit;
  unitSize: number;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
}

export interface OrderAddress {
  zoneId: string;
  district: string;
  street: string;
  house: string;
  apartment?: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  userId?: string;
  customer: { name: string; phone: string; email?: string };
  items: OrderItem[];
  subtotal: number;
  savings: number;
  couponCode?: string;
  couponDiscount: number;
  pointsRedeemed: number;
  pointsDiscount: number;
  deliveryFee: number;
  total: number;
  address: OrderAddress;
  delivery: { date: string; slotId: string; courierId?: string };
  payment: { method: PaymentMethod; status: PaymentStatus; cardBrand?: string; cardLast4?: string; reference?: string };
  substitution: SubstitutionPreference;
  notes?: string;
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
  pointsEarned: number;
  createdAt: string;
}

export type CouponType = 'percent' | 'fixed' | 'free_delivery';

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrder: number;
  expiresAt?: string;
  usageLimit?: number;
  usedCount: number;
  active: boolean;
  description: LocalizedText;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  status: 'published' | 'pending' | 'hidden';
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  categoryIds: string[];
  leadTimeDays: number;
  rating: number;
  status: 'active' | 'paused';
}

export interface InventoryMovement {
  id: string;
  productId: string;
  delta: number;
  reason: 'restock' | 'sale' | 'adjustment' | 'return' | 'writeoff';
  note?: string;
  at: string;
  by?: string;
}

export interface PointsEntry {
  id: string;
  userId: string;
  delta: number;
  reason: 'order' | 'redeem' | 'welcome' | 'refund' | 'adjustment';
  orderNumber?: string;
  at: string;
}

export interface AppNotification {
  id: string;
  /** A user id, or the audience `admin` for back-office alerts. */
  audience: string;
  type: 'order' | 'promo' | 'system' | 'stock';
  /** Translation key + params so notifications re-render in the active language. */
  key: string;
  params?: Record<string, string | number>;
  link?: string;
  createdAt: string;
  read: boolean;
}

export type ListFrequency = 'none' | 'weekly' | 'biweekly' | 'monthly';

export interface ShoppingList {
  id: string;
  userId: string;
  name: string;
  items: { productId: string; quantity: number }[];
  frequency: ListFrequency;
  nextDate?: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
  status: 'new' | 'answered';
}

export interface Subscriber {
  email: string;
  createdAt: string;
}

export interface DeliveryZone {
  id: string;
  name: LocalizedText;
  fee: number;
  freeFrom: number;
  sameDay: boolean;
  active: boolean;
}

export interface TimeSlot {
  id: string;
  from: string;
  to: string;
  capacity: number;
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  email: string;
  address: LocalizedText;
  workingHours: LocalizedText;
  announcement: LocalizedText;
  zones: DeliveryZone[];
  slots: TimeSlot[];
  loyalty: { pointsPerTmt: number; pointValue: number; welcomeBonus: number; maxRedeemPercent: number };
  lowStockThreshold: number;
  sameDayCutoffHours: number;
}

export interface Database {
  version: number;
  seededAt: string;
  categories: Category[];
  brands: Brand[];
  products: Product[];
  suppliers: Supplier[];
  users: User[];
  staffRoles: StaffRole[];
  orders: Order[];
  coupons: Coupon[];
  reviews: Review[];
  notifications: AppNotification[];
  shoppingLists: ShoppingList[];
  inventoryLog: InventoryMovement[];
  pointsLedger: PointsEntry[];
  messages: ContactMessage[];
  subscribers: Subscriber[];
  settings: StoreSettings;
  counters: { order: number };
}

export interface CartLine {
  productId: string;
  quantity: number;
}
