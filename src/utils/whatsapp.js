export function buildWhatsAppMessage({ productName, quantity, address = '' }) {
  return `Hello HimShakti,

I want to order:

Product: ${productName}
Quantity: ${quantity}
Address: ${address}

Please share the next steps.`;
}

export function buildWhatsAppLink(orderDetails, phoneNumber) {
  if (!phoneNumber) return '#';
  const message = buildWhatsAppMessage(orderDetails);
  return `https://wa.me/${String(phoneNumber).replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralInquiryLink(phoneNumber) {
  if (!phoneNumber) return '#';
  const message = `Hello HimShakti,

Namaste! I would like to know more about your products and place an order. Please share the available items and next steps.`;
  return `https://wa.me/${String(phoneNumber).replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

export function buildOwnerOrderMessage(order) {
  const payment = order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI (pending confirmation)';
  const lines = order.items.map((item) => `- ${item.name} (${item.weight}) × ${item.quantity} = Rs ${item.lineTotal}`);
  return `New HimShakti order: ${order.invoiceNumber}

Prepare:
${lines.join('\n')}

Total: Rs ${order.totalAmount}
Payment: ${payment}

Customer: ${order.customer.name}
Phone: ${order.customer.phone}
Email: ${order.customer.email}
Address: ${order.customer.address}

Status: ${order.orderStatus}`;
}

export function buildOwnerOrderLink(order, phoneNumber) {
  if (!phoneNumber) return '#';
  return `https://wa.me/${String(phoneNumber).replace(/\D/g, '')}?text=${encodeURIComponent(buildOwnerOrderMessage(order))}`;
}
