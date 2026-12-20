/**
 * Cloudflare Pages Function — STUB (NO CONECTADO)
 * Ruta futura: POST /api/stripe-webhook
 *
 * Propósito en producción:
 * - Verificar firma con env.STRIPE_WEBHOOK_SECRET
 * - Escuchar evento checkout.session.completed
 * - Insertar la orden confirmada en la tabla `pedidos` de Supabase
 *   con estado 'pagado_pendiente_archivo'
 * - Disparar notificación (Resend / Zapier / Make) al cliente y al taller
 *
 * Estado actual: Prototipo sin Stripe ni Supabase conectados.
 */
export async function onRequestPost() {
  return new Response(
    JSON.stringify({
      error: 'Webhook de Stripe/Supabase aún no configurado en este prototipo.',
      status: 'not_implemented',
    }),
    {
      status: 501,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }
  );
}
