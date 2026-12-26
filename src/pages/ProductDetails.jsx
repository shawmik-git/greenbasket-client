import { Link, useParams } from 'react-router-dom';
import { Async, Price, Spinner, useAddToCart, useFetch } from '../lib/ui.jsx';
import { taka } from '../lib/api.js';

export default function ProductDetails() {
  const { id } = useParams();
  const state = useFetch(`/products/${id}`);
  const { add, busy } = useAddToCart();
  return (
    <div className="container section">
      <Link to="/shop">← Back to shop</Link>
      <Async state={state}>
        {(p) => (
          <div className="details card">
            <div className="thumb"><img src={p.image} alt={p.name} /></div>
            <div>
              <small className="muted">{p.categoryName}</small>
              <h1>{p.name}</h1>
              <Price product={p} />
              <p>{p.description}</p>
              <dl>
                <dt>Unit</dt><dd>{p.unit}</dd>
                <dt>Regular price</dt><dd>{taka(p.price)}</dd>
                <dt>Discounted price</dt><dd>{p.discountPrice ? taka(p.discountPrice) : 'No discount'}</dd>
                <dt>Availability</dt><dd className={p.stock ? 'ok' : 'bad'}>{p.stock ? `${p.stock} available` : 'Out of stock'}</dd>
                <dt>Store</dt><dd>{p.store.name}, {p.store.area}{p.store.phone && ` · ${p.store.phone}`}</dd>
              </dl>
              <button className="btn large" disabled={busy || !p.stock} onClick={() => add(p)}>{busy ? <Spinner /> : 'Add to Cart'}</button>
            </div>
          </div>
        )}
      </Async>
    </div>
  );
}
