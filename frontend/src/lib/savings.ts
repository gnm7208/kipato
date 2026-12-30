/**
 * Savings goals, kept on this phone.
 *
 * They never reach the server: a statement proves income, and what a worker puts
 * away is nobody else's business. Goals are stored per account, so two people
 * sharing a phone do not see each other's.
 */

import { addDays, parseDateKey, toDateKey } from './analytics'

export interface Deposit {
  id: string
  /** Negative when money was taken back out. */
  amount: number
  date: string
}

export interface SavingsGoal {
  id: string
  name: string
  target: number
  /** The day the money is needed, as YYYY-MM-DD. */
  due: string
  deposits: Deposit[]
}

export interface GoalPlan {
  saved: number
  left: number
  percent: number
  daysLeft: number
  /** What to put away each day from now to make it. Zero once reached. */
  perDay: number
  status: 'saving' | 'reached' | 'late'
  /** `perDay` as a share of a usual day's income, or null with nothing to compare. */
  incomeShare: number | null
}

const MAX_AMOUNT = 1_000_000_000
const storageKey = (userId: number) => `kipato-savings-${userId}`

const isDay = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  toDateKey(parseDateKey(value)) === value

const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= MAX_AMOUNT

/** Reads stored text, dropping anything that is not a goal rather than failing on it. */
export function parseGoals(text: string | null): SavingsGoal[] {
  let raw: unknown
  try {
    raw = JSON.parse(text ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item): SavingsGoal[] => {
    const goal = item as Partial<SavingsGoal> | null
    if (!goal || typeof goal.id !== 'string' || typeof goal.name !== 'string') return []
    if (!isAmount(goal.target) || goal.target <= 0 || !isDay(goal.due)) return []
    const deposits = Array.isArray(goal.deposits) ? goal.deposits : []
    return [
      {
        id: goal.id,
        name: goal.name,
        target: goal.target,
        due: goal.due,
        deposits: deposits.filter(
          (d) => d && typeof d.id === 'string' && isAmount(d.amount) && isDay(d.date),
        ),
      },
    ]
  })
}

export function loadGoals(userId: number): SavingsGoal[] {
  try {
    return parseGoals(localStorage.getItem(storageKey(userId)))
  } catch {
    return []
  }
}

/** False when the phone refused to store them, so the page can say so. */
export function saveGoals(userId: number, goals: SavingsGoal[]): boolean {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(goals))
    return true
  } catch {
    return false
  }
}

export function forgetGoals(userId: number) {
  try {
    localStorage.removeItem(storageKey(userId))
  } catch {
    // Nothing was stored if storage is unavailable.
  }
}

/** Income over the last 30 days spread across every one of them, days off included. */
export function usualDailyIncome(dailyBreakdown: Record<string, number>, today: string): number {
  const end = parseDateKey(today)
  let total = 0
  for (let i = 0; i < 30; i += 1) total += dailyBreakdown[toDateKey(addDays(end, -i))] ?? 0
  return total / 30
}

export function savedSoFar(goal: SavingsGoal): number {
  return goal.deposits.reduce((sum, deposit) => sum + deposit.amount, 0)
}

export function planGoal(goal: SavingsGoal, today: string, dailyIncome = 0): GoalPlan {
  const saved = savedSoFar(goal)
  const left = Math.max(0, goal.target - saved)
  // Rounded because a daylight-saving change makes one day 23 or 25 hours long.
  const daysLeft = Math.round(
    (parseDateKey(goal.due).getTime() - parseDateKey(today).getTime()) / 86_400_000,
  )
  const perDay = left === 0 ? 0 : Math.ceil(left / Math.max(1, daysLeft))
  return {
    saved,
    left,
    percent: Math.max(0, Math.min(100, Math.floor((saved / goal.target) * 100))),
    daysLeft,
    perDay,
    status: left === 0 ? 'reached' : daysLeft < 0 ? 'late' : 'saving',
    incomeShare: dailyIncome > 0 ? perDay / dailyIncome : null,
  }
}

/** One plain sentence of advice for a goal. */
export function adviceFor(plan: GoalPlan, formatMoney: (amount: number) => string): string {
  if (plan.status === 'reached') return 'You have saved all of it.'
  if (plan.status === 'late') {
    return `The date has passed with ${formatMoney(plan.left)} to go. Pick a new date to get a daily amount.`
  }
  const when =
    plan.daysLeft === 0
      ? `${formatMoney(plan.left)} to go, and today is the day.`
      : `Put away ${formatMoney(plan.perDay)} a day to make it.`
  if (plan.incomeShare === null || plan.daysLeft === 0) return when
  if (plan.incomeShare > 0.5) {
    return `${when} That is more than half of what you usually earn in a day, so a later date may suit you better.`
  }
  return `${when} That is about ${Math.max(1, Math.round(plan.incomeShare * 100))}% of a usual day.`
}

/** The goal to mention first: still being saved for, and soonest due. */
export function nextGoal(goals: SavingsGoal[], today: string): SavingsGoal | undefined {
  return goals
    .filter((goal) => planGoal(goal, today).status === 'saving')
    .sort((a, b) => a.due.localeCompare(b.due))[0]
}
