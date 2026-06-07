import { useCallback, useEffect, useMemo, useState } from "react";

import Icon from "../components/Icon";
import ProductFormModal from "../components/ProductFormModal";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../services/products";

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

function getStockStatus(quantity) {
  if (quantity === 0) {
    return { label: "Out of stock", tone: "danger" };
  }
  if (quantity <= 5) {
    return { label: "Low stock", tone: "warning" };
  }
  return { label: "In stock", tone: "success" };
}

function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      setProducts(await getProducts());
    } catch (error) {
      setPageError(getApiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return products;
    }

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term),
    );
  }, [products, search]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (!submitting) {
      setModalOpen(false);
      setEditingProduct(null);
      setFormError("");
    }
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setFormError("");

    try {
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, payload);
        setProducts((current) =>
          current.map((product) => (product.id === updated.id ? updated : product)),
        );
        setNotice("Product updated successfully.");
      } else {
        const created = await createProduct(payload);
        setProducts((current) => [created, ...current]);
        setNotice("Product created successfully.");
      }

      setModalOpen(false);
      setEditingProduct(null);
    } catch (error) {
      setFormError(getApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This action cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingId(product.id);
    setPageError("");

    try {
      await deleteProduct(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setNotice("Product deleted successfully.");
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
          <span className="eyebrow">Catalog</span>
          <h1>Products</h1>
          <p>Add products, manage unique SKUs, pricing, and available stock.</p>
        </div>
        <button className="button button--primary" onClick={openCreateModal} type="button">
          <Icon name="plus" size={18} />
          Add product
        </button>
      </section>

      {notice && <div className="notice notice--success">{notice}</div>}
      {pageError && (
        <div className="notice notice--error">
          <span>{pageError}</span>
          <button onClick={loadProducts} type="button">
            Retry
          </button>
        </div>
      )}

      <article className="panel products-panel">
        <div className="products-toolbar">
          <div>
            <h2>Product inventory</h2>
            <p>{products.length} products in your catalog</p>
          </div>
          <label className="search-field">
            <Icon name="search" size={18} />
            <input
              aria-label="Search products"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or SKU"
              value={search}
            />
          </label>
        </div>

        {loading ? (
          <div className="table-message">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty-state empty-state--large">
            <span className="empty-state__icon">
              <Icon name="products" size={30} />
            </span>
            <h2>No products yet</h2>
            <p>Add your first product to begin tracking prices and inventory.</p>
            <button className="button button--primary" onClick={openCreateModal} type="button">
              <Icon name="plus" size={18} />
              Add first product
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="table-message">No products match “{search}”.</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Inventory</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const stock = getStockStatus(product.quantity_in_stock);
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="product-cell">
                          <span className="product-cell__icon">
                            <Icon name="products" size={18} />
                          </span>
                          <strong>{product.name}</strong>
                        </div>
                      </td>
                      <td>
                        <code className="sku">{product.sku}</code>
                      </td>
                      <td className="price-cell">
                        {currencyFormatter.format(Number(product.price))}
                      </td>
                      <td>
                        <div className="stock-cell">
                          <strong>{product.quantity_in_stock}</strong>
                          <span className={`stock-badge stock-badge--${stock.tone}`}>
                            {stock.label}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            aria-label={`Edit ${product.name}`}
                            className="table-action"
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                            type="button"
                          >
                            <Icon name="edit" size={17} />
                          </button>
                          <button
                            aria-label={`Delete ${product.name}`}
                            className="table-action table-action--danger"
                            disabled={deletingId === product.id}
                            onClick={() => handleDelete(product)}
                            title="Delete product"
                            type="button"
                          >
                            <Icon name="trash" size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {modalOpen && (
        <ProductFormModal
          onClose={closeModal}
          onSubmit={handleSubmit}
          product={editingProduct}
          serverError={formError}
          submitting={submitting}
        />
      )}
    </>
  );
}

export default ProductsPage;
