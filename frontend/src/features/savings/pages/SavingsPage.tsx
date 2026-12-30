import { PiggyBank, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useToast } from '../../../components/feedback'
import { PageHeader } from '../../../components/layout'
import { BrutalistButton, ConfirmDialog, EmptyState, Field, HardCard, TextInput } from '../../../components/ui'
import { useIncomeTrends } from '../../../data/hooks'
import { addDays, toDateKey } from '../../../lib/analytics'
import { formatDate, formatKsh } from '../../../lib/formatters'
import { adviceFor, loadGoals, planGoal, saveGoals, usualDailyIncome, type SavingsGoal } from '../../../lib/savings'
import { useAuth } from '../../auth/auth-context'

const readAmount = (text: string) => Math.round(Number(text.replace(/[,\s]/g, '')) * 100) / 100

export function SavingsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const trends = useIncomeTrends()
  const [goals, setGoals] = useState(() => (user ? loadGoals(user.id) : []))
  const [editing, setEditing] = useState<'new' | string | null>(null)
  const [deleting, setDeleting] = useState<SavingsGoal | null>(null)
  const today = toDateKey(new Date())
  const dailyIncome = usualDailyIncome(trends.data?.daily_breakdown ?? {}, today)

  if (!user) return null

  const change = (next: SavingsGoal[]) => {
    if (!saveGoals(user.id, next)) {
      showToast({ title: 'This phone could not save that', description: 'Its storage may be full.', variant: 'error' })
      return
    }
    setGoals(next)
    setEditing(null)
  }
  const replace = (goal: SavingsGoal) => change(goals.map((g) => (g.id === goal.id ? goal : g)))

  const total = goals.reduce((sum, goal) => sum + planGoal(goal, today).saved, 0)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        action={editing === 'new' ? undefined : <BrutalistButton icon={<Plus aria-hidden="true" size={18} />} onClick={() => setEditing('new')}>New goal</BrutalistButton>}
        backTo="/app"
        description={goals.length > 0 ? `${formatKsh(total)} put away so far.` : 'Pick something to save for and see what it takes each day.'}
        title="Savings"
      />

      {editing === 'new' ? (
        <HardCard className="p-5">
          <GoalForm onCancel={() => setEditing(null)} onSave={(goal) => change([...goals, goal])} today={today} />
        </HardCard>
      ) : null}

      {goals.length === 0 && editing !== 'new' ? (
        <EmptyState description="School fees, stock, a phone, rent. Kipato works out a daily amount and compares it with what you usually earn." icon={<PiggyBank aria-hidden="true" size={24} />} title="No goals yet" />
      ) : null}

      {goals.map((goal) =>
        editing === goal.id ? (
          <HardCard className="p-5" key={goal.id}>
            <GoalForm goal={goal} onCancel={() => setEditing(null)} onSave={replace} today={today} />
          </HardCard>
        ) : (
          <GoalCard dailyIncome={dailyIncome} goal={goal} key={goal.id} onChange={replace} onDelete={() => setDeleting(goal)} onEdit={() => setEditing(goal.id)} today={today} />
        ),
      )}

      <p className="text-xs leading-5 text-muted">
        Goals stay on this phone. Kipato does not hold the money, and lenders never see this page. They will not follow you to a new phone.
      </p>

      <ConfirmDialog
        confirmLabel="Delete goal"
        description={`This removes “${deleting?.name ?? ''}” and its history from this phone. It cannot be undone.`}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          change(goals.filter((g) => g.id !== deleting?.id))
          setDeleting(null)
        }}
        open={deleting !== null}
        title="Delete this goal?"
      />
    </div>
  )
}

interface GoalCardProps {
  goal: SavingsGoal
  today: string
  dailyIncome: number
  onChange: (goal: SavingsGoal) => void
  onEdit: () => void
  onDelete: () => void
}

