import { Component } from 'react';
import { Link, useParams } from 'react-router-dom';

export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="empty full">
        <span>🥀</span>
        <h3>Something went wrong</h3>
        <p>Please reload the page. If it keeps happening, try again later.</p>
        <a className="btn" href="/">Back to home</a>
      </div>
    );
  }
}

export function NotFound() {
  return (
    <div className="empty full">
      <span>🥕</span>
      <h3>404 — this aisle does not exist</h3>
      <p>The page you are looking for was moved or never stocked.</p>
      <div className="row center"><Link className="btn" to="/">Home</Link><Link className="btn ghost" to="/dashboard">Dashboard</Link></div>
    </div>
  );
}

const RESULTS = {
  success: ['✅', 'Payment successful', 'Your order has been placed. The store will confirm it shortly.'],
  fail: ['❌', 'Payment failed', 'You have not been charged for a confirmed order. Your cart is kept so you can try again.'],
  cancel: ['↩️', 'Payment cancelled', 'Your cart is kept so you can try again.'],
};

export function PaymentResult() {
  const { outcome } = useParams();
  const result = RESULTS[outcome];
  if (!result) return <NotFound />;
  const [icon, title, text] = result;
  return (
    <div className="empty full">
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      <div className="row center">
        <Link className="btn" to={outcome === 'success' ? '/dashboard/orders' : '/dashboard/cart'}>{outcome === 'success' ? 'View my orders' : 'Back to cart'}</Link>
        <Link className="btn ghost" to="/">Home</Link>
      </div>
    </div>
  );
}
