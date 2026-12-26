import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, token } from './lib/api.js';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const EMPTY_CART = { items: [], count: 0, subtotal: 0, discount: 0, deliveryCharge: 0, payable: 0 };

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'success') => {
    const id = Math.random();
    setToasts((list) => [...list.slice(-3), { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);

  const logout = useCallback(() => {
    token.set(null);
    setUser(null);
    setCart(EMPTY_CART);
  }, []);

  const login = ({ token: value, user: profile }) => {
    token.set(value);
    setCartLoading(true);
    setUser(profile);
  };

  // Restore the session before any private route decides where to send the visitor.
  useEffect(() => {
    if (!token.get()) return setReady(true);
    api('/auth/me')
      .then(setUser)
      .catch((error) => { if (error.status === 401 || error.status === 403) logout(); })
      .finally(() => setReady(true));
  }, [logout]);

  useEffect(() => {
    window.addEventListener('gb:logout', logout);
    return () => window.removeEventListener('gb:logout', logout);
  }, [logout]);

  const refreshCart = useCallback(async () => {
    try {
      setCart(await api('/cart'));
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setCartLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (user?.role === 'customer') refreshCart();
  }, [user?._id, user?.role, refreshCart]);

  return (
    <AppContext.Provider value={{ user, setUser, ready, login, logout, cart, setCart, cartLoading, refreshCart, toast }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>)}
      </div>
    </AppContext.Provider>
  );
}
