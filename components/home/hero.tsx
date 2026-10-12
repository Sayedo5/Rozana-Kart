import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, ArrowRight, Truck, PackageCheck } from 'lucide-react'
import { Reveal } from '@/components/ui/reveal'
import { DELIVERY } from '@/lib/constants'
import { formatPKR } from '@/lib/format'
export function Hero() {
  return (
    <section className="border-b border-line bg-[#eeeae2]">
      <div className="shell grid items-center gap-8 py-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-12">
        <Reveal>
          <div className="max-w-xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[.2em] text-primary">
              The everyday edit · Pakistan
            </p>
            <h1 className="font-display text-[clamp(2.6rem,5.5vw,5rem)] font-bold leading-[1.03] tracking-[-.055em] text-primary">
              Good style.
              <br />
              Great everyday.<span className="text-[#24867c]"> Yours.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-ink-muted">
              Find your next favourite. Considered fashion, fresh footwear and the little details
              that make the day your own.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/search" className="btn-primary">
                Explore the collection <ArrowUpRight size={18} />
              </Link>
              <Link href="/women" className="btn-ghost">
                The women&apos;s edit <ArrowRight size={16} />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 border-t border-primary/15 pt-5 text-xs font-medium text-primary">
              <span className="flex items-center gap-2">
                <Truck size={17} />
                Free delivery over {formatPKR(DELIVERY.freeAbove)}
              </span>
              <span className="flex items-center gap-2">
                <PackageCheck size={17} />
                Cash on delivery
              </span>
            </div>
          </div>
        </Reveal>
        <div className="relative min-w-0">
          <div className="relative aspect-[4/4.1] overflow-hidden rounded-[1.75rem] bg-[#dedccf]">
            <Image
              src="/photography/editorial.webp"
              alt="Yellow matching outfit from the everyday collection"
              fill
              priority
              sizes="(min-width:1024px) 48vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/55 to-transparent p-6 text-white">
              <div>
                <p className="text-xs uppercase tracking-[.2em]">A brighter kind of everyday</p>
                <p className="mt-2 font-display text-2xl font-semibold">The weekend wardrobe</p>
              </div>
              <Link
                href="/product/yellow-lounge-set"
                aria-label="Shop the yellow lounge set"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-primary"
              >
                <ArrowUpRight size={23} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
