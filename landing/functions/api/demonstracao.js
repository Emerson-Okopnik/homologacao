// Recebe o formulário "Quero uma demonstração" e envia por e-mail via Resend.
// Variáveis no projeto do Cloudflare Pages (Settings > Variables and Secrets):
//   RESEND_API_KEY  (secret) chave da Resend
//   LEAD_TO_EMAIL   e-mail que recebe os pedidos (vários separados por vírgula)
//   LEAD_FROM_EMAIL opcional, padrão "VeriGrid <nao-responda@verigrid.com.br>"

const VOLUMES = ['Até 10', '11 a 30', '31 a 80', 'Mais de 80'];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const clean = (value, max) => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  // Campo invisível: robôs costumam preenchê-lo. Respondemos ok sem enviar nada.
  if (clean(data.site, 200)) return json({ ok: true });

  const nome = clean(data.nome, 120);
  const empresa = clean(data.empresa, 160);
  const whatsapp = clean(data.whatsapp, 40);
  const volume = VOLUMES.includes(data.volume) ? data.volume : 'Não informado';
  const digits = whatsapp.replace(/\D/g, '');

  if (!nome || digits.length < 10 || digits.length > 13) {
    return json({ ok: false, error: 'invalid_fields' }, 422);
  }

  if (!env.RESEND_API_KEY || !env.LEAD_TO_EMAIL) {
    return json({ ok: false, error: 'not_configured' }, 500);
  }

  const waNumber = digits.startsWith('55') ? digits : `55${digits}`;
  const rows = [
    ['Nome', nome],
    ['Empresa', empresa || 'Não informada'],
    ['WhatsApp', whatsapp],
    ['Homologações por mês', volume],
  ];

  const html = `
    <h2 style="font-family:Arial,sans-serif;color:#0A2463">Novo pedido de demonstração</h2>
    <table style="font-family:Arial,sans-serif;font-size:15px;border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#5B6B8C">${k}</td><td style="padding:6px 0;color:#0A1F5C"><b>${escapeHtml(v)}</b></td></tr>`).join('')}
    </table>
    <p style="font-family:Arial,sans-serif"><a href="https://wa.me/${waNumber}" style="color:#059669">Abrir conversa no WhatsApp</a></p>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.LEAD_FROM_EMAIL || 'VeriGrid <nao-responda@verigrid.com.br>',
      to: env.LEAD_TO_EMAIL.split(',').map((s) => s.trim()).filter(Boolean),
      subject: `Demonstração: ${nome}${empresa ? ` (${empresa})` : ''}`,
      html,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\nWhatsApp: https://wa.me/${waNumber}`,
    }),
  });

  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    return json({ ok: false, error: 'send_failed' }, 502);
  }

  return json({ ok: true });
}
