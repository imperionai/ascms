// src/frontend/types/razorpay-checkout.d.ts
//
// Ambient type declarations for the Razorpay Checkout.js widget, loaded
// dynamically at runtime via <script src="https://checkout.razorpay.com/v1/checkout.js">.
// Kept as a separate file from src/types/global.d.ts (which only types
// process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) to avoid editing that file.

export interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  handler: (response: RazorpayCheckoutResponse) => void;
  prefill?: {
    name?: string;
    contact?: string;
    email?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
}

export interface RazorpayCheckoutInstance {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}
