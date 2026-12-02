import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AI_DAILY_LIMIT_MESSAGE, allDailyLimited, budgetReached, parseTokenBudget, tokenCounterKey } from '../src/lib/ai/daily-budget.ts'

const PER_DAY = new Error('{"error":{"code":429,"message":"Quota exceeded for metric: generate_content_free_tier_requests, limit: 20 … description: Generate content requests per day limit exceeded on Free Tier. Please retry in 9h37m35s.","details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"},{"retryDelay":"34655s"}]}}')
const PER_MINUTE = new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED","details":[{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel"},{"retryDelay":"37s"}]}}')
const OVERLOADED = new Error('503 The model is overloaded')

test('budget de jetons : facultatif, nombre entier positif', () => {
  assert.equal(parseTokenBudget(undefined), null)
  assert.equal(parseTokenBudget(''), null)
  assert.equal(parseTokenBudget('0'), null)
  assert.equal(parseTokenBudget('abc'), null)
  assert.equal(parseTokenBudget('2_000_000'), 2_000_000)
  assert.equal(parseTokenBudget(' 1500000 '), 1_500_000)
})

test('budget atteint seulement s’il existe', () => {
  assert.equal(budgetReached(10_000_000, null), false)
  assert.equal(budgetReached(999, 1000), false)
  assert.equal(budgetReached(1000, 1000), true)
  assert.equal(budgetReached(null, 1000), false)
})

test('message « jetons du jour » seulement si tous les modèles sont à leur limite du jour', () => {
  assert.equal(allDailyLimited([PER_DAY, PER_DAY]), true)
  assert.equal(allDailyLimited([PER_DAY, PER_MINUTE]), false)   // l'autre modèle reviendra dans une minute
  assert.equal(allDailyLimited([PER_DAY, OVERLOADED]), false)
  assert.equal(allDailyLimited([]), false)
})

test('message pour l’élève : tutoiement, sans détail technique, question rendue', () => {
  assert.match(AI_DAILY_LIMIT_MESSAGE, /jetons du jour/)
  assert.match(AI_DAILY_LIMIT_MESSAGE, /pas été décomptée/)
  assert.doesNotMatch(AI_DAILY_LIMIT_MESSAGE, /429|Gemini|quota|API/i)
  assert.equal(tokenCounterKey('2026-11-30'), 'ai:tokens:2026-11-30')
})
