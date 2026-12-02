import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "./api";
import "./Auth.css";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  async function handleRegister(e) {
    e.preventDefault();
    const res = await fetch(`${API}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.msg);
    alert("Registered! Now Login");
    navigate("/login");
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Create Account ✨</h2>
        <p>Join Finance Manager</p>
        <form onSubmit={handleRegister}>
          <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
          <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
<div style={{ position: "relative", width: "100%" }}><input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: "100%", paddingRight: "40px" }} /><span onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", cursor: "pointer", fontSize: "20px" }}>{showPassword ? "🙈" : "👁️"}</span></div>
          <button className="auth-btn green">Register</button>
        </form>
        <div className="auth-link">Already have account? <Link to="/login">Login here</Link></div>
      </div>
    </div>
  );
}