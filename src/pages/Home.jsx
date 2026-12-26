import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Async, Empty, Heading, ProductCard, Reveal, Skeletons, useFetch } from '../lib/ui.jsx';
import { taka } from '../lib/api.js';

const SLIDES = [
  { title: 'Farm-fresh vegetables at your door', text: 'Choose from neighbourhood stores and get the day’s produce delivered.', art: ['tomato', 'broccoli', 'carrot'], tone: 'green', to: '/shop' },
  { title: 'Breakfast, sorted for the week', text: 'Milk, eggs and bread restocked before you run out.', art: ['milk', 'egg', 'bread'], tone: 'amber', to: '/shop' },
  { title: 'Sweet savings on seasonal fruit', text: 'Real discounts from real stores, shown clearly before you pay.', art: ['apple', 'banana', 'orange'], tone: 'berry', to: '/shop?sale=true' },
];

function Hero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, [paused, index]);
  const slide = SLIDES[index];
  return (
    <section className={`hero ${slide.tone}`} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <AnimatePresence mode="wait">
        <motion.div key={index} className="container slide" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
          <div>
            <h1>{slide.title}</h1>
            <p>{slide.text}</p>
            <Link className="btn large" to={slide.to}>Shop Now</Link>
          </div>
          <div className="art">{slide.art.map((name) => <img key={name} src={`/products/${name}.svg`} alt="" />)}</div>
        </motion.div>
      </AnimatePresence>
      <div className="dots">
        {SLIDES.map((s, i) => <button key={s.title} className={i === index ? 'on' : ''} onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`} />)}
      </div>
    </section>
  );
}

const Products = ({ path, empty, render }) => {
  const state = useFetch(path);
  return (
    <Async state={state} skeleton={<Skeletons count={4} />}>
      {({ items }) => (items.length ? render(items) : <Empty title={empty} />)}
    </Async>
  );
};

const STEPS = [
  ['1', 'Pick your products', 'Browse stores, search and filter until you find what you need.'],
  ['2', 'Check out', 'Add your address and pay cash on delivery or online.'],
  ['3', 'The store packs it', 'Your store manager confirms and prepares the order.'],
  ['4', 'Track to your door', 'Follow each status from your dashboard.'],
];
const BENEFITS = [
  ['🥬', 'Fresh and Quality Products', 'Stock is managed daily by the store that packs your order.'],
  ['💰', 'Affordable Prices', 'Compare prices across stores and catch active discounts.'],
  ['🚚', 'Fast Home Delivery', 'Orders go straight to the nearest assigned store.'],
  ['🔒', 'Secure Payment System', 'Online payments are verified with SSLCommerz before confirmation.'],
];
const FAQ = [
  ['Can I order from more than one store?', 'Yes. Your cart is split into one order per store, each with its own delivery charge and tracking.'],
  ['Can I cancel an order?', 'You can cancel while it is Pending or Confirmed, from My Orders.'],
  ['Which payments are accepted?', 'Cash on Delivery, or cards and mobile banking through SSLCommerz.'],
];

export default function Home() {
  return (
    <>
      <Hero />
      <div className="container">
        <Reveal>
          <Heading title="How GreenBasket works">Four steps from craving to kitchen.</Heading>
          <div className="grid">
            {STEPS.map(([n, title, text]) => <div className="card info" key={n}><span className="num">{n}</span><h3>{title}</h3><p>{text}</p></div>)}
          </div>
        </Reveal>
        <Reveal>
          <Heading title="Featured products">New on the shelves of our stores.</Heading>
          <Products path="/products?limit=8" empty="No products are available yet" render={(items) => <div className="grid">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>} />
        </Reveal>
        <Reveal>
          <Heading title="Special offers">The biggest discounts right now.</Heading>
          <Products path="/products?sale=true&sort=discount&limit=4" empty="No active offers today" render={(items) => (
            <div className="grid">
              {items.map((p) => (
                <motion.article className="card offer" key={p._id} whileHover={{ scale: 1.03 }}>
                  <div className="thumb"><img src={p.image} alt={p.name} /><span className="off">Save {p.discountPercent}%</span></div>
                  <div className="body">
                    <h3>{p.name}</h3>
                    <div className="price"><strong>{taka(p.finalPrice)}</strong><s>{taka(p.price)}</s></div>
                    <small>You save {taka(p.price - p.finalPrice)} per {p.unit}</small>
                    <Link className="btn" to={`/products/${p._id}`}>Shop Now</Link>
                  </div>
                </motion.article>
              ))}
            </div>
          )} />
        </Reveal>
        <Reveal>
          <Heading title="Why choose GreenBasket?" />
          <div className="grid">
            {BENEFITS.map(([icon, title, text]) => <motion.div className="card info" key={title} whileHover={{ y: -4 }}><span className="icon">{icon}</span><h3>{title}</h3><p>{text}</p></motion.div>)}
          </div>
        </Reveal>
        <Reveal>
          <Heading title="Questions, answered" />
          <div className="faq">{FAQ.map(([q, a]) => <details className="card" key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </Reveal>
        <Reveal className="section cta">
          <h2>Run a grocery store?</h2>
          <p>Register as a Store Manager to list products and receive orders once an admin assigns your store.</p>
          <Link className="btn large" to="/register">Become a partner</Link>
        </Reveal>
      </div>
    </>
  );
}
