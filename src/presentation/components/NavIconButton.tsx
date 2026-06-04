import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface NavIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  active?: boolean
  highlight?: boolean
  children: ReactNode
}

export function NavIconButton({
  label,
  active = false,
  highlight = false,
  className = '',
  children,
  ...rest
}: NavIconButtonProps) {
  return (
    <button
      type="button"
      className={`timeline-nav-icon-btn${active ? ' is-active' : ''}${highlight ? ' has-value' : ''}${className ? ` ${className}` : ''}`}
      title={label}
      aria-label={label}
      {...rest}
    >
      {children}
    </button>
  )
}
