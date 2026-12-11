import { useId } from 'react'

interface Props {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  error?: string
  placeholder?: string
  required?: boolean
  /** Single-line only. Defaults to 'text'. */
  type?: 'text' | 'email' | 'password'
  autoComplete?: string
}

export function TextField({ label, value, onChange, multiline, error, placeholder, required, type = 'text', autoComplete }: Props) {
  const id = useId()
  const errorId = `${id}-error`
  const className = `w-full rounded-xl bg-zinc-800 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-accent ${
    error ? 'ring-2 ring-danger' : ''
  }`
  const common = {
    id,
    value,
    placeholder,
    required,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? errorId : undefined,
    className,
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-zinc-400">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {multiline ? (
        <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={type} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} />
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
