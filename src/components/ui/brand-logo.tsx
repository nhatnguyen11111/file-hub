interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  stacked?: boolean
  className?: string
}

const iconSizes = {
  sm: 'h-10 w-auto',
  md: 'h-12 w-auto',
  lg: 'h-20 w-auto',
}

const textSizes = {
  sm: 'h-7 w-auto',
  md: 'h-9 w-auto',
  lg: 'h-11 w-auto',
}

export function BrandLogo({ size = 'md', stacked = false, className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center ${stacked ? 'flex-col gap-2' : 'gap-2'} ${className}`}
    >
      <img
        src="/logo-icon.png"
        alt="FILEHUB"
        className={`${iconSizes[size]} object-contain mix-blend-multiply`}
      />
      <img
        src="/logo-text.png"
        alt="FILEHUB"
        className={`${textSizes[size]} object-contain mix-blend-multiply`}
      />
    </span>
  )
}
