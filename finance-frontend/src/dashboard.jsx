import { useEffect, useState } from "react";
import API from "./api";
import "./dashboard.css";


export default function Dashboard() {
  const [data, setData] = useState({ income: 0, expense: 0, balance: 0, txns: [] });
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  async function load() {
    const res = await fetch(`${API}/api/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await res.json();
    setData(d);
  }

  useEffect(() => { load(); }, []);
  // NEXT MONTH PREDICTION
const getPrediction = () => {
  const txns = data.transactions || data.txns || data.recent || [];
  
  // If we have transaction history, use last 3 months average
  if (txns.length > 0) {
    const byMonth = {};
    txns.forEach(t => {
      const month = new Date(t.date || Date.now()).toISOString().slice(0,7);
      if (t.type === 'Expense' || t.amount < 0) {
        byMonth[month] = (byMonth[month] || 0) + Math.abs(Number(t.amount));
      }
    });
    const months = Object.values(byMonth);
    if (months.length > 0) {
      const last3 = months.slice(-3);
      const avg = last3.reduce((a,b) => a+b, 0) / last3.length;
      return Math.round(avg * 1.05);
    }
  }
  // If no history, use current month expense + 5%
  return Math.round((data.expense || 0) * 1.05);
};
const predictedExpense = getPrediction();
// CATEGORY-WISE PREDICTION - uses desc, not category
const getCategoryPrediction = () => {
  const txns = data.transactions || data.recent || data.txns || [];
  const byCat = {};
  txns.forEach(t => {
    // In your app, expense = type 'expense' OR amount is shown as -
    if (t.type === 'expense' || t.type === 'Expense') {
      const cat = t.category || t.description || 'Other';
      byCat[cat] = (byCat[cat] || 0) + Math.abs(Number(t.amount));
    }
  });
  return Object.entries(byCat)
    .map(([cat, amt]) => [cat, Math.round(amt * 1.05)])
    .sort((a,b) => b[1] - a[1])
    .slice(0, 3);
};
const catPredictions = getCategoryPrediction();

  async function addTxn(e) {
    e.preventDefault();
    await fetch(`${API}/api/add`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ desc, amount: Number(amount), type }),
    });
    setDesc(""); setAmount("");
    load();
  }

  async function reset() {
    if (!confirm("Reset all data?")) return;
    await fetch(`${API}/api/reset`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    load();
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }

  return (
    <div className="dashboard">
      <div className="dash-header">
        <div>
          <h1>💰 Finance Manager</h1>
          <p style={{ margin: "5px 0 0", color: "#666" }}>Welcome, {user.name || "User"} 👋</p>
        </div>
        <div>
          <button className="logout-btn" onClick={logout}>Logout</button>
          <button className="reset-btn" onClick={reset}>Reset</button>
        </div>
      </div>

      <div className="cards">
        <div className="card income"><h3>Total Income</h3><p>₹{data.income}</p></div>
        <div className="card expense"><h3>Total Expense</h3><p>₹{data.expense}</p></div>
        <div className="card balance"><h3>Balance</h3><p>₹{data.balance}</p></div>
        <div className="card prediction" style={{background:'#fff3cd', border:'1px solid #ffc107'}}>
  <h3>🔮 Next Month Prediction</h3>
  <p>₹{predictedExpense}</p>
  <small>Based on last 3 months avg + 5%</small>
</div>
      </div>
      {/* CATEGORY PREDICTION */}
<div className="card" style={{background:'#e8f5e9'}}>
  <h3>📊 Next Month by Category</h3>
  {(() => {
    const byCat = {};
    (data.txns || data.transactions || data.recent || []).forEach(t => {
      if (t.type === 'expense') {
        const cat = t.category || t.desc || t.description || t.title || t.name || 'Other';
        byCat[cat] = (byCat[cat] || 0) + Math.abs(Number(t.amount));
      }
    });
    const list = Object.entries(byCat)
      .map(([cat, amt]) => [cat, Math.round(amt * 1.05)])
      .sort((a,b) => b[1] - a[1]).slice(0, 3);
    if (list.length === 0) return <p>No expense yet</p>;
    return list.map(([cat, amt]) => (
      <p key={cat}>{cat}: <b>₹{amt}</b></p>
    ));
  })()}
</div>

{/* CHART */}
<div className="card" style={{background:'#fff'}}>
  <h3>📈 This Month vs Next Month</h3>
  <p>This Month: ₹{data.expense}</p>
  <div style={{background:'#ffcccc', height:'20px', width:'100%', borderRadius:'5px'}}>
    <div style={{background:'#ff4444', height:'20px', width:'100%', borderRadius:'5px'}}></div>
  </div>
  <p style={{marginTop:'10px'}}>Next Month: ₹{predictedExpense}</p>
  <div style={{background:'#fff3cd', height:'20px', width:'100%', borderRadius:'5px'}}>
    <div style={{background:'#ffaa00', height:'20px', width:`${Math.min((predictedExpense / (data.expense || 1))*100, 100)}%`, borderRadius:'5px'}}></div>
  </div>
</div>

      <form className="add-form" onSubmit={addTxn}>
        <input placeholder="Description e.g. Salary, Food" value={desc} onChange={e => setDesc(e.target.value)} required />
        <input type="number" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} required />
        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <button>Add</button>
      </form>

      <div className="txn-list">
        <h3>Recent Transactions</h3>
        {data.txns?.length === 0 && <p>No transactions yet.</p>}
        {data.txns?.map((t, i) => (
          <div key={i} className="txn-item">
            <span>{t.desc} <small style={{ color: "#888" }}>({t.category || t.type})</small></span>
            <b style={{ color: t.type === "income" ? "green" : "red" }}>
              {t.type === "income" ? "+" : "-"} ₹{t.amount}
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
