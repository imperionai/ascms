// src/frontend/utils/loadRazorpayCheckoutScript.ts
//
// Loads the Razorpay Checkout.js script exactly once. Not specific to any
// payment flow -- reusable by any future feature that needs the widget.

const CHECKOUT_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let loadPromise: Promise<void> | null = null;

/**
 * Loads the Razorpay Checkout.js script, caching the in-flight promise so
 * concurrent callers (e.g. a rapid double-click on Pay Now) all await the
 * same load rather than injecting duplicate <script> tags. Resolves
 * immediately if window.Razorpay is already present.
 */
export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout can only be loaded in the browser'));
  }

  if (window.Razorpay) {
    return Promise.resolve();
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load Razorpay Checkout script'));
    };
    document.body.appendChild(script);
  });

  return loadPromise;
}
