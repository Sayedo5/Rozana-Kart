'use client'
import { motion, useReducedMotion } from 'framer-motion'
export function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={false} whileInView={reduced ? undefined : { y: [10, 0] }} viewport={{ once: true, amount: .1 }} transition={{ duration: .4, ease: 'easeOut' }}>{children}</motion.div>
}
