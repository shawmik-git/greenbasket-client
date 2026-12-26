import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './context.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import ProductDetails from './pages/ProductDetails.jsx';
import DashboardLayout, { Profile } from './pages/Dashboard.jsx';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/Auth.jsx';
import { NotFound, PaymentResult } from './pages/Errors.jsx';
import { Cart, Checkout, CustomerOverview, MyOrders } from './pages/Customer.jsx';
import { ManageOrders, ManagerOverview, MyStore, ProductEditor } from './pages/Manager.jsx';
import { AdminOverview, AllOrders, Categories, Customers, Managers, Stores, Transactions } from './pages/Admin.jsx';

function Private({ role, children }) {
  const { user } = useApp();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

function Overview() {
  const { user } = useApp();
  if (user.role === 'admin') return <AdminOverview />;
  if (user.role === 'manager') return <ManagerOverview />;
  return <CustomerOverview />;
}

const guard = (role, element) => <Private role={role}>{element}</Private>;

export default function App() {
  const { ready } = useApp();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  // Hold routing until the stored session is checked, so reloads never bounce to login.
  if (!ready) return <div className="splash"><img src="/favicon.svg" alt="" /><p>Loading GreenBasket…</p></div>;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/products/:id" element={guard(null, <ProductDetails />)} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/payment/:outcome" element={<PaymentResult />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/dashboard" element={guard(null, <DashboardLayout />)}>
        <Route index element={<Overview />} />
        <Route path="profile" element={<Profile />} />
        <Route path="cart" element={guard('customer', <Cart />)} />
        <Route path="checkout" element={guard('customer', <Checkout />)} />
        <Route path="orders" element={guard(null, <OrdersByRole />)} />
        <Route path="store" element={guard('manager', <MyStore />)} />
        <Route path="add-product" element={guard('manager', <ProductEditor />)} />
        <Route path="edit-product/:id" element={guard('manager', <ProductEditor />)} />
        <Route path="manage-orders" element={guard('manager', <ManageOrders />)} />
        <Route path="managers" element={guard('admin', <Managers />)} />
        <Route path="customers" element={guard('admin', <Customers />)} />
        <Route path="stores" element={guard('admin', <Stores />)} />
        <Route path="categories" element={guard('admin', <Categories />)} />
        <Route path="transactions" element={guard('admin', <Transactions />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function OrdersByRole() {
  const { user } = useApp();
  if (user.role === 'admin') return <AllOrders />;
  if (user.role === 'customer') return <MyOrders />;
  return <Navigate to="/dashboard/manage-orders" replace />;
}
