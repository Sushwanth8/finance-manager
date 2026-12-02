import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Auth.css";
import API from "./api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    const res = await fetch(`${API}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.msg);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    navigate("/dashboard");
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Welcome Back 👋</h2>
        <p>Login to your Finance Manager</p>
        <form onSubmit={handleLogin}>
          <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
<div style={{ position: "relative", width: "100%" }}><input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: "100%", paddingRight: "40px" }} /><span onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", cursor: "pointer", fontSize: "18px" }}>{showPassword ? "🙈" : "👁️"}</span></div>         
 <button className="auth-btn">Login</button>
        </form>
        <div className="auth-link">New user? <Link to="/register">Register here</Link></div>
      </div>
    </div>
  );
}