import nodemailer from 'nodemailer';

const isEmailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const formatCurrency = (amount) => `Rs ${Number(amount).toFixed(2)}`;

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const invoiceText = (order) => [
  `HimShakti order invoice: ${order.invoiceNumber}`,
  '',
  `Customer: ${order.customer.name}`,
  `Phone: ${order.customer.phone}`,
  `Address: ${order.customer.address}`,
  '',
  'Items:',
  ...order.items.map((item) => `- ${item.name} (${item.weight}) x ${item.quantity}: ${formatCurrency(item.lineTotal)}`),
  '',
  `Total: ${formatCurrency(order.totalAmount)}`,
  `Payment: ${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI payment on delivery confirmation'}`,
  `Order status: ${order.orderStatus}`,
].join('\n');

const invoiceHtml = (order) => {
  const items = order.items.map((item) => `<tr><td>${escapeHtml(item.name)} (${escapeHtml(item.weight)}) × ${item.quantity}</td><td style="text-align:right">${formatCurrency(item.lineTotal)}</td></tr>`).join('');
  return `<main style="font-family:Arial,sans-serif;color:#23342c;max-width:620px;margin:auto"><h1 style="color:#1f6448">HimShakti invoice</h1><p><strong>Invoice:</strong> ${escapeHtml(order.invoiceNumber)}</p><p><strong>Customer:</strong> ${escapeHtml(order.customer.name)}<br><strong>Phone:</strong> ${escapeHtml(order.customer.phone)}<br><strong>Delivery address:</strong> ${escapeHtml(order.customer.address)}</p><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;border-bottom:1px solid #ddd;padding:8px 0">Item</th><th style="text-align:right;border-bottom:1px solid #ddd;padding:8px 0">Amount</th></tr></thead><tbody>${items}</tbody><tfoot><tr><th style="text-align:left;padding-top:12px">Total</th><th style="text-align:right;padding-top:12px">${formatCurrency(order.totalAmount)}</th></tr></tfoot></table><p><strong>Payment:</strong> ${order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI payment on delivery confirmation'}</p><p>Thank you for choosing HimShakti.</p></main>`;
};

export async function sendOrderInvoice(order) {
  if (!isEmailConfigured()) return { sent: false, reason: 'not-configured' };

  const customerEmail = order.customer.email;
  const ownerEmail = process.env.OWNER_EMAIL;
  if (!customerEmail && !ownerEmail) return { sent: false, reason: 'no-recipient' };

  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: String(process.env.SMTP_SECURE ?? port === 465).toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    // BCC keeps the owner address private from customers and customer addresses private from one another.
    to: customerEmail || ownerEmail,
    bcc: ownerEmail && ownerEmail !== customerEmail ? ownerEmail : undefined,
    subject: `HimShakti order invoice ${order.invoiceNumber}`,
    text: invoiceText(order),
    html: invoiceHtml(order),
  });
  return { sent: true };
}
