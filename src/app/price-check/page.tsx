import type { Metadata } from 'next';
import PriceCheckFunnel from '@/components/price-check/PriceCheckFunnel';
import { MetaPixel } from '@/components/price-check/MetaPixel';
import { getMetaLeadValueUsd } from '@/lib/meta-capi';

export const metadata: Metadata = {
  title: 'Truck Insurance Price Check: Get Your Range in Seconds',
  description:
    'Enter your DOT number to pull your FMCSA file, see your readiness score and a rough price range, and request a review from a licensed professional.',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://www.truckcoverageexperts.com/price-check' },
};

export default function PriceCheckPage() {
  const pixelId = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
  return (
    <>
      {pixelId ? <MetaPixel pixelId={pixelId} leadValue={getMetaLeadValueUsd()} /> : null}
      <PriceCheckFunnel />
    </>
  );
}
