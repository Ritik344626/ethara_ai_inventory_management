import { useEffect, useState } from "react";

import Icon from "./Icon";

const emptyForm = {
  full_name: "",
  email: "",
  phone_number: "",
};

function validateForm(form) {
  const errors = {};

  if (form.full_name.trim().length < 2) {
    errors.full_name = "Enter a customer name with at least 2 characters.";
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!/^[0-9+().\-\s]{7,32}$/.test(form.phone_number.trim())) {
    errors.phone_number = "Enter a valid phone number.";
  }

  return errors;
}

function CustomerFormModal({ submitting, serverError, onClose, onSubmit }) {
  const [form, setForm] = useState(emptyForm);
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
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase(),
      phone_number: form.phone_number.trim(),
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        aria-labelledby="customer-form-title"
        aria-modal="true"
        className="modal"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="modal__header">
          <div>
            <span className="eyebrow">New customer</span>
            <h2 id="customer-form-title">Add customer</h2>
            <p>Store contact details used during order creation.</p>
          </div>
          <button
            aria-label="Close customer form"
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
            <span>Full name</span>
            <input
              autoFocus
              className={errors.full_name ? "input--error" : ""}
              maxLength="150"
              name="full_name"
              onChange={handleChange}
              placeholder="e.g. Riya Sharma"
              value={form.full_name}
            />
            {errors.full_name && <small>{errors.full_name}</small>}
          </label>

          <label className="form-field">
            <span>Email address</span>
            <input
              className={errors.email ? "input--error" : ""}
              maxLength="254"
              name="email"
              onChange={handleChange}
              placeholder="e.g. riya@example.com"
              type="email"
              value={form.email}
            />
            {errors.email && <small>{errors.email}</small>}
          </label>

          <label className="form-field">
            <span>Phone number</span>
            <input
              className={errors.phone_number ? "input--error" : ""}
              maxLength="32"
              name="phone_number"
              onChange={handleChange}
              placeholder="e.g. +91 98765 43210"
              value={form.phone_number}
            />
            {errors.phone_number && <small>{errors.phone_number}</small>}
          </label>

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
              {submitting ? "Saving..." : "Create customer"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default CustomerFormModal;
