'use client'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
export function StoreFrame({children,header,footer}:{children:ReactNode;header:ReactNode;footer:ReactNode}) {const admin=usePathname().startsWith('/admin');return <>{!admin&&header}<main id="main" className="flex-1">{children}</main>{!admin&&footer}</>}
