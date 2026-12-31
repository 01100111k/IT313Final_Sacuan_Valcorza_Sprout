import type { Sale } from "@/types/sale";

import type {
  ReceiptSettings,
  SellerProfile,
  ShopDetails,
} from "@/types/settings";

import {
  DEFAULT_RECEIPT_SETTINGS,
  DEFAULT_SHOP_DETAILS,
} from "@/types/settings";

import { formatCurrency } from "@/utils/formatCurrency";

// ========================================
// DEFAULT RECEIPT INFORMATION
// ========================================

export const DEFAULT_SHOP_NAME = DEFAULT_SHOP_DETAILS.name;

export const DEFAULT_RECEIPT_FOOTER = DEFAULT_RECEIPT_SETTINGS.footerMessage;

// ========================================
// RECEIPT CUSTOMIZATION TYPES
// ========================================

export type ReceiptCustomization = {
  shopName: string;
  shopAddress: string;
  contactNumber: string;
  shopEmail: string;
  sellerName: string;
  footerMessage: string;
};

export type ReceiptCustomizationInput = string | ReceiptCustomization;

// ========================================
// CREATE CUSTOMIZED RECEIPT INFORMATION
// ========================================

export function createReceiptCustomization(
  shop: ShopDetails,
  receipt: ReceiptSettings,
  profile: SellerProfile,
): ReceiptCustomization {
  return {
    shopName: shop.name.trim() || DEFAULT_SHOP_NAME,

    shopAddress: receipt.showShopAddress ? shop.address.trim() : "",

    contactNumber: receipt.showContactNumber ? shop.contactNumber.trim() : "",

    shopEmail: receipt.showShopEmail ? shop.email.trim() : "",

    sellerName: receipt.showSellerName ? profile.name.trim() : "",

    footerMessage: receipt.footerMessage.replace(/\r\n/g, "\n").trim(),
  };
}

// ========================================
// NORMALIZE RECEIPT CUSTOMIZATION
// ========================================

export function normalizeReceiptCustomization(
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): ReceiptCustomization {
  // Maintain compatibility with existing
  // receipt calls that pass a shop name.

  if (typeof customization === "string") {
    return {
      shopName: customization.trim() || DEFAULT_SHOP_NAME,

      shopAddress: "",

      contactNumber: "",

      shopEmail: "",

      sellerName: "",

      footerMessage: DEFAULT_RECEIPT_FOOTER,
    };
  }

  return {
    shopName: customization.shopName.trim() || DEFAULT_SHOP_NAME,

    shopAddress: customization.shopAddress.trim(),

    contactNumber: customization.contactNumber.trim(),

    shopEmail: customization.shopEmail.trim(),

    sellerName: customization.sellerName.trim(),

    footerMessage: customization.footerMessage.replace(/\r\n/g, "\n").trim(),
  };
}

// ========================================
// RECEIPT INFORMATION LINES
// ========================================

export function getReceiptInformationLines(
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): string[] {
  const details = normalizeReceiptCustomization(customization);

  const lines: string[] = [];

  if (details.shopAddress) {
    lines.push(details.shopAddress);
  }

  if (details.contactNumber) {
    lines.push(details.contactNumber);
  }

  if (details.shopEmail) {
    lines.push(details.shopEmail);
  }

  if (details.sellerName) {
    lines.push(`Seller: ${details.sellerName}`);
  }

  return lines;
}

// ========================================
// RECEIPT DATE FORMATTING
// ========================================

