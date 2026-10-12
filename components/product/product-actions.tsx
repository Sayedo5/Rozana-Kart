'use client'

import { Check, MessageCircle, ShoppingCart, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { QuantityStepper } from '@/components/ui/quantity-stepper'
import { useToast } from '@/components/ui/toast'
import { useCart } from '@/lib/cart/cart-context'
import { WHATSAPP_NUMBER } from '@/lib/constants'
import { formatPKR } from '@/lib/format'
import type { Product } from '@/lib/types'

export function ProductActions({ product }: { product: Product }) {
  const router = useRouter()
  const { addItem } = useCart()
  const { showToast } = useToast()

  const [size, setSize] = useState(product.sizes[0] ?? 'One Size')
  const [color, setColor] = useState(product.colors[0] ?? 'Default')
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const variant = product.variants?.find((v) => v.size === size && v.color === color)
  const soldOut = product.availability === 'out_of_stock' || variant?.stock === 0
  const max = Math.min(10, variant?.stock ?? 10)

  useEffect(() => () => clearTimeout(resetTimer.current), [])

  const add = () => {
    try {
      addItem({ product, size, color, quantity })
    } catch (error) {
      showToast({ message: error instanceof Error ? error.message : 'Unable to add item' })
      return
    }
    setJustAdded(true)
    clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setJustAdded(false), 2200)
    showToast({ message: `${product.name} added to cart`, href: '/cart', hrefLabel: 'View cart' })
  }

  const buyNow = () => {
    addItem({ product, size, color, quantity })
    router.push('/checkout')
  }

  const whatsappHref = () => {
    const lines = [
      `Assalam o Alaikum! I would like to order from Rozana Kart:`,
      ``,
      `Product: ${product.name}`,
      `Size: ${size}`,
      `Colour: ${color}`,
      `Quantity: ${quantity}`,
      `Price: ${formatPKR(product.sellingPrice * quantity)}`,
      ``,
      `Please confirm availability.`,
    ]
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
  }

  return (
    <div className="space-y-5">
      {product.sizes.length > 1 && (
        <fieldset>
          <legend className="text-sm font-semibold text-ink">
            Size <span className="font-normal text-ink-muted">· {size}</span>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {product.sizes.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setSize(option)}
                aria-pressed={size === option}
                className={`min-h-[44px] min-w-[52px] rounded-lg border px-3 text-sm font-semibold transition-colors ${
                  size === option
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-white text-ink hover:border-primary'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {product.colors.length > 1 && (
        <fieldset>
          <legend className="text-sm font-semibold text-ink">
            Colour <span className="font-normal text-ink-muted">· {color}</span>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {product.colors.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setColor(option)}
                aria-pressed={color === option}
                className={`min-h-[44px] rounded-lg border px-3.5 text-sm font-semibold transition-colors ${
                  color === option
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-white text-ink hover:border-primary'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <p className="text-sm font-semibold text-ink">Quantity</p>
        <div className="mt-2.5">
          <QuantityStepper value={quantity} onChange={setQuantity} max={max || 1} />
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={add}
            disabled={soldOut}
            className={`btn w-full ${
              justAdded ? 'bg-accent text-white' : 'btn-outline'
            } transition-colors`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" strokeWidth={2.5} />
                Added to cart
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </>
            )}
          </button>

          <button type="button" onClick={buyNow} disabled={soldOut} className="btn-primary w-full">
            <Zap className="h-4 w-4" />
            Buy Now
          </button>
        </div>

        {WHATSAPP_NUMBER && (
          <a
            href={whatsappHref()}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-accent w-full"
          >
            <MessageCircle className="h-4 w-4" />
            Order on WhatsApp
          </a>
        )}

        {soldOut && (
          <p className="text-sm text-ink-muted">
            This selection is out of stock. Choose another size or check back soon.
          </p>
        )}
      </div>
    </div>
  )
}
