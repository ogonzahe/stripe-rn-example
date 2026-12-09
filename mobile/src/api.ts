import axios from "axios";

// Equivalente a axiosClient de beqando.
export const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL });

/** Llave pública (pk_test_...). Es segura de exponer en la app. */
export async function getPublishableKey(): Promise<string> {
  const { data } = await api.get("/api/payments/config");
  return data.publishableKey;
}

/** Pide al backend crear un PaymentIntent y regresa su clientSecret. */
export async function createPaymentIntent(amountInCents: number, metadata: Record<string, string> = {}) {
  const { data } = await api.post("/api/payments/create-payment-intent", {
    amount: amountInCents,
    currency: "mxn",
    metadata,
  });
  if (!data?.clientSecret) throw new Error("No se recibió clientSecret del servidor");
  return data.clientSecret as string;
}
