import { useEffect, useMemo, useState } from "react";

import Icon from "./Icon";

const emptyItem = { product_id: "", quantity: "1" };

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function getProduct(products, productId) {
  return products.find((product) => product.id === Number(productId));
}

function validateForm(form, products) {
  const errors = {};

  if (!form.customer_id) {
    errors.customer_id = "Choose a customer.";
  }

  const productIds = form.items.map((item) => item.product_id).filter(Boolean);
  if (productIds.length !== new Set(productIds).size) {
    errors.items = "Each product can only appear once per order.";
  }

  form.items.forEach((item, index) => {
    const product = getProduct(products, item.product_id);
    const quantity = Number(item.quantity);

    if (!item.product_id) {
      errors[`product_${index}`] = "Choose a product.";
    } else if (!product) {
      errors[`product_${index}`] = "Selected product is unavailable.";
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      errors[`quantity_${index}`] = "Quantity must be at least 1.";
    } else if (product && quantity > product.quantity_in_stock) {
      errors[`quantity_${index}`] = `Only ${product.quantity_in_stock} in stock.`;
    }
  });

  return errors;
}

function OrderFormModal({ customers, products, submitting, serverError, onClose, onSubmit }) {
  const [form, setForm] = useState({
    customer_id: "",
    items: [emptyItem],
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose, submitting]);

  const totalPreview = useMemo(
    () =>
      form.items.reduce((total, item) => {
        const product = getProduct(products, item.product_id);
        const quantity = Number(item.quantity);
        if (!product || !Number.isFinite(quantity) || quantity <= 0) {
          return total;
        }
        return total + Number(product.price) * quantity;
      }, 0),
    [form.items, products],
  );

  const handleCustomerChange = (event) => {
    setForm((current) => ({ ...current, customer_id: event.target.value }));
    setErrors((current) => ({ ...current, customer_id: undefined }));
  };

  const handleItemChange = (index, field, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
    setErrors((current) => ({
      ...current,
      [`product_${index}`]: undefined,
      [`quantity_${index}`]: undefined,
      items: undefined,
    }));
  };

  const addItem = () => {
    setForm((current) => ({ ...current, items: [...current.items, emptyItem] }));
  };

  const removeItem = (index) => {
    setForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateForm(form, products);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      customer_id: Number(form.customer_id),
      items: form.items.map((item) => ({
        product_id: Number(item.product_id),
        quantity: Number(item.quantity),
      })),
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        aria-labelledby="order-form-title"
        aria-modal="true"
        className="modal modal--wide"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal__header">
          <div>
            <span className="eyebrow">New sale</span>
            <h2 id="order-form-title">Create order</h2>
            <p>Select a customer and products. Stock is validated by the backend.</p>
          </div>
          <button
            aria-label="Close order form"
            className="icon-button"
            disabled={submitting}
            onClick={onClose}
            type="button"
          >
            <Icon name="close" />
          </button>
        </div>

        <form className="product-form" onSubmit={handleSubmit} noValidate>
          {serverError && <div className="form-alert">{serverError}</div>}
          {errors.items && <div className="form-alert">{errors.items}</div>}

          <label className="form-field">
            <span>Customer</span>
            <select
              className={errors.customer_id ? "input--error" : ""}
              name="customer_id"
              onChange={handleCustomerChange}
              value={form.customer_id}
            >
              <option value="">Choose customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.full_name} ({customer.email})
                </option>
              ))}
            </select>
            {errors.customer_id && <small>{errors.customer_id}</small>}
          </label>

          <div className="order-builder">
            <div className="order-builder__heading">
              <span>Order items</span>
              <button className="text-button" onClick={addItem} type="button">
                <Icon name="plus" size={16} />
                Add item
              </button>
            </div>

            {form.items.map((item, index) => {
              const product = getProduct(products, item.product_id);
              return (
                <div className="order-item-row" key={index}>
                  <label className="form-field">
                    <span>Product</span>
                    <select
                      className={errors[`product_${index}`] ? "input--error" : ""}
                      onChange={(event) =>
                        handleItemChange(index, "product_id", event.target.value)
                      }
                      value={item.product_id}
                    >
                      <option value="">Choose product</option>
                      {products.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.name} - {option.quantity_in_stock} in stock
                        </option>
                      ))}
                    </select>
                    {errors[`product_${index}`] && (
                      <small>{errors[`product_${index}`]}</small>
                    )}
                  </label>

                  <label className="form-field order-item-row__quantity">
                    <span>Qty</span>
                    <input
                      className={errors[`quantity_${index}`] ? "input--error" : ""}
                      min="1"
                      onChange={(event) =>
                        handleItemChange(index, "quantity", event.target.value)
                      }
                      step="1"
                      type="number"
                      value={item.quantity}
                    />
                    {errors[`quantity_${index}`] && (
                      <small>{errors[`quantity_${index}`]}</small>
                    )}
                  </label>

                  <div className="order-item-row__meta">
                    <span>Line total</span>
                    <strong>
                      {currencyFormatter.format(
                        product ? Number(product.price) * Number(item.quantity || 0) : 0,
                      )}
                    </strong>
                  </div>

                  <button
                    aria-label="Remove order item"
                    className="table-action table-action--danger"
                    disabled={form.items.length === 1}
                    onClick={() => removeItem(index)}
                    type="button"
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="order-total-preview">
            <span>Estimated total</span>
            <strong>{currencyFormatter.format(totalPreview)}</strong>
          </div>

          <div className="modal__actions">
            <button
              className="button button--secondary"
              disabled={submitting}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button className="button button--primary" disabled={submitting} type="submit">
              {submitting ? "Creating..." : "Create order"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default OrderFormModal;
