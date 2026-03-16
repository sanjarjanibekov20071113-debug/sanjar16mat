import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = "https://69b833a0ffbcd028609780db.mockapi.io";
const WHATSAPP_NUMBER = "996507152485";

const categories = [
  { id: 'all', name: 'Все', icon: '🍽️' },
  { id: 'pizza', name: 'Пицца', icon: '🍕' },
  { id: 'burgers', name: 'Бургеры', icon: '🍔' },
  { id: 'sushi', name: 'Суши', icon: '🍣' },
  { id: 'drinks', name: 'Напитки', icon: '🥤' },
];

const menuItems = [
  { id: 1, cat: 'pizza', name: 'Маргарита', price: 550, desc: 'Томаты, моцарелла, базилик', icon: '🍕' },
  { id: 2, cat: 'pizza', name: 'Пепперони', price: 650, desc: 'Острая колбаса, сыр', icon: '🍕' },
  { id: 3, cat: 'burgers', name: 'Чизбургер', price: 320, desc: 'Говядина, чеддер', icon: '🍔' },
  { id: 4, cat: 'sushi', name: 'Филадельфия', price: 850, desc: 'Лосось, сливочный сыр', icon: '🍣' },
  { id: 5, cat: 'drinks', name: 'Кола', price: 100, desc: '0.5л холодная', icon: '🥤' },
];

