// FLUJO B: CardField = formulario de tarjeta embebido en NUESTRA pantalla (más control del diseño).
// Es el que usa hoy KaajMobile en src/app/(residente)/pagos.tsx.
import { useState } from "react";
import { Alert, Button, StyleSheet } from "react-native";
import { CardField, useConfirmPayment } from "@stripe/stripe-react-native";
import { createPaymentIntent } from "./api";

export function CardFieldFlow({ amount }: { amount: number }) {
  const { confirmPayment, loading } = useConfirmPayment();
  const [cardComplete, setCardComplete] = useState(false);

  const pay = async () => {
    try {
      const clientSecret = await createPaymentIntent(amount, { concepto: "Cuota de mantenimiento" });

      // El SDK toma los datos de la tarjeta del CardField automáticamente.
      // Los números de tarjeta NUNCA pasan por nuestro backend ni por nuestro código.
      const { error, paymentIntent } = await confirmPayment(clientSecret, {
        paymentMethodType: "Card",
        paymentMethodData: { billingDetails: { email: "residente@ejemplo.com" } },
      });
      if (error) throw new Error(error.message);

      Alert.alert("Resultado", `Estado del pago: ${paymentIntent?.status}`);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "No se pudo procesar el pago");
    }
  };

  return (
    <>
      <CardField
        postalCodeEnabled={false}
        placeholders={{ number: "4242 4242 4242 4242" }}
        style={styles.card}
        cardStyle={{ backgroundColor: "#FFFFFF", textColor: "#000000" }}
        onCardChange={(d) => setCardComplete(d.complete)}
      />
      <Button title={loading ? "Procesando..." : "Pagar con CardField"} onPress={pay} disabled={loading || !cardComplete} />
    </>
  );
}

const styles = StyleSheet.create({ card: { height: 50, marginVertical: 16 } });
