import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

export type TextFieldSize = 'sm' | 'md'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  inputSize?: TextFieldSize
  invalid?: boolean
  leadingIcon?: ReactNode
}

const sizeClasses: Record<TextFieldSize, string> = {
  sm: 'h-control-sm px-2 text-compact',
  md: 'h-control-md px-2 text-sm',
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { inputSize = 'md', invalid = false, leadingIcon, className = '', ...props },
  ref
) {
  const input = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={`w-full rounded-md border bg-background text-foreground outline-none transition-colors duration-fast placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/20 disabled:cursor-not-allowed disabled:opacity-50 ${invalid ? 'border-danger' : 'border-border'} ${sizeClasses[inputSize]} ${leadingIcon ? 'pl-7' : ''} ${className}`}
      {...props}
    />
  )

  if (!leadingIcon) return input

  return (
    <div className="relative w-full">
      <span className="pointer-events-none absolute left-2 top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center text-muted [&>svg]:h-full [&>svg]:w-full">
        {leadingIcon}
      </span>
      {input}
    </div>
  )
})
