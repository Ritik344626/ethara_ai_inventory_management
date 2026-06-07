import Icon from "./Icon";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function OrderDetailsModal({ order, onClose }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        aria-labelledby="order-details-title"
        aria-modal="true"
        className="modal modal--wide"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal__header">
          <div>
            <span className="eyebrow">Order #{order.id}</span>
            <h2 id="order-details-title">{order.customer.full_name}</h2>
            <p>{new Date(order.created_at).toLocaleString()}</p>
          </div>
          <button
            aria-label="Close order details"
            className="icon-button"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="order-details">
          <div className="order-details__customer">
            <div>
              <span>Customer email</span>
              <strong>{order.customer.email}</strong>
            </div>
            <div>
              <span>Total amount</span>
              <strong>{currencyFormatter.format(Number(order.total_amount))}</strong>
            </div>
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product.name}</td>
                    <td>
                      <code className="sku">{item.product.sku}</code>
                    </td>
                    <td>{item.quantity}</td>
                    <td>{currencyFormatter.format(Number(item.unit_price))}</td>
                    <td className="price-cell">
                      {currencyFormatter.format(Number(item.line_total))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default OrderDetailsModal;
