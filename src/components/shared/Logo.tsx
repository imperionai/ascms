// src/components/shared/Logo.tsx
// Arjuna Badminton Club logo component — used across all portals

import Image from 'next/image'

interface LogoProps {
  width?: number
  height?: number
  className?: string
}

export default function Logo({ width = 160, height = 100, className }: LogoProps) {
  return (
    <Image
      src="/logo/abc_logo.jpg"
      alt="Arjuna Badminton Club"
      width={width}
      height={height}
      className={className}
      priority
    />
  )
}