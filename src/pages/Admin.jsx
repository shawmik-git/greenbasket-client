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
      <h1>All orders</h1>
      <Async state={state}>
        {(orders) => (
          <Table
            empty="No orders have been placed"
            head={['Order', 'Store', 'Customer', 'Date', 'Total', 'Payment', 'Status']}
            rows={orders.map((o) => ({ key: o._id, cells: [o.orderNo, o.storeName, o.customerName, date(o.createdAt), taka(o.total), <Badge value={o.paymentStatus} />, <Badge value={o.status} />] }))}
          />
        )}
      </Async>
    </>
  );
}

export function Stores() {
  const stores = useFetch('/admin/stores');
  const managers = useFetch('/admin/users?role=manager');
  const [act, busy] = useAction(stores.reload);
  const [editing, setEditing] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const save = async (e) => {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(e.currentTarget)) };
    body.active = body.active === 'true';
    const ok = await act(editing ? `/admin/stores/${editing._id}` : '/admin/stores', { method: editing ? 'PUT' : 'POST', body });
    if (ok) { setEditing(null); setFormKey((k) => k + 1); }
  };
  const managerName = (id) => managers.data?.find((m) => m._id === id)?.name || 'Unassigned';
  const saving = busy.startsWith('POST') || busy.startsWith('PUT');

  return (
    <>
      <h1>Stores</h1>
      <form className="card pad form-grid" key={editing?._id || formKey} onSubmit={save}>
        <h3 className="wide">{editing ? `Edit ${editing.name}` : 'Add a store'}</h3>
        <Field label="Store name" name="name" required defaultValue={editing?.name} />
        <Field label="Area" name="area" required defaultValue={editing?.area} />
        <Field label="Phone" name="phone" defaultValue={editing?.phone} />
        <Field label="Description" name="description" defaultValue={editing?.description} />
        <Field label="Manager" name="managerId" as="select" key={managers.data ? 'ready' : 'loading'} defaultValue={editing?.managerId || ''}>
          <option value="">Unassigned</option>
          {managers.data?.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.email})</option>)}
        </Field>
        <Field label="Status" name="active" as="select" defaultValue={String(editing?.active ?? true)}>
          <option value="true">Active</option><option value="false">Inactive</option>
        </Field>
        <button className="btn" disabled={!!busy}>{saving ? 'Saving…' : editing ? 'Save' : 'Add store'}</button>
        {editing && <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>}
      </form>
      <Async state={stores}>
        {(rows) => (
          <Table
            empty="No stores yet"
            head={['Name', 'Area', 'Manager', 'Status', 'Actions']}
            rows={rows.map((s) => ({
              key: s._id,
              cells: [s.name, s.area, managerName(s.managerId), <Badge value={s.active ? 'Active' : 'Inactive'} />,
                <span className="row"><button className="link" onClick={() => setEditing(s)}>Edit</button>
                  <button className="link danger" disabled={!!busy} onClick={() => window.confirm(`Delete ${s.name}?`) && act(`/admin/stores/${s._id}`, { method: 'DELETE' })}>Delete</button></span>],
            }))}
          />
        )}
      </Async>
    </>
  );
}

export function Categories() {
  const state = useFetch('/categories');
  const [act, busy] = useAction(state.reload);
  const add = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (await act('/admin/categories', { method: 'POST', body: Object.fromEntries(new FormData(form)) })) form.reset();
  };
  return (
    <>
      <h1>Categories</h1>
      <form className="card pad row" onSubmit={add}>
        <input name="name" placeholder="New category" required maxLength={40} aria-label="New category" />
        <button className="btn" disabled={!!busy}>{busy.startsWith('POST') ? 'Adding…' : 'Add'}</button>
      </form>
      <Async state={state}>
        {(rows) => (
          <Table empty="No categories yet" head={['Name', 'Action']}
            rows={rows.map((c) => ({ key: c._id, cells: [c.name, <button className="link danger" disabled={!!busy} onClick={() => act(`/admin/categories/${c._id}`, { method: 'DELETE' })}>Delete</button>] }))} />
        )}
      </Async>
    </>
  );
}
