"use server";

export async function sendContactMessage(formData: FormData): Promise<{ ok: boolean; error: string | undefined }> {
  const name = (formData.get("name") as string | null)?.trim() ?? "";
  const email = (formData.get("email") as string | null)?.trim() ?? "";
  const message = (formData.get("message") as string | null)?.trim() ?? "";

  if (!name || !email || !message) {
    return { ok: false, error: "All fields are required." as string | undefined };
  }

  const TO = process.env.CONTACT_EMAIL;
  if (!TO) {
    // Not configured — log server-side only, never expose address to client
    console.log("[contact] message from", email, "—", message.slice(0, 80));
    return { ok: true, error: undefined };
  }
  // TODO
  /* ── FRAMEWORK: email delivery ──────────────────────────────────────────────
     Swap in your preferred transport (Resend, Nodemailer, SendGrid, etc.).
     CONTACT_EMAIL env var is set in Vercel and never shipped to the browser.

  const { Resend } = await import("resend");
  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from: "noreply@net-mortgage.vercel.app",
    to: TO,
    subject: `Contact form: ${name}`,
    text: `From: ${name} <${email}>\n\n${message}`,
  });

  ── END FRAMEWORK ── */

  console.log("[contact] TO:", TO, "| from:", email, "| msg:", message.slice(0, 80));
  return { ok: true, error: undefined };
}
