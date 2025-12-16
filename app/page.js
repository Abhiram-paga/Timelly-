import Link from "next/link";

export default function Home() {
  return (
    <main className="page">
      <div className="card" style={{ textAlign: "center" }}>
        <h2>Welcome to Timelly</h2>
        <p className="muted">Simple school management SaaS.</p>
        <div style={{ marginTop: 20 }}>
          <Link href="/timelly/login" className="btn">
            Go to Login
          </Link>
        </div>
      </div>
    </main>
  );
}



