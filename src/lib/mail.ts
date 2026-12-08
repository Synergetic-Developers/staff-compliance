import nodemailer from "nodemailer";

export interface MailInput {
  to: string;
  subject: string;
  html: string;
}

export interface MailResult {
  status: "success" | "error";
  message: string;
}

// usesendy SMTP relay: the API key is the password, the username is always "apikey".
const transporter = nodemailer.createTransport({
  host: "smtp.usesendy.com",
  port: 465,
  secure: true,
  auth: { user: "apikey", pass: process.env.USESEND_API_KEY },
});

export async function sendPasswordResetMail(
  mail: MailInput,
): Promise<MailResult> {
  // The relay rejects a blank From with an unhelpful 554, so fail with the real cause.
  if (!process.env.MAIL_FROM?.trim()) throw new Error("MAIL_FROM is not set");
  if (!process.env.USESEND_API_KEY) {
    throw new Error("USESEND_API_KEY is not set");
  }

  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
  });

  if (info.accepted.length === 0) {
    return { status: "error", message: "Failed to send email" };
  }

  return { status: "success", message: "Email sent successfully" };
}
