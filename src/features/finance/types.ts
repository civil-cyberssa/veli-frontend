export interface StudentClassSummary {
  id: number
  course: number
  course_name: string
  class_name: string
  language_icon: string
  start_date: string
  finish_date: string
  time: string
  days_of_week: string[]
  duration: number
  classroom_link: string
  is_active: boolean
}

export interface OfferCourse {
  id: number
  name: string
  language_id: number
  language_name: string
  language_icon: string
  level_id: number
  level_name: string
  description: string
  is_active: boolean
}

export interface BillingOption {
  id: number
  code: string
  type: string
  cycle: string
  billing_method: string
  price: string
  allowed_installments: number[]
}

export interface ContractedOffer {
  id: number
  name: string
  course: OfferCourse
  student_classes: StudentClassSummary[]
  access_days: number | null
  access_duration_days: number | null
  grace_period_days: number
  price: string
  is_active: boolean
  plan_type: string
  billing_interval_months: number | null
  allow_cash_discount: boolean
  cash_discount_type: string | null
  cash_discount_value: string | null
  billing_options: BillingOption[]
}

export interface AvailableOffer extends ContractedOffer {
  user_has_this_offer: boolean
}

export interface SimpleLanguage {
  id: number
  name: string
  image: string
}

export interface ContractSummary {
  id: number
  status: string
  signed_at: string | null
  activated_at: string | null
  contract_file_url: string
}

export interface CurrentContractedOfferResponse {
  order_id: number
  checkout_status: string
  offer: ContractedOffer
  contract: ContractSummary
  course_name: string
  icon: string
  student_class: StudentClassSummary | null
}

export interface PixQrCode {
  payload: string
  success: boolean
  description: string
  encodedImage: string
  expirationDate: string
}

export interface LatestCharge {
  id: number
  status: string
  billing_method: string
  amount_gross: string
  installments: number | null
  due_date: string | null
  pix_qr_code: PixQrCode | string | null
  pix_copy_paste: string | null
  payment_receipt_url?: string | null
}

export interface BillingSubscription {
  id: number
  status: string
  gateway?: string
  recurrence_mode?: string
  gateway_subscription_id: string
  gateway_customer_id: string
  billing_method: string
  next_due_date: string | null
  cancel_at_period_end: boolean
  canceled_at: string | null
  last_charge_status: string | null
}

export interface SubscriptionReceipt {
  charge_id: number
  cycle_number: number | null
  amount: string
  paid_at: string | null
  gateway: string
  receipt_url: string | null
}

export interface SubscriptionCardChangeStatus {
  status: string | null
  gateway: string | null
  can_change: boolean
  charge_current?: boolean
  current_cycle_processing?: boolean
}

export interface PaymentStatusResponse {
  order_id: number
  order_status: string
  checkout_status: string
  contract_acceptance_status: string
  payment_mode: string
  payment_type: string
  installments: number
  latest_charge: LatestCharge | null
  billing_subscription: BillingSubscription | null
  cycle_number?: number
  cycle_total?: number
  period_start?: string
  period_end?: string
  is_current_cycle?: boolean
  payment_status?: string
  is_paid?: boolean
  qr_code_synced?: boolean
  gateway_sync?: {
    synced: number
    gateway_available: boolean
    next_due_date: string | null
  }
}

export interface PaymentCycleItem {
  id: number | null
  amount: string
  status: string
  paid_at: string | null
  installment_number: number
  installment_total: number
  is_projected: boolean
}

export interface PaymentCycle {
  cycle_number: number
  invoice_id: number | null
  status: string
  amount_due: string
  amount_paid: string
  due_date: string
  period_start: string
  period_end: string
  is_current_cycle: boolean
  is_projected: boolean
  payment_available?: boolean
  payments: PaymentCycleItem[]
}

export interface PendingPayment {
  order_id: number
  offer_id: number
  offer_name: string
  student_class_id: number
  course_name: string
  value: number
  installments?: number | null
  allowed_installments?: number[]
  pending_cycle_number?: number | null
  pending_cycle_total?: number | null
  checkout_status: string
  contract_acceptance_status: string
  payment_mode: string
  payment_type: string
  billing_option_code: string | null
  available_payment_options: PaymentOption[]
  can_change_payment_option: boolean
  payment_option_change_blocked_reason: string | null
  current_period_start: string
  current_period_end: string
  contract: ContractSummary | null
  billing_subscription: BillingSubscription | null
  latest_charge: LatestCharge | null
  payment_cycles?: PaymentCycle[]
}

