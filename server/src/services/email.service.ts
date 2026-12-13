import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { mailer } from '../config/mailer.js';
import { escapeHtml, formatDate, formatMoney } from '../utils/format.js';
import type { PublicUser } from './auth.service.js';
import type { OrderView } from './order.service.js';

const buildText = (user: PublicUser, order: OrderView): string => {
  const items = order.items.map(
    (item) =>
      `- ${item.title} by ${item.author} (${item.format}) x ${item.quantity}: ` +
      formatMoney(item.rentalFeeCents * item.quantity, order.currency),
  );
  return [
    `Hello ${user.name},`,
    'Thank you for renting with us. Here is your rental summary.',
    [
      `Order ID: ${order.id}`,
      `Rental date: ${formatDate(order.orderDate)}`,
      `Due date: ${formatDate(order.dueDate)}`,
    ].join('\n'),
    items.join('\n'),
    `Total fee: ${formatMoney(order.totalFeeCents, order.currency)}`,
    `View your order: ${env.CLIENT_URL}/orders/${order.id}`,
  ].join('\n\n');
};

const buildHtml = (user: PublicUser, order: OrderView): string => {
  const rows = order.items.map(
    (item) => `
      <tr>
        <td>${escapeHtml(item.title)}<br><small>${escapeHtml(item.author)}</small></td>
        <td>${item.format}</td>
        <td align="right">${item.quantity}</td>
        <td align="right">${formatMoney(item.rentalFeeCents * item.quantity, order.currency)}</td>
      </tr>`,
  );
  return `
    <p>Hello ${escapeHtml(user.name)},</p>
    <p>Thank you for renting with us. Here is your rental summary.</p>
    <p>
      <strong>Order ID:</strong> ${order.id}<br>
      <strong>Rental date:</strong> ${formatDate(order.orderDate)}<br>
      <strong>Due date:</strong> ${formatDate(order.dueDate)}
    </p>
    <table cellpadding="8" border="1" style="border-collapse: collapse">
      <tr><th align="left">Book</th><th align="left">Format</th><th>Quantity</th><th>Fee</th></tr>
      ${rows.join('')}
      <tr>
        <td colspan="3"><strong>Total fee</strong></td>
        <td align="right"><strong>${formatMoney(order.totalFeeCents, order.currency)}</strong></td>
      </tr>
    </table>
    <p><a href="${env.CLIENT_URL}/orders/${order.id}">View your order</a></p>`;
};

/** Sends the confirmation. It never throws, because the order is already saved at this point. */
export const sendRentalConfirmation = async (user: PublicUser, order: OrderView): Promise<void> => {
  try {
    const info = await mailer.sendMail({
      to: { name: user.name, address: user.email },
      subject: `Your book rental is confirmed (order ${order.id})`,
      text: buildText(user, order),
      html: buildHtml(user, order),
    });
    console.info(`Confirmation email sent for order ${order.id}`);
    // Only Ethereal test accounts have a preview page.
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) console.info(`Email preview: ${previewUrl}`);
  } catch (error) {
    console.error(`Confirmation email for order ${order.id} failed:`, error);
  }
};
