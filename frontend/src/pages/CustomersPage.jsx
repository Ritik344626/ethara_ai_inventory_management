import { useCallback, useEffect, useMemo, useState } from "react";

import CustomerFormModal from "../components/CustomerFormModal";
import Icon from "../components/Icon";
import { createCustomer, deleteCustomer, getCustomers } from "../services/customers";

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

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      setCustomers(await getCustomers());
    } catch (error) {
      setPageError(getApiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return customers;
    }

    return customers.filter(
      (customer) =>
        customer.full_name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone_number.toLowerCase().includes(term),
    );
  }, [customers, search]);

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
      const created = await createCustomer(payload);
      setCustomers((current) => [created, ...current]);
      setNotice("Customer created successfully.");
      setModalOpen(false);
    } catch (error) {
      setFormError(getApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (customer) => {
    const confirmed = window.confirm(
      `Delete "${customer.full_name}"? This action cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingId(customer.id);
    setPageError("");

    try {
      await deleteCustomer(customer.id);
      setCustomers((current) => current.filter((item) => item.id !== customer.id));
      setNotice("Customer deleted successfully.");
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
          <span className="eyebrow">Relationships</span>
          <h1>Customers</h1>
          <p>Add customers, keep unique emails, and prepare contacts for orders.</p>
        </div>
        <button className="button button--primary" onClick={openCreateModal} type="button">
          <Icon name="plus" size={18} />
          Add customer
        </button>
      </section>

      {notice && <div className="notice notice--success">{notice}</div>}
      {pageError && (
        <div className="notice notice--error">
          <span>{pageError}</span>
          <button onClick={loadCustomers} type="button">
            Retry
          </button>
        </div>
      )}

      <article className="panel products-panel">
        <div className="products-toolbar">
          <div>
            <h2>Customer directory</h2>
            <p>{customers.length} customers available for order creation</p>
          </div>
          <label className="search-field">
            <Icon name="search" size={18} />
            <input
              aria-label="Search customers"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, or phone"
              value={search}
            />
          </label>
        </div>

        {loading ? (
          <div className="table-message">Loading customers...</div>
        ) : customers.length === 0 ? (
          <div className="empty-state empty-state--large">
            <span className="empty-state__icon">
              <Icon name="customers" size={30} />
            </span>
            <h2>No customers yet</h2>
            <p>Add customers before creating orders and tracking purchases.</p>
            <button className="button button--primary" onClick={openCreateModal} type="button">
              <Icon name="plus" size={18} />
              Add first customer
            </button>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="table-message">No customers match “{search}”.</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-cell">
                        <span className="customer-avatar">{getInitials(customer.full_name)}</span>
                        <strong>{customer.full_name}</strong>
                      </div>
                    </td>
                    <td>
                      <a className="table-link" href={`mailto:${customer.email}`}>
                        {customer.email}
                      </a>
                    </td>
                    <td>
                      <a className="table-link table-link--muted" href={`tel:${customer.phone_number}`}>
                        {customer.phone_number}
                      </a>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          aria-label={`Delete ${customer.full_name}`}
                          className="table-action table-action--danger"
                          disabled={deletingId === customer.id}
                          onClick={() => handleDelete(customer)}
                          title="Delete customer"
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
        <CustomerFormModal
          onClose={closeModal}
          onSubmit={handleSubmit}
          serverError={formError}
          submitting={submitting}
        />
      )}
    </>
  );
}

export default CustomersPage;
