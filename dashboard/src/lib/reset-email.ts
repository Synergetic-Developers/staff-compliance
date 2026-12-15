const BRAND = "#0284c7";
const INK = "#1e293b";
const MUTED = "#64748b";
const LINE = "#e2e8f0";
const SUBTLE = "#f8fafc";
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function passwordResetEmailHtml({
  resetUrl,
  recipientName,
}: {
  resetUrl: string;
  recipientName?: string | null;
}): string {
  const safeUrl = escapeHtml(resetUrl);
  const greeting = recipientName
    ? `Hi ${escapeHtml(recipientName)},`
    : "Hello,";

  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:${SUBTLE};font-family:${FONT};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${SUBTLE};padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid ${LINE};border-radius:12px;">
        <tr><td style="padding:24px 32px;border-bottom:1px solid ${LINE};">
          <div style="font-size:18px;font-weight:600;color:${BRAND};">Staff Compliance</div>
        </td></tr>
        <tr><td style="padding:28px 32px;color:${INK};font-size:15px;line-height:1.6;">
          <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;color:${INK};">Reset your password</h1>
          <p style="margin:0 0 12px;color:${MUTED};">${greeting}</p>
          <p style="margin:0 0 24px;color:${MUTED};">We received a request to reset your password. Use the button below to choose a new one. This link expires in 15 minutes.</p>
          <a href="${safeUrl}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:8px;">Reset password</a>
          <p style="margin:24px 0 0;font-size:13px;color:${MUTED};">If the button does not work, copy and paste this link into your browser:<br><a href="${safeUrl}" style="color:${BRAND};word-break:break-all;">${safeUrl}</a></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid ${LINE};font-size:12px;color:${MUTED};">
          If you didn't request this, you can safely ignore this email.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
