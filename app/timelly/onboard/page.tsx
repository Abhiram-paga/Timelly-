"use client";

import { useState } from "react";
import Link from "next/link";

export default function OnboardPage() {
  const [username, setUsername] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [masked, setMasked] = useState("");

  async function sendOtp() {
    setMessage("");
    const res = await fetch("/api/timelly/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username })
    });
    const data = await res.json();
    if (!data.success) {
      setMessage(data.message || "Failed to send OTP");
      return;
    }
    setMasked(data.maskedPhone);
    setMessage("OTP sent. Check server logs for the code.");
  }

  async function verifyOtp() {
    setMessage("");
    const res = await fetch("/api/timelly/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, otp, newPassword, purpose: "onboarding" })
    });
    const data = await res.json();
    if (!data.success) {
      setMessage(data.message || "Verification failed");
      return;
    }
    setMessage("Success! You can now login.");
  }

  return (
    <main className="page">
      <div className="card">
        <h3>Admin Onboarding</h3>
        <div className="field">
          <label>Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <button type="button" className="btn" onClick={sendOtp} style={{ marginBottom: 12 }}>
          Send OTP
        </button>
        {masked && <p className="muted">Sending to: {masked}</p>}
        <div className="field">
          <label>OTP</label>
          <input value={otp} onChange={(e) => setOtp(e.target.value)} />
        </div>
        <div className="field">
          <label>New Password</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </div>
        <button type="button" className="btn" onClick={verifyOtp}>
          Verify & Set Password
        </button>
        {message && <p className="muted" style={{ color: "#7ce38b", marginTop: 10 }}>{message}</p>}
        <p className="muted" style={{ marginTop: 10 }}>
          Back to <Link href="/timelly/login">login</Link>
        </p>
      </div>
    </main>
  );
}



