import "server-only";

// Відправка листів через HTTP API Resend (https://resend.com) — без додаткових
// залежностей. Потрібні env:
//   RESEND_API_KEY — API-ключ Resend
//   EMAIL_FROM     — адреса відправника, напр. "Поштар <login@your-domain.com>"
//                    (домен має бути підтверджений у Resend; для тесту можна
//                    "onboarding@resend.dev", але тоді листи йдуть лише на
//                    пошту власника акаунта Resend)

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error("Email is not configured: set RESEND_API_KEY and EMAIL_FROM");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      text: params.text,
      html: params.html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend error ${res.status}: ${body.slice(0, 300)}`);
  }
}
