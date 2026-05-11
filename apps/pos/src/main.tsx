import { createRoot } from "react-dom/client";
import { CreditCard, Printer, ReceiptText, Wifi } from "lucide-react";
import { formatVnd, sampleMenuSeed } from "@sy-huan/shared";
import "./styles.css";

const cart = [
  { name: "Matcha latte", variant: "L", quantity: 1, price: 30000 },
  { name: "Trà sữa truyền thống", variant: "M", quantity: 2, price: 25000 },
];

function App() {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <main className="pos-shell">
      <header className="status-bar">
        <div>
          <strong>Văn Hơn</strong>
          <span>Ca CA-20260510-01 đang mở</span>
        </div>
        <div className="status-pills">
          <span><Printer size={16} /> Máy in sẵn sàng</span>
          <span><Wifi size={16} /> Sync chờ 0</span>
        </div>
      </header>

      <section className="selling-surface">
        <nav className="category-rail" aria-label="Nhóm món">
          {sampleMenuSeed.map((category) => <button key={category.name}>{category.name}</button>)}
        </nav>

        <section className="product-grid" aria-label="Danh sách món">
          {sampleMenuSeed.flatMap((category) => category.products).map((product) => (
            <button className="product-tile" key={product.name}>
              <strong>{product.name}</strong>
              <span>{product.variants.map((variant) => `${variant.name} ${formatVnd(variant.priceVnd)}`).join(" · ")}</span>
            </button>
          ))}
        </section>

        <aside className="cart-panel" aria-label="Giỏ hàng">
          <div className="cart-header">
            <h1>Đơn hiện tại</h1>
            <span>Mang về</span>
          </div>
          <div className="cart-lines">
            {cart.map((item) => (
              <div className="cart-line" key={`${item.name}-${item.variant}`}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.variant} x {item.quantity}</span>
                </div>
                <b>{formatVnd(item.price * item.quantity)}</b>
              </div>
            ))}
          </div>
          <div className="order-options">
            <button className="selected">Mang về</button>
            <button>Dùng tại quán</button>
          </div>
          <div className="payment-options">
            <button className="selected"><ReceiptText size={18} /> Tiền mặt</button>
            <button><CreditCard size={18} /> QR ngân hàng</button>
          </div>
          <div className="total-row">
            <span>Tổng cộng</span>
            <strong>{formatVnd(total)}</strong>
          </div>
          <button className="primary-action">Xác nhận thanh toán</button>
          <div className="print-actions">
            <button>In bill</button>
            <button>In tem ly</button>
          </div>
        </aside>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
