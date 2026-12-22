import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'icon'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'border border-border bg-background text-foreground hover:bg-hover',
  ghost: 'text-secondary hover:bg-hover hover:text-foreground',
  danger: 'bg-danger text-on-accent hover:bg-danger-hover',
  link: 'text-accent hover:underline',
}

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'h-control-xs px-2 text-xs',
  sm: 'h-control-sm px-3 text-xs',
  md: 'h-control-md px-4 text-sm',
  icon: 'h-control-md w-control-md px-0 text-sm',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', type = 'button', className = '', ...props },
  ref
) {
  const sizeClassesResolved = variant === 'link' ? 'h-auto px-0 text-sm' : sizeClasses[size]
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClassesResolved} ${className}`}
      {...props}
    />
  )
})
