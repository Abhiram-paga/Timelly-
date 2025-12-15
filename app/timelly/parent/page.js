"use client";

import { useEffect, useState } from "react";

export default function ParentPage() {
  const [news, setNews] = useState([]);
  const [homework, setHomework] = useState([]);

  useEffect(() => {
    fetch("/api/timelly/news").then((r) => r.json()).then((d) => d.success && setNews(d.news));
    fetch("/api/timelly/homework").then((r) => r.json()).then((d) => d.success && setHomework(d.homework));
  }, []);

  return (
    <main className="page">
      <div className="card" style={{ maxWidth: 800 }}>
        <h3>Parent Portal</h3>
        <h4>News</h4>
        <ul className="muted">
          {news.map((n) => <li key={n.id}>{n.headline}</li>)}
        </ul>
        <h4>Homework</h4>
        <ul className="muted">
          {homework.map((h) => <li key={h.id}>{h.title}</li>)}
        </ul>
      </div>
    </main>
  );
}



