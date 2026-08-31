import type { Supplier } from '@/lib/types'

/**
 * Supplier management is Phase 2 — there is no UI for this yet. It exists now so
 * `Product.supplierId` points at a real record and the schema doesn't have to
 * change when the admin panel arrives.
 */
export const suppliers: Supplier[] = [
  {
    id: 'sup-anarkali',
    name: 'Anarkali Textiles',
    city: 'Lahore',
    contact: '042-000-0001',
    leadTimeDays: 4,
  },
  {
    id: 'sup-bolton',
    name: 'Bolton Market Traders',
    city: 'Karachi',
    contact: '021-000-0002',
    leadTimeDays: 3,
  },
  {
    id: 'sup-qissa',
    name: 'Qissa Khwani Leather',
    city: 'Peshawar',
    contact: '091-000-0003',
    leadTimeDays: 6,
  },
  {
    id: 'sup-sialkot',
    name: 'Sialkot Craft House',
    city: 'Sialkot',
    contact: '052-000-0004',
    leadTimeDays: 5,
  },
  {
    id: 'sup-faisal',
    name: 'Faisalabad Loom Co.',
    city: 'Faisalabad',
    contact: '041-000-0005',
    leadTimeDays: 4,
  },
]
