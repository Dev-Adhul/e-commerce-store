import nodemailer from "nodemailer";

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: Number(process.env.MAIL_PORT) === 465,
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS
    }
  });
};

const wrapHtmlEmail = (title, bodyHtml) => `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background:#F6F7F2;font-family:Arial,Helvetica,sans-serif;color:#14332B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F6F7F2;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #DCE0D5;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="background:#14332B;padding:24px 32px;">
                <span style="font-size:24px;font-weight:700;letter-spacing:-0.5px;color:#FFFFFF;">voltnest</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;background:#FFFFFF;color:#14332B;font-size:15px;line-height:1.6;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="background:#EEF1E8;padding:18px 32px;text-align:center;font-size:12px;color:#527F80;">
                VoltNest — Tools for curious minds. Possibilities for every classroom.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

export const sendOtpEmail = async (email, otp) => {
  const transporter = createTransporter();

  const html = wrapHtmlEmail(
    "VoltNest Verification Code",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#14332B;">Verify your email</h1>
      <p style="margin:0 0 20px;color:#42544F;">
        Use the 6-digit verification code below to complete your VoltNest verification. This code expires in <strong>5 minutes</strong>.
      </p>
      <div style="text-align:center;margin:24px 0;">
        <span style="display:inline-block;padding:14px 28px;border-radius:10px;background:#F6F7F2;border:1px solid #DCE0D5;font-size:30px;font-weight:700;letter-spacing:8px;color:#14332B;">
          ${otp}
        </span>
      </div>
      <p style="margin:0;font-size:13px;color:#6B7670;">
        Do not share this code with anyone. If you did not request it, you can safely ignore this email.
      </p>
    `
  );

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: "Your VoltNest verification code",
    text: `Your VoltNest verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
    html
  });
};

export const sendPasswordResetEmail = async (email, resetUrl) => {
  const transporter = createTransporter();

  const html = wrapHtmlEmail(
    "Reset your VoltNest password",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#14332B;">Reset your password</h1>
      <p style="margin:0 0 22px;color:#42544F;">
        We received a request to reset your VoltNest password. Click the button below to choose a new one. This link expires in <strong>15 minutes</strong>.
      </p>
      <p style="text-align:center;margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 28px;border-radius:999px;background:#14332B;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">
          Reset Password
        </a>
      </p>
      <p style="margin:18px 0 0;font-size:12px;color:#6B7670;word-break:break-all;">
        If the button doesn't work, copy and paste this link into your browser:<br />
        <a href="${resetUrl}" style="color:#527F80;">${resetUrl}</a>
      </p>
    `
  );

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: "Reset your VoltNest password",
    text: `Use this link to reset your password: ${resetUrl}\nThis link expires in 15 minutes. If you did not request this, ignore this email.`,
    html
  });
};

export const sendOrderEmail = async (email, subject, heading, order) => {
  const transporter = createTransporter();
  const shortId = String(order?._id || "").slice(-6).toUpperCase();
  const rows = (order?.items || [])
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #ECEFE8;">${item.name} × ${item.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px solid #ECEFE8;text-align:right;font-weight:600;">₹${Number(item.price * item.quantity).toLocaleString("en-IN")}</td>
        </tr>
      `
    )
    .join("");

  const html = wrapHtmlEmail(
    subject,
    `
      <h1 style="margin:0 0 8px;font-size:22px;color:#14332B;">${heading}</h1>
      <p style="margin:0 0 18px;color:#527F80;font-size:13px;">Order Reference: <strong>#VN-${shortId}</strong></p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;margin-bottom:16px;">
        ${rows}
        <tr>
          <td style="padding:12px 0 0;font-weight:700;">Total</td>
          <td style="padding:12px 0 0;text-align:right;font-weight:700;">₹${Number(order?.totalAmount || 0).toLocaleString("en-IN")}</td>
        </tr>
      </table>
      ${
        order?.shippingAddress
          ? `<div style="background:#F6F7F2;border:1px solid #DCE0D5;border-radius:10px;padding:12px 14px;font-size:13px;color:#42544F;">
              <strong>Delivery Address</strong><br />
              ${order.shippingAddress.fullName}<br />
              ${order.shippingAddress.street}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}<br />
              Phone: ${order.shippingAddress.phone}
            </div>`
          : ""
      }
    `
  );

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject,
    text: `${heading} (Order #VN-${shortId}) — Total: ₹${Number(order?.totalAmount || 0).toLocaleString("en-IN")}`,
    html
  });
};