function GoalCard({ goal, today, dailyIncome, onChange, onEdit, onDelete }: GoalCardProps) {
  const plan = planGoal(goal, today, dailyIncome)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string>()
  const fieldId = `deposit-${goal.id}`

  const move = (direction: 1 | -1) => {
    const value = readAmount(amount)
    if (!(value > 0) || value > 1_000_000_000) return setError('Enter an amount above zero.')
    if (direction === -1 && value > plan.saved) return setError(`There is only ${formatKsh(plan.saved)} in this goal.`)
    setError(undefined)
    setAmount('')
    onChange({
      ...goal,
      deposits: [...goal.deposits, { id: crypto.randomUUID(), amount: direction * value, date: today }],
    })
  }

  return (
    <HardCard as="article" className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words font-display text-xl font-bold tracking-tight">{goal.name}</h2>
          <p className="mt-1 text-xs text-muted">Needed by {formatDate(goal.due)}</p>
        </div>
        <p className="shrink-0 font-display text-2xl font-bold">{plan.percent}%</p>
      </div>
      <div aria-hidden="true" className="mt-3 h-4 border-2 border-ink bg-canvas">
        <div className="h-full bg-jade" style={{ width: `${plan.percent}%` }} />
      </div>
      <p className="mt-2 text-sm font-semibold">{formatKsh(plan.saved)} of {formatKsh(goal.target)}</p>
      <p className="mt-1 text-sm leading-6 text-muted">{adviceFor(plan, formatKsh)}</p>

      <form
        className="mt-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          move(1)
        }}
      >
        <Field error={error} id={fieldId} label="Amount (KSh)">
          <TextInput aria-describedby={error ? `${fieldId}-error` : undefined} aria-invalid={Boolean(error)} autoComplete="off" id={fieldId} inputMode="decimal" onChange={(event) => setAmount(event.target.value)} value={amount} />
        </Field>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <BrutalistButton type="submit">Put away</BrutalistButton>
          <BrutalistButton disabled={plan.saved <= 0} onClick={() => move(-1)} variant="outline">Take out</BrutalistButton>
        </div>
      </form>

      {goal.deposits.length > 0 ? (
        <details className="mt-4 border-t-2 border-ink/15 pt-3 text-sm">
          <summary className="min-h-8 cursor-pointer font-bold">History ({goal.deposits.length})</summary>
          <ul className="mt-2 space-y-1">
            {[...goal.deposits].reverse().map((deposit) => (
              <li className="flex items-center justify-between gap-3" key={deposit.id}>
                <span className="text-muted">{formatDate(deposit.date)}</span>
                <span className="font-display font-bold">{deposit.amount < 0 ? `Took out ${formatKsh(-deposit.amount)}` : formatKsh(deposit.amount)}</span>
                <button aria-label={`Remove ${formatKsh(Math.abs(deposit.amount))} from ${formatDate(deposit.date)}`} className="min-h-10 px-2 text-xs font-bold underline underline-offset-4" onClick={() => onChange({ ...goal, deposits: goal.deposits.filter((d) => d.id !== deposit.id) })} type="button">Remove</button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <div className="mt-3 flex gap-2">
        <BrutalistButton aria-label={`Edit ${goal.name}`} onClick={onEdit} size="sm" variant="ghost">Edit</BrutalistButton>
        <BrutalistButton aria-label={`Delete ${goal.name}`} onClick={onDelete} size="sm" variant="ghost">Delete</BrutalistButton>
      </div>
    </HardCard>
  )
}

interface GoalFormProps {
  goal?: SavingsGoal
  today: string
  onSave: (goal: SavingsGoal) => void
  onCancel: () => void
}

function GoalForm({ goal, today, onSave, onCancel }: GoalFormProps) {
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal ? String(goal.target) : '')
  const [due, setDue] = useState(goal?.due ?? '')
  const [errors, setErrors] = useState<{ name?: string; target?: string; due?: string }>({})
  const tomorrow = toDateKey(addDays(new Date(), 1))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const amount = readAmount(target)
    const found = {
      name: name.trim() ? undefined : 'Say what you are saving for.',
      target: amount > 0 && amount <= 1_000_000_000 ? undefined : 'Enter an amount above zero.',
      due: due > today ? undefined : 'Pick a day after today.',
    }
    setErrors(found)
    if (found.name || found.target || found.due) return
    onSave({ id: goal?.id ?? crypto.randomUUID(), name: name.trim(), target: amount, due, deposits: goal?.deposits ?? [] })
  }

  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      <h2 className="font-display text-xl font-bold tracking-tight">{goal ? 'Edit goal' : 'New goal'}</h2>
      <Field error={errors.name} id="goal-name" label="What for">
        <TextInput aria-describedby={errors.name ? 'goal-name-error' : undefined} aria-invalid={Boolean(errors.name)} autoFocus id="goal-name" maxLength={60} onChange={(event) => setName(event.target.value)} value={name} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field error={errors.target} id="goal-target" label="How much (KSh)">
          <TextInput aria-describedby={errors.target ? 'goal-target-error' : undefined} aria-invalid={Boolean(errors.target)} autoComplete="off" id="goal-target" inputMode="decimal" onChange={(event) => setTarget(event.target.value)} value={target} />
        </Field>
        <Field error={errors.due} id="goal-due" label="Needed by">
          <TextInput aria-describedby={errors.due ? 'goal-due-error' : undefined} aria-invalid={Boolean(errors.due)} id="goal-due" min={tomorrow} onChange={(event) => setDue(event.target.value)} type="date" value={due} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <BrutalistButton type="submit">Save goal</BrutalistButton>
        <BrutalistButton onClick={onCancel} variant="outline">Cancel</BrutalistButton>
      </div>
    </form>
  )
}
