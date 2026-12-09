# Stripe en React Native – ejemplo mínimo

Basado en la implementación de **beqando** (React web + Spring Boot). Solo cubre el consumo de Stripe.

```
stripe-rn-example/
├── backend/   Node/Express (~80 líneas). Equivale a PaymentController.java de beqando-backend
└── mobile/    App Expo con los dos flujos de pago
```

## Cómo funciona (igual en beqando y en móvil)

```
 App móvil                 Tu backend                   Stripe
    │  1. POST create-payment-intent (monto)  │              │
    │ ───────────────────────────────────────►│  crea PI ───►│
    │  2. ◄────────── clientSecret ───────────│◄─────────────│
    │  3. SDK confirma el pago con clientSecret (tarjeta va directo a Stripe) ──►│
    │  4. ◄──────────────── resultado ────────────────────────────────────────────│
    │                                         │  5. webhook payment_intent.succeeded
    │                                         │◄─────────────│  (verifica firma, marca pagado)
```

| Beqando (web)                                   | Este ejemplo (móvil)                              |
|-------------------------------------------------|---------------------------------------------------|
| `loadStripe(pk)` + `<Elements>`                 | `<StripeProvider publishableKey>` (`App.tsx`)     |
| `<PaymentElement/>` + `stripe.confirmPayment()` | `PaymentSheet` (`PaymentSheetFlow.tsx`) o `CardField` + `confirmPayment` (`CardFieldFlow.tsx`) |
| `POST /api/payments/create-payment-intent`      | igual (`backend/server.js`, `mobile/src/api.ts`)  |
| `POST /api/payments/webhook`                    | igual, verifica firma con `STRIPE_WEBHOOK_SECRET` |

### Reglas importantes
1. La **secret key (`sk_`) solo vive en el backend**. La app solo conoce la `pk_`.
2. Los montos van en **centavos** (`50000` = $500.00).
3. El **webhook es la fuente de verdad** del pago (la app podría cerrarse antes de enterarse). Ahí se marca el adeudo como pagado.
4. El webhook necesita el **body crudo** para validar la firma (`express.raw`, antes de `express.json`).
5. En producción calcula el monto en el servidor; no confíes en el que manda la app.
6. `CardField` y `PaymentSheet` no funcionan en web; en Kaaj existe `stripe.web.ts` como stub para eso.

## Cómo correrlo

### 1. Backend
```bash
cd backend
cp .env.example .env     # pega tus llaves de prueba (Dashboard Stripe → Developers → API keys)
npm install
npm start                # http://localhost:4242
```
Webhook local (requiere [Stripe CLI](https://stripe.com/docs/stripe-cli)):
```bash
stripe login
stripe listen --forward-to localhost:4242/api/payments/webhook   # imprime whsec_... → ponlo en .env y reinicia
```

### 2. App móvil
```bash
cd mobile
cp .env.example .env     # EXPO_PUBLIC_API_URL con la IP de tu compu (no localhost en dispositivo físico)
npm install
npx expo prebuild        # el SDK de Stripe es nativo
npx expo run:ios         # o run:android
```
> Si `npm install` marca conflictos de versiones, usa `npx expo install --fix`.

### 3. Probar
Tarjeta `4242 4242 4242 4242`, fecha futura, CVC cualquiera. Otras:
`4000 0000 0000 9995` (rechazada), `4000 0025 0000 3155` (pide 3D Secure).
Verás `✅ Pago exitoso` en la consola del backend cuando llegue el webhook.

## Cuál flujo usar
- **PaymentSheet**: menos código, UI de Stripe, soporta Apple/Google Pay y 3DS. Recomendado.
- **CardField**: control total del diseño; es lo que hoy usa `KaajMobile/src/app/(residente)/pagos.tsx`.
