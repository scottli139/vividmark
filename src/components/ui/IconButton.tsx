import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'

export type IconButtonVariant = 'ghost' | 'secondary' | 'danger'
export type IconButtonSize = 'xs' | 'sm' | 'md'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  'aria-label': string
  variant?: IconButtonVariant
  size?: IconButtonSize
  /** 激活态（如状态栏侧栏开关），用于切换强调色文字 */
  active?: boolean
}

const sizeClasses: Record<IconButtonSize, string> = {
  xs: 'h-control-xs w-control-xs rounded',
  sm: 'h-control-sm w-control-sm rounded-md',
  md: 'h-control-md w-control-md rounded-md',
}

function variantClass(variant: IconButtonVariant, active: boolean): string {
  if (variant === 'secondary') {
    return `border border-border bg-background hover:bg-hover ${active ? 'text-accent' : 'text-foreground'}`
  }
  if (variant === 'danger') {
    return 'text-secondary hover:bg-danger hover:text-on-accent'
  }
  return `hover:bg-hover ${active ? 'text-accent' : 'text-secondary hover:text-foreground'}`
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = 'ghost', size = 'sm', active = false, type = 'button', className = '', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 items-center justify-center transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 ${variantClass(variant, active)} ${sizeClasses[size]} ${className}`}
      {...props}
    />
  )
})
