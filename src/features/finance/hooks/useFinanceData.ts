'use client'

import { useCallback } from 'react'
import { useSession } from 'next-auth/react'
import useSWR from 'swr'
import type {
  AdvancePaymentPayload,
  AdvancePaymentResponse,
  AvailableOffer,
  CreateOrderPayload,
  CreateOrderResponse,
  ChangePaymentOptionPayload,
  CouponPreview,
  CurrentContractedOfferResponse,
  PendingPayment,
  PaymentStatusResponse,
  PaymentGatewayConfig,
  SimpleLanguage,
  StartPaymentPayload,
  StartPaymentResponse,
  SubscriptionCardChangeStatus,
  SubscriptionReceipt,
} from '@/src/features/finance/types'

const fetcher = async <T,>(url: string, token: string): Promise<T> => {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    credentials: 'include',
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? payload.detail
        : null
    throw new Error(
      typeof detail === 'string' && detail
        ? detail
        : `Erro ao buscar dados financeiros: ${response.status}`
    )
  }

  return response.json()
}

export class CardChangeRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    detail: string
  ) {
    super(detail)
    this.name = 'CardChangeRequestError'
  }
}

export async function readCardChangeError(response: Response): Promise<CardChangeRequestError> {
  const contentType = response.headers.get('content-type') ?? ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null
  const code = typeof payload?.code === 'string' && payload.code
    ? payload.code
    : contentType.includes('application/json') ? 'card_change_http_error' : 'invalid_server_response'
  const detail = typeof payload?.detail === 'string' && payload.detail
    ? payload.detail
    : contentType.includes('application/json')
      ? 'Não foi possível iniciar a troca de cartão.'
      : 'O servidor retornou uma resposta inválida. Contate o suporte.'
  return new CardChangeRequestError(response.status, code, detail)
}

const cardChangeStatusFetcher = async (url: string, token: string): Promise<SubscriptionCardChangeStatus> => {
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    credentials: 'include',
  })
  if (!response.ok) throw await readCardChangeError(response)
  return response.json()
}

export function useCurrentContractedOffer() {
  const { data: session, status } = useSession()

  const { data, error, isLoading, mutate } = useSWR<CurrentContractedOfferResponse[]>(
    status === 'authenticated' && session?.access
      ? [`${process.env.NEXT_PUBLIC_API_URL}/student-portal/current-contracted-offer/`, session.access]
      : null,
    ([url, token]: [string, string]) => fetcher<CurrentContractedOfferResponse[]>(url, token),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60000,
    }
  )

  return {
    data,
    error: error ?? null,
    isLoading,
    mutate,
  }
}

export function useAvailableOffers(languageId?: number | null) {
  const { data: session, status } = useSession()
  const offersUrl =
    languageId && languageId > 0
      ? `${process.env.NEXT_PUBLIC_API_URL}/student-portal/offers/?language=${languageId}`
      : `${process.env.NEXT_PUBLIC_API_URL}/student-portal/offers/`

  const { data, error, isLoading, mutate } = useSWR<AvailableOffer[]>(
    status === 'authenticated' && session?.access
      ? [offersUrl, session.access]
      : null,
    ([url, token]: [string, string]) => fetcher<AvailableOffer[]>(url, token),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60000,
      keepPreviousData: true,
    }
  )

  return {
    data: data ?? [],
    error: error ?? null,
    isLoading,
    mutate,
  }
}

export function useSimpleLanguages() {
  const { data: session, status } = useSession()

  const { data, error, isLoading, mutate } = useSWR<SimpleLanguage[]>(
    status === 'authenticated' && session?.access
      ? [`${process.env.NEXT_PUBLIC_API_URL}/student-portal/languages/simple/`, session.access]
      : null,
    ([url, token]: [string, string]) => fetcher<SimpleLanguage[]>(url, token),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60000,
    }
  )

  return {
    data: data ?? [],
    error: error ?? null,
    isLoading,
    mutate,
  }
}

export function usePendingPayments(orderId?: number | null) {
  const { data: session, status } = useSession()
  const pendingPaymentsUrl =
    orderId && orderId > 0
      ? `${process.env.NEXT_PUBLIC_API_URL}/student-portal/pending-payments/?order_id=${orderId}`
      : `${process.env.NEXT_PUBLIC_API_URL}/student-portal/pending-payments/`

  const { data, error, isLoading, mutate } = useSWR<PendingPayment[]>(
    status === 'authenticated' && session?.access
      ? [pendingPaymentsUrl, session.access]
      : null,
    ([url, token]: [string, string]) => fetcher<PendingPayment[]>(url, token),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60000,
    }
  )

  return {
    data: data ?? [],
    error: error ?? null,
    isLoading,
    mutate,
  }
}

