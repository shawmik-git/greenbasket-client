import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, date, taka } from '../lib/api.js';
import { useApp } from '../context.jsx';
import { Async, Badge, BarChart, Field, Spinner, Stats, Table, useFetch } from '../lib/ui.jsx';

export function ManagerOverview() {
  const state = useFetch('/manager/stats');
  return (
    <>
      <h1>Store overview</h1>
      <Async state={state}>
        {(s) => (
          <>
            <p className="muted">{s.storeName}</p>
            <Stats items={[['Total Products', s.total], ['Available Products', s.available], ['Low Stock Products', s.low], ['Out of Stock', s.out], ['Total Orders', s.orders], ['Pending Orders', s.pending], ['Completed Orders', s.completed], ['Total Sales', taka(s.sales)]]} />
            <div className="two">
              <BarChart title="Orders by status" data={s.byStatus} />
              <BarChart title="Sales, last 7 days" data={s.daily} format={taka} />
            </div>
          </>
        )}
      </Async>
    </>
  );
}

export function MyStore() {
  const state = useFetch('/manager/products');
  const { toast } = useApp();
  const remove = async (p) => {
    if (!window.confirm(`Delete ${p.name}?`)) return;
    try {
      toast((await api(`/manager/products/${p._id}`, { method: 'DELETE' })).message);
      state.reload();
    } catch (error) {
      toast(error.message, 'error');
    }
  };
  return (
    <>
      <h1>My store</h1>
      <Async state={state}>
        {(items) => (
          <Table
            empty="No products are available"
            head={['Image', 'Product', 'Category', 'Unit', 'Price', 'Discounted', 'Stock', 'Actions']}
            rows={items.map((p) => ({
              key: p._id,
              cells: [<img className="mini" src={p.image} alt="" />, p.name, p.categoryName, p.unit, taka(p.price), p.discountPrice ? taka(p.discountPrice) : '—', p.stock,
                <span className="row"><Link to={`/dashboard/edit-product/${p._id}`}>Edit</Link><button className="link danger" onClick={() => remove(p)}>Delete</button></span>],
            }))}
          />
        )}
      </Async>
    </>
  );
}

const readFile = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Could not read the file'));
  reader.readAsDataURL(file);
});

function ProductForm({ product, categories, storeName }) {
  const { toast } = useApp();
  const navigate = useNavigate();
  const [image, setImage] = useState(product?.image || '');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) return toast('Image must be under 2.5 MB', 'error');
    setUploading(true);
    try {
      setImage((await api('/manager/upload', { method: 'POST', body: { image: await readFile(file) } })).url);
      toast('Image uploaded');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const body = { ...Object.fromEntries(new FormData(form)), image };
    delete body.file;
    delete body.storeName;
    setBusy(true);
    try {
      await api(product ? `/manager/products/${product._id}` : '/manager/products', { method: product ? 'PUT' : 'POST', body });
      toast(product ? 'Product updated' : 'Product added successfully');
      navigate('/dashboard/store');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card pad form-grid" onSubmit={submit}>
      <Field label="Upload product image" name="file" type="file" accept="image/*" onChange={upload} />
      <Field label="…or image URL" value={image} onChange={(e) => setImage(e.target.value)} required placeholder="https://…" />
      <Field label="Product name" name="name" required defaultValue={product?.name} />
      <Field label="Store name" name="storeName" value={storeName} readOnly />
      <Field label="Category" name="categoryId" as="select" required defaultValue={product?.categoryId || ''}>
        <option value="" disabled>Select a category</option>
        {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
      </Field>
      <Field label="Unit (1 kg, 12 pcs…)" name="unit" required defaultValue={product?.unit} />
      <Field label="Price (৳)" name="price" type="number" min="1" step="0.01" required defaultValue={product?.price} />
      <Field label="Discounted price (optional)" name="discountPrice" type="number" min="1" step="0.01" defaultValue={product?.discountPrice ?? ''} />
      <Field label="Stock quantity" name="stock" type="number" min="0" step="1" required defaultValue={product?.stock} />
      <div className="wide"><Field label="Description" name="description" as="textarea" rows="4" required defaultValue={product?.description} /></div>
      {image && <img className="preview" src={image} alt="Preview" />}
      <button className="btn wide" disabled={busy || uploading}>{busy || uploading ? <Spinner /> : product ? 'Save changes' : 'Add Product'}</button>
    </form>
  );
}

export function ProductEditor() {
  const { id } = useParams();
  const store = useFetch('/manager/store');
  const categories = useFetch('/categories');
  const products = useFetch('/manager/products');
  const error = store.error || categories.error || products.error;
  const product = products.data?.find((p) => p._id === id);
  return (
    <>
      <h1>{id ? 'Edit product' : 'Add product'}</h1>
      {error ? <p className="notice">{error}</p>
        : !(store.data && categories.data && products.data) ? <div className="skeleton block-skeleton" />
          : id && !product ? <p className="notice">Product not found in your store.</p>
            : <ProductForm key={id || 'new'} product={product} categories={categories.data} storeName={store.data.name} />}
    </>
  );
}

export function ManageOrders() {
  const state = useFetch('/manager/orders');
  const { toast } = useApp();
  const update = async (order, status) => {
    if (status === 'Cancelled' && !window.confirm(`Cancel order ${order.orderNo}?`)) return;
    try {
      toast((await api(`/manager/orders/${order._id}`, { method: 'PATCH', body: { status } })).message);
    } catch (error) {
      toast(error.message, 'error');
    }
    state.reload();
  };
  return (
    <>
      <h1>Manage orders</h1>
      <Async state={state}>
        {(orders) => (
          <Table
            empty="No orders have been placed"
            head={['Order', 'Customer', 'Items', 'Date', 'Total', 'Payment', 'Status', 'Update']}
            rows={orders.map((o) => ({
              key: o._id,
              cells: [o.orderNo,
                <span>{o.customerName}<br /><small>{o.delivery.phone}<br />{o.delivery.address}</small></span>,
                <small>{o.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</small>,
                date(o.createdAt), taka(o.total), <Badge value={o.paymentStatus} />, <Badge value={o.status} />,
                o.nextStatuses.length ? (
                  <select value="" onChange={(e) => update(o, e.target.value)} aria-label={`Update ${o.orderNo}`}>
                    <option value="" disabled>Change to…</option>
                    {o.nextStatuses.map((s) => <option key={s}>{s}</option>)}
                  </select>
                ) : '—'],
            }))}
          />
        )}
      </Async>
    </>
  );
}
