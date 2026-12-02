import { useEffect, useState } from "react";
import API from "./api";
import "./Dashboard.css";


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