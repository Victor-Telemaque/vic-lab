import { NextResponse } from "next/server";
import { siteConfig } from "@/lib/site-config";

type ContactBody = {
  name?: string;
  email?: string;
  message?: string;
  company?: string; // honeypot
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildMailto(to: string, subject: string, text: string) {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

export async function POST(request: Request) {
  let body: ContactBody;

  try {
    body = (await request.json()) as ContactBody;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (body.company?.trim()) {
    return NextResponse.json({ ok: true });
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const message = body.message?.trim() ?? "";

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || email.length > 120) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  if (message.length < 10 || message.length > 4000) {
    return NextResponse.json({ error: "invalid_message" }, { status: 400 });
  }

  const to = siteConfig.email;
  const subject = `Vic Lab — message de ${name}`;
  const text = `Nom: ${name}\nEmail: ${email}\n\n${message}`;
  const mailto = buildMailto(to, subject, text);

  const web3Key = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  if (!web3Key) {
    // Instant path — FormSubmit was too slow / unreliable.
    return NextResponse.json({ ok: true, mailto });
  }

  try {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: web3Key,
        subject,
        from_name: name,
        email,
        message: text,
        to,
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "send_failed", mailto }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "send_failed", mailto }, { status: 502 });
  }
}
