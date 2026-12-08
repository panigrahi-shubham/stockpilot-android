import { PRODUCT_BY_SKU } from '@/data/catalog';
import type { Lead } from '@/data/marketplace';
import type { AppNotification, Order } from '@/data/seed';
import type { AppState } from './AppContext';
import { cartSummary, COD_LIMIT } from './cart';

export interface QuoteTerms {
  sku: string;
  quantity: number;
  unitPrice: number;
  revision: number;
  expiresAt: number;
}

export const QUOTE_VALIDITY_MS = 7 * 24 * 60 * 60 * 1000;

export function quoteTerms(lead: Lead): QuoteTerms | null {
  const { sku, quantity, quotePrice, quoteRevision, quoteExpiresAt } = lead;
  if (!sku || !PRODUCT_BY_SKU[sku] || !quotePrice || !quoteRevision || !quoteExpiresAt) return null;
  return { sku, quantity, unitPrice: quotePrice, revision: quoteRevision, expiresAt: quoteExpiresAt };
}

export function checkoutQuote(state: AppState, leadId: string, revision: string, now = Date.now()): QuoteTerms | null {
  if (!state.user || state.mode !== 'buyer' || state.sessionExpired || state.user.kyc !== 'verified') return null;
  const lead = state.leads.find((item) => item.id === leadId && item.buyerId === state.user?.id);
  if (lead?.status !== 'quoted' || lead.orderId) return null;
  const terms = quoteTerms(lead);
  return terms && String(terms.revision) === revision && terms.expiresAt > now ? terms : null;
}

export function recordQuoteOrder(
  state: AppState,
  leadId: string,
  revision: string,
  order: Order,
  notification: AppNotification,
  now: number,
): AppState {
  const quote = checkoutQuote(state, leadId, revision, now);
  if (!quote || !state.user || state.orders.some((existing) => existing.id === order.id)) return state;
  const summary = cartSummary(state, quote);
  const [line] = order.lines;
  const matchesQuote = order.lines.length === 1 && line.sku === quote.sku && line.qty === quote.quantity && line.unitPrice === quote.unitPrice;
  const amountChanged = order.total !== summary.total || order.subtotal !== summary.subtotal;
  if (!matchesQuote || amountChanged || !summary.minOrderOk || (order.paymentMethod === 'credit' && order.total > summary.availableCredit)
    || (order.paymentMethod === 'cod' && order.total > COD_LIMIT)) return state;

  return {
    ...state,
    leads: state.leads.map((lead) => lead.id === leadId ? { ...lead, status: 'closed', orderId: order.id } : lead),
    orders: [{ ...order, quoteLeadId: leadId }, ...state.orders],
    placedOrders: state.placedOrders + 1,
    user: order.paymentMethod === 'credit' ? { ...state.user, creditUsed: state.user.creditUsed + order.total } : state.user,
    notifications: [notification, ...state.notifications],
  };
}
