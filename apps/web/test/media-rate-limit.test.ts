/**
 * Limite du jour de Google : reconnue dans l'erreur du SDK, mémorisée pour ne
 * plus rappeler le modèle, et sans relance (code non retentable).
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { QuotaMemory, dailyQuotaOf, parseRateLimit } from '../src/lib/media/rate-limit.ts'
import { MediaError } from '../src/lib/media/errors.ts'

// Message réel du SDK le 30/11 (raccourci).
const perDay = new Error('{"error":{"code":429,"message":"You exceeded your current quota... Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20","status":"RESOURCE_EXHAUSTED","details":[{"violations":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier","quotaValue":"20"}]},{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay":"3727s"}]}}')
const perMinute = new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED","details":[{"violations":[{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}]},{"retryDelay":"12s"}]}}')
const overloaded = new Error('{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}')

describe('limite du jour de Google', () => {
  it('reconnaît la limite du jour et son délai', () => {
    assert.deepEqual(dailyQuotaOf(perDay), { retryAfterSeconds: 3727 })
  })
  it('ignore la limite par minute et les pannes passagères', () => {
    assert.equal(dailyQuotaOf(perMinute), null)
    assert.equal(dailyQuotaOf(overloaded), null)
    assert.equal(parseRateLimit(perMinute.message).retryAfterSeconds, 12)
  })
  it('un modèle à la limite n’est plus appelé jusqu’au délai indiqué', () => {
    const q = new QuotaMemory()
    q.markExhausted('gemini-a', 60, 0)
    assert.deepEqual(q.available(['gemini-a', 'gemini-b'], 1000), ['gemini-b'])
    assert.deepEqual(q.available(['gemini-a', 'gemini-b'], 61_000), ['gemini-a', 'gemini-b'])
  })
  it('l’élève reçoit un message clair, sans relance automatique', () => {
    const err = new MediaError('LLM_QUOTA_DAY')
    assert.equal(err.retryable, false)
    assert.match(err.userMessage, /aujourd’hui/)
    assert.doesNotMatch(err.userMessage, /Relance/)
  })
})
