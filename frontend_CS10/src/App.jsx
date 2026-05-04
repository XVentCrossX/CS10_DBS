import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function getItemImage(itemName) {
  const name = itemName?.toLowerCase();

  if (name?.includes("laptop")) return "/laptop.png";
  if (name?.includes("mouse")) return "/mouse.png";
  if (name?.includes("keyboard")) return "/keyboard.png";
  if (name?.includes("monitor")) return "/monitor.png";

  return "/placeholder.png";
}

const pages = [
  { id: "home", label: "Home" },
  { id: "items", label: "Items" },
  { id: "cart", label: "Cart" },
  { id: "transactions", label: "Transactions" },
  { id: "profile", label: "Profile" },
];

function getInitialPage() {
  const hash = window.location.hash.replace("#", "");
  return hash || "home";
}

function getSavedSession() {
  try {
    const token = localStorage.getItem("sbd_token");
    const user = JSON.parse(localStorage.getItem("sbd_user") || "null");
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

function getSavedCart() {
  try {
    return JSON.parse(localStorage.getItem("sbd_cart") || "[]");
  } catch {
    return [];
  }
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: "The server returned an invalid JSON response.",
  }));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data.payload ?? data;
}

function Toast({ toast, onClose }) {
  if (!toast) return null;

  return (
    <button className={`toast ${toast.type || "info"}`} onClick={onClose}>
      <span>{toast.message}</span>
      <strong>×</strong>
    </button>
  );
}