export function formatReceiptDate(dateString: string): string {
  return new Date(dateString).toLocaleString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// ========================================
// SAFE HTML TEXT
// ========================================

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ========================================
// GENERATE RECEIPT HTML
// ========================================

export function generateReceiptHtml(
  sale: Sale,

  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): string {
  const details = normalizeReceiptCustomization(customization);

  // Generate optional business information.
  // Avoid unnecessary HTML whitespace.

  const informationLines = getReceiptInformationLines(details);

  const shopInformationHtml = informationLines
    .map(
      (line) => `<div class="muted shop-information">${escapeHtml(line)}</div>`,
    )
    .join("");

  // Generate optional receipt footer.
  // Preserve intentional line breaks only.

  const footerMessageHtml = details.footerMessage
    ? `<div class="footer-message">${escapeHtml(details.footerMessage)}</div>`
    : "";

  // Generate purchased product rows.
  // Internal costs and profit are excluded.

  const itemRows = sale.items
    .map(
      (item) => `
        <tr>
          <td>
            <strong>
              ${escapeHtml(item.productName)}
            </strong>

            <div class="muted">
              ${item.quantity} ×
              ${formatCurrency(item.sellingPrice)}
            </div>
          </td>

          <td class="amount">
            ${formatCurrency(item.subtotal)}
          </td>
        </tr>
      `,
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        />

        <title>Sprout Receipt</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 24px;
            background: #ffffff;
            color: #183E2E;
            font-family: Arial, sans-serif;
            font-size: 14px;
          }

          .receipt {
            width: 100%;
            max-width: 420px;
            margin: 0 auto;
            border: 1px solid #E1E6E0;
            border-radius: 16px;
            padding: 24px;
          }

          .header {
            text-align: center;
          }

          .brand {
            color: #237653;
            font-size: 36px;
            font-weight: bold;
            letter-spacing: -2px;
            margin: 0 0 12px;
          }

          .shop {
            font-size: 18px;
            font-weight: bold;
            overflow-wrap: anywhere;
            margin-bottom: 8px;
          }

          .muted {
            color: #6B756E;
            font-size: 12px;
            line-height: 1.6;
          }

          /* Compact business information */

          .shop-information {
            overflow-wrap: anywhere;
            white-space: normal;
            margin: 2px 0;
            line-height: 1.4;
          }

          .receipt-label {
            margin: 14px 0 6px;
          }

          .reference {
            overflow-wrap: anywhere;
          }

          .divider {
            border-top: 1px dashed #D5DDD6;
            margin: 20px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th {
            color: #6B756E;
            text-align: left;
            font-size: 11px;
            padding-bottom: 12px;
          }

          td {
            padding: 10px 0;
            vertical-align: top;
            overflow-wrap: anywhere;
          }

          tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .amount {
            text-align: right;
            white-space: nowrap;
            padding-left: 12px;
          }

          .summary-row {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            margin: 12px 0;
          }

          .summary-row span:last-child,
          .summary-row strong:last-child {
            text-align: right;
          }

          .total {
            font-size: 22px;
            font-weight: bold;
            color: #237653;
          }

          .footer {
            text-align: center;
            color: #237653;
            line-height: 1.6;
            font-size: 12px;
          }

          /* Preserve intentional footer
             line breaks without extra spaces */

          .footer-message {
            white-space: pre-line;
            overflow-wrap: anywhere;
            margin: 0 0 8px;
            line-height: 1.5;
          }

          .powered-by {
            color: #858F87;
            font-size: 11px;
            margin: 0;
          }

          .paid {
            display: inline-block;
            background: #E8F1E9;
            color: #237653;
            border-radius: 20px;
            padding: 6px 14px;
            font-weight: bold;
            font-size: 12px;
            margin-top: 12px;
          }
        </style>
      </head>

      <body>
        <div class="receipt">

          <!-- Receipt header -->

          <div class="header">
            <div class="brand">sprout</div>

            <div class="shop">
              ${escapeHtml(details.shopName)}
            </div>

            ${shopInformationHtml}

            <p class="muted receipt-label">
              Sales receipt
            </p>

            <div class="muted reference">
              ${escapeHtml(sale.id)}
            </div>

            <div class="muted">
              ${escapeHtml(formatReceiptDate(sale.createdAt))}
            </div>

            <div class="paid">PAID</div>
          </div>

          <div class="divider"></div>

          <!-- Purchased products -->

          <table>
            <thead>
              <tr>
                <th>ITEM</th>

                <th class="amount">
                  AMOUNT
                </th>
              </tr>
            </thead>

            <tbody>
              ${itemRows}
            </tbody>
          </table>

          <div class="divider"></div>

          <!-- Payment summary -->

          <div class="summary-row">
            <span>Total items</span>

            <span>${sale.totalItems}</span>
          </div>

          <div class="summary-row total">
            <span>Total</span>

            <span>
              ${formatCurrency(sale.totalAmount)}
            </span>
          </div>

          <div class="summary-row">
            <span>Payment method</span>

            <span>Cash</span>
          </div>

          <div class="summary-row">
            <span>Cash received</span>

            <span>
              ${formatCurrency(sale.cashReceived)}
            </span>
          </div>

          <div class="summary-row">
            <strong>Change</strong>

            <strong>
              ${formatCurrency(sale.change)}
            </strong>
          </div>

          <div class="divider"></div>

          <!-- Customized receipt footer -->

          <div class="footer">
            ${footerMessageHtml}

            <div class="powered-by">
              Powered by Sprout
            </div>
          </div>

        </div>
      </body>
    </html>
  `;
}
