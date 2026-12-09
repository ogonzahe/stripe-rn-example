import { useEffect, useState } from "react";
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { StripeProvider } from "@stripe/stripe-react-native";
import { StatusBar } from "expo-status-bar";
import { getPublishableKey } from "./src/api";
import { PaymentSheetFlow } from "./src/PaymentSheetFlow";
import { CardFieldFlow } from "./src/CardFieldFlow";

const AMOUNT_CENTS = 50000; // $500.00 MXN. Stripe siempre trabaja en la unidad mínima (centavos).

export default function App() {
  const [publishableKey, setPublishableKey] = useState<string>();
  const [error, setError] = useState<string>();

  // La llave pública se pide al backend (como hace Kaaj), así no vive hardcodeada en la app.
  useEffect(() => {
    getPublishableKey().then(setPublishableKey).catch((e) => setError(e.message));
  }, []);

  if (error) return <Text style={styles.error}>No se pudo conectar al backend: {error}</Text>;
  if (!publishableKey) return <ActivityIndicator style={{ flex: 1 }} />;

  return (
    // StripeProvider inicializa el SDK una sola vez para toda la app.
    <StripeProvider publishableKey={publishableKey} merchantIdentifier="merchant.com.example.stripeexample">
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Stripe en React Native</Text>
          <Text>Monto a pagar: ${(AMOUNT_CENTS / 100).toFixed(2)} MXN</Text>
          <Text style={styles.hint}>Tarjeta de prueba: 4242 4242 4242 4242 · cualquier fecha futura · cualquier CVC</Text>

          <View style={styles.section}>
            <Text style={styles.subtitle}>A) PaymentSheet</Text>
            <PaymentSheetFlow amount={AMOUNT_CENTS} />
          </View>

          <View style={styles.section}>
            <Text style={styles.subtitle}>B) CardField</Text>
            <CardFieldFlow amount={AMOUNT_CENTS} />
          </View>
        </ScrollView>
      </SafeAreaView>
      <StatusBar style="auto" />
    </StripeProvider>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 18, fontWeight: "600", marginBottom: 8 },
  hint: { color: "#666", fontSize: 12 },
  section: { marginTop: 24 },
  error: { padding: 24, marginTop: 60, color: "crimson" },
});
