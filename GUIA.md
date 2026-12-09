# Guía: probar Stripe en Web y en Móvil

## 0. Preparación (una sola vez)
Necesitas 3 terminales abiertas. Requisitos: Node 20+, [Stripe CLI](https://stripe.com/docs/stripe-cli) y un `backend/.env` con `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` (llaves de **modo prueba**).

**Terminal 1 – Backend**
```bash
cd backend && npm install && npm start      # http://localhost:4242
```
**Terminal 2 – Webhooks** (pasa la sk para que escuche la cuenta correcta si tienes varias)
```bash
cd backend && set -a; source .env; set +a
stripe listen --api-key "$STRIPE_SECRET_KEY" \
  --events payment_intent.succeeded,payment_intent.payment_failed \
  --forward-to localhost:4242/api/payments/webhook
```
Copia el `whsec_...` que imprime en `STRIPE_WEBHOOK_SECRET` y reinicia el backend si cambió.

**Terminal 3 – App**
```bash
cd mobile && npm install
cp .env.example .env     # EXPO_PUBLIC_API_URL=http://<IP-de-tu-compu>:4242
```
IP de tu Mac: `ipconfig getifaddr en0`.

---

## Escenario A – WEB (navegador, sin Xcode ni Android Studio)
```bash
cd mobile && npx expo start --web           # abre http://localhost:8081
```
1. Debe verse "Stripe en React Native (versión web)", el monto y el formulario de tarjeta.
2. Tarjeta `4242 4242 4242 4242`, fecha futura, CVC cualquiera. Pulsa **Pagar**.
3. Esperado en la página: `✅ Estado del pago: succeeded`.
4. Esperado en la Terminal 1: `✅ Pago exitoso: pi_... 500 mxn`.
5. Esperado en la Terminal 2: eventos `payment_intent.succeeded` con `[200]`.

Si ves "No se pudo conectar al backend": backend apagado o `EXPO_PUBLIC_API_URL` incorrecta (reinicia `expo start` después de cambiar el `.env`).

## Escenario B – MÓVIL con Expo Go (sin Xcode ni Android Studio)
1. Instala **Expo Go** en tu celular (App Store / Play Store).
2. Celular y compu en la **misma red wifi**.
3. `cd mobile && npx expo start` y escanea el QR (cámara en iPhone, app Expo Go en Android).
4. Verás los botones: **A) PaymentSheet** (hoja de Stripe) y **B) CardField** (campo embebido).
5. Paga con `4242 4242 4242 4242`. Esperado: alerta de éxito + `✅ Pago exitoso` en la Terminal 1.

## Escenario C – MÓVIL con simulador (requiere Xcode o Android Studio)
```bash
cd mobile && npx expo prebuild && npx expo run:ios      # o run:android
```
En el emulador Android usa `EXPO_PUBLIC_API_URL=http://10.0.2.2:4242`.

---

## Tarjetas de prueba
| Número | Resultado |
|---|---|
| `4242 4242 4242 4242` | Pago exitoso |
| `4000 0000 0000 9995` | Rechazada (fondos insuficientes) → evento `payment_failed` |
| `4000 0025 0000 3155` | Pide autenticación 3D Secure |

---

## Diferencias Web vs. Móvil con Stripe

| | **Web** (beqando / `App.web.tsx`) | **Móvil** (`App.tsx`) |
|---|---|---|
| Paquete | `@stripe/stripe-js` + `@stripe/react-stripe-js` | `@stripe/stripe-react-native` (módulo **nativo**) |
| Inicialización | `loadStripe(pk)` + `<Elements clientSecret>` | `<StripeProvider publishableKey>` |
| UI de pago | `<PaymentElement/>` (iframe de Stripe) | `PaymentSheet` (hoja nativa) o `CardField` (campo nativo) |
| Confirmar pago | `stripe.confirmPayment({ elements })` | `presentPaymentSheet()` o `confirmPayment(clientSecret)` |
| Redirecciones (3DS, bancos) | `return_url` = URL web | `returnURL` = *deep link* de la app (`stripeexample://`) |
| Apple/Google Pay | Parcial, vía navegador | Nativo (requiere config en app.json y cuentas) |
| Compilación | Funciona en el navegador | Requiere Expo Go o build nativo (`prebuild`) |
| Funciona en el otro entorno | No existe en móvil | **No existe en web** (por eso Kaaj tiene `stripe.web.ts`) |

### Lo que es IGUAL en los dos (y es lo importante)
- El **backend es el mismo**: `create-payment-intent` y `webhook`. No hay código de Stripe distinto en el servidor.
- El flujo: la app pide `clientSecret` → el SDK confirma el pago directo con Stripe → el **webhook** avisa al backend.
- La **pk** vive en el cliente, la **sk** solo en el servidor.
- Montos en centavos. Los datos de tarjeta nunca pasan por nuestro backend.

### Cómo se organiza en el código
- Expo elige archivo por plataforma: `App.web.tsx` en navegador, `App.tsx` en celular.
- Kaaj usa el mismo truco con `src/lib/stripe.ts` (nativo) y `src/lib/stripe.web.ts` (stub que avisa "disponible en la app móvil").

## Problemas comunes
| Síntoma | Causa |
|---|---|
| No conecta al backend desde el celular | `localhost` en el `.env` móvil; usa la IP de la compu |
| El backend no imprime `✅ Pago exitoso` | `stripe listen` apagado, cuenta distinta a la de la sk, o `whsec_` desactualizado (reinicia el backend) |
| `must specify events to forward` | Falta `--events ...` en `stripe listen` |
| Webhook responde 400 "Invalid signature" | `STRIPE_WEBHOOK_SECRET` no coincide con el que imprime `stripe listen` |
| Expo Go dice versión incompatible | Actualiza Expo Go o usa `prebuild` |
