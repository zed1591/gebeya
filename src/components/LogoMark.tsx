interface LogoMarkProps {
  size?: number
  className?: string
}

/** Crisp monochrome vector emblem for MudayHub Marketplace (scales cleanly in light & dark themes). */
export default function LogoMark({ size = 34, className }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="currentColor" />
      <path
        d="M12 27.5V14.5L20 21.5L28 14.5V27.5"
        stroke="var(--bg-card, #FFFFFF)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 11.5H26"
        stroke="var(--brand-accent, #14B8A6)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="20" cy="27.5" r="2.1" fill="var(--brand-accent, #14B8A6)" />
    </svg>
  )
}
