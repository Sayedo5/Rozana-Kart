import type { Product as CatalogueProduct, OrderCustomer, Review as CatalogueReview } from '../types'

export type Role = 'customer' | 'admin'
export interface User { id: string; name: string; email: string; role: Role }
export interface Variant { id: string; size: string; color: string; stock: number }
/** Public API never includes supplier or acquisition cost. All monetary amounts are whole PKR. */
export interface Product extends Omit<CatalogueProduct, 'purchasePrice' | 'supplierId'> {
  variants: Variant[]
  stockTotal: number
}
export interface AdminProduct extends Product { purchasePrice?: number; supplierId?: string }
export type OrderStatus = 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentMethod = 'cod' | 'bank_transfer'
export type PaymentStatus = 'pending' | 'paid' | 'refunded'
export interface OrderItem {
  id: string; productId: string; variantId: string; slug: string; name: string; image: string
  size: string; color: string; quantity: number; unitPrice: number; lineTotal: number
}
export interface Order {
  id: string; userId: string; items: OrderItem[]; customer: OrderCustomer
  subtotal: number; discount: number; deliveryFee: number; total: number; currency: 'PKR'
  coupon: string | null; status: OrderStatus; paymentMethod: PaymentMethod; paymentStatus: PaymentStatus
  tracking: string | null; placedAt: string; updatedAt: string
  estimatedDelivery: { from: string; to: string }
}
export interface Address extends OrderCustomer { id: string; createdAt: string }
export type ReturnStatus = 'requested' | 'approved' | 'rejected' | 'refunded'
export interface ReturnRequest {
  id: string; orderId: string; userId: string; reason: string; status: ReturnStatus
  restocked: boolean; refundAmount: number; decisionNote: string | null; createdAt: string; updatedAt: string
}
export interface Coupon {
  id: string; code: string; type: 'percent' | 'fixed'; value: number; minSubtotal: number
  maxDiscount: number | null; usageLimit: number | null; perUserLimit: number
  usedCount: number; active: boolean; startsAt: string | null; expiresAt: string | null; createdAt: string
}
export interface StoreSettings { storeName: string; supportEmail: string; bankInstructions: string }
export interface AuditEntry {
  id: string; actorId: string | null; action: string; entityType: string; entityId: string | null
  details: Record<string, unknown>; createdAt: string
}
export interface AdminCustomer extends User { createdAt: string; orderCount: number; totalSpent: number }
export interface Overview {
  orderCount: number; revenue: number; customerCount: number; productCount: number
  pendingOrders: number; pendingReturns: number; lowStockVariants: number; recentOrders: Order[]
}
export interface AccountResponse { user: User; orders: Order[]; wishlist: Product[]; addresses: Address[]; returns: ReturnRequest[] }
export type AccountMutationResponse = AccountResponse | { review: VerifiedReview }
export interface AuthResponse { user: User }
export interface MeResponse { user: User | null }
export interface ProductsResponse { products: Product[] }
export interface OrderResponse { order: Order }
export type OrderMutationResponse = OrderResponse | { order: Order; return: ReturnRequest }
export interface ErrorResponse { error: string }
export interface CreateOrderInput {
  items: { productId: string; size: string; color: string; quantity: number }[]
  customer: OrderCustomer; coupon?: string; idempotencyKey: string; paymentMethod: PaymentMethod
}
export interface QuoteInput { items: CreateOrderInput['items']; coupon?: string }
export interface QuoteResponse { subtotal: number; discount: number; deliveryFee: number; total: number; coupon: string | null }
export interface StoreResponse { settings: StoreSettings }
export interface VerifiedReview extends CatalogueReview { productId: string; verifiedPurchase: true }
export type AccountAction = { action: 'wishlist'; productId: string } | ({ action: 'address' } & OrderCustomer)
  | { action: 'review'; productId: string; rating: number; title: string; body: string }
export interface ProductInput {
  slug: string; name: string; category: CatalogueProduct['category']; subcategory: string
  gender: CatalogueProduct['gender']; description: string; material: string; images: string[]
  sizes: string[]; colors: string[]; sellingPrice: number; compareAtPrice?: number | null
  purchasePrice?: number | null; supplierId?: string | null; featured: boolean; trending: boolean
  deliveryEstimateDays: [number, number]; status: 'active' | 'draft'
  /** Required on create; update may omit variants to preserve inventory. */
  variants?: { size: string; color: string; stock: number }[]
}
export interface CouponInput {
  code: string; type: 'percent' | 'fixed'; value: number; minSubtotal: number
  maxDiscount?: number | null; usageLimit?: number | null; perUserLimit: number
  active: boolean; startsAt?: string | null; expiresAt?: string | null
}
export type AdminAction =
  | { action: 'createProduct'; product: ProductInput }
  | { action: 'updateProduct'; id: string; product: ProductInput }
  | { action: 'publishProduct' | 'draftProduct'; id: string }
  | { action: 'adjustStock'; variantId: string; delta: number; reason: string }
  | { action: 'orderStatus'; id: string; status: OrderStatus; tracking?: string }
  | { action: 'recordPayment'; id: string; reference: string }
  | { action: 'createCoupon'; coupon: CouponInput }
  | { action: 'updateCoupon'; id: string; coupon: CouponInput }
  | { action: 'deleteCoupon'; id: string }
  | { action: 'returnDecision'; id: string; decision: 'approved' | 'rejected'; restock?: boolean; note?: string }
  | { action: 'refundManual'; id: string; reference: string }
  | { action: 'settingsUpdate'; settings: StoreSettings }
export type AdminSection = 'overview' | 'products' | 'orders' | 'customers' | 'coupons' | 'returns' | 'audit' | 'settings'
export interface AdminResponseMap {
  overview: { overview: Overview }; products: { products: AdminProduct[] }; orders: { orders: Order[] }
  customers: { customers: AdminCustomer[] }; coupons: { coupons: Coupon[] }; returns: { returns: ReturnRequest[] }
  audit: { audit: AuditEntry[] }; settings: { settings: StoreSettings }
}
export type AdminResponse = AdminResponseMap[AdminSection]
export type AdminMutationResponse = { product: AdminProduct } | { variant: Variant } | { order: Order }
  | { coupon: Coupon } | { return: ReturnRequest } | { settings: StoreSettings } | { ok: true }
export interface RatesResponse {
  base: 'USD'; quote: 'PKR'; rate: number; updatedAt: string; fetchedAt: string; cached: boolean
  attribution: string; source: string
}
export interface HealthResponse { status: 'ok'; driver: 'sqlite' | 'postgres'; schemaVersion: number }
