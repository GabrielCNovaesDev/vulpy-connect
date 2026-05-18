import { supabase } from '@/integrations/supabase/client';

export interface PaymentPreference {
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint: string;
}

export async function createPaymentPreference(eventId: string): Promise<PaymentPreference> {
  const { data, error } = await supabase.functions.invoke('create-payment-preference', {
    body: { eventId },
  });

  if (error) {
    throw new Error(error.message || 'Erro ao criar preferência de pagamento');
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data as PaymentPreference;
}
