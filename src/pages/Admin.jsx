import { useState } from 'react';
import { api, date, taka } from '../lib/api.js';
import { useApp } from '../context.jsx';
import { Async, Badge, BarChart, Field, Stats, Table, useFetch } from '../lib/ui.jsx';

export function AdminOverview() {
  const state = useFetch('/admin/stats');
  return (
    <>
      <h1>Admin overview</h1>
      <Async state={state}>
        {(s) => (
          <>
            <Stats items={[['Total Customers', s.customers], ['Store Managers', s.managers], ['Total Stores', s.stores], ['Total Products', s.products], ['Total Orders', s.orders], ['Pending Orders', s.pending], ['Delivered Orders', s.delivered], ['Total Revenue', taka(s.revenue)]]} />
            <div className="two">
              <BarChart title="Orders by status" data={s.byStatus} />
              <BarChart title="Revenue, last 7 days" data={s.daily} format={taka} />
            </div>
          </>
        )}
      </Async>
    </>
  );
}

/** Run a mutation, track which one is running, show the message, then refresh. */
function useAction(reload) {
  const { toast } = useApp();
  const [busy, setBusy] = useState('');
  const act = async (path, options) => {
    setBusy(`${options.method} ${path}`);
    try {
      toast((await api(path, options)).message);
      reload();
      return true;
    } catch (error) {
      toast(error.message, 'error');
      return false;
    } finally {
      setBusy('');
    }
  };
  return [act, busy];
}

function Users({ role, title }) {
  const state = useFetch(`/admin/users?role=${role}`);
  const [act, busy] = useAction(state.reload);
  return (
    <>
      <h1>{title}</h1>
      <Async state={state}>
        {(users) => (
          <Table
            empty="No accounts yet"
            head={['Name', 'Email', 'Joined', 'Status', 'Action']}
            rows={users.map((u) => ({
              key: u._id,
              cells: [u.name, u.email, date(u.createdAt), <Badge value={u.active ? 'Active' : 'Inactive'} />,
                <button className={`link ${u.active ? 'danger' : ''}`} disabled={!!busy} onClick={() => act(`/admin/users/${u._id}`, { method: 'PATCH', body: { active: !u.active } })}>
                  {busy === `PATCH /admin/users/${u._id}` ? 'Updating…' : u.active ? 'Deactivate' : 'Activate'}
                </button>],
            }))}
          />
        )}
      </Async>
    </>
  );
}
export const Managers = () => <Users key="m" role="manager" title="Store managers" />;
export const Customers = () => <Users key="c" role="customer" title="Customers" />;

export function Transactions() {
  const [status, setStatus] = useState('');
  const state = useFetch(`/admin/transactions?status=${status}`);
  return (
    <>
      <h1>Transactions</h1>
      <select className="filter" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Payment status">
        <option value="">All payment statuses</option><option>Paid</option><option>Unpaid</option>
      </select>
      <Async state={state}>
        {(rows) => (
          <Table
            empty="No payment transactions are available"
            head={['Transaction ID', 'Order', 'Customer', 'Amount', 'Method', 'Status', 'Time']}
            rows={rows.map((t) => ({
              key: t._id,
              cells: [<code>{t.transactionId}</code>, t.orderNo, t.customerName, taka(t.amount), t.method.toUpperCase(),
                <span><Badge value={t.paymentStatus} />{t.refundDue && <Badge value="Refund due" />}</span>, date(t.paidAt || t.createdAt)],
            }))}
          />
        )}
      </Async>
    </>
  );
}

export function AllOrders() {
  const state = useFetch('/admin/orders');
  return (
    <>
      <h1>All