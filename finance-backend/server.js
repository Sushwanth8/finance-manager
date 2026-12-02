const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log('Mongo Error:', err));

const TxnSchema = new mongoose.Schema({
  type: String,
  amount: Number,
  description: String,
  category: String,
  date: String,
});
const Txn = mongoose.model('Transaction', TxnSchema);

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = "mysecret123";

const User = mongoose.model('User', new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String
}));

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "Login required" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { return res.status(401).json({ msg: "Invalid token" }); }
}

function aiCategorize(desc) {
  const d = desc.toLowerCase();
  if (d.includes('swiggy') || d.includes('zomato') || d.includes('biryani') || d.includes('food') || d.includes('pizza')) return 'Food';
  if (d.includes('ola') || d.includes('uber') || d.includes('rapido') || d.includes('petrol') || d.includes('bus')) return 'Travel';
  if (d.includes('amazon') || d.includes('flipkart') || d.includes('shopping') || d.includes('cloth')) return 'Shopping';
  if (d.includes('netflix') || d.includes('movie') || d.includes('game')) return 'Entertainment';
  if (d.includes('salary') || d.includes('pay')) return 'Salary';
  if (d.includes('rent') || d.includes('bill') || d.includes('recharge')) return 'Bills';
  return 'Other';
}

function aiAdvice(income, expense) {
  if (expense === 0) return 'Start adding expenses. AI will track your spending and give tips.';
  const pct = Math.round((expense / (income || 1)) * 100);
  if (pct > 80) return `Warning! You spent ${pct}% of income. Cut Food & Entertainment this week.`;
  if (pct > 50) return `Good, you spent ${pct}% of income. You can save more if you reduce Shopping.`;
  return `Excellent! You spent only ${pct}% of income. Keep saving!`;
}

// --- FREE AI - Linear Regression ---
function predictNextMonth(monthlyValues) {
  if (monthlyValues.length === 0) return 0;
  if (monthlyValues.length === 1) return monthlyValues[0];
  const n = monthlyValues.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  monthlyValues.forEach((y, i) => {
    const x = i + 1;
    sumX += x; sumY += y; sumXY += x * y; sumX2 += x * x;
  });
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return Math.max(0, Math.round(slope * (n + 1) + intercept));
}

app.get('/api/dashboard', async (req, res) => {
  const all = await Txn.find();
  const income = all.filter(t => t.type?.toLowerCase() === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = all.filter(t => t.type?.toLowerCase() === 'expense').reduce((s, t) => s + Number(t.amount), 0);

  // Group expense by month for AI
  const monthlyExpense = {};
  all.forEach(t => {
    if (t.type?.toLowerCase() !== 'expense') return;
    const d = new Date(t.createdAt || Date.now());
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    monthlyExpense[key] = (monthlyExpense[key] || 0) + Number(t.amount);
  });
  const expenseHistory = Object.keys(monthlyExpense).sort().map(k => monthlyExpense[k]);
  let prediction = predictNextMonth(expenseHistory);
  if (expenseHistory.length <= 1) prediction = expense;

  res.json({ income, expense, balance: income - expense, prediction, advice: aiAdvice(income, expense), txns:all });
});

app.get('/api/all', async (req, res) => {
  const all = await Txn.find();
  res.json(all);
});

app.post('/api/add', async (req, res) => {
  const { type, amount, date } = req.body;
  const description = req.body.description || req.body.desc || req.body.title || "";
  const txn = new Txn({ type, amount: Number(amount), description, date, category: aiCategorize(description) });
  await txn.save();
  res.json(txn);
});

app.delete('/api/delete/:id', async (req, res) => {
  await Txn.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

app.delete('/api/reset', async (req, res) => {
  await Txn.deleteMany({});
  res.json({ ok: true });
});

app.get('/', (req, res) => res.send('Finance Manager API Running'));

// REGISTER
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ msg: "Email already exists" });
  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed });
  const token = jwt.sign({ id: user._id, email }, JWT_SECRET);
  res.json({ token, user: { name, email } });
});

// LOGIN
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ msg: "User not found" });
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(400).json({ msg: "Wrong password" });
  const token = jwt.sign({ id: user._id, email }, JWT_SECRET);
  res.json({ token, user: { name: user.name, email } });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));