/**
 * Cloudflare Pages Function — STUB (NO CONECTADO)
 * Ruta futura: POST /api/create-checkout
 *
 * Propósito en producción:
 * - Recibir únicamente [{ price_id, quantity }] desde js/checkout.js
 * - Validar que los price_id pertenezcan a la lista permitida del catálogo
 * - Crear una sesión de Stripe Checkout usando env.STRIPE_SECRET_KEY
 * - Retornar { url: session.url } para redirigir al pago seguro
 *
 * Estado actual: Prototipo sin Stripe conectado.
 */
export async function onRequestPost() {
  return new Response(
    JSON.stringify({
      error: 'Stripe Checkout aún no está conectado en este prototipo.',
      status: 'not_implemented',
      expected_payload: [{ price_id: 'price_PLACEHOLDER_...', quantity: 1 }],
    }),
    {
      status: 501,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }
  );
}