export function usePendingPayment(orderId: number | null) {
  const { data: session, status } = useSession()

  const { data, error, isLoading, mutate } = useSWR<PendingPayment>(
    status === 'authenticated' && session?.access && orderId
      ? [
          `${process.env.NEXT_PUBLIC_API_URL}/student-portal/pending-payments/${orderId}/`,
          session.access,
        ]
      : null,
    ([url, token]: [string, string]) => fetcher<PendingPayment>(url, token),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 60000,
    }
  )

  return {
    data,
    error: error ?? null,
    isLoading,
    mutate,
  }
}

export function useSubscriptionManagement(subscriptionId?: number | null) {
  const { data: session, status } = useSession()
  const base = subscriptionId
    ? `${process.env.NEXT_PUBLIC_API_URL}/student-portal/billing-subscriptions/${subscriptionId}`
    : null
  const key = status === 'authenticated' && session?.access && base
    ? [base, session.access] as [string, string]
    : null
  const receipts = useSWR<SubscriptionReceipt[]>(
    key ? [`${key[0]}/receipts`, key[1]] : null,
    ([url, token]: [string, string]) => fetcher<SubscriptionReceipt[]>(url, token)
  )
  const cardChange = useSWR<SubscriptionCardChangeStatus>(
    key ? [`${key[0]}/card-change`, key[1]] : null,
    ([url, token]: [string, string]) => cardChangeStatusFetcher(url, token),
    { refreshInterval: (value) => value?.status === 'pending' ? 5000 : 0 }
  )

  const startCardChange = async () => {
    if (!key) throw new Error('Entre na sua conta para alterar o cartão.')
    const response = await fetch(`${key[0]}/card-change`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key[1]}`, Accept: 'application/json', 'Content-Type': 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) throw await readCardChangeError(response)
    const payload = await response.json().catch(() => null)
    if (!payload?.checkout_url) {
      throw new CardChangeRequestError(response.status, 'destination_url_missing', 'O gateway não retornou o link para gerenciar a assinatura.')
    }
    return payload.checkout_url as string
  }

  return {
    receipts: receipts.data ?? [],
    receiptsError: receipts.error as Error | undefined,
    cardChange: cardChange.data,
    cardChangeError: cardChange.error as Error | undefined,
    refresh: () => { void receipts.mutate(); void cardChange.mutate() },
    startCardChange,
  }
}

export function usePaymentGatewayConfig(orderId?: number | null) {
  const { data: session, status } = useSession()
  const { data, error, isLoading, mutate } = useSWR<PaymentGatewayConfig>(
    status === 'authenticated' && session?.access
      ? [
          `${process.env.NEXT_PUBLIC_API_URL}/student-portal/payments/config${orderId ? `?order_id=${orderId}` : ''}`,
          session.access,
        ]
      : null,
    ([url, token]: [string, string]) => fetcher<PaymentGatewayConfig>(url, token),
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  )

  return { data, error: error ?? null, isLoading, mutate }
}

export function useChangePaymentOption() {
  const { data: session } = useSession()

  const changePaymentOption = useCallback(async (
    orderId: number,
    payload: ChangePaymentOptionPayload
  ) => {
    if (!session?.access) {
      throw new Error('Sessão inválida para alterar a forma de pagamento.')
    }

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/student-portal/pending-payments/${orderId}/`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access}`,
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => null)
      const detail = errorData?.detail
      const fieldMessage = Object.values(errorData ?? {}).find(
        (value) => Array.isArray(value) && typeof value[0] === 'string'
      ) as string[] | undefined
      throw new Error(
        typeof detail === 'string'
          ? detail
          : fieldMessage?.[0] ?? `Erro ao alterar a forma de pagamento: ${response.status}`
      )
    }

    return response.json() as Promise<PendingPayment>
  }, [session?.access])

  return {
    changePaymentOption,
    isReady: Boolean(session?.access),
  }
}

export function useOrderPaymentStatus(
  orderId: number | null,
  cycleNumber?: number | null
) {
  const { data: session, status } = useSession()
  const paymentStatusUrl =
    orderId && cycleNumber
      ? `${process.env.NEXT_PUBLIC_API_URL}/student-portal/orders/${orderId}/cycles/${cycleNumber}/payment-status`
      : orderId
        ? `${process.env.NEXT_PUBLIC_API_URL}/student-portal/orders/${orderId}/payment-status`
        : null

  const { data, error, isLoading, mutate } = useSWR<PaymentStatusResponse>(
    status === 'authenticated' && session?.access && paymentStatusUrl
      ? [paymentStatusUrl, session.access]
      : null,
    ([url, token]: [string, string]) => fetcher<PaymentStatusResponse>(url, token),
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      refreshInterval: (latestData) => {
        const chargeIsPaid =
          latestData?.is_paid ||
          latestData?.payment_status === 'paid' ||
          latestData?.latest_charge?.status === 'paid'

        if (cycleNumber) return chargeIsPaid ? 0 : 5000

        return chargeIsPaid ||
          latestData?.checkout_status === 'active' ||
          latestData?.checkout_status === 'paid'
          ? 0
          : 5000
      },
      dedupingInterval: 1000,
    }
  )

  return {
    data,
    error: error ?? null,
    isLoading,
    mutate,
  }
}

export function useStartPayment() {
  const { data: session } = useSession()

  const startPayment = async (orderId: number, payload: StartPaymentPayload) => {
    if (!session?.access) {
      throw new Error('Sessão inválida para iniciar o pagamento.')
    }

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/student-portal/orders/${orderId}/start-payment`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access}`,
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      }
    )

    if (!response.ok) {
      let message = `Erro ao iniciar pagamento: ${response.status}`

      try {
        const errorData = await response.json()
        if (typeof errorData?.detail === 'string') {
          message = errorData.detail
        } else if (typeof errorData?.message === 'string') {
          message = errorData.message
        }
      } catch {
        // Mantém a mensagem padrão quando o backend não retornar JSON legível.
      }

      throw new Error(message)
    }

    return response.json() as Promise<StartPaymentResponse>
  }

  return { startPayment }
}

export function useAdvancePayment() {
  const { data: session } = useSession()

  const advancePayment = useCallback(async (
    orderId: number,
    payload: AdvancePaymentPayload
  ) => {
    if (!session?.access) {
      throw new Error('Sessão inválida para antecipar o pagamento.')
    }

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/student-portal/orders/${orderId}/cycles/advance-payment`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access}`,
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      }
    )

    if (!response.ok) {
      let message = `Erro ao antecipar pagamento: ${response.status}`

      try {
        const errorData = await response.json()
        if (typeof errorData?.detail === 'string') {
          message = errorData.detail
        } else if (typeof errorData?.message === 'string') {
          message = errorData.message
        }
      } catch {
        // Mantém a mensagem padrão quando o backend não retornar JSON legível.
      }

      throw new Error(message)
    }

    return response.json() as Promise<AdvancePaymentResponse>
  }, [session?.access])

  return {
    advancePayment,
    isReady: Boolean(session?.access),
  }
}

export function useCreateOrder() {
  const { data: session } = useSession()

  const createOrder = async (payload: CreateOrderPayload) => {
    if (!session?.access) {
      throw new Error('Sessão inválida para criar o pedido.')
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/student-portal/orders/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access}`,
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      let message = `Erro ao criar pedido: ${response.status}`

      try {
        const errorData = await response.json()
        if (typeof errorData?.detail === 'string') {
          message = errorData.detail
        } else if (typeof errorData?.message === 'string') {
          message = errorData.message
        }
      } catch {
        // Mantém mensagem padrão quando o backend não retornar JSON legível.
      }

      throw new Error(message)
    }

    return response.json() as Promise<CreateOrderResponse>
  }

  return { createOrder }
}

export function useValidateCoupon() {
  const { data: session } = useSession()

  const validateCoupon = async (
    offerId: number,
    payload: { coupon_code: string; billing_option_code: string }
  ) => {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/hotsite/offers/${offerId}/validate-coupon/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access ? { Authorization: `Bearer ${session.access}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => null)
      const couponError = Array.isArray(errorData?.coupon_code) ? errorData.coupon_code[0] : null
      throw new Error(couponError || errorData?.detail || 'Cupom inválido para esta oferta.')
    }

    return response.json() as Promise<CouponPreview>
  }

  return { validateCoupon }
}
