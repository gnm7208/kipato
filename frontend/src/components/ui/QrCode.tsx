import { useMemo } from 'react'
import { encode } from 'uqr'

/** A QR code drawn as one SVG path, so it prints sharp at any size. */
export function QrCode({ value, label, className = '' }: { value: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => {
    // The two-module border is part of the code: scanners need the quiet space.
    const code = encode(value, { ecc: 'M', border: 2 })
    const cells = code.data.flatMap((row, y) =>
      row.flatMap((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : [])),
    )
    return { size: code.size, path: cells.join('') }
  }, [value])

  // Always black on white. Scanners struggle with an inverted or tinted code.
  return (
    <svg aria-label={label} className={className} role="img" shapeRendering="crispEdges" viewBox={`0 0 ${size} ${size}`}>
      <rect fill="#fff" height={size} width={size} />
      <path d={path} fill="#000" />
    </svg>
  )
}