export interface PaymentOption {
  code: string
  billing_method: 'pix' | 'credit_card'
  type: 'one_time' | 'recurring'
  cycle: 'none' | 'monthly'
  price: string
  allowed_installments: number[]
}

export interface ChangePaymentOptionPayload {
  billing_option_code: string
  installments?: number
}

export interface PaymentHolderPayload {
  name: string
  email: string
  postal_code: string
  address_number: string
  phone: string
}

export interface CreditCardPayload {
  name: string
  number: string
  cvv: string
  expiration_date: string
}

export interface StartPaymentPayload {
  holder?: PaymentHolderPayload
  holder_is_customer: boolean
  credit_card?: CreditCardPayload
  card_token?: string
  installments: number
  accept_contract: boolean
}

export interface AdvancePaymentPayload {
  cycle_numbers: number[]
  billing_method: 'pix' | 'credit_card'
  holder_is_customer?: boolean
  holder?: PaymentHolderPayload
  credit_card?: CreditCardPayload
  card_token?: string
}

export interface PaymentGatewayConfig {
  gateway: 'abacatepay' | 'asaas'
  methods: Array<'pix' | 'credit_card'>
  capabilities: string[]
  public_key?: string
  card_script_url?: string
}

export interface AdvancePaymentResponse {
  order_id: number
  cycle_total: number
  current_cycle_number: number
  billing_method: 'pix' | 'credit_card'
  consolidated: boolean
  cycle_numbers: number[]
  total_amount: string
  consolidated_payment: {
    cycle_numbers: number[]
    total_amount: string
    payment: LatestCharge
  } | null
  payments: Array<{
    cycle_number: number
    payment: LatestCharge
  }>
  errors: unknown[]
}

export interface PaymentGatewayCreditCard {
  creditCardNumber: string
  creditCardBrand: string
  creditCardToken: string
}

export interface PaymentGatewayResponseRaw {
  object: string
  id: string
  dateCreated: string
  customer: string
  installment: string | null
  checkoutSession: string | null
  paymentLink: string | null
  value: number
  netValue: number
  originalValue: number | null
  interestValue: number | null
  description: string
  billingType: string
  confirmedDate: string | null
  creditCard: PaymentGatewayCreditCard | null
  pixTransaction: unknown | null
  status: string
  dueDate: string | null
  originalDueDate: string | null
  paymentDate: string | null
  clientPaymentDate: string | null
  installmentNumber: number | null
  invoiceUrl: string | null
  invoiceNumber: string | null
  externalReference: string | null
  deleted: boolean
  anticipated: boolean
  anticipable: boolean
  creditDate: string | null
  estimatedCreditDate: string | null
  transactionReceiptUrl: string | null
  nossoNumero: string | null
  bankSlipUrl: string | null
  lastInvoiceViewedDate: string | null
  lastBankSlipViewedDate: string | null
  discount: {
    value: number
    limitDate: string | null
    dueDateLimitDays: number
    type: string
  }
  fine: {
    value: number
    type: string
  }
  interest: {
    value: number
    type: string
  }
  postalService: boolean
  escrow: unknown | null
  refunds: unknown | null
}

export interface StartPaymentResponse {
  order_id: number
  checkout_status: string
  pix_qr_code_base64: string | null
  mode: string
  charge_id: number
  gateway_charge_id: string
  gateway?: 'abacatepay' | 'asaas'
  gateway_status?: string
  payment_status?: string
  card_brand?: string | null
  card_last4?: string | null
  pix_qr_code: string | null
  pix_copy_paste: string | null
  raw: PaymentGatewayResponseRaw
}

export interface CreateOrderPayload {
  offer_id: number
  student_class_id?: number
  billing_option_code: string
  installments: number
  preference_period?: string[]
  coupon_code?: string
}

export interface CouponPreview {
  offer_id: number
  billing_option_code: string
  amount_original: string
  discount_amount: string
  amount_total: string
  coupon_code: string
}

export interface CreateOrderResponse {
  id?: number
  order_id?: number
  checkout_status?: string
  [key: string]: unknown
}
