// VERSIÓN WEB. Expo carga este archivo en el navegador en lugar de App.tsx.
// El SDK nativo (@stripe/stripe-react-native) no existe en web, así que aquí usamos
// exactamente lo mismo que beqando: @stripe/stripe-js + <Elements> + <PaymentElement>.
import { useEffect, useState, type FormEvent } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { createPaymentIntent, getPublishableKey } from "./src/api";

const AMOUNT_CENTS = 50000;

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required", // con tarjeta no redirige; solo lo hace si el banco pide 3DS
      confirmParams: { return_url: window.location.href },
    });
    if (error) setMessage(`❌ ${error.message}`);
    else setMessage(`✅ Estado del pago: ${paymentIntent?.status}`);
    setProcessing(false);
  };

  return (
    <form onSubmit={onSubmit}>
      <PaymentElement />
      <button type="submit" disabled={!stripe || processing} style={styles.button}>
        {processing ? "Procesando..." : "Pagar"}
      </button>
      {message && <p>{message}</p>}
    </form>
  );
}

export default function App() {
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null>>();
  const [clientSecret, setClientSecret] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    (async () => {
      try {
        setStripePromise(loadStripe(await getPublishableKey()));
        setClientSecret(await createPaymentIntent(AMOUNT_CENTS, { concepto: "Cuota de mantenimiento" }));
      } catch (e: any) {
        setError(e.message);
      }
    })();
  }, []);

  return (
    <div style={styles.page}>
      <h1>Stripe en React Native (versión web)</h1>
      <p>Monto a pagar: ${(AMOUNT_CENTS / 100).toFixed(2)} MXN</p>
      <p style={{ color: "#666", fontSize: 13 }}>Tarjeta de prueba: 4242 4242 4242 4242 · fecha futura · cualquier CVC</p>
      {error && <p style={{ color: "crimson" }}>No se pudo conectar al backend: {error}</p>}
      {stripePromise && clientSecret && (
        <Elements stripe={stripePromise} options={{ clientSecret }}>
          <CheckoutForm />
        </Elements>
      )}
    </div>
  );
}

const styles = {
  page: { maxWidth: 420, margin: "40px auto", padding: 16, fontFamily: "system-ui, sans-serif" },
  button: { width: "100%", marginTop: 16, padding: 12, border: 0, borderRadius: 8, background: "#635bff", color: "#fff", fontSize: 16 },
} as const;
