// src/frontend/utils/openRazorpayCheckout.ts
//
// Reusable Razorpay Checkout opener -- not specific to fee payments. Any
// future payment flow can call this directly with its own order details
// and success/dismiss handlers, without depending on usePayFee or
// anything fee-specific.

import { loadRazorpayCheckoutScript } from './loadRazorpayCheckoutScript';
import type {
  RazorpayCheckoutOptions,
  RazorpayCheckoutResponse,
} from '@/frontend/types/razorpay-checkout';

export interface OpenRazorpayCheckoutParams {
  orderId: string;
  /** Amount in rupees, matching every amount field returned by this project's API layer (e.g. CreateOrderResult.amount). Converted to paise here. */
  amount: string;
  currency: string;
  name: string;
  description?: string;
  prefill?: RazorpayCheckoutOptions['prefill'];
  onSuccess: (response: RazorpayCheckoutResponse) => void;
  onDismiss?: () => void;
}

/**
 * Loads the checkout script if needed, then opens the Razorpay Checkout
 * widget. Amount is accepted in rupees and converted to paise here,
 * mirroring the paise conversion already done server-side in
 * createOrderService (src/lib/payment/payment.service.ts).
 */
export async function openRazorpayCheckout({
  orderId,
  amount,
  currency,
  name,
  description,
  prefill,
  onSuccess,
  onDismiss,
}: OpenRazorpayCheckoutParams): Promise<void> {
  await loadRazorpayCheckoutScript();

  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout failed to initialize');
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId) {
    throw new Error('NEXT_PUBLIC_RAZORPAY_KEY_ID is not configured');
  }

  const checkout = new window.Razorpay({
    key: keyId,
    amount: Math.round(Number(amount) * 100),
    currency,
    name,
    description,
    order_id: orderId,
    handler: onSuccess,
    prefill,
    modal: onDismiss ? { ondismiss: onDismiss } : undefined,
  });

  checkout.open();
}
