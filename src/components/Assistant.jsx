import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { api, taka } from '../lib/api.js';
import { useApp } from '../context.jsx';
import { useAddToCart } from '../lib/ui.jsx';

const IDEAS = ['Plan my weekly shopping', 'What can I cook with rice and lentils?', 'How much is 500 g of broccoli?'];
const GREETING = { role: 'assistant', text: 'Hi, I am Basil. Ask me about meals, shopping lists, substitutes or quantities.' };

export default function Assistant() {
  const { user } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const { add } = useAddToCart();
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy, open]);
  useEffect(() => { setMessages([GREETING]); }, [user?._id]);

  const send = async (text) => {
    if (!text.trim() || busy) return;
    const history = messages.slice(1).filter((m) => !m.failed);
    setMessages((m) => [...m, { role: 'user', text }]);
    setInput('');
    setBusy(true);
    try {
      const data = await api('/ai/chat', { method: 'POST', body: { message: text, history } });
      setMessages((m) => [...m, { role: 'assistant', text: data.reply, products: data.products }]);
    } catch (error) {
      setMessages((m) => [...m, { role: 'assistant', text: error.message, failed: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="assistant">
      <AnimatePresence>
        {open && (
          <motion.div className="chat card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
            <header><strong>Basil · grocery assistant</strong><button onClick={() => setOpen(false)} aria-label="Close">✕</button></header>
            <div className="messages">
              {messages.map((m, i) => (
                <div key={i} className={`msg ${m.role}${m.failed ? ' failed' : ''}`}>
                  {m.text}
                  {m.products?.map((p) => (
                    <div key={p._id} className="suggestion">
                      <Link to={`/products/${p._id}`}>{p.name} · {taka(p.finalPrice)} / {p.unit}</Link>
                      <button onClick={() => add(p)}>+ Add</button>
                    </div>
                  ))}
                </div>
              ))}
              {busy && <div className="msg assistant typing">Basil is thinking…</div>}
              {user && messages.length === 1 && IDEAS.map((idea) => <button key={idea} className="chip" onClick={() => send(idea)}>{idea}</button>)}
              <div ref={end} />
            </div>
            {user ? (
              <form onSubmit={(e) => { e.preventDefault(); send(input); }}>
                <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about groceries…" maxLength={500} aria-label="Message" />
                <button className="btn" disabled={busy || !input.trim()}>Send</button>
              </form>
            ) : <p className="login-note"><Link to="/login">Log in</Link> to chat with Basil.</p>}
          </motion.div>
        )}
      </AnimatePresence>
      {!open && <button className="fab" onClick={() => setOpen(true)}>🌿 Ask Basil</button>}
    </div>
  );
}
