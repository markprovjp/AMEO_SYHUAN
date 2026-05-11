import { orderTotal, type Order } from '@/features/ameo/data'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function openPrintDocument(title: string, body: string) {
  const popup = window.open('', '_blank', 'width=520,height=760')
  if (!popup) return false
  popup.document.open()
  popup.document.write(body)
  popup.document.close()
  popup.document.title = title
  popup.focus()
  window.setTimeout(() => popup.print(), 250)
  return true
}

function receiptRows(order: Order) {
  return order.items.map((item) => `
    <tr>
      <td>${escapeHtml(item.name)}</td>
      <td class="right">${formatNumber(item.unitPriceVnd)}</td>
      <td class="center">x ${item.quantity}</td>
      <td class="right">${formatNumber(item.unitPriceVnd * item.quantity)}</td>
    </tr>
  `).join('')
}

function receiptBody(order: Order) {
  const total = orderTotal(order)
  return `
    <main class="bill receipt-page">
      <section class="center">
        <div class="logo">A MEO</div>
        <div class="brand">_Tea & Coffee_</div>
        <div>ĐC: 246 Lê Hồng Phong, P. Phước Hải, TP. Nha Trang</div>
        <div>ĐT: 0326 941 727</div>
      </section>
      <div class="row"><span class="pill">${escapeHtml(order.orderType)}</span><span class="center"><b>PHIẾU TÍNH TIỀN</b><br />${escapeHtml(order.code)}</span></div>
      <div class="row"><span>NV: ${escapeHtml(order.staffId)}</span><span>Giờ in: ${escapeHtml(order.time)}</span></div>
      <table><thead><tr><th>Tên hàng</th><th class="right">Đ.Giá</th><th class="center">SL</th><th class="right">Thành tiền</th></tr></thead><tbody>${receiptRows(order)}</tbody></table>
      <div class="total-row"><span>Tổng tiền hàng:</span><b>${formatNumber(total + order.discountVnd)}</b></div>
      <div class="total-row"><span>Chiết khấu:</span><b>${formatNumber(order.discountVnd)}</b></div>
      <div class="total-row strong"><span>Tổng Cộng:</span><span>${formatNumber(total)}</span></div>
      <div class="center" style="margin-top: 8px;">Anh/chị: Khách lẻ Tổng điểm: 0 (1 điểm = 1.000 đ)</div>
      <div class="thanks">AMEO xin cảm ơn !</div>
    </main>`
}

function cupLabelBodies(order: Order) {
  return order.cupLabelPlan.labels.map((label) => `
    <section class="label label-page">
      <div class="index">${label.labelNo}/${label.totalLabels}</div>
      <div class="name">${escapeHtml(label.text)}</div>
      <div class="meta">${escapeHtml(order.code)} · ${escapeHtml(order.orderType)}</div>
    </section>
  `).join('')
}

function baseReceiptStyles() {
  return `
    * { box-sizing: border-box; }
    body { margin: 0; color: #111; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .bill { width: 72mm; margin: 0 auto; }
    .center { text-align: center; } .right { text-align: right; }
    .logo { font-size: 22px; font-weight: 900; letter-spacing: 1px; margin-top: 6px; }
    .brand { font-weight: 800; }
    .pill { display: inline-block; border: 1px solid #111; border-radius: 12px; padding: 5px 9px; font-weight: 700; }
    .row { display: flex; justify-content: space-between; gap: 8px; margin-top: 7px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { border-bottom: 1px dashed #111; text-align: left; font-size: 12px; }
    td { border-bottom: 1px dashed #999; padding: 4px 0; vertical-align: top; }
    .total-row { display: flex; justify-content: space-between; margin-top: 7px; font-size: 14px; }
    .strong { font-weight: 900; }
    .thanks { margin-top: 26px; font-size: 16px; font-style: italic; font-weight: 900; text-align: center; }
  `
}

function baseLabelStyles() {
  return `
    .label { width: 46mm; height: 26mm; page-break-after: always; break-after: page; padding: 2mm; border: 1px dashed #999; font-family: Arial, sans-serif; color: #111; }
    .index { text-align: right; font-size: 9px; }
    .name { margin-top: 2mm; font-size: 15px; font-weight: 900; line-height: 1.1; }
    .meta { margin-top: 2mm; border-top: 1px dashed #111; padding-top: 1mm; font-size: 9px; }
  `
}

export function openReceiptPrint(order: Order) {
  return openPrintDocument(`Bill ${order.code}`, `<!doctype html>
    <html><head><meta charset="utf-8" />
      <style>
        @page { size: 80mm auto; margin: 4mm; }
        ${baseReceiptStyles()}
      </style>
    </head><body>${receiptBody(order)}</body></html>`)
}

export function openOrderPrintBundle(order: Order) {
  const bundleOpened = openPrintDocument(`Lệnh in ${order.code}`, `<!doctype html>
    <html><head><meta charset="utf-8" />
      <style>
        @page receipt { size: 80mm auto; margin: 4mm; }
        @page label { size: 50mm 30mm; margin: 2mm; }
        .receipt-page { page: receipt; page-break-after: always; break-after: page; }
        .label-page { page: label; }
        ${baseReceiptStyles()}
        ${baseLabelStyles()}
        .bundle-note { margin: 0 auto 8px; width: 72mm; border: 1px solid #111; padding: 6px; font: 11px Arial, sans-serif; }
        @media print { .bundle-note { display: none; } }
      </style>
    </head><body>
      <div class="bundle-note">Lệnh in liên kết: ${escapeHtml(order.code)} gồm bill và ${order.cupLabelPlan.totalLabels} tem ly. Nếu dùng 2 máy in khác nhau, có thể dùng các nút in riêng trong admin.</div>
      ${receiptBody(order)}
      ${order.cupLabelPlan.shouldPrint ? cupLabelBodies(order) : ''}
    </body></html>`)
  return {
    receiptOpened: bundleOpened,
    labelOpened: order.cupLabelPlan.shouldPrint ? bundleOpened : false,
    labelCount: order.cupLabelPlan.totalLabels,
    reason: order.cupLabelPlan.reason,
  }
}

export function openCupLabelPrint(order: Order) {
  if (order.cupLabelPlan.labels.length === 0) return false
  return openPrintDocument(`Tem ly ${order.code}`, `<!doctype html>
    <html><head><meta charset="utf-8" />
      <style>
        @page { size: 50mm 30mm; margin: 2mm; }
        * { box-sizing: border-box; }
        body { margin: 0; color: #111; }
        ${baseLabelStyles()}
      </style>
    </head><body>${cupLabelBodies(order)}</body></html>`)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('vi-VN').format(value)
}
