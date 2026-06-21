// src/components/shared/Logo.tsx
// ASC logo component — used across all portals

import Image from 'next/image'

interface LogoProps {
  width?: number
  height?: number
  className?: string
}

export default function Logo({ width = 120, height = 60, className }: LogoProps) {
  return (
    <Image
      src="/logo/asc_logo.png"
      alt="Arjuna Sports Club"
      width={width}
      height={height}
      className={className}
      priority
    />
  )
}