function Navbar({ page, setPage, user, logout }) {
  return (
    <header className="navbar">
      <button className="brand" onClick={() => setPage("home")}>
        <span className="brand-mark">S</span>
        <span>
          <strong>SBD Mart :3 </strong>
        </span>
      </button>

      <nav className="nav-links">
        {pages.map((item) => (
          <button
            key={item.id}
            className={page === item.id ? "active" : ""}
            onClick={() => setPage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="nav-actions">
        {user ? (
          <>
            <span className="user-chip">Hi, {user.username}</span>
            <button className="ghost-btn" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <button className="ghost-btn" onClick={() => setPage("login")}>
              Login
            </button>
            <button className="primary-btn small" onClick={() => setPage("register")}>
              Register
            </button>
          </>
        )}
      </div>
    </header>
  );
}

function HomePage({ setPage, user, items }) {
  const featuredItem = items[0];

  return (
    <main className="page home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <h1>Store thingy :3</h1>
          <p>Frontend testing w/ Backend from module 8 :3</p>

          <div className="hero-actions">
            <button className="primary-btn" onClick={() => setPage("items")}>
              Browse Items
            </button>
            <button
              className="secondary-btn"
              onClick={() => setPage(user ? "cart" : "login")}
            >
              Start Buying
            </button>
          </div>
        </div>

        <div className="hero-panel">
          <div className="glass-card featured-card">
            <img
              src={getItemImage(featuredItem?.name)}
              alt={featuredItem?.name || "Featured item"}
              className="featured-image"
            />

            <h2>{featuredItem?.name || "Laptop"}</h2>
            <p>yes, it is priced at</p>
            <strong>{rupiah.format(Number(featuredItem?.price || 1000000))}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

function AuthCard({ title, subtitle, children }) {
  return (
    <main className="page auth-page">
      <section className="auth-shell single-auth-shell">
        <div className="auth-form-card wide-auth-card">
          <div className="auth-form-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}

function LoginPage({ onLogin, setPage }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = await apiRequest("/auth/login", {
        method: "POST",
        body: form,
      });

      onLogin(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back."
      subtitle="Login untuk mengakses transaksi, profile, dan payment flow."
    >
      <form className="form" onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            value={form.email}
            placeholder="you@example.com"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={form.password}
            placeholder="Password123!"
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <button className="primary-btn full" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="form-note">
          No account yet?{" "}
          <button type="button" onClick={() => setPage("register")}>
            Create one here.
          </button>
        </p>
      </form>
    </AuthCard>
  );
}

function RegisterPage({ setPage, setToast }) {
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const body = { ...form };
      if (!body.phone.trim()) delete body.phone;

      await apiRequest("/user/register", {
        method: "POST",
        body,
      });

      setToast({ type: "success", message: "Registration successful. Please login." });
      setPage("login");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Create account."
      subtitle="Password harus minimal 10 karakter, ada huruf besar, huruf kecil, angka, dan special character. Backend galak, tapi fair."
    >
      <form className="form" onSubmit={submit}>
        <div className="two-col">
          <label>
            Full Name
            <input
              value={form.name}
              placeholder="Lando Akmalkane"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>

          <label>
            Username
            <input
              value={form.username}
              placeholder="lando_01"
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
          </label>
        </div>

        <label>
          Email
          <input
            type="email"
            value={form.email}
            placeholder="lando@example.com"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>

        <label>
          Phone
          <input
            value={form.phone}
            placeholder="+6281234567890"
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={form.password}
            placeholder="Password123!"
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <button className="primary-btn full" disabled={loading}>
          {loading ? "Creating..." : "Register"}
        </button>

        <p className="form-note">
          Already registered?{" "}
          <button type="button" onClick={() => setPage("login")}>
            Login here.
          </button>
        </p>
      </form>
    </AuthCard>
  );
}

function ItemCard({ item, quantity, setQuantity, onAddToCart }) {
  const stock = Number(item.stock || 0);
  const price = Number(item.price || 0);

  return (
    <article className="item-card">
      <div className="item-art">
        <img
          src={getItemImage(item.name)}
          alt={item.name || "Item image"}
          className="item-image"
        />
      </div>

      <div className="item-body">
        <div>
          <p className="item-id">Item #{item.id}</p>
          <h3>{item.name}</h3>
          <p className="muted">Stock: {stock}</p>
        </div>

        <strong className="price">{rupiah.format(price)}</strong>
      </div>

      <div className="buy-row">
        <input
          type="number"
          min="1"
          max={Math.max(stock, 1)}
          value={quantity || 1}
          onChange={(e) => setQuantity(item.id, e.target.value)}
          aria-label={`Quantity for ${item.name}`}
        />

        <button className="primary-btn small" onClick={() => onAddToCart(item)} disabled={!stock}>
          Add to Cart
        </button>
      </div>
    </article>
  );
}

function ItemsPage({
  items,
  loading,
  error,
  reloadItems,
  setPage,
  setToast,
  onAddToCart,
}) {
  const [query, setQuery] = useState("");
  const [quantities, setQuantities] = useState({});

  const filteredItems = useMemo(() => {
    return items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  }, [items, query]);

  function setQuantity(itemId, value) {
    const normalized = Math.max(1, Number(value || 1));
    setQuantities((prev) => ({ ...prev, [itemId]: normalized }));
  }

  function addItemToCart(item) {
    const quantity = Number(quantities[item.id] || 1);
    onAddToCart(item, quantity);
    setToast({ type: "success", message: `${item.name} added to cart.` });
    setPage("cart");
  }

  return (
    <main className="page">
      <section className="page-heading horizontal">
        <div>
          <h1>Items for Sale</h1>
          <p>Here are the items sold from the backend module 8</p>
        </div>

        <div className="heading-actions">
          <input
            className="search-input"
            value={query}
            placeholder="Search item..."
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="secondary-btn" onClick={reloadItems}>
            Refresh
          </button>
        </div>
      </section>

      {loading && <div className="empty-state">Loading items from backend...</div>}
      {error && <div className="empty-state error-box">{error}</div>}

      {!loading && !error && filteredItems.length === 0 && (
        <div className="empty-state">No matching item found.</div>
      )}

      <section className="items-grid">
        {filteredItems.map((item) => (
          <ItemCard
            key={item.id}
            item={item}
            quantity={quantities[item.id] || 1}
            setQuantity={setQuantity}
            onAddToCart={addItemToCart}
          />
        ))}
      </section>
    </main>
  );
}

function CartPage({
  cart,
  setPage,
  user,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  checkoutCart,
}) {
  const [checkingOut, setCheckingOut] = useState(false);

  const totalPrice = cart.reduce((sum, row) => {
    return sum + Number(row.item.price || 0) * Number(row.quantity || 1);
  }, 0);

  async function handleCheckout() {
    setCheckingOut(true);
    try {
      await checkoutCart();
    } finally {
      setCheckingOut(false);
    }
  }

  return (
    <main className="page">
      <section className="page-heading horizontal">
        <div>
          <h1>Your Cart</h1>
          <p>Review your selected items before creating a transaction.</p>
        </div>

        <div className="heading-actions">
          <button className="secondary-btn" onClick={() => setPage("items")}>
            Add More Items
          </button>
          {cart.length > 0 && (
            <button className="danger-btn" onClick={clearCart}>
              Clear Cart
            </button>
          )}
        </div>
      </section>

      {cart.length === 0 ? (
        <div className="empty-state">
          <h2>Your cart is empty.</h2>
          <p>Go to the Items page and add something first.</p>
          <button className="primary-btn" onClick={() => setPage("items")}>
            Browse Items
          </button>
        </div>
      ) : (
        <>
          <section className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {cart.map((row) => {
                  const stock = Number(row.item.stock || 1);
                  const quantity = Number(row.quantity || 1);
                  const subtotal = Number(row.item.price || 0) * quantity;

                  return (
                    <tr key={row.item.id}>
                      <td>{row.item.name}</td>
                      <td>{rupiah.format(Number(row.item.price || 0))}</td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          max={Math.max(stock, 1)}
                          value={quantity}
                          onChange={(e) => updateCartQuantity(row.item.id, e.target.value)}
                          style={{ maxWidth: "90px" }}
                        />
                      </td>
                      <td>{rupiah.format(subtotal)}</td>
                      <td>
                        <button className="danger-btn mini" onClick={() => removeFromCart(row.item.id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section className="balance-banner">
            <div>
              <span>Total cart price</span>
              <strong>{rupiah.format(totalPrice)}</strong>
            </div>

            {user ? (
              <button className="primary-btn" onClick={handleCheckout} disabled={checkingOut}>
                {checkingOut ? "Creating Transaction..." : "Create Transaction"}
              </button>
            ) : (
              <button className="primary-btn" onClick={() => setPage("login")}>
                Login to Checkout
              </button>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function LoginRequired({ setPage }) {
  return (
    <main className="page">
      <div className="empty-state locked-state">
        <h2>Login required</h2>
        <p>This page uses protected backend endpoints, so you need a JWT token first.</p>
        <button className="primary-btn" onClick={() => setPage("login")}>
          Go to Login
        </button>
      </div>
    </main>
  );
}

function TransactionsPage({ user, token, history, historyLoading, loadHistory, setToast, refreshUser }) {
  const [payingId, setPayingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function pay(transaction) {
    setPayingId(transaction.id);

    try {
      const payload = await apiRequest(`/transaction/pay/${transaction.id}`, {
        method: "POST",
        token,
      });

      setToast({
        type: "success",
        message: `Payment success. New balance: ${rupiah.format(payload.new_balance)}`,
      });

      refreshUser({ ...user, balance: payload.new_balance });
      loadHistory();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setPayingId(null);
    }
  }

  async function remove(transaction) {
    setDeletingId(transaction.id);

    try {
      await apiRequest(`/transaction/${transaction.id}`, {
        method: "DELETE",
        token,
      });

      setToast({ type: "success", message: `Transaction #${transaction.id} deleted.` });
      loadHistory();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="page">
      <section className="page-heading horizontal">
        <div>
          <h1>Transactions</h1>
          <p>Create orders and payment here thingy on :)</p>
        </div>

        <button className="secondary-btn" onClick={loadHistory}>
          Refresh History
        </button>
      </section>

      <section className="balance-banner">
        <div>
          <span>Current balance</span>
          <strong>{rupiah.format(Number(user?.balance || 0))}</strong>
        </div>
      </section>

      {historyLoading && <div className="empty-state">Loading transaction history...</div>}

      {!historyLoading && history.length === 0 && (
        <div className="empty-state">No transaction yet. Buy something from the Items page first.</div>
      )}

      <section className="table-card">
        {history.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Item</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Status</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {history.map((transaction) => (
                <tr key={transaction.id}>
                  <td>#{transaction.id}</td>
                  <td>{transaction.item_name || `Item ${transaction.item_id}`}</td>
                  <td>{transaction.quantity}</td>
                  <td>{rupiah.format(Number(transaction.total || 0))}</td>
                  <td>
                    <span className={`status ${transaction.status}`}>{transaction.status}</span>
                  </td>
                  <td>{new Date(transaction.created_at).toLocaleString("id-ID")}</td>
                  <td className="table-actions">
                    {transaction.status === "pending" && (
                      <button
                        className="primary-btn mini"
                        onClick={() => pay(transaction)}
                        disabled={payingId === transaction.id}
                      >
                        {payingId === transaction.id ? "Paying..." : "Pay"}
                      </button>
                    )}

                    <button
                      className="danger-btn mini"
                      onClick={() => remove(transaction)}
                      disabled={deletingId === transaction.id}
                    >
                      {deletingId === transaction.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

function ProfilePage({ user, token, setToast, refreshUser, totalSpent, loadProtectedData }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    username: user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    balance: user?.balance || 0,
    password: "",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      username: user?.username || "",
      email: user?.email || "",
      phone: user?.phone || "",
      balance: user?.balance || 0,
      password: "",
    });
  }, [user]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);

    try {
      const body = {
        id: user.id,
        name: form.name,
        username: form.username,
        email: form.email,
        phone: form.phone?.trim() || undefined,
        balance: Number(form.balance),
      };

      if (form.password.trim()) body.password = form.password;

      const updatedUser = await apiRequest("/user/update", {
        method: "PUT",
        token,
        body,
      });

      refreshUser(updatedUser);
      setToast({ type: "success", message: "Profile updated successfully." });
      loadProtectedData();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <section className="page-heading">
        <h1>Your Profile</h1>
        <p>This is your profile (You can change stuff here).</p>
      </section>

      <section className="profile-layout">
        <aside className="profile-card">
          <div className="avatar">{user?.name?.[0]?.toUpperCase() || "U"}</div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>

          <div className="profile-stats">
            <div>
              <span>Balance</span>
              <strong>{rupiah.format(Number(user?.balance || 0))}</strong>
            </div>

            <div>
              <span>Total spent</span>
              <strong>{rupiah.format(Number(totalSpent || 0))}</strong>
            </div>
          </div>
        </aside>

        <form className="form profile-form" onSubmit={submit}>
          <div className="two-col">
            <label>
              Name
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label>
              Username
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </label>
          </div>

          <div className="two-col">
            <label>
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>

            <label>
              Phone
              <input
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
          </div>

          <div className="two-col">
            <label>
              Balance
              <input
                type="number"
                min="0"
                value={form.balance}
                onChange={(e) => setForm({ ...form, balance: e.target.value })}
              />
            </label>

            <label>
              New Password
              <input
                type="password"
                value={form.password}
                placeholder="Optional"
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
          </div>

          <button className="primary-btn" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default function App() {
  const savedSession = useMemo(() => getSavedSession(), []);
  const savedCart = useMemo(() => getSavedCart(), []);

  const [page, setCurrentPage] = useState(getInitialPage);
  const [token, setToken] = useState(savedSession.token);
  const [user, setUser] = useState(savedSession.user);

  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState("");

  const [cart, setCart] = useState(savedCart);
  const [toast, setToast] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [totalSpent, setTotalSpent] = useState(0);

  const setPage = useCallback((nextPage) => {
    window.location.hash = nextPage;
    setCurrentPage(nextPage);
  }, []);

  const refreshUser = useCallback((nextUser) => {
    setUser(nextUser);
    localStorage.setItem("sbd_user", JSON.stringify(nextUser));
  }, []);

  const loadItems = useCallback(async () => {
    setItemsLoading(true);
    setItemsError("");

    try {
      const payload = await apiRequest("/items");
      setItems(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setItemsError(err.message);
    } finally {
      setItemsLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    if (!token) return;

    setHistoryLoading(true);

    try {
      const payload = await apiRequest("/user/history", { token });
      setHistory(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setHistoryLoading(false);
    }
  }, [token]);

  const loadProtectedData = useCallback(async () => {
    if (!token) return;

    try {
      const spentPayload = await apiRequest("/user/total-spent", { token });
      setTotalSpent(Number(spentPayload.total_spent || 0));
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  }, [token]);

  const addToCart = useCallback((item, quantity) => {
    const selectedQuantity = Math.max(1, Number(quantity || 1));
    const stock = Math.max(1, Number(item.stock || selectedQuantity));

    setCart((prev) => {
      const existing = prev.find((row) => row.item.id === item.id);

      if (existing) {
        return prev.map((row) =>
          row.item.id === item.id
            ? {
                ...row,
                item,
                quantity: Math.min(stock, Number(row.quantity || 1) + selectedQuantity),
              }
            : row
        );
      }

      return [
        ...prev,
        {
          item,
          quantity: Math.min(stock, selectedQuantity),
        },
      ];
    });
  }, []);

  const updateCartQuantity = useCallback((itemId, value) => {
    setCart((prev) =>
      prev.map((row) => {
        if (row.item.id !== itemId) return row;

        const stock = Math.max(1, Number(row.item.stock || 1));
        const quantity = Math.max(1, Math.min(stock, Number(value || 1)));

        return { ...row, quantity };
      })
    );
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setCart((prev) => prev.filter((row) => row.item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const checkoutCart = useCallback(async () => {
    if (!user || !token) {
      setToast({ type: "info", message: "Please login before checkout." });
      setPage("login");
      return;
    }

    if (cart.length === 0) {
      setToast({ type: "info", message: "Your cart is empty." });
      return;
    }

    try {
      for (const row of cart) {
        await apiRequest("/transaction/create", {
          method: "POST",
          token,
          body: {
            user_id: user.id,
            item_id: row.item.id,
            quantity: Number(row.quantity || 1),
            description: `Cart order for ${row.item.name}`,
          },
        });
      }

      setToast({
        type: "success",
        message: `Created ${cart.length} transaction(s). You can pay them now.`,
      });

      setCart([]);
      loadHistory();
      setPage("transactions");
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  }, [cart, user, token, loadHistory, setPage]);

  useEffect(() => {
    localStorage.setItem("sbd_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const onHashChange = () => setCurrentPage(getInitialPage());
    window.addEventListener("hashchange", onHashChange);

    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (token && (page === "transactions" || page === "profile")) {
      loadHistory();
      loadProtectedData();
    }
  }, [page, token, loadHistory, loadProtectedData]);

  function onLogin(payload) {
    localStorage.setItem("sbd_token", payload.token);
    localStorage.setItem("sbd_user", JSON.stringify(payload.user));

    setToken(payload.token);
    setUser(payload.user);

    setToast({ type: "success", message: `Logged in as ${payload.user.username}.` });
    setPage("items");
  }

  function logout() {
    localStorage.removeItem("sbd_token");
    localStorage.removeItem("sbd_user");

    setToken(null);
    setUser(null);
    setHistory([]);

    setToast({ type: "info", message: "Logged out." });
    setPage("home");
  }

  let content;

  if (page === "login") {
    content = <LoginPage onLogin={onLogin} setPage={setPage} />;
  } else if (page === "register") {
    content = <RegisterPage setPage={setPage} setToast={setToast} />;
  } else if (page === "items") {
    content = (
      <ItemsPage
        items={items}
        loading={itemsLoading}
        error={itemsError}
        reloadItems={loadItems}
        setPage={setPage}
        setToast={setToast}
        onAddToCart={addToCart}
      />
    );
  } else if (page === "cart") {
    content = (
      <CartPage
        cart={cart}
        setPage={setPage}
        user={user}
        updateCartQuantity={updateCartQuantity}
        removeFromCart={removeFromCart}
        clearCart={clearCart}
        checkoutCart={checkoutCart}
      />
    );
  } else if (page === "transactions") {
    content = token ? (
      <TransactionsPage
        user={user}
        token={token}
        history={history}
        historyLoading={historyLoading}
        loadHistory={loadHistory}
        setToast={setToast}
        refreshUser={refreshUser}
      />
    ) : (
      <LoginRequired setPage={setPage} />
    );
  } else if (page === "profile") {
    content = token ? (
      <ProfilePage
        user={user}
        token={token}
        setToast={setToast}
        refreshUser={refreshUser}
        totalSpent={totalSpent}
        loadProtectedData={loadProtectedData}
      />
    ) : (
      <LoginRequired setPage={setPage} />
    );
  } else {
    content = (
      <HomePage
        setPage={setPage}
        user={user}
        items={items}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        page={page}
        setPage={setPage}
        user={user}
        logout={logout}
      />

      {content}

      <Toast toast={toast} onClose={() => setToast(null)} />
      <footer className="footer"></footer>
    </div>
  );
}
