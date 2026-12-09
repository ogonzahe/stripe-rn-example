// Backend mínimo de ejemplo. Equivale a PaymentController.java de beqando-backend:
//   POST /api/payments/create-payment-intent  -> crea el PaymentIntent y devuelve clientSecret
//   POST /api/payments/webhook                -> Stripe nos avisa el resultado real del pago
// Además expone GET /api/payments/config (la llave PÚBLICA) como hace Kaaj (/api/pagos/config-stripe).
import "dotenv/config";
import express from "express";
import cors from "cors";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY); // la llave secreta NUNCA sale del servidor
const app = express();
app.use(cors());

// ---------------------------------------------------------------------------
// 1) WEBHOOK. Debe ir ANTES de express.json(): Stripe firma el body CRUDO y
//    si lo parseamos, la verificación de firma falla.
// ---------------------------------------------------------------------------
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    console.warn("Firma de webhook inválida:", err.message);
    return res.status(400).send("Invalid signature");
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const pi = event.data.object;
      // AQUÍ va la lógica de negocio: marcar el adeudo como pagado, guardar la venta, etc.
      // (en Beqando: saleService.createSaleWithPredictions usando pi.metadata)
      console.log("✅ Pago exitoso:", pi.id, pi.amount / 100, pi.currency, pi.metadata);
      break;
    }
    case "payment_intent.payment_failed":
      console.warn("❌ Pago fallido:", event.data.object.id);
      break;
    default:
      console.log("Evento no manejado:", event.type);
  }
  res.send("Success");
});

app.use(express.json());

// ---------------------------------------------------------------------------
// 2) Llave pública para que la app inicialice el SDK.
// ---------------------------------------------------------------------------
app.get("/api/payments/config", (_req, res) => {
  res.json({ publishableKey: process.env.STRIPE_PUBLISHABLE_KEY });
});

// ---------------------------------------------------------------------------
// 3) Crear el PaymentIntent. La app manda el monto y metadata; recibe clientSecret.
//    OJO: en producción calcula el monto en el servidor (según el adeudo en BD),
//    no confíes en el monto que manda el cliente.
// ---------------------------------------------------------------------------
app.post("/api/payments/create-payment-intent", async (req, res) => {
  try {
    const { amount, currency = "mxn", metadata = {} } = req.body; // amount en CENTAVOS (10000 = $100.00)
    if (!Number.isInteger(amount) || amount < 1000) {
      return res.status(400).json({ error: "Monto inválido (mínimo 1000 centavos)" });
    }
    const intent = await stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
      metadata, // viaja con el pago y regresa en el webhook
    });
    res.json({ clientSecret: intent.client_secret });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 4242, () =>
  console.log(`API Stripe de ejemplo en http://localhost:${process.env.PORT || 4242}`),
);
