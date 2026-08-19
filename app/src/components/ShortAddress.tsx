import { shortenAddress } from '../lib/counter'

export function ShortAddress({
  address,
  chars = 4,
  title,
}: {
  address: string
  chars?: number
  title?: string
}) {
  return (
    <span
      className="font-mono text-xs text-ink-soft"
      title={title ?? address}
    >
      {shortenAddress(address, chars)}
    </span>
  )
}