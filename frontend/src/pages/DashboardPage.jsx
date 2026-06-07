import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Icon from "../components/Icon";
import { checkApiHealth } from "../services/api";
import { getCustomers } from "../services/customers";
import { getOrders } from "../services/orders";
import { getProducts } from "../services/products";

function DashboardPage() {
  const [apiStatus, setApiStatus] = useState("checking");
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventoryStatus, setInventoryStatus] = useState("loading");

  useEffect(() => {
    checkApiHealth()
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  useEffect(() => {
    Promise.all([getProducts(), getCustomers(), getOrders()])
      .then(([productData, customerData, orderData]) => {
        setProducts(productData);
        setCustomers(customerData);
        setOrders(orderData);
        setInventoryStatus("ready");
      })
      .catch(() => setInventoryStatus("error"));
  }, []);

  const lowStockProducts = products.filter((product) => product.quantity_in_stock <= 5);
  const outOfStockProducts = products.filter((product) => product.quantity_in_stock === 0);

  const summaryCards = [
    {
      label: "Total products",
      value: products.length,
      helper: inventoryStatus === "loading" ? "Loading inventory" : "Active catalog items",
      icon: "products",
      tone: "violet",
    },
    {
      label: "Total customers",
      value: customers.length,
      helper: inventoryStatus === "loading" ? "Loading directory" : "Customer directory",
      icon: "customers",
      tone: "blue",
    },
    {
      label: "Total orders",
      value: orders.length,
      helper: inventoryStatus === "loading" ? "Loading sales" : "Created orders",
      icon: "orders",
      tone: "green",
    },
    {
      label: "Low stock products",
      value: lowStockProducts.length,
      helper: `${outOfStockProducts.length} out of stock`,
      icon: "warning",
      tone: "amber",
    },
  ];

  return (
    <>
      <section className="page-heading dashboard-heading">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Inventory dashboard</h1>
          <p>Track catalog health, stock levels, customers, and orders from one place.</p>
        </div>
        <Link className="button button--primary" to="/products">
          <Icon name="plus" size={18} />
          Add product
        </Link>
      </section>

      <section className="summary-grid" aria-label="Business summary">
        {summaryCards.map((card) => (
          <article className="summary-card" key={card.label}>
            <span className={`summary-card__icon summary-card__icon--${card.tone}`}>
              <Icon name={card.icon} />
            </span>
            <div className="summary-card__content">
              <strong>{card.value}</strong>
              <span>{card.label}</span>
              <small>{card.helper}</small>
            </div>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel__heading">
            <div>
              <h2>Inventory attention</h2>
              <p>Products with 5 or fewer units available.</p>
            </div>
            <Link className="text-link" to="/products">
              View all <Icon name="arrow" size={16} />
            </Link>
          </div>
          {inventoryStatus === "loading" ? (
            <div className="table-message">Loading inventory summary...</div>
          ) : inventoryStatus === "error" ? (
            <div className="empty-state empty-state--compact">
              <span className="empty-state__icon">
                <Icon name="warning" size={28} />
              </span>
              <h3>Inventory summary unavailable</h3>
              <p>Check the backend connection and refresh the dashboard.</p>
            </div>
          ) : lowStockProducts.length === 0 ? (
            <div className="empty-state empty-state--compact">
              <span className="empty-state__icon">
                <Icon name="products" size={28} />
              </span>
              <h3>Stock levels look healthy</h3>
              <p>No products are currently at or below the low-stock threshold.</p>
              <Link className="button button--secondary" to="/products">
                Manage products
              </Link>
            </div>
          ) : (
            <div className="dashboard-list">
              {lowStockProducts.slice(0, 5).map((product) => (
                <Link className="dashboard-list__item" key={product.id} to="/products">
                  <span className="product-cell__icon">
                    <Icon name="products" size={18} />
                  </span>
                  <div>
                    <strong>{product.name}</strong>
                    <small>{product.sku}</small>
                  </div>
                  <span
                    className={`stock-badge ${
                      product.quantity_in_stock === 0
                        ? "stock-badge--danger"
                        : "stock-badge--warning"
                    }`}
                  >
                    {product.quantity_in_stock} left
                  </span>
                </Link>
              ))}
            </div>
          )}
        </article>

        <aside className="panel dashboard-side">
          <div className="panel__heading">
            <div>
              <h2>System status</h2>
              <p>Live service connectivity.</p>
            </div>
          </div>
          <div className="status-row">
            <div>
              <span className={`status-dot status-dot--${apiStatus}`} />
              <strong>Backend API</strong>
            </div>
            <span className="status-label">{apiStatus}</span>
          </div>
          <div className="status-row">
            <div>
              <span className="status-dot status-dot--online" />
              <strong>Frontend</strong>
            </div>
            <span className="status-label">online</span>
          </div>
          <div className="next-step-card">
            <span className="eyebrow">Recent orders</span>
            {orders.length === 0 ? (
              <>
                <h3>No orders yet</h3>
                <p>Create orders with inventory validation and automatic stock reduction.</p>
                <Link className="button button--secondary" to="/orders">
                  Create order
                </Link>
              </>
            ) : (
              <div className="recent-orders">
                {orders.slice(0, 3).map((order) => (
                  <Link className="recent-orders__item" key={order.id} to="/orders">
                    <span>#{order.id}</span>
                    <strong>{order.customer.full_name}</strong>
                    <small>${Number(order.total_amount).toFixed(2)}</small>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}

export default DashboardPage;
