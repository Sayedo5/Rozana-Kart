'use client'

import Image from 'next/image'

import {
  Boxes,
  Check,
  Edit3,
  Eye,
  FileEdit,
  ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { AdminProduct, ProductInput } from '@/lib/commerce/types'
import { useAdmin, useSection } from './admin-context'
import { label, money } from './api'
import {
  Badge,
  Confirm,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PanelHeading,
  SearchField,
  TableWrap,
} from './ui'
import styles from './admin.module.css'

const categories: ProductInput['category'][] = [
  'men',
  'women',
  'kids',
  'shoes',
  'bags',
  'accessories',
]
const genders: ProductInput['gender'][] = ['men', 'women', 'unisex', 'kids']
function split(value: FormDataEntryValue | null, separator = /[,\n]/) {
  return Array.from(
    new Set(
      String(value ?? '')
        .split(separator)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  )
}
function optionalNumber(value: FormDataEntryValue | null) {
  return String(value ?? '').trim() === '' ? null : Number(value)
}

function ProductEditor({ product, close }: { product: AdminProduct | null; close: () => void }) {
  const { busy, perform } = useAdmin()
  const [error, setError] = useState('')
  const [review, setReview] = useState<ProductInput | null>(null)
  async function save(input: ProductInput) {
    const result = await perform(
      product
        ? { action: 'updateProduct', id: product.id, product: input }
        : { action: 'createProduct', product: input },
      product ? 'Product changes saved.' : 'Product draft created. Review and publish when ready.',
    )
    if (result) close()
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    const sizes = product?.sizes ?? split(data.get('sizes'))
    const colors = product?.colors ?? split(data.get('colors'))
    const stock = Number(data.get('stock'))
    const input: ProductInput = {
      name: String(data.get('name')).trim(),
      slug: String(data.get('slug')).trim(),
      category: String(data.get('category')) as ProductInput['category'],
      subcategory: String(data.get('subcategory')).trim(),
      gender: String(data.get('gender')) as ProductInput['gender'],
      description: String(data.get('description')).trim(),
      material: String(data.get('material')).trim(),
      images: split(data.get('images'), /\n/),
      sizes,
      colors,
      sellingPrice: Number(data.get('sellingPrice')),
      compareAtPrice: optionalNumber(data.get('compareAtPrice')),
      purchasePrice: optionalNumber(data.get('purchasePrice')),
      supplierId: String(data.get('supplierId') ?? '').trim() || null,
      featured: data.get('featured') === 'on',
      trending: data.get('trending') === 'on',
      deliveryEstimateDays: [Number(data.get('deliveryFrom')), Number(data.get('deliveryTo'))],
      status: product?.status ?? 'draft',
      ...(!product
        ? { variants: sizes.flatMap((size) => colors.map((color) => ({ size, color, stock }))) }
        : {}),
    }
    if (!sizes.length || !colors.length) {
      setError('Add at least one size and one colour. Use “One size” when appropriate.')
      return
    }
    if (input.deliveryEstimateDays[1] < input.deliveryEstimateDays[0]) {
      setError('The delivery end day must be the same as or later than the start day.')
      return
    }
    if (
      input.images.some(
        (image) => !/^https:\/\/[^\s<>]+$/.test(image) && !/^\/(?!\/)[^\s<>]*$/.test(image),
      )
    ) {
      setError('Images must use an HTTPS URL or a local path beginning with a single slash.')
      return
    }
    if (
      input.images.length > 12 ||
      sizes.length > 30 ||
      colors.length > 30 ||
      sizes.length * colors.length > 300
    ) {
      setError('Use up to 12 photos, 30 sizes, 30 colours and 300 variant combinations.')
      return
    }
    if (
      input.compareAtPrice !== null &&
      input.compareAtPrice !== undefined &&
      input.compareAtPrice <= input.sellingPrice
    ) {
      setError('The compare-at price must be higher than the selling price, or left empty.')
      return
    }
    if (product?.status === 'active') setReview(input)
    else await save(input)
  }
  return (
    <Modal
      title={product ? 'Edit product' : 'Create a product draft'}
      description={
        product
          ? 'Update catalog details. Variant inventory is managed separately.'
          : 'Prepare your product privately, then publish it to the storefront.'
      }
      onClose={close}
      wide
    >
      {review && (
        <>
          <p className={`${styles.info} ${styles.warning}`}>
            This product is live. Confirm these changes before updating the storefront.
          </p>
          <TableWrap label="Product change review">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  <th scope="col">Before</th>
                  <th scope="col">After</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Name</td>
                  <td>{product?.name}</td>
                  <td>{review.name}</td>
                </tr>
                <tr>
                  <td>Selling price</td>
                  <td>{money(product?.sellingPrice ?? 0)}</td>
                  <td>{money(review.sellingPrice)}</td>
                </tr>
                <tr>
                  <td>Category</td>
                  <td>{label(product?.category ?? '')}</td>
                  <td>{label(review.category)}</td>
                </tr>
                <tr>
                  <td>Photos</td>
                  <td>{product?.images.length}</td>
                  <td>{review.images.length}</td>
                </tr>
              </tbody>
            </table>
          </TableWrap>
          <p className={styles.caption}>
            All submitted catalog fields will be saved. Existing variant stock is preserved.
          </p>
          <div className={styles.dialogActions}>
            <button
              className={styles.secondaryButton}
              onClick={() => setReview(null)}
              disabled={busy}
            >
              Back to editing
            </button>
            <button className={styles.primaryButton} onClick={() => save(review)} disabled={busy}>
              {busy ? <Loader2 size={16} className={styles.spin} /> : <Check size={16} />}Confirm
              live update
            </button>
          </div>
        </>
      )}
      <form onSubmit={submit} hidden={!!review}>
        {product?.status === 'active' && (
          <p className={`${styles.info} ${styles.warning}`}>
            This product is visible to customers. You’ll review changes before saving. Move it to
            draft from the product list if you want to prepare edits privately.
          </p>
        )}
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
        <div className={styles.formGrid}>
          <Field label="Product name">
            <input name="name" required maxLength={160} defaultValue={product?.name} />
          </Field>
          <Field label="Product URL slug" hint="Lowercase letters, numbers and hyphens.">
            <input
              name="slug"
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              maxLength={140}
              defaultValue={product?.slug}
              placeholder="classic-cotton-kurta"
            />
          </Field>
          <Field label="Category">
            <select name="category" defaultValue={product?.category ?? 'men'}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {label(category)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subcategory">
            <input
              name="subcategory"
              required
              maxLength={80}
              defaultValue={product?.subcategory}
              placeholder="kurta"
            />
          </Field>
          <Field label="Gender">
            <select name="gender" defaultValue={product?.gender ?? 'unisex'}>
              {genders.map((gender) => (
                <option key={gender} value={gender}>
                  {label(gender)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Material">
            <input
              name="material"
              required
              maxLength={500}
              defaultValue={product?.material}
              placeholder="Cotton"
            />
          </Field>
          <Field label="Selling price · PKR (Rs.)">
            <input
              type="number"
              name="sellingPrice"
              min={1}
              max={1000000}
              step={1}
              required
              defaultValue={product?.sellingPrice}
            />
          </Field>
          <Field label="Compare-at price · PKR (Rs.)" hint="Optional original price for a sale.">
            <input
              type="number"
              name="compareAtPrice"
              min={1}
              max={1000000}
              step={1}
              defaultValue={product?.compareAtPrice}
            />
          </Field>
          <Field label="Purchase cost · PKR (Rs.)" hint="Only visible to administrators.">
            <input
              type="number"
              name="purchasePrice"
              min={0}
              max={1000000}
              step={1}
              defaultValue={product?.purchasePrice}
            />
          </Field>
          <Field label="Supplier ID" hint="Optional internal reference.">
            <input name="supplierId" maxLength={100} defaultValue={product?.supplierId} />
          </Field>
          <div className={styles.fullWidth}>
            <Field label="Description">
              <textarea
                name="description"
                required
                maxLength={5000}
                rows={4}
                defaultValue={product?.description}
              />
            </Field>
          </div>
          <div className={styles.fullWidth}>
            <Field
              label="Real product photo URLs or paths"
              hint="One per line. Use your actual product photographs; the first is the cover."
            >
              <textarea
                name="images"
                required
                rows={3}
                defaultValue={product?.images.join('\n')}
                placeholder="/products/product-photo.jpg"
              />
            </Field>
          </div>
          <Field label="Delivery from · working days">
            <input
              name="deliveryFrom"
              type="number"
              min={1}
              max={60}
              step={1}
              required
              defaultValue={product?.deliveryEstimateDays[0] ?? 3}
            />
          </Field>
          <Field label="Delivery to · working days">
            <input
              name="deliveryTo"
              type="number"
              min={1}
              max={60}
              step={1}
              required
              defaultValue={product?.deliveryEstimateDays[1] ?? 5}
            />
          </Field>
          <Field
            label="Sizes"
            hint={
              product
                ? 'Existing variant sizes. Use stock controls to adjust inventory.'
                : 'Comma-separated; use One size for unsized items.'
            }
          >
            <input
              name="sizes"
              required
              readOnly={!!product}
              defaultValue={product?.sizes.join(', ')}
              placeholder="S, M, L"
            />
          </Field>
          <Field label="Colours" hint="Comma-separated.">
            <input
              name="colors"
              required
              readOnly={!!product}
              defaultValue={product?.colors.join(', ')}
              placeholder="Navy, Ivory"
            />
          </Field>
          {!product && (
            <Field
              label="Initial stock per size / colour"
              hint="Creates every size and colour combination."
            >
              <input
                type="number"
                name="stock"
                min={0}
                max={1000000}
                step={1}
                required
                defaultValue={0}
              />
            </Field>
          )}
          <div className={`${styles.actions} ${styles.fullWidth}`}>
            <label className={styles.checkField}>
              <input type="checkbox" name="featured" defaultChecked={product?.featured} />
              Featured product
            </label>
            <label className={styles.checkField}>
              <input type="checkbox" name="trending" defaultChecked={product?.trending} />
              Trending product
            </label>
          </div>
        </div>
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondaryButton} onClick={close} disabled={busy}>
            Cancel
          </button>
          <button className={styles.primaryButton} disabled={busy}>
            {busy ? <Loader2 size={16} className={styles.spin} /> : <Check size={16} />}
            {product?.status === 'active'
              ? 'Review live changes'
              : product
                ? 'Save draft changes'
                : 'Create draft'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function StockEditor({ product, close }: { product: AdminProduct; close: () => void }) {
  const { perform, busy } = useAdmin()
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? '')
  const [delta, setDelta] = useState('')
  const variant = product.variants.find((item) => item.id === variantId)
  const after = (variant?.stock ?? 0) + Number(delta)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!variant || !Number.isInteger(Number(delta)) || Number(delta) === 0 || after < 0) return
    if (
      await perform(
        {
          action: 'adjustStock',
          variantId,
          delta: Number(delta),
          reason: String(data.get('reason')).trim(),
        },
        'Variant stock updated.',
      )
    )
      close()
  }
  return (
    <Modal title="Adjust variant stock" description={product.name} onClose={close}>
      {!product.variants.length ? (
        <EmptyState
          title="No variants available"
          description="The server has not returned inventory variants for this product."
        />
      ) : (
        <form onSubmit={submit}>
          <div className={styles.settingsFields}>
            <Field label="Size / colour">
              <select value={variantId} onChange={(event) => setVariantId(event.target.value)}>
                {product.variants.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.size} / {item.color} · {item.stock} in stock
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Stock adjustment"
              hint="Use a positive number to add stock or a negative number to remove it."
            >
              <input
                type="number"
                value={delta}
                onChange={(event) => setDelta(event.target.value)}
                step={1}
                required
                placeholder="+5 or -2"
              />
            </Field>
            <Field label="Reason for adjustment">
              <textarea
                name="reason"
                required
                minLength={3}
                maxLength={500}
                placeholder="New stock received, damaged stock, inventory correction…"
              />
            </Field>
          </div>
          <dl className={styles.summaryList}>
            <div>
              <dt>Current stock</dt>
              <dd>{variant?.stock}</dd>
            </div>
            <div>
              <dt>Stock after adjustment</dt>
              <dd>{Number.isFinite(after) ? after : '—'}</dd>
            </div>
          </dl>
          {after < 0 && (
            <p className={styles.formError} role="alert">
              Stock cannot be negative.
            </p>
          )}
          <div className={styles.dialogActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={close}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              className={styles.primaryButton}
              disabled={busy || !variant || !delta || Number(delta) === 0 || after < 0}
            >
              Save adjustment
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

export function ProductsPanel() {
  const query = useSection('products')
  const { busy, perform } = useAdmin()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [editor, setEditor] = useState<AdminProduct | 'new' | null>(null)
  const [stock, setStock] = useState<AdminProduct | null>(null)
  const [publication, setPublication] = useState<AdminProduct | null>(null)
  const filtered =
    query.data?.products.filter(
      (product) =>
        (status === 'all' || product.status === status) &&
        `${product.name} ${product.slug} ${product.id} ${product.category}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) ?? []
  async function publish() {
    if (!publication) return
    if (
      await perform(
        {
          action: publication.status === 'draft' ? 'publishProduct' : 'draftProduct',
          id: publication.id,
        },
        publication.status === 'draft'
          ? 'Product published to the storefront.'
          : 'Product moved to draft.',
      )
    )
      setPublication(null)
  }
  return (
    <>
      <PanelHeading
        eyebrow="Catalog & inventory"
        title="Products"
        description="Manage real product details, publication and size-by-colour stock."
        actions={
          <>
            <button
              className={styles.secondaryButton}
              onClick={query.refresh}
              disabled={query.loading}
              aria-label="Refresh products"
            >
              <RefreshCw size={15} />
            </button>
            <button className={styles.primaryButton} onClick={() => setEditor('new')}>
              <Plus size={16} />
              Add product
            </button>
          </>
        }
      />
      <section className={styles.card}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarFilters}>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search products, IDs or category"
              label="Search products"
            />
            <label>
              <span className={styles.srOnly}>Product status</span>
              <select
                className={styles.select}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="active">Published</option>
                <option value="draft">Drafts</option>
              </select>
            </label>
          </div>
          <span className={styles.count}>{filtered.length} products</span>
        </div>
        {query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : query.loading ? (
          <LoadingState />
        ) : !filtered.length ? (
          <EmptyState
            title={
              search || status !== 'all' ? 'No matching products' : 'Your catalog is ready to grow'
            }
            description={
              search || status !== 'all'
                ? 'Try another search or status filter.'
                : 'Create a draft with your product photos, PKR price and variant inventory.'
            }
            action={
              !search && status === 'all' ? (
                <button className={styles.primaryButton} onClick={() => setEditor('new')}>
                  <Plus size={16} />
                  Create a product
                </button>
              ) : undefined
            }
          />
        ) : (
          <TableWrap label="Products">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category</th>
                  <th scope="col">Price · PKR</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Status</th>
                  <th scope="col">Manage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className={styles.productCell}>
                        {product.images[0] ? (
                          <Image
                            src={product.images[0]}
                            alt=""
                            width={44}
                            height={52}
                            loading="lazy"
                            unoptimized
                          />
                        ) : (
                          <span className={styles.imageFallback}>
                            <ImageIcon size={18} />
                          </span>
                        )}
                        <div>
                          <strong>{product.name}</strong>
                          <small>{product.id}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {label(product.category)}
                      <small>{product.subcategory}</small>
                    </td>
                    <td>
                      <strong>{money(product.sellingPrice)}</strong>
                      {product.compareAtPrice && (
                        <small>
                          <s>{money(product.compareAtPrice)}</s>
                        </small>
                      )}
                    </td>
                    <td>
                      <strong>{product.stockTotal}</strong>
                      <small>{product.variants.length} variants</small>
                    </td>
                    <td>
                      <Badge value={product.status} />
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <button
                          className={styles.textButton}
                          onClick={() => setEditor(product)}
                          aria-label={`Edit ${product.name}`}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          className={styles.textButton}
                          onClick={() => setStock(product)}
                          aria-label={`Adjust stock for ${product.name}`}
                        >
                          <Boxes size={14} />
                          Stock
                        </button>
                        <button
                          className={styles.textButton}
                          onClick={() => setPublication(product)}
                          aria-label={`${product.status === 'draft' ? 'Publish' : 'Move to draft'} ${product.name}`}
                        >
                          {product.status === 'draft' ? <Eye size={14} /> : <FileEdit size={14} />}
                          {product.status === 'draft' ? 'Publish' : 'Draft'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </section>
      {editor && (
        <ProductEditor product={editor === 'new' ? null : editor} close={() => setEditor(null)} />
      )}
      {stock && <StockEditor product={stock} close={() => setStock(null)} />}
      {publication && (
        <Confirm
          title={
            publication.status === 'draft' ? 'Publish this product?' : 'Move this product to draft?'
          }
          description={
            publication.status === 'draft'
              ? 'Customers will be able to view and order this product on the storefront.'
              : 'This product will be hidden from the public catalog. Existing orders keep their original details.'
          }
          onClose={() => setPublication(null)}
          onConfirm={publish}
          busy={busy}
          confirmLabel={publication.status === 'draft' ? 'Publish product' : 'Move to draft'}
        >
          <dl className={styles.summaryList}>
            <div>
              <dt>Product</dt>
              <dd>{publication.name}</dd>
            </div>
            <div>
              <dt>Selling price · PKR</dt>
              <dd>{money(publication.sellingPrice)}</dd>
            </div>
            <div>
              <dt>Real product photos</dt>
              <dd>{publication.images.length}</dd>
            </div>
            <div>
              <dt>Available stock</dt>
              <dd>
                {publication.stockTotal} across {publication.variants.length} variants
              </dd>
            </div>
          </dl>
        </Confirm>
      )}
    </>
  )
}