function App() {
  const [step, setStep] = useState(0); 
  const [currentUser, setCurrentUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [loading, setLoading] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [cart, setCart] = useState([]);
  
  const [regForm, setRegForm] = useState({ name: '', phone: '', password: '' });
  const [loginForm, setLoginForm] = useState({ phone: '', password: '' });
  
  const [orderType, setOrderType] = useState('Самовывоз');
  const [address, setAddress] = useState('');

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // Корзина
  const addToCart = (item) => {
    const existing = cart.find(i => i.id === item.id);
    if (existing) {
      setCart(cart.map(i => i.id === item.id ? {...i, quantity: i.quantity + 1} : i));
    } else {
      setCart([...cart, {...item, quantity: 1}]);
    }
  };

  const removeFromCart = (id) => {
    const existing = cart.find(i => i.id === id);
    if (existing?.quantity > 1) {
      setCart(cart.map(i => i.id === id ? {...i, quantity: i.quantity - 1} : i));
    } else {
      setCart(cart.filter(i => i.id !== id));
    }
  };

  // Авторизация
  const handleLogin = async () => {
    if (!loginForm.phone || !loginForm.password) return alert("Заполните поля");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/users`);
      const users = await res.json();
      const user = users.find(u => String(u.phone) === String(loginForm.phone) && u.password === loginForm.password);
      if (user) {
        setCurrentUser(user);
        localStorage.setItem('user', JSON.stringify(user));
        setStep(0);
      } else alert("Ошибка входа");
    } catch (e) { alert("Сервер недоступен"); }
    setLoading(false);
  };

  const handleRegister = async () => {
    if (!regForm.name || !regForm.phone || !regForm.password) return alert("Заполните все поля");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: {'content-type':'application/json'},
        body: JSON.stringify(regForm)
      });
      const user = await res.json();
      setCurrentUser(user);
      localStorage.setItem('user', JSON.stringify(user));
      setStep(0);
    } catch (e) { alert("Ошибка регистрации"); }
    setLoading(false);
  };

  const fetchOrders = async () => {
    if (!currentUser) return setStep(7);
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/appointments`);
      const data = await res.json();
      setMyOrders(data.filter(o => String(o.userId) === String(currentUser.id)).reverse());
      setStep(6);
    } catch (e) { console.log(e); }
    setLoading(false);
  };

  const finishOrder = async () => {
    if (orderType === 'Доставка' && !address) return alert("Введите адрес!");
    if (!currentUser) return setStep(7);
    setLoading(true);

    const orderContent = cart.map(i => `${i.name} x${i.quantity}`).join(", ");
    const newOrder = {
      userId: currentUser.id,
      serviceName: orderContent,
      masterName: orderType,
      price: totalPrice,
      date: new Date().toLocaleString(),
      time: orderType === 'Доставка' ? address : "Самовывоз (Ош)",
      status: "Принят"
    };

    try {
      await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {'content-type':'application/json'},
        body: JSON.stringify(newOrder)
      });

      if (orderType === 'Доставка') {
        const text = `ЗАКАЗ!%0A---%0A${orderContent}%0AАдрес: ${address}%0AСумма: ${totalPrice} сом`;
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, '_blank');
      }
      
      setCart([]);
      setStep(5); 
    } catch (e) { alert("Ошибка!"); }
    setLoading(false);
  };

  return (
    <div className="app">
      <nav className="nav glass">
        <div className="logo" onClick={() => setStep(0)}>OSH<span>FOOD</span></div>
        <div className="menu-links">
          <span className={step === 0 ? "active-link" : ""} onClick={() => setStep(0)}>🏠 Главная</span>
          <span className={step === 1 ? "active-link" : ""} onClick={() => setStep(1)}>🍕 Меню</span>
          <span className={step === 6 ? "active-link" : ""} onClick={fetchOrders}>📦 Заказы</span>
        </div>
        <div className="nav-right">
          {currentUser ? (
            <div className="user-nav">
              <span className="gold-text">{currentUser.name}</span>
              <button className="btn-exit" onClick={() => {localStorage.clear(); setCurrentUser(null); setStep(0);}}>Выйти</button>
            </div>
          ) : (
            <button className="btn-gold-small" onClick={() => setStep(7)}>Вход</button>
          )}
        </div>
      </nav>

      <main className="container">
        {step === 0 && (
          <header className="hero">
            <div className="hero-badge">Premium Delivery in Osh</div>
            <h1>Вкусная еда <br/><span>в твоем телефоне</span></h1>
            <p className="hero-sub">Свежие продукты и быстрая доставка до двери</p>
            <button className="btn-main pulse" onClick={() => setStep(1)}>
              🚀 Начать заказ
            </button>
          </header>
        )}

        {(step === 7 || step === 8) && (
          <section className="card glass">
            <h2>{step === 7 ? "Авторизация" : "Регистрация"}</h2>
            <div className="auth-box">
              {step === 8 && <input type="text" placeholder="Ваше имя" className="inp" onChange={e => setRegForm({...regForm, name: e.target.value})} />}
              <input type="text" placeholder="Телефон" className="inp" onChange={e => step === 7 ? setLoginForm({...loginForm, phone: e.target.value}) : setRegForm({...regForm, phone: e.target.value})} />
              <input type="password" placeholder="Пароль" className="inp" onChange={e => step === 7 ? setLoginForm({...loginForm, password: e.target.value}) : setRegForm({...regForm, password: e.target.value})} />
              <button className="btn-gold" onClick={step === 7 ? handleLogin : handleRegister}>
                {loading ? "Загрузка..." : "Продолжить"}
              </button>
              <p className="toggle" onClick={() => setStep(step === 7 ? 8 : 7)}>
                {step === 7 ? "Нет аккаунта? Создать" : "Уже есть аккаунт? Войти"}
              </p>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="menu-container">
            <div className="cat-scroll">
              {categories.map(c => (
                <button key={c.id} className={`cat-btn ${activeCat === c.id ? 'active' : ''}`} onClick={() => setActiveCat(c.id)}>
                  {c.icon} {c.name}
                </button>
              ))}
            </div>
            <div className="menu-grid">
              {menuItems.filter(i => activeCat === 'all' || i.cat === activeCat).map(m => (
                <div key={m.id} className="food-card glass">
                  <div className="food-icon">{m.icon}</div>
                  <h3>{m.name}</h3>
                  <p>{m.desc}</p>
                  <div className="food-footer">
                    <span className="price">{m.price} с</span>
                    <div className="stepper">
                      {cart.find(i => i.id === m.id) ? (
                        <>
                          <button onClick={() => removeFromCart(m.id)}>-</button>
                          <span>{cart.find(i => i.id === m.id).quantity}</span>
                          <button onClick={() => addToCart(m)}>+</button>
                        </>
                      ) : (
                        <button className="add-btn" onClick={() => addToCart(m)}>В корзину</button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {cart.length > 0 && (
              <div className="floating-cart glass pulse-small" onClick={() => setStep(2)}>
                <span>{totalPrice} сом | {cart.length} шт.</span>
                <b>Оформить →</b>
              </div>
            )}
          </section>
        )}

        {step === 2 && (
          <section className="card glass">
            <h2>Как заберете заказ?</h2>
            <div className="type-toggle">
              <button className={orderType === 'Самовывоз' ? 'active' : ''} onClick={() => setOrderType('Самовывоз')}>🏃 Самовывоз</button>
              <button className={orderType === 'Доставка' ? 'active' : ''} onClick={() => setOrderType('Доставка')}>🚗 Доставка</button>
            </div>
            {orderType === 'Доставка' && (
              <input type="text" className="inp" placeholder="Введите адрес в Оше..." onChange={e => setAddress(e.target.value)} />
            )}
            <div className="btn-group">
              <button className="btn-sec" onClick={() => setStep(1)}>Назад</button>
              <button className="btn-gold" onClick={() => setStep(4)}>Далее</button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="card glass">
            <h2>Итоговый чек</h2>
            <div className="bill">
              {cart.map(i => (
                <div key={i.id} className="bill-row">
                  <span>{i.name} x{i.quantity}</span>
                  <b>{i.price * i.quantity} с</b>
                </div>
              ))}
              <div className="bill-total">К ОПЛАТЕ: {totalPrice} сом</div>
              <div className="bill-info">Способ: {orderType}</div>
            </div>
            <button className="btn-gold" onClick={finishOrder}>{loading ? "Оформляем..." : "Заказать"}</button>
          </section>
        )}

        {step === 5 && (
          <section className="card glass success-card">
            <div className="big-check">✅</div>
            <h2>Успешно оформлено!</h2>
            <p>Ваш заказ уже готовится.</p>
            <button className="btn-gold" onClick={fetchOrders}>История заказов</button>
          </section>
        )}

        {step === 6 && (
          <section className="orders-container">
            <h2>Мои заказы</h2>
            <div className="order-list">
              {myOrders.length === 0 ? <p>У вас пока нет заказов</p> : myOrders.map(o => (
                <div key={o.id} className="order-row glass">
                  <div className="o-head"><span>{o.date}</span> <span className="o-status">{o.status}</span></div>
                  <div className="o-body">{o.serviceName}</div>
                  <div className="o-foot">{o.masterName} • {o.price} сом</div>
                </div>
              ))}
            </div>
            <button className="btn-sec" style={{marginTop: '20px'}} onClick={() => setStep(0)}>Вернуться домой</button>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;