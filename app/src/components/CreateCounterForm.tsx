import { useState, type FormEvent } from 'react'
import { Button } from './Button'
import { Field, TextArea, TextInput } from './Field'
import { useCounterMutations } from '../hooks/useCounterMutations'

const MAX_NAME_BYTES = 32
const MAX_DESCRIPTION_BYTES = 64
const MAX_TARGET = 1_000_000n

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

export function CreateCounterForm({ onCreated }: { onCreated: () => void }) {
  const { initCounter, isSending, error } = useCounterMutations()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [end, setEnd] = useState('100')
  const [submitted, setSubmitted] = useState(false)

  const nameBytes = utf8ByteLength(name)
  const descriptionBytes = utf8ByteLength(description)

  const nameError =
    nameBytes > MAX_NAME_BYTES
      ? `Name is ${nameBytes} bytes; must be at most ${MAX_NAME_BYTES}.`
      : null
  const descriptionError =
    descriptionBytes > MAX_DESCRIPTION_BYTES
      ? `Description is ${descriptionBytes} bytes; must be at most ${MAX_DESCRIPTION_BYTES}.`
      : null
  const endError =
    end.trim() === '' || !/^[0-9]+$/.test(end.trim())
      ? 'Target must be a whole number.'
      : BigInt(end.trim()) === 0n
        ? 'Target must be greater than zero.'
        : BigInt(end.trim()) > MAX_TARGET
          ? `Target must be at most ${MAX_TARGET.toLocaleString('en-US')}.`
          : null

  const canSubmit =
    name.trim() !== '' && !nameError && !descriptionError && !endError && !isSending

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return
    setSubmitted(true)
    void initCounter({
      name: name.trim(),
      description: description.trim(),
      end: BigInt(end.trim()),
    }).then(() => {
      setName('')
      setDescription('')
      setEnd('100')
      setSubmitted(false)
      onCreated()
    }).catch(() => {
      setSubmitted(false)
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-rise flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-sm"
      noValidate
    >
      <div className="flex flex-col gap-0.5">
        <h2 className="font-display text-lg font-bold tracking-tight text-ink">Start a counter</h2>
        <p className="text-sm text-ink-soft">
          Every counter lives on chain as a PDA keyed by its name. You become the owner — only you
          can increment your counter. Legacy counters without an owner stay permissionless.
        </p>
      </div>

      <Field label="Name" error={nameError}>
        {(id) => (
          <TextInput
            id={id}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="coffee-break"
            maxLength={MAX_NAME_BYTES}
            autoComplete="off"
            spellCheck={false}
            required
          />
        )}
      </Field>

      <Field label="Description" hint={`Optional — max ${MAX_DESCRIPTION_BYTES} bytes`} error={descriptionError}>
        {(id) => (
          <TextArea
            id={id}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What are we counting toward?"
            maxLength={MAX_DESCRIPTION_BYTES}
            rows={2}
          />
        )}
      </Field>

      <Field
        label="Target count"
        hint="The counter is complete once it reaches this number."
        error={endError}
      >
        {(id) => (
          <TextInput
            id={id}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            required
          />
        )}
      </Field>

      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={!canSubmit} className="w-full">
          {isSending ? 'Creating…' : 'Create counter'}
        </Button>
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        {submitted && isSending && (
          <p className="text-sm text-ink-soft" aria-live="polite">
            Waiting for your wallet signature…
          </p>
        )}
      </div>
    </form>
  )
}
