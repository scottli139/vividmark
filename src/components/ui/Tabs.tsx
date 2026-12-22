import type { ReactNode } from 'react'

export interface TabOption<T extends string> {
  value: T
  label: ReactNode
}

interface TabsProps<T extends string> {
  options: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
  className?: string
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
  className = '',
}: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={`flex ${className}`}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={`flex-1 px-3 py-2.5 text-xs font-medium transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus ${
              selected
                ? 'border-b-2 border-accent text-accent'
                : 'text-secondary hover:text-foreground'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
