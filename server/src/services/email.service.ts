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

const CELL = 'padding:12px 0;border-bottom:1px solid #dfe5e2;vertical-align:top';

const buildHtml = (user: PublicUser, order: OrderView): string => {
  const rows = order.items.map(
    (item) => `
      <tr>
        <td style="${CELL}">
          <strong>${escapeHtml(item.title)}</strong><br>
          <span style="color:#55635d">${escapeHtml(item.author)}</span>
        </td>
        <td style="${CELL}">${item.format}</td>
        <td style="${CELL}" align="right">${item.quantity}</td>
        <td style="${CELL}" align="right">
          ${formatMoney(item.rentalFeeCents * item.quantity, order.currency)}
        </td>
      </tr>`,
  );
  // Mail programs ignore style sheets, so the styles are inline.
  return `
    <div style="max-width:600px;margin:0 auto;padding:24px;font:16px/1.5 sans-serif;color:#17211d">
      <h1 style="margin:0 0 16px;font-size:24px">Your rental is confirmed</h1>
      <p>Hello ${escapeHtml(user.name)},</p>
      <p>Thank you for renting with us. Here is your rental summary.</p>
      <p style="padding:16px;background:#e8f1ed;border-radius:8px">
        Please return by <strong>${formatDate(order.dueDate)}</strong><br>
        Rental date: ${formatDate(order.orderDate)}<br>
        Order ID: ${order.id}
      </p>
      <table cellspacing="0" style="width:100%;border-collapse:collapse;font-size:15px">
        <tr>
          <th style="${CELL}" align="left">Book</th>
          <th style="${CELL}" align="left">Format</th>
          <th style="${CELL}" align="right">Quantity</th>
          <th style="${CELL}" align="right">Fee</th>
        </tr>
        ${rows.join('')}
        <tr>
          <td colspan="3" style="padding:12px 0"><strong>Total fee</strong></td>
          <td style="padding:12px 0" align="right">
            <strong>${formatMoney(order.totalFeeCents, order.currency)}</strong>
          </td>
        </tr>
      </table>
      <p style="margin-top:24px">
        <a href="${env.CLIENT_URL}/orders/${order.id}"
          style="display:inline-block;padding:12px 20px;border-radius:8px;background:#1d5c4d;color:#ffffff;text-decoration:none">
          View your order
        </a>
      </p>
    </div>`;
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
