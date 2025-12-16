"use client";

import { useEffect, useState } from "react";

export default function StudentPage() {
  const [homework, setHomework] = useState([]);
  const [news, setNews] = useState([]);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    fetch("/api/timelly/homework").then((r) => r.json()).then((d) => d.success && setHomework(d.homework));
    fetch("/api/timelly/news").then((r) => r.json()).then((d) => d.success && setNews(d.news));
    fetch("/api/timelly/events").then((r) => r.json()).then((d) => d.success && setEvents(d.events));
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
        <h4>Events</h4>
        <ul className="muted">
          {events.map((e) => <li key={e.id}>{e.title} — {new Date(e.date).toLocaleDateString()}</li>)}
        </ul>
      </div>
    </main>
  );
}



