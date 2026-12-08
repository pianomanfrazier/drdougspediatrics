// Explicit host selection: unknown hosts never fall back to live payments.
window.paymentConfigReady = (async () => {
  const liveOrigins = new Set([
    'https://drdougspediatrics.com',
    'https://www.drdougspediatrics.com',
    'https://drdoug.netlify.app'
  ]);
  if (liveOrigins.has(window.location.origin)) {
    return {
      mode: 'live',
      publishableKey: "pk_live_51M0B4tE9w1qc3jb7BNiVdC5OIBsJpB7cQfQZjPUP8xsRrjwTU7UD8pGncXj6GxUCan38t3FvbND43dYorc5QthfK00UgXBElgR",
      endpoint: 'https://drdoug.netlify.app/.netlify/functions/payment'
    };
  }
  if (window.location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    const response = await fetch('/.netlify/functions/payment-config', { cache: 'no-store', redirect: 'error' });
    if (!response.ok) throw new Error('Local test configuration unavailable.');
    const config = await response.json();
    if (config.mode !== 'test' || !/^pk_test_\S+$/.test(config.publishableKey || '') || config.endpoint !== '/.netlify/functions/payment') {
      throw new Error('Invalid local test configuration.');
    }
    return config;
  }
  return { mode: 'disabled', message: 'Payments are not configured for this website address.' };
})().catch(() => ({ mode: 'disabled', message: 'Local test payments are unavailable. Start npm run dev:payments with matching Stripe test keys.' }));
