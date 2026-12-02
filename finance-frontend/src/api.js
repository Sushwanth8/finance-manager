// This file makes it work on ALL mobiles
// On your laptop -> localhost:5000
// On Vercel / other mobiles -> VITE_API_URL

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default API;