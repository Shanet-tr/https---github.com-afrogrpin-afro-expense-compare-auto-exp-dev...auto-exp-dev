type BrandLogoProps = {
  compact?: boolean
  center?: boolean
  markSize?: number
}

export default function BrandLogo({ compact = false, center = false, markSize = 34 }: BrandLogoProps) {
  const width = compact ? markSize : Math.round(markSize * 3)

  return (
    <div className={`flex items-center ${center ? 'justify-center' : ''}`}>
      <img
        src={compact ? '/logo.svg' : '/logo-full.svg'}
        alt="Afro Expense"
        width={width}
        height={markSize}
        className="shrink-0"
      />
    </div>
  )
}
