"use server";

export async function sendContactMessage(formData: FormData): Promise<{ ok: boolean; error: string | undefined }> {
  const name = (formData.get("name") as string | null)?.trim() ?? "";
  const email = (formData.get("email") as string | null)?.trim() ?? "";
  const message = (formData.get("message") as string | null)?.trim() ?? "";

  if (!name || !email || !message) {
    return { ok: false, error: "All fields are required." };
  }

  const TO_STRING = process.env.CONTACT_EMAIL;
  if (!TO_STRING) {
    console.error("[contact] Configuration Error: CONTACT_EMAIL env var is missing.");
    return { ok: false, error: "Backend failed to send email please try again later." };
  }

  // 🔄 Transform the comma-separated string into a clean TypeScript array
  const TO_ARRAY = TO_STRING.split(",").map(email => email.trim());

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);

    await resend.emails.send({
      from: "onboarding@resend.dev", // Keep as onboarding@resend.dev for the free tier testing
      to: TO_ARRAY,                  // Pass the converted array here
      subject: `[MY FINANCIAL SIDEKICK] Contact form from: ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });

    return { ok: true, error: undefined };
    
  } catch (err) {
    console.error("[contact] Resend API Error:", err);
    return { ok: false, error: "Backend failed to send email please try again later." };
  }
}
