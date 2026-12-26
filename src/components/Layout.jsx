import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context.jsx';
import Assistant from './Assistant.jsx';

export const Logo = () => (
  <Link to="/" className="logo">
    <img src="/favicon.svg" alt="" width="34" height="34" /> GreenBasket
  </Link>
);

export function Navbar() {
  const { user, cart, logout } = useApp();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); setMenu(false); }, [pathname]);
  const isShopper = !user || user.role === 'customer';

  return (
    <header className="navbar">
      <div className="container">
        <Logo />
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>☰</button>
        <nav className={open ? 'open' : ''}>
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/shop">Shop</NavLink>
          {user ? <NavLink to="/dashboard">Dashboard</NavLink> : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register" className="btn">Register</NavLink>
            </>
          )}
        </nav>
        {isShopper && (
          <Link to="/dashboard/cart" className="cart-link" aria-label={`Cart, ${cart.count} items`}>
            🛒<b>{cart.count}</b>
          </Link>
        )}
        {user && (
          <div className="profile">
            <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account menu">
              {user.photo ? <img src={user.photo} alt="" /> : user.name[0].toUpperCase()}
            </button>
            {menu && (
              <div className="dropdown">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
                <Link to="/dashboard/profile">My profile</Link>
                <button onClick={logout}>Logout</button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

const XIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.2 2.25h3.3l-7.2 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z" />
  </svg>
);

function Footer() {
  return (
    <footer className="footer">
      <div className="container cols">
        <div>
          <Logo />
          <p>Fresh groceries from neighbourhood stores, delivered to your door.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <Link to="/">Home</Link><Link to="/shop">Shop</Link><Link to="/shop?sale=true">Offers</Link>
        </div>
        <div>
          <h4>Account</h4>
          <Link to="/login">Login</Link><Link to="/register">Register</Link><Link to="/dashboard">Dashboard</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <a href="mailto:hello@greenbasket.com">hello@greenbasket.com</a>
          <span>Dhaka, Bangladesh</span>
          <div className="row">
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X"><XIcon /></a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a>
          </div>
        </div>
      </div>
      <p className="copy">© {new Date().getFullYear()} GreenBasket. All rights reserved.</p>
    </footer>
  );
}

export default function Layout() {
  return (
    <>
      <Navbar />
      <main><Outlet /></main>
      <Footer />
      <Assistant />
    </>
  );
}
