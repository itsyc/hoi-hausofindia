import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Track Order | HAUS OF INDIA',
  description: 'Track your HAUS OF INDIA smart TV order status and live courier shipment details.',
  alternates: {
    canonical: '/track-order',
  },
}

export default function TrackOrderLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
