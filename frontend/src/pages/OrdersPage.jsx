import { useCallback, useEffect, useMemo, useState } from "react";

import Icon from "../components/Icon";
import OrderDetailsModal from "../components/OrderDetailsModal";
import OrderFormModal from "../components/OrderFormModal";
import { getCustomers } from "../services/customers";
import { createOrder, deleteOrder, getOrders } from "../services/orders";
import { getProducts } from "../services/products";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function getApiError(error) {
  const detail = error.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(" ");
  }

  return "Something went wrong. Please try again.";
}

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const [orderData, customerData, productData] = await Promise.all([
        getOrders(),
        getCustomers(),
        getProducts(),
      ]);
      setOrders(orderData);
      setCustomers(customerData);
      setProducts(productData);
    } catch (error) {
      setPageError(getApiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return orders;
    }

    return orders.filter(
      (order) =>
        String(order.id).includes(term) ||
        order.customer.full_name.toLowerCase().includes(term) ||
        order.customer.email.toLowerCase().includes(term),
    );
  }, [orders, search]);

  const canCreateOrder =
    customers.length > 0 && products.some((product) => product.quantity_in_stock > 0);

  const openCreateModal = () => {
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (!submitting) {
      setModalOpen(false);
      setFormError("");
    }
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setFormError("");

    try {
      const created = await createOrder(payload);
      setOrders((current) => [created, ...current]);
      setProducts(await getProducts());
      setNotice("Order created and stock reduced successfully.");
      setModalOpen(false);
    } catch (error) {
      setFormError(getApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (order) => {
    const confirmed = window.confirm(
      `Cancel order #${order.id}? Product stock will be restored.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingId(order.id);
    setPageError("");

    try {
      await deleteOrder(order.id);
      setOrders((current) => current.filter((item) => item.id !== order.id));
      setProducts(await getProducts());
      setNotice("Order cancelled and stock restored.");
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(null);
      }
    } catch (error) {
      setPageError(getApiError(error));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <section className="page-heading">
        <div>
          <span className="eyebrow">Sales</span>
          <h1>Orders</h1>
          <p>Create orders, validate inventory, and automatically reduce stock.</p>
        </div>
        <button
          className="button button--primary"
          disabled={!canCreateOrder || loading}
          onClick={openCreateModal}
          type="button"
        >
          <Icon name="plus" size={18} />
          Create order
        </button>
      </section>

      {!loading && !canCreateOrder && (
        <div className="notice notice--error">
          Add at least one customer and one in-stock product before creating orders.
        </div>
      )}
      {notice && <div className="notice notice--success">{notice}</div>}
      {pageError && (
        <div className="notice notice--error">
          <span>{pageError}</span>
          <button onClick={loadData} type="button">
            Retry
          </button>
        </div>
      )}

      <article className="panel products-panel">
        <div className="products-toolbar">
          <div>
            <h2>Order history</h2>
            <p>{orders.length} orders created with backend-calculated totals</p>
          </div>
          <label className="search-field">
            <Icon name="search" size={18} />
            <input
              aria-label="Search orders"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order or customer"
              value={search}
            />
          </label>
        </div>

        {loading ? (
          <div className="table-message">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="empty-state empty-state--large">
            <span className="empty-state__icon">
              <Icon name="orders" size={30} />
            </span>
            <h2>No orders yet</h2>
            <p>Create your first order once products and customers are ready.</p>
            <button
              className="button button--primary"
              disabled={!canCreateOrder}
              onClick={openCreateModal}
              type="button"
            >
              <Icon name="plus" size={18} />
              Create first order
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="table-message">No orders match “{search}”.</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <code className="sku">#{order.id}</code>
                    </td>
                    <td>
                      <div className="order-customer-cell">
                        <strong>{order.customer.full_name}</strong>
                        <span>{order.customer.email}</span>
                      </div>
                    </td>
                    <td>{order.items.length}</td>
                    <td className="price-cell">
                      {currencyFormatter.format(Number(order.total_amount))}
                    </td>
                    <td>{new Date(order.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="table-action"
                          onClick={() => setSelectedOrder(order)}
                          title="View order details"
                          type="button"
                        >
                          <Icon name="search" size={17} />
                        </button>
                        <button
                          className="table-action table-action--danger"
                          disabled={deletingId === order.id}
                          onClick={() => handleDelete(order)}
                          title="Cancel order"
                          type="button"
                        >
                          <Icon name="trash" size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {modalOpen && (
        <OrderFormModal
          customers={customers}
          onClose={closeModal}
          onSubmit={handleSubmit}
          products={products}
          serverError={formError}
          submitting={submitting}
        />
      )}

      {selectedOrder && (
        <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}
    </>
  );
}

export default OrdersPage;
