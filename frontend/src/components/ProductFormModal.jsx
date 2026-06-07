import { useEffect, useState } from "react";

import Icon from "./Icon";

const emptyForm = {
  name: "",
  sku: "",
  price: "",
  quantity_in_stock: "",
};

function getInitialForm(product) {
  if (!product) {
    return emptyForm;
  }

  return {
    name: product.name,
    sku: product.sku,
    price: product.price,
    quantity_in_stock: String(product.quantity_in_stock),
  };
}

function validateForm(form) {
  const errors = {};

  if (form.name.trim().length < 2) {
    errors.name = "Enter a product name with at least 2 characters.";
  }

  if (!/^[A-Za-z0-9][A-Za-z0-9._-]+$/.test(form.sku.trim())) {
    errors.sku = "Use at least 2 letters, numbers, dots, dashes, or underscores.";
  }

  if (!form.price || Number(form.price) <= 0) {
    errors.price = "Price must be greater than zero.";
  }

  if (
    form.quantity_in_stock === "" ||
    !Number.isInteger(Number(form.quantity_in_stock)) ||
    Number(form.quantity_in_stock) < 0
  ) {
    errors.quantity_in_stock = "Stock must be a whole number of zero or more.";
  }

  return errors;
}

function ProductFormModal({ product, submitting, serverError, onClose, onSubmit }) {
  const [form, setForm] = useState(() => getInitialForm(product));
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(product);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose, submitting]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateForm(form);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      price: Number(form.price),
      quantity_in_stock: Number(form.quantity_in_stock),
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        aria-labelledby="product-form-title"
        aria-modal="true"
        className="modal"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal__header">
          <div>
            <span className="eyebrow">{isEditing ? "Update inventory" : "New inventory"}</span>
            <h2 id="product-form-title">{isEditing ? "Edit product" : "Add product"}</h2>
            <p>Provide the product details and current available stock.</p>
          </div>
          <button
            aria-label="Close product form"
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

          <label className="form-field">
            <span>Product name</span>
            <input
              autoFocus
              className={errors.name ? "input--error" : ""}
              maxLength="150"
              name="name"
              onChange={handleChange}
              placeholder="e.g. Wireless Keyboard"
              value={form.name}
            />
            {errors.name && <small>{errors.name}</small>}
          </label>

          <label className="form-field">
            <span>SKU / Code</span>
            <input
              autoCapitalize="characters"
              className={errors.sku ? "input--error" : ""}
              maxLength="64"
              name="sku"
              onChange={handleChange}
              placeholder="e.g. KEY-001"
              value={form.sku}
            />
            {errors.sku && <small>{errors.sku}</small>}
          </label>

          <div className="form-grid">
            <label className="form-field">
              <span>Unit price</span>
              <div className="input-prefix">
                <span>$</span>
                <input
                  className={errors.price ? "input--error" : ""}
                  min="0.01"
                  name="price"
                  onChange={handleChange}
                  placeholder="0.00"
                  step="0.01"
                  type="number"
                  value={form.price}
                />
              </div>
              {errors.price && <small>{errors.price}</small>}
            </label>

            <label className="form-field">
              <span>Quantity in stock</span>
              <input
                className={errors.quantity_in_stock ? "input--error" : ""}
                min="0"
                name="quantity_in_stock"
                onChange={handleChange}
                placeholder="0"
                step="1"
                type="number"
                value={form.quantity_in_stock}
              />
              {errors.quantity_in_stock && <small>{errors.quantity_in_stock}</small>}
            </label>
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
              {submitting ? "Saving..." : isEditing ? "Save changes" : "Create product"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ProductFormModal;
