"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!data.success) {
      setMessage(data.message || "Login failed");
      return;
    }

    if (data.role === "superadmin" || data.role === "school_admin") {
      router.push("/timelly/admin");
    } else if (data.role === "teacher") {
      router.push("/timelly/teacher");
    } else if (data.role === "parent") {
      router.push("/timelly/parent");
    } else {
      router.push("/timelly/student");
    }
  }

  return (
    <main className="page">
      <form className="card" onSubmit={handleSubmit}>
        <h3>Timelly Login</h3>
        <div className="field">
          <label>Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="field">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn" type="submit">Login</button>
        {message && <p className="muted" style={{ color: "#ff9b71" }}>{message}</p>}
        <p className="muted" style={{ marginTop: 10 }}>
          New admin? <Link href="/timelly/onboard">Complete onboarding</Link>
        </p>
      </form>
    </main>
  );
}

