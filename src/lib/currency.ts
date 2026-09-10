/**
 * Single source of truth for currencies used across invoices and cashflow.
 *
 * Payload collections, the invoice modal and every formatter read from this list,
 * so a currency offered in the UI can never be rejected by collection validation.
 */

export const CURRENCIES = [
    { label: 'EGP', value: 'EGP', locale: 'en-EG', fractionDigits: 0 },
    { label: 'USD', value: 'USD', locale: 'en-US', fractionDigits: 0 },
    { label: 'EUR', value: 'EUR', locale: 'de-DE', fractionDigits: 0 },
    { label: 'IDR', value: 'IDR', locale: 'id-ID', fractionDigits: 0 },
] as const

export type CurrencyCode = (typeof CURRENCIES)[number]['value']

export const DEFAULT_CURRENCY: CurrencyCode = 'EGP'

/** Options shaped for a Payload `select` field. */
export const CURRENCY_OPTIONS = CURRENCIES.map(({ label, value }) => ({ label, value }))

export const CURRENCY_CODES = CURRENCIES.map(c => c.value) as readonly CurrencyCode[]

export function isCurrencyCode(value: unknown): value is CurrencyCode {
    return typeof value === 'string' && (CURRENCY_CODES as readonly string[]).includes(value)
}

/** Coerce any incoming value to a valid currency, falling back to the default. */
export function normalizeCurrency(value: unknown): CurrencyCode {
    if (typeof value !== 'string') return DEFAULT_CURRENCY
    const upper = value.trim().toUpperCase()
    return isCurrencyCode(upper) ? upper : DEFAULT_CURRENCY
}

/** `EGP 1,500` style output, using the locale that matches the currency. */
export function formatCurrency(amount: number, currency: unknown = DEFAULT_CURRENCY): string {
    const code = normalizeCurrency(currency)
    const config = CURRENCIES.find(c => c.value === code)!
    const value = Number.isFinite(amount) ? amount : 0

    return `${code} ${new Intl.NumberFormat(config.locale, {
        minimumFractionDigits: config.fractionDigits,
        maximumFractionDigits: config.fractionDigits,
    }).format(value)}`
}
