import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readCardChangeError, useCreateOrder, useStartPayment } from '../hooks/useFinanceData'

const state = vi.hoisted(() => ({ session: null as null | { access: string } }))
vi.mock('next-auth/react', () => ({ useSession: () => ({ data: state.session }) }))

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); state.session = null })

const paymentPayload = { holder_is_customer: true, installments: 1, accept_contract: true }

describe('P0 financial actions', () => {
  it('shows the HTTP status, code and detail returned by card change', async () => {
    const response = new Response(JSON.stringify({ code: 'gateway_unavailable', detail: 'Gateway indisponível.' }), {
      status: 503, headers: { 'content-type': 'application/json' },
    })
    const error = await readCardChangeError(response)
    expect(error.status).toBe(503)
    expect(error.code).toBe('gateway_unavailable')
    expect(error.message).toBe('Gateway indisponível.')
  })

  it('does not expose HTML returned by a failed card change', async () => {
    const response = new Response('<html>Server Error</html>', {
      status: 500, headers: { 'content-type': 'text/html' },
    })
    const error = await readCardChangeError(response)
    expect(error.status).toBe(500)
    expect(error.code).toBe('invalid_server_response')
    expect(error.message).not.toContain('<html>')
  })

  it('does not request a payment or order without a session', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const payment = renderHook(() => useStartPayment())
    const order = renderHook(() => useCreateOrder())
    await expect(payment.result.current.startPayment(1, paymentPayload)).rejects.toThrow('Sessão inválida')
    await expect(order.result.current.createOrder({ offer_id: 1, billing_option_code: 'PIX', installments: 1 })).rejects.toThrow('Sessão inválida')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('sends the selected order and authenticated payment request exactly once', async () => {
    state.session = { access: 'synthetic-test-access' }
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://127.0.0.1:4200')
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ payment_status: 'pending' }) })
    vi.stubGlobal('fetch', fetch)
    const { result } = renderHook(() => useStartPayment())
    const response = await result.current.startPayment(42, paymentPayload)
    expect(response.payment_status).toBe('pending')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:4200/student-portal/orders/42/start-payment', expect.objectContaining({ method: 'POST', body: JSON.stringify(paymentPayload), headers: expect.objectContaining({ Authorization: 'Bearer synthetic-test-access' }) }))
  })

  it('preserves payment refusal instead of reporting success', async () => {
    state.session = { access: 'synthetic-test-access' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ detail: 'Pagamento recusado no teste' }) }))
    const { result } = renderHook(() => useStartPayment())
    await expect(result.current.startPayment(42, paymentPayload)).rejects.toThrow('Pagamento recusado no teste')
  })

  it('handles an unavailable gateway with a non-JSON response', async () => {
    state.session = { access: 'synthetic-test-access' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => { throw new Error('HTML response') } }))
    const { result } = renderHook(() => useStartPayment())
    await expect(result.current.startPayment(42, paymentPayload)).rejects.toThrow('503')
  })

  it('does not hide rejected order creation', async () => {
    state.session = { access: 'synthetic-test-access' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ detail: 'Turma indisponível' }) }))
    const { result } = renderHook(() => useCreateOrder())
    await expect(result.current.createOrder({ offer_id: 1, billing_option_code: 'PIX', installments: 1 })).rejects.toThrow('Turma indisponível')
  })
})
