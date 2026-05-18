import { initMercadoPago, Wallet } from '@mercadopago/sdk-react';

const MP_PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY;

let initialized = false;

export function initMP() {
  if (!initialized && MP_PUBLIC_KEY) {
    initMercadoPago(MP_PUBLIC_KEY, { locale: 'pt-BR' });
    initialized = true;
  }
}

interface MercadoPagoCheckoutProps {
  preferenceId: string;
}

export function MercadoPagoCheckout({ preferenceId }: MercadoPagoCheckoutProps) {
  initMP();

  if (!MP_PUBLIC_KEY) {
    return <p className="text-sm text-destructive">Mercado Pago não configurado.</p>;
  }

  return (
    <Wallet
      initialization={{ preferenceId, redirectMode: 'self' }}
    />
  );
}
