import { z } from 'zod'

const text = (max: number) => z.string().trim().min(1).max(max)
export const emailSchema = z.string().trim().toLowerCase().email().max(254)
export const passwordSchema = z.string().min(10).max(128)
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).strict()
export const registerSchema = z.object({ name: text(100), email: emailSchema, password: passwordSchema }).strict()
export const customerSchema = z.object({ name: text(100), phone: text(30).regex(/^[+\d()\s-]{7,30}$/), city: text(100), address: text(500) }).strict()
const id = text(100)
const money = z.number().int().min(0).max(1000000)
const variant = z.object({ size: text(60), color: text(60), stock: z.number().int().min(0).max(1000000) }).strict()
const image = z.string().max(2000).refine(value => /^\/(?!\/)[^\s<>]*$/.test(value) || /^https:\/\/[^\s<>]+$/.test(value), 'Images must use local paths or HTTPS URLs')
export const productSchema = z.object({
  slug: text(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), name: text(200),
  category: z.enum(['men','women','kids','shoes','bags','accessories']), subcategory: text(80), gender: z.enum(['men','women','unisex','kids']),
  description: text(5000), material: text(500), images: z.array(image).min(1).max(12),
  sizes: z.array(text(60)).min(1).max(30), colors: z.array(text(60)).min(1).max(30),
  sellingPrice: money.refine(value => value > 0), compareAtPrice: money.nullable().optional(),
  purchasePrice: money.nullable().optional(), supplierId: id.nullable().optional(), featured: z.boolean(), trending: z.boolean(),
  deliveryEstimateDays: z.tuple([z.number().int().min(1).max(60), z.number().int().min(1).max(60)]),
  status: z.enum(['active','draft']), variants: z.array(variant).min(1).max(300).optional(),
}).strict().refine(p => p.deliveryEstimateDays[0] <= p.deliveryEstimateDays[1], 'Invalid delivery range')
  .refine(p => new Set(p.sizes).size === p.sizes.length && new Set(p.colors).size === p.colors.length && p.sizes.length * p.colors.length <= 300, 'Duplicate or excessive variant options')
export const couponSchema = z.object({
  code: text(40).transform(value => value.toUpperCase()).pipe(z.string().regex(/^[A-Z0-9_-]+$/)), type: z.enum(['percent','fixed']),
  value: money.refine(value => value > 0), minSubtotal: money, maxDiscount: money.nullable().optional(),
  usageLimit: z.number().int().min(1).max(1000000).nullable().optional(), perUserLimit: z.number().int().min(1).max(1000), active: z.boolean(),
  startsAt: z.string().datetime().nullable().optional(), expiresAt: z.string().datetime().nullable().optional(),
}).strict().refine(c => c.type !== 'percent' || c.value <= 100, 'Percent cannot exceed 100')
  .refine(c => !c.startsAt || !c.expiresAt || c.startsAt < c.expiresAt, 'Invalid coupon dates')
const itemsSchema = z.array(z.object({ productId: id, size: text(60), color: text(60), quantity: z.number().int().min(1).max(50) }).strict()).min(1).max(50)
const couponCodeSchema = z.string().trim().max(40).transform(value => value.toUpperCase()).optional()
export const quoteSchema = z.object({ items: itemsSchema, coupon: couponCodeSchema }).strict()
export const orderSchema = z.object({
  items: itemsSchema,
  customer: customerSchema, coupon: couponCodeSchema,
  idempotencyKey: text(100).regex(/^[A-Za-z0-9_-]{8,100}$/), paymentMethod: z.enum(['cod','bank_transfer']),
}).strict()
export const accountSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('wishlist'), productId: id }).strict(),
  customerSchema.extend({ action: z.literal('address') }).strict(),
  z.object({ action: z.literal('review'), productId: id, rating: z.number().int().min(1).max(5), title: text(160), body: text(2000) }).strict(),
])
export const orderActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('cancel') }).strict(), z.object({ action: z.literal('return'), reason: text(2000) }).strict(),
])
export const settingsSchema = z.object({ storeName: text(150), supportEmail: z.union([emailSchema, z.literal('')]), bankInstructions: z.string().trim().max(2000) }).strict()
export const adminSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('createProduct'), product: productSchema }).strict(),
  z.object({ action: z.literal('updateProduct'), id, product: productSchema }).strict(),
  z.object({ action: z.literal('publishProduct'), id }).strict(), z.object({ action: z.literal('draftProduct'), id }).strict(),
  z.object({ action: z.literal('adjustStock'), variantId: id, delta: z.number().int().min(-1000000).max(1000000).refine(n => n !== 0), reason: text(500) }).strict(),
  z.object({ action: z.literal('orderStatus'), id, status: z.enum(['confirmed','packed','shipped','delivered','cancelled']), tracking: text(200).optional() }).strict(),
  z.object({ action: z.literal('recordPayment'), id, reference: text(200) }).strict(),
  z.object({ action: z.literal('createCoupon'), coupon: couponSchema }).strict(),
  z.object({ action: z.literal('updateCoupon'), id, coupon: couponSchema }).strict(), z.object({ action: z.literal('deleteCoupon'), id }).strict(),
  z.object({ action: z.literal('returnDecision'), id, decision: z.enum(['approved','rejected']), restock: z.boolean().optional(), note: z.string().trim().max(1000).optional() }).strict(),
  z.object({ action: z.literal('refundManual'), id, reference: text(200) }).strict(),
  z.object({ action: z.literal('settingsUpdate'), settings: settingsSchema }).strict(),
])
