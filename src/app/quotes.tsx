import React, { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '@/state/AppContext';
import { cartSummary, MIN_ORDER_VALUE } from '@/state/cart';
import { checkoutQuote, quoteTerms } from '@/state/quotes';
import { AppHeader, Screen } from '@/components/chrome';
import { Badge, Button, Card, EmptyState, Row } from '@/components/ui';
import { font, useTheme } from '@/theme';
import { fmtDateTime, inr } from '@/utils/format';

export default function Quotes() {
  const router = useRouter();
  const { c } = useTheme();
  const { state } = useApp();
  const [now, setNow] = useState(Date.now);
  const leads = state.mode === 'buyer' ? state.leads.filter((lead) => lead.buyerId === state.user?.id && lead.buyerId) : [];

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Screen testID="quotes-screen">
      <AppHeader testID="quotes-header" title="My quotes" showCart={false} />
      {leads.length === 0 ? (
        <EmptyState testID="quotes-empty" icon="pricetags-outline" title="No quote requests" subtitle="Use Get best price on a product to request a quote." action="Browse catalogue" onAction={() => router.navigate('/catalog')} />
      ) : (
        <ScrollView testID="quotes-list" contentContainerStyle={{ padding: 16, gap: 12 }}>
          {leads.map((lead) => {
            const terms = quoteTerms(lead);
            const live = !!terms && lead.status === 'quoted' && terms.expiresAt > now;
            const status = lead.orderId ? 'Ordered' : lead.status === 'closed' ? 'Closed' : live ? 'Ready to order' : terms && lead.status === 'quoted' ? 'Expired' : 'Awaiting quote';
            const meetsMinimum = !!terms && cartSummary(state, terms).minOrderOk;
            return (
              <Card key={lead.id} testID={`quote-${lead.id}`} style={{ gap: 8 }}>
                <Text style={[font.bodyStrong, { color: c.text }]}>{lead.productTitle}</Text>
                <Badge testID={`quote-status-${lead.id}`} label={status} tone={live || lead.orderId ? 'success' : 'neutral'} />
                <Row label="Quantity" value={`${lead.quantity} ${lead.unit}`} />
                {terms ? <>
                  <Row label="Quoted unit price" value={inr(terms.unitPrice)} testID={`quote-price-${lead.id}`} />
                  <Row label="Subtotal before GST and delivery" value={inr(terms.unitPrice * lead.quantity)} />
                  {live ? <Row label="Valid until" value={fmtDateTime(terms.expiresAt)} /> : null}
                </> : null}
                {lead.orderId ? (
                  <Button testID={`quote-order-${lead.id}`} title="View order" onPress={() => router.push(`/order/${lead.orderId}`)} />
                ) : live && terms ? (
                  state.user?.kyc !== 'verified' ? (
                    <Button title="Verify your business to order" variant="outline" onPress={() => router.push('/kyc')} />
                  ) : meetsMinimum ? (
                    <Button
                      testID={`quote-checkout-${lead.id}`}
                      title="Accept quote and check out"
                      onPress={() => {
                        const revision = String(terms.revision);
                        if (checkoutQuote(state, lead.id, revision)) router.push({ pathname: '/checkout', params: { leadId: lead.id, revision } });
                        else setNow(Date.now());
                      }}
                    />
                  ) : <Text style={[font.small, { color: c.textMuted }]}>The order minimum is {inr(MIN_ORDER_VALUE)}. Ask the seller for a revised quote.</Text>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}
