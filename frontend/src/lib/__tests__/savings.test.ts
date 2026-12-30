import { beforeEach, describe, expect, it } from 'vitest'
import {
  adviceFor,
  forgetGoals,
  loadGoals,
  nextGoal,
  parseGoals,
  planGoal,
  saveGoals,
  usualDailyIncome,
  type SavingsGoal,
} from '../savings'

const goal = (change: Partial<SavingsGoal> = {}): SavingsGoal => ({
  id: 'g1',
  name: 'School fees',
  target: 10_000,
  due: '2027-01-30',
  deposits: [],
  ...change,
})
const deposit = (amount: number) => ({ id: String(amount), amount, date: '2027-01-01' })
const money = (n: number) => `KSh ${n}`

describe('planGoal', () => {
  it('spreads what is left over the days left, rounding up', () => {
    const plan = planGoal(goal({ deposits: [deposit(1_000)] }), '2027-01-01', 1_000)
    expect(plan).toMatchObject({ saved: 1_000, left: 9_000, daysLeft: 29, perDay: 311, percent: 10 })
    expect(plan.incomeShare).toBeCloseTo(0.311)
  })

  it('counts money taken back out', () => {
    expect(planGoal(goal({ deposits: [deposit(500), deposit(-200)] }), '2027-01-01').saved).toBe(300)
  })

  it('knows when a goal is reached, due today or late', () => {
    expect(planGoal(goal({ deposits: [deposit(12_000)] }), '2027-03-01')).toMatchObject({
      status: 'reached',
      left: 0,
      perDay: 0,
      percent: 100,
    })
    expect(planGoal(goal(), '2027-01-30')).toMatchObject({ status: 'saving', perDay: 10_000 })
    expect(planGoal(goal(), '2027-01-31').status).toBe('late')
  })

  it('never shows 100% before the goal is really reached', () => {
    expect(planGoal(goal({ deposits: [deposit(9_999)] }), '2027-01-01').percent).toBe(99)
  })
})

describe('adviceFor', () => {
  const advice = (income: number, today = '2027-01-01') =>
    adviceFor(planGoal(goal(), today, income), money)

  it('compares the daily amount with usual income', () => {
    expect(advice(3_450)).toBe('Put away KSh 345 a day to make it. That is about 10% of a usual day.')
    expect(advice(400)).toContain('more than half')
    expect(advice(0)).toBe('Put away KSh 345 a day to make it.')
  })

  it('does not ask for a daily amount once the date has passed', () => {
    expect(advice(1_000, '2027-02-10')).toContain('Pick a new date')
  })
})

it('averages income over 30 days, days off included', () => {
  const income = { '2027-01-30': 2_000, '2027-01-01': 1_000, '2026-12-31': 9_999 }
  expect(usualDailyIncome(income, '2027-01-30')).toBe(100)
})

it('mentions the soonest goal still being saved for', () => {
  const goals = [
    goal({ id: 'later', due: '2027-06-01' }),
    goal({ id: 'done', due: '2027-01-02', deposits: [deposit(10_000)] }),
    goal({ id: 'soon', due: '2027-02-01' }),
    goal({ id: 'late', due: '2026-12-01' }),
  ]
  expect(nextGoal(goals, '2027-01-01')?.id).toBe('soon')
  expect(nextGoal([], '2027-01-01')).toBeUndefined()
})

describe('storage', () => {
  beforeEach(() => localStorage.clear())

  it('keeps each account apart and forgets on request', () => {
    expect(saveGoals(1, [goal()])).toBe(true)
    expect(loadGoals(1)).toEqual([goal()])
    expect(loadGoals(2)).toEqual([])
    forgetGoals(1)
    expect(loadGoals(1)).toEqual([])
  })

  it('drops damaged data and keeps the rest', () => {
    expect(parseGoals('not json')).toEqual([])
    expect(parseGoals('{"a":1}')).toEqual([])
    const mixed = [
      null,
      goal({ target: 0 }),
      goal({ due: '2027-02-31' }),
      { ...goal(), deposits: [deposit(5), { id: 'x', amount: 'lots', date: '2027-01-01' }] },
    ]
    expect(parseGoals(JSON.stringify(mixed))).toEqual([goal({ deposits: [deposit(5)] })])
  })
})
