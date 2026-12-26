import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, date, taka } from '../lib/api.js';
import { useApp } from '../context.jsx';
import { Async, Badge, BarChart, Empty, Field, Spinner, Stats, Table, useFetch } from '../lib/ui.jsx';

export function CustomerOverview() {
  const state = useFetch('/orders/stats');
  return (
    <>
      <h1>My overview</h1>
      <Async state={state}>
        {(s) => (
          <>
            <Stats items={[['Total Orders', s.total], ['Pending Orders', s.pending], ['Completed Orders', s.completed], ['Cancelled Orders', s.cancelled]]} />
            <BarChart title="Orders by status" data={s.byStatus} />
            <h2>Recent orders</h2>
            <Table
              empty="No orders have been placed"
              head={['Order', 'Store', 'Date', 'Total', 'Status']}
              rows={s.recent.map((o) => ({ key: o._id, cells: [o.orderNo, o.storeName, date(o.createdAt), taka(o.total), <Badge value={o.status} />] }))}
            />
          </>
        )}
      </Async>
    </>
  );
}

const Summary = ({ cart, children }) => (
  <div className="card summary">
    <h3>Summary</h3>
    <p><span>Total quantity</span><b>{cart.count}</b></p>
    <p><span>Subtotal</span><b>{taka(cart.subtotal)}</b></p>
    <p><span>Discount</span><b>−{taka(cart.discount)}</b></p>
    <p><span>Delivery charge</span><b>{taka(cart.deliveryCharge)}</b></p>
    <p className="total"><span>Payable</span><b>{taka(cart.payable)}</b></p>
    {children}
  </div>
);

const EmptyCart = () => <Empty title="Your shopping cart is empty" icon="🛒"><Link className="btn" to="/shop">Start shopping</Link></Empty>;

export function Cart() {
  const { cart, setCart, cartLoading, toast } = useApp();
  const [busy, setBusy] = useState('');
  const change = async (id, options) => {
    setBusy(id);
    try {
      setCart(await api(`/cart/${id}`, options));
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy('');
    }
  };
  if (cartLoading) return <div className="skeleton block-skeleton" />;
  if (!cart.items.length) return <><h1>My cart</h1><EmptyCart /></>;
  return (
    <>
      <h1>My cart</h1>
      <div className="split">
        <div>
          {cart.items.map(({ product: p, quantity }) => (
            <div className="card line" key={p._id}>
              <img src={p.image} alt={p.name} />
              <div className="grow"><strong>{p.name}</strong><small>{p.storeName} · {taka(p.finalPrice)} / {p.unit}</small></div>
              <div className="qty">
                <button disabled={busy === p._id || quantity <= 1} onClick={() => change(p._id, { method: 'PATCH', body: { quantity: quantity - 1 } })} aria-label="Decrease">−</button>
                <b>{quantity}</b>
                <button disabled={busy === p._id || quantity >= p.stock} onClick={() => change(p._id, { method: 'PATCH', body: { quantity: quantity + 1 } })} aria-label="Increase">+</button>
              </div>
              <b>{taka(p.finalPrice * quantity)}</b>
              <button className="link danger" disabled={busy === p._id} onClick={() => change(p._id, { method: 'DELETE' })}>Remove</button>
            </div>
          ))}
        </div>
        <Summary cart={cart}><Link className="btn" to="/dashboard/checkout">Proceed to Checkout</Link></Summary>
      </div>
    </>
  );
}

export function Checkout() {
  const { user, cart, cartLoading, refreshCart, toast } = useApp();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState(null);
  const [method, setMethod] = useState('cod');
  const [busy, setBusy] = useState(false);

  if (cartLoading) return <div className="skeleton block-skeleton" />;
  if (!cart.items.length) return <><h1>Checkout</h1><EmptyCart /></>;

  const saveAddress = (e) => {
    e.preventDefault();
    setDelivery(Object.fromEntries(new FormData(e.currentTarget)));
  };
  const place = async () => {
    setBusy(true);
    try {
      const data = await api('/orders/checkout', { method: 'POST', body: { ...delivery, method } });
      if (data.gatewayUrl) return window.location.assign(data.gatewayUrl);
      await refreshCart();
      toast('Order placed successfully');
      navigate('/dashboard/orders');
    } catch (error) {
      toast(error.message, 'error');
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Checkout</h1>
      <div className="split">
        {!delivery ? (
          <form className="card pad" onSubmit={saveAddress}>
            <h3>1. Delivery address</h3>
            <Field label="Customer Name" name="name" required defaultValue={user.name} />
            <Field label="Contact Number" name="phone" required pattern="\+?[0-9 \-]{7,18}" title="7 to 18 digits" defaultValue={user.phone} />
            <Field label="Delivery Address" name="address" as="textarea" rows="3" required maxLength={300} defaultValue={user.address} />
            <button className="btn">Continue to payment</button>
          </form>
        ) : (
          <div className="card pad">
            <h3>2. Payment</h3>
            <p>{delivery.name} · {delivery.phone}<br />{delivery.address} <button className="link" onClick={() => setDelivery(null)}>Edit</button></p>
            <label className="check"><input type="radio" checked={method === 'cod'} onChange={() => setMethod('cod')} /> Cash on Delivery</label>
            <label className="check"><input type="radio" checked={method === 'online'} onChange={() => setMethod('online')} /> Pay online (SSLCommerz)</label>
            <button className="btn" disabled={busy} onClick={place}>{busy ? <Spinner /> : method === 'cod' ? 'Place order' : `Pay ${taka(cart.payable)}`}</button>
          </div>
        )}
        <Summary cart={cart} />
      </div>
    </>
  );
}

export function MyOrders() {
  const state = useFetch('/orders');
  const { toast } = useApp();
  const cancel = async (order) => {
    if (!window.confirm(`Cancel order ${order.orderNo}?`)) return;
    try {
      toast((await api(`/orders/${order._id}/cancel`, { method: 'PATCH' })).message);
      state.reload();
    } catch (error) {
      toast(error.message, 'error');
    }
  };
  return (
    <>
      <h1>My orders</h1>
      <Async state={state}>
        {(orders) => (
          <Table
            empty="No orders have been placed"
            head={['Order', 'Store', 'Date', 'Total', 'Payment', 'Status', 'Action']}
            rows={orders.map((o) => ({
              key: o._id,
              cells: [o.orderNo, o.storeName, date(o.createdAt), taka(o.total), <Badge value={o.paymentStatus} />, <Badge value={o.status} />,
                ['Pending', 'Confirmed'].includes(o.status) ? <button className="link danger" onClick={() => cancel(o)}>Cancel</button> : '—'],
            }))}
          />
        )}
      </Async>
    </>
  );
}
