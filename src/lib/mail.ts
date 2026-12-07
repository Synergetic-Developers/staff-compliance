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

function createTransporter() {
  const host = process.env.SMTP_HOST || "smtp.usesendy.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== "false";
  const user = process.env.SMTP_USER || "apikey";
  const pass = process.env.SMTP_PASS || process.env.USESEND_API_KEY || "";

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });
}

export async function sendPasswordResetMail(
  mail: MailInput,
): Promise<MailResult> {
  const from = process.env.MAIL_FROM?.trim();
  if (!from) {
    throw new Error("MAIL_FROM is not configured");
  }

  const pass = process.env.SMTP_PASS || process.env.USESEND_API_KEY;
  if (!pass) {
    throw new Error("SMTP_PASS (or USESEND_API_KEY) is not configured");
  }

  const transporter = createTransporter();
  const info = await transporter.sendMail({
    from,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
  });

  if (!info.accepted || info.accepted.length === 0) {
    return { status: "error", message: "Email delivery was not accepted" };
  }

  return { status: "success", message: "Email sent successfully" };
}
