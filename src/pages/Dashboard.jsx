import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApp } from '../context.jsx';
import { Field, Spinner } from '../lib/ui.jsx';
import { Navbar } from '../components/Layout.jsx';
import Assistant from '../components/Assistant.jsx';

const LINKS = {
  customer: [['', 'Overview'], ['cart', 'My Cart'], ['orders', 'My Orders'], ['profile', 'Profile']],
  manager: [['', 'Overview'], ['store', 'My Store'], ['add-product', 'Add Product'], ['manage-orders', 'Manage Orders'], ['profile', 'Profile']],
  admin: [['', 'Overview'], ['managers', 'Store Managers'], ['customers', 'Customers'], ['stores', 'Stores'], ['categories', 'Categories'], ['orders', 'Orders'], ['transactions', 'Transactions'], ['profile', 'Profile']],
};

export default function DashboardLayout() {
  const { user } = useApp();
  return (
    <>
      <Navbar />
      <div className="dashboard">
        <aside>
          <p>{user.role === 'manager' ? 'Store Manager' : user.role === 'admin' ? 'Administrator' : 'Customer'}</p>
          {LINKS[user.role].map(([to, label]) => <NavLink key={label} to={`/dashboard${to && `/${to}`}`} end>{label}</NavLink>)}
        </aside>
        <main><Outlet /></main>
      </div>
      {user.role === 'customer' && <Assistant />}
    </>
  );
}

export function Profile() {
  const { user, setUser, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      setUser(await api('/auth/me', { method: 'PATCH', body: Object.fromEntries(new FormData(e.currentTarget)) }));
      toast('Profile updated');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <h1>Profile</h1>
      <form className="card pad narrow" onSubmit={save}>
        {user.photo && <img className="avatar" src={user.photo} alt={user.name} />}
        <p className="muted">{user.email}</p>
        <Field label="Name" name="name" required defaultValue={user.name} />
        <Field label="Photo URL" name="photo" type="url" defaultValue={user.photo} />
        <Field label="Phone" name="phone" defaultValue={user.phone} />
        <Field label="Address" name="address" as="textarea" rows="3" defaultValue={user.address} />
        <button className="btn" disabled={busy}>{busy ? <Spinner /> : 'Save changes'}</button>
      </form>
    </>
  );
}
