// FLUJO A (recomendado): PaymentSheet = hoja de pago prediseñada por Stripe.
// Es el equivalente móvil de <PaymentElement/> + stripe.confirmPayment() de CheckoutForm.jsx en beqando.
import { useState } from "react";
import { Alert, Button } from "react-native";
import { useStripe } from "@stripe/stripe-react-native";
import { createPaymentIntent } from "./api";

export function PaymentSheetFlow({ amount }: { amount: number }) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);

  const pay = async () => {
    setLoading(true);
    try {
      // 1. Backend crea el PaymentIntent -> clientSecret
      const clientSecret = await createPaymentIntent(amount, { concepto: "Cuota de mantenimiento" });

      // 2. Configuramos la hoja con ese clientSecret
      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: "Kaaj",
        paymentIntentClientSecret: clientSecret,
        returnURL: "stripeexample://stripe-redirect", // para métodos con redirección (3DS, bancos)
        allowsDelayedPaymentMethods: false,
      });
      if (initError) throw new Error(initError.message);

      // 3. Mostramos la hoja; el usuario captura tarjeta y confirma
      const { error } = await presentPaymentSheet();
      if (error) {
        if (error.code === "Canceled") return; // el usuario cerró la hoja, no es error
        throw new Error(error.message);
      }

      // 4. Pago OK. El webhook del backend es la fuente de verdad; aquí solo informamos al usuario.
      Alert.alert("¡Pago exitoso!", "Gracias por tu pago.");
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudo procesar el pago");
    } finally {
      setLoading(false);
    }
  };

  return <Button title={loading ? "Procesando..." : "Pagar con PaymentSheet"} onPress={pay} disabled={loading} />;
}
