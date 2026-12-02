import { Modal, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { CheckoutResponse } from '@/lib/types';

export type RazorpayResult =
  | { type: 'success'; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
  | { type: 'failed'; reason: string }
  | { type: 'dismissed' };

/**
 * Razorpay Standard Checkout running in a WebView. Works in test mode (rzp_test_ keys) without
 * any native module. The order is created server-side; the signature is verified server-side.
 */
export function RazorpayCheckout({ options, onResult }: { options: NonNullable<CheckoutResponse['razorpay']> | null; onResult: (r: RazorpayResult) => void }) {
  if (!options) return null;

  const config = {
    key: options.keyId,
    amount: options.amount,
    currency: options.currency,
    name: options.name,
    description: options.description,
    order_id: options.orderId,
    prefill: options.prefill,
    theme: { color: '#0B6BCB' },
  };

  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script></head>
<body style="margin:0;background:rgba(0,0,0,0.5)"><script>
const post = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
const opts = ${JSON.stringify(config)};
opts.handler = (r) => post({ type: 'success', ...r });
opts.modal = { ondismiss: () => post({ type: 'dismissed' }), confirm_close: true };
const rzp = new Razorpay(opts);
rzp.on('payment.failed', (r) => post({ type: 'failed', reason: (r.error && r.error.description) || 'Payment failed' }));
rzp.open();
</script></body></html>`;

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      onResult(JSON.parse(e.nativeEvent.data) as RazorpayResult);
    } catch {
      onResult({ type: 'failed', reason: 'Unexpected response from Razorpay' });
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onResult({ type: 'dismissed' })}>
      <View style={styles.root}>
        <WebView
          source={{ html, baseUrl: 'https://aquapure.app' }}
          onMessage={onMessage}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          style={styles.web}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  web: { flex: 1, backgroundColor: 'transparent' },
});
