'use client';

import { usePathname } from 'next/navigation';
import { Footer } from './Footer';

/**
 * The funnel pages are distraction-free: no footer, no exit links. Everywhere
 * else the footer renders as before.
 */
export function FooterGate() {
  const pathname = usePathname();
  if (pathname?.startsWith('/price-check')) return null;
  return <Footer />;
}
