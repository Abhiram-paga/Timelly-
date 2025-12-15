"use client";

import { useEffect, useState } from "react";

export default function StudentPage() {
  const [homework, setHomework] = useState([]);
  const [news, setNews] = useState([]);

  useEffect(() => {
    fetch("/api/timelly/homework").then((r) => r.json()).then((d) => d.success && setHomework(d.homework));
    fetch("/api/timelly/news").then((r) => r.json()).then((d) => d.success && setNews(d.news));
  }, []);

  return (
    <main className="page">
      <div className="card" style={{ maxWidth: 800 }}>
        <h3>Student Portal</h3>
        <h4>Homework</h4>
        <ul className="muted">
          {homework.map((h) => <li key={h.id}>{h.title}</li>)}
        </ul>
        <h4>News</h4>
        <ul className="muted">
          {news.map((n) => <li key={n.id}>{n.headline}</li>)}
        </ul>
      </div>
    </main>
  );
}



