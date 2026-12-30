import { ChevronRight, PiggyBank } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toDateKey } from '../../../lib/analytics'
import { formatKsh } from '../../../lib/formatters'
import { adviceFor, loadGoals, nextGoal, planGoal, usualDailyIncome } from '../../../lib/savings'

interface SavingsNudgeProps {
  userId: number
  dailyBreakdown: Record<string, number>
}

/** The dashboard's one line about saving: the next goal, or an invitation to set one. */
export function SavingsNudge({ userId, dailyBreakdown }: SavingsNudgeProps) {
  const [goals] = useState(() => loadGoals(userId))
  const today = toDateKey(new Date())
  const goal = nextGoal(goals, today)
  const plan = goal ? planGoal(goal, today, usualDailyIncome(dailyBreakdown, today)) : null

  return (
    <Link className="flex items-center gap-3 border-3 border-ink bg-paper p-4 transition-colors hover:bg-sun/20" to="/app/savings">
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-ink bg-jade text-ink"><PiggyBank size={23} strokeWidth={2.3} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base font-bold leading-tight">
          {goal && plan ? `${goal.name}: ${plan.percent}% saved` : goals.length > 0 ? 'Your savings goals' : 'Save towards something'}
        </span>
        <span className="mt-1 block text-xs leading-5 text-muted">
          {plan ? adviceFor(plan, formatKsh) : goals.length > 0 ? 'See what you have put away.' : 'Fees, stock, a bigger toolbox. See what to put away each day.'}
        </span>
      </span>
      <ChevronRight aria-hidden="true" className="shrink-0" size={20} />
    </Link>
  )
}
