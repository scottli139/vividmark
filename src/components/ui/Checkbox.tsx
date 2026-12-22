import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className = '', ...props },
  ref
) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm transition-colors duration-fast hover:bg-hover">
      <input
        ref={ref}
        type="checkbox"
        className={`accent-accent outline-none focus-visible:ring-2 focus-visible:ring-focus ${className}`}
        {...props}
      />
      <span>{label}</span>
    </label>
  )
})
