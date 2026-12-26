import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Async, Empty, Heading, ProductCard, Skeletons, useFetch } from '../lib/ui.jsx';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const categories = useFetch('/categories');
  const stores = useFetch('/stores');
  const query = params.toString();
  const products = useFetch(`/products?limit=8&${query}`);

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: key === 'q' });
  };

  // Wait for a pause in typing before searching.
  useEffect(() => {
    if (search === (params.get('q') || '')) return undefined;
    const timer = setTimeout(() => set('q', search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const select = (key, label, options) => (
    <select value={params.get(key) || ''} onChange={(e) => set(key, e.target.value)} aria-label={label}>
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  const number = (key, label) => (
    <input type="number" min="0" placeholder={label} aria-label={label} value={params.get(key) || ''} onChange={(e) => set(key, e.target.value)} />
  );
  const check = (key, label) => (
    <label className="check"><input type="checkbox" checked={params.get(key) === 'true'} onChange={(e) => set(key, e.target.checked ? 'true' : '')} /> {label}</label>
  );

  return (
    <div className="container section">
      <Heading title="Shop groceries">Search, filter and compare across stores.</Heading>
      <div className="filters card">
        <input type="search" placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
        {select('category', 'All categories', (categories.data || []).map((c) => [c._id, c.name]))}
        {select('store', 'All stores', (stores.data || []).map((s) => [s._id, s.name]))}
        {select('sort', 'Newest first', [['priceAsc', 'Price: low to high'], ['priceDesc', 'Price: high to low'], ['discount', 'Biggest discount'], ['name', 'Name A–Z']])}
        {number('min', 'Min ৳')}
        {number('max', 'Max ৳')}
        {check('inStock', 'In stock')}
        {check('sale', 'On sale')}
        <button className="btn ghost" onClick={() => { setSearch(''); setParams({}); }}>Reset</button>
      </div>
      <Async state={products} skeleton={<Skeletons />}>
        {({ items, total, page, pages }) => (items.length === 0 ? (
          <Empty title={query ? 'No search results found' : 'No products are available'} icon="🔍"><p>Try a different keyword or reset the filters.</p></Empty>
        ) : (
          <>
            <p className="muted">{total} products</p>
            <div className="grid">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
            {pages > 1 && (
              <nav className="pagination" aria-label="Pages">
                <button disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button>
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button key={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => set('page', String(n))}>{n}</button>
                ))}
                <button disabled={page >= pages} onClick={() => set('page', String(page + 1))}>Next</button>
              </nav>
            )}
          </>
        ))}
      </Async>
    </div>
  );
}
