import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { api, taka } from './api.js';
import { useApp } from '../context.jsx';

/** Load data from the API with loading, error and reload states. */
export function useFetch(path) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api(path)
      .then((data) => live && setState({ data, error: '', loading: false }))
      .catch((e) => live && setState({ data: null, error: e.message, loading: false }));
    return () => { live = false; };
  }, [path, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}

export const Spinner = ({ label = 'Loading' }) => <span className="spinner" role="status" aria-label={label} />;

export const Skeletons = ({ count = 8 }) => (
  <div className="grid" aria-busy="true">
    {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton card-skeleton" />)}
  </div>
);

export const Empty = ({ title, children, icon = '🧺' }) => (
  <div className="empty">
    <span aria-hidden="true">{icon}</span>
    <h3>{title}</h3>
    {children}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="empty">
    <span aria-hidden="true">⚠️</span>
    <h3>{message}</h3>
    <div className="row center">
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
      <Link className="btn ghost" to="/">Go home</Link>
    </div>
  </div>
);

/** Render the right state for a useFetch result. */
export function Async({ state, skeleton, children }) {
  if (state.error) return <ErrorBox message={state.error} onRetry={state.reload} />;
  if (!state.data) return skeleton || <div className="skeleton block-skeleton" />;
  return children(state.data);
}

export const Badge = ({ value }) => <span className={`badge ${String(value).toLowerCase().replaceAll(' ', '-')}`}>{value}</span>;

export const Reveal = ({ children, className = 'section' }) => (
  <motion.section
    className={className}
    initial={{ opacity: 0, y: 28 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 0.5 }}
  >
    {children}
  </motion.section>
);

export const Heading = ({ title, children }) => (
  <header className="heading">
    <h2>{title}</h2>
    {children && <p>{children}</p>}
  </header>
);

export function Price({ product }) {
  return (
    <div className="price">
      <strong>{taka(product.finalPrice)}</strong>
      {product.discountPrice && <s>{taka(product.price)}</s>}
      <small>/ {product.unit}</small>
    </div>
  );
}

export function useAddToCart() {
  const { user, setCart, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const add = async (product) => {
    if (!user) return navigate('/login', { state: { from: location.pathname + location.search } });
    if (user.role !== 'customer') return toast('Only customer accounts can shop', 'error');
    setBusy(true);
    try {
      setCart(await api('/cart', { method: 'POST', body: { productId: product._id } }));
      toast(`${product.name} added to cart`);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return { add, busy };
}

export function ProductCard({ product }) {
  const { add, busy } = useAddToCart();
  return (
    <motion.article className="card product" whileHover={{ y: -6 }}>
      <div className="thumb">
        <img src={product.image} alt={product.name} loading="lazy" />
        {product.discountPercent > 0 && <span className="off">{product.discountPercent}% off</span>}
      </div>
      <div className="body">
        <small className="muted">{product.categoryName} · {product.storeName}</small>
        <h3>{product.name}</h3>
        <Price product={product} />
        <small className={product.stock > 0 ? 'ok' : 'bad'}>{product.stock > 0 ? `In stock (${product.stock})` : 'Out of stock'}</small>
        <div className="row actions">
          <Link className="btn ghost" to={`/products/${product._id}`}>View Details</Link>
          <button className="btn" disabled={busy || product.stock < 1} onClick={() => add(product)}>
            {busy ? <Spinner /> : 'Add to Cart'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export const Stats = ({ items }) => (
  <div className="stats">
    {items.map(([label, value]) => (
      <div className="card stat" key={label}>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    ))}
  </div>
);

export function BarChart({ title, data, format = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="card chart">
      <figcaption>{title}</figcaption>
      {data.length === 0 ? <p className="muted">No data yet.</p> : (
        <div className="bars">
          {data.map((d) => (
            <div key={d.label} className="bar">
              <span>{d.label}</span>
              <div><i style={{ width: `${(d.value / max) * 100}%` }} /></div>
              <b>{format(d.value)}</b>
            </div>
          ))}
        </div>
      )}
    </figure>
  );
}

export function Table({ head, rows, empty }) {
  if (!rows.length) return <Empty title={empty} />;
  return (
    <div className="table-wrap card">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key}>{cells.map((cell, i) => <td key={head[i]} data-label={head[i]}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Field = ({ label, error, as: Tag = 'input', children, ...props }) => (
  <label className="field">
    <span>{label}</span>
    <Tag {...props}>{children}</Tag>
    {error && <em role="alert">{error}</em>}
  </label>
);
