"use client";

import { useEffect, useState } from "react";

interface Thread {
    id: number;
    parent?: { username: string; role: string };
    teacher?: { username: string; role: string };
    parentId: number;
    teacherId: number;
}

interface Message {
    id: number;
    sender: { username: string; role: string };
    body: string;
}

export default function ParentPage() {
    const [news, setNews] = useState<any[]>([]);
    const [homework, setHomework] = useState<any[]>([]);
    const [events, setEvents] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [children, setChildren] = useState<any[]>([]);
    const [certificates, setCertificates] = useState<any[]>([]);
    const [reports, setReports] = useState<any[]>([]);
    const [teachers, setTeachers] = useState<any[]>([]);
    const [message, setMessage] = useState("");
    const [eventForm, setEventForm] = useState({ eventId: "", studentId: "" });
    const [paymentForm, setPaymentForm] = useState({ invoiceId: "", amount: "", mode: "upi", reference: "" });
    const [certificateForm, setCertificateForm] = useState({ studentId: "", type: "bonafide", reason: "" });
    const [threads, setThreads] = useState<Thread[]>([]);
    const [selectedThreadId, setSelectedThreadId] = useState("");
    const [chatMessage, setChatMessage] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const [newThreadTeacher, setNewThreadTeacher] = useState("");

    useEffect(() => {
        fetch("/api/timelly/news").then((r) => r.json()).then((d) => d.success && setNews(d.news));
        fetch("/api/timelly/homework").then((r) => r.json()).then((d) => d.success && setHomework(d.homework));
        fetch("/api/timelly/events").then((r) => r.json()).then((d) => d.success && setEvents(d.events));
        fetch("/api/timelly/fees/invoices").then((r) => r.json()).then((d) => {
            if (d.success) setInvoices(d.invoices);
        });
        fetch("/api/timelly/students").then((r) => r.json()).then((d) => {
            if (d.success) {
                setChildren(d.students);
                setReports(d.students || []);
            }
        });
        fetch("/api/timelly/certificates").then((r) => r.json()).then((d) => {
            if (d.success) setCertificates(d.requests);
        });
        fetch("/api/timelly/chat/threads").then((r) => r.json()).then((d) => d.success && setThreads(d.threads));
        // Load teachers list for username-based chat
        fetch("/api/timelly/teachers").then((r) => r.json()).then((d) => {
            if (d.success) setTeachers(d.teachers);
        });
    }, []);

    function updateForm(setter: any) {
        return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
            setter((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
        };
    }

    async function registerEvent(e: React.FormEvent) {
        e.preventDefault();
        setMessage("");
        const res = await fetch("/api/timelly/events/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(eventForm)
        });
        const data = await res.json();
        setMessage(data.message || (data.success ? "Registered for event" : "Failed"));
    }

    async function payInvoice(e: React.FormEvent) {
        e.preventDefault();
        setMessage("");
        const res = await fetch("/api/timelly/fees/pay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...paymentForm, amount: Number(paymentForm.amount) })
        });
        const data = await res.json();
        setMessage(data.message || (data.success ? "Payment recorded" : "Failed"));
        if (data.success) {
            fetch("/api/timelly/fees/invoices").then((r) => r.json()).then((d) => d.success && setInvoices(d.invoices));
        }
    }

    async function submitCertificate(e: React.FormEvent) {
        e.preventDefault();
        setMessage("");
        const res = await fetch("/api/timelly/certificates", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(certificateForm)
        });
        const data = await res.json();
        setMessage(data.message || (data.success ? "Request sent" : "Failed"));
        if (data.success) {
            fetch("/api/timelly/certificates").then((r) => r.json()).then((d) => d.success && setCertificates(d.requests));
            setCertificateForm({ studentId: "", type: "bonafide", reason: "" });
        }
    }

    async function openThread() {
        setMessage("");
        if (!newThreadTeacher) {
            setMessage("Please enter teacher username");
            return;
        }
        // Get current user to get parent username
        const userRes = await fetch("/api/auth/me");
        const userData = await userRes.json();
        if (!userData.success || !userData.user) {
            setMessage("Please login first");
            return;
        }
        const parentUsername = userData.user.username;

        const res = await fetch("/api/timelly/chat/threads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ parentUsername, teacherUsername: newThreadTeacher })
        });
        const data = await res.json();
        setMessage(data.message || (data.success ? "Thread ready" : "Failed"));
        if (data.success) {
            fetch("/api/timelly/chat/threads").then((r) => r.json()).then((d) => d.success && setThreads(d.threads));
            setSelectedThreadId(data.thread.id);
            loadMessages(data.thread.id);
            setNewThreadTeacher("");
        }
    }

    async function loadMessages(threadId: string) {
        if (!threadId) return;
        const res = await fetch(`/api/timelly/chat/messages?threadId=${threadId}`);
        const data = await res.json();
        if (data.success) {
            setMessages(Array.isArray(data.messages) ? data.messages : []);
        }
    }

    async function sendMessage(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedThreadId || !chatMessage) return;
        const res = await fetch("/api/timelly/chat/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ threadId: Number(selectedThreadId), body: chatMessage })
        });
        const data = await res.json();
        setMessage(data.message || (data.success ? "Message sent" : "Failed"));
        if (data.success) {
            setChatMessage("");
            loadMessages(selectedThreadId);
        }
    }

    return (
        <main className="page">
            <div className="card" style={{ maxWidth: 800 }}>
                <h3>Parent Portal</h3>
                {message && <p className="muted" style={{ color: "#7ce38b" }}>{message}</p>}
                <h4>News</h4>
                <ul className="muted">
                    {news.map((n) => <li key={n.id}>{n.headline}</li>)}
                </ul>
                <h4>Homework</h4>
                <ul className="muted">
                    {homework.map((h) => <li key={h.id}>{h.title}</li>)}
                </ul>

                <h4>Events & Workshops</h4>
                <form onSubmit={registerEvent}>
                    <div className="field">
                        <label>Event</label>
                        <select name="eventId" value={eventForm.eventId} onChange={updateForm(setEventForm)}>
                            <option value="">Select</option>
                            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                        </select>
                    </div>
                    <div className="field">
                        <label>Student</label>
                        <select name="studentId" value={eventForm.studentId} onChange={updateForm(setEventForm)}>
                            <option value="">Select student</option>
                            {children.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
                        </select>
                    </div>
                    <button className="btn" type="submit">Register</button>
                </form>
                <ul className="muted" style={{ marginTop: 10 }}>
                    {events.map((ev) => <li key={ev.id}>{ev.title} — {new Date(ev.date).toLocaleDateString()}</li>)}
                </ul>

                <h4>Fee Invoices</h4>
                <ul className="muted">
                    {invoices.map((inv) => (
                        <li key={inv.id}>#{inv.id} — ₹{inv.amount} — {inv.status} {inv.dueDate ? `(due ${new Date(inv.dueDate).toLocaleDateString()})` : ""}</li>
                    ))}
                </ul>
                <form onSubmit={payInvoice}>
                    <div className="field">
                        <label>Invoice</label>
                        <select name="invoiceId" value={paymentForm.invoiceId} onChange={updateForm(setPaymentForm)}>
                            <option value="">Select invoice</option>
                            {invoices.map((inv) => <option key={inv.id} value={inv.id}>#{inv.id} — ₹{inv.amount}</option>)}
                        </select>
                    </div>
                    <div className="field">
                        <label>Amount</label>
                        <input name="amount" value={paymentForm.amount} onChange={updateForm(setPaymentForm)} />
                    </div>
                    <div className="field">
                        <label>Mode</label>
                        <select name="mode" value={paymentForm.mode} onChange={updateForm(setPaymentForm)}>
                            <option value="upi">UPI</option>
                            <option value="card">Card</option>
                            <option value="netbanking">Net banking</option>
                            <option value="cash">Cash</option>
                        </select>
                    </div>
                    <div className="field">
                        <label>Reference</label>
                        <input name="reference" value={paymentForm.reference} onChange={updateForm(setPaymentForm)} />
                    </div>
                    <button className="btn" type="submit">Pay now</button>
                </form>

                <h4>Certificates</h4>
                <form onSubmit={submitCertificate}>
                    <div className="field">
                        <label>Student</label>
                        <select name="studentId" value={certificateForm.studentId} onChange={updateForm(setCertificateForm)}>
                            <option value="">Select student</option>
                            {children.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
                        </select>
                    </div>
                    <div className="field">
                        <label>Type</label>
                        <select name="type" value={certificateForm.type} onChange={updateForm(setCertificateForm)}>
                            <option value="bonafide">Bonafide</option>
                            <option value="tc">Transfer certificate</option>
                            <option value="conduct">Conduct</option>
                        </select>
                    </div>
                    <div className="field">
                        <label>Reason</label>
                        <textarea name="reason" value={certificateForm.reason} onChange={updateForm(setCertificateForm)} />
                    </div>
                    <button className="btn" type="submit">Submit request</button>
                </form>
                <ul className="muted" style={{ marginTop: 10 }}>
                    {certificates.map((c) => <li key={c.id}>{c.type} — {c.status}</li>)}
                </ul>

                <h4>Download Reports (PDF)</h4>
                <ul className="muted">
                    {reports.map((s) => (
                        <li key={s.id}>
                            {s.firstName} {s.lastName || ""}
                            <a
                                className="btn"
                                style={{ marginLeft: 8, padding: "4px 8px" }}
                                href={`/api/timelly/reports/student/${s.id}`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Download
                            </a>
                        </li>
                    ))}
                </ul>

                <h4>Parent ↔ Teacher Chat (Username-based)</h4>
                <div className="field">
                    <label>Start chat with teacher (username)</label>
                    <select value={newThreadTeacher} onChange={(e) => setNewThreadTeacher(e.target.value)}>
                        <option value="">Select teacher</option>
                        {teachers.map((t) => (
                            <option key={t.id} value={t.username}>{t.username}</option>
                        ))}
                    </select>
                    <button className="btn" type="button" style={{ marginTop: 6 }} onClick={openThread}>Start / open thread</button>
                </div>
                <div className="field">
                    <label>Select thread</label>
                    <select
                        value={selectedThreadId}
                        onChange={(e) => {
                            setSelectedThreadId(e.target.value);
                            loadMessages(e.target.value);
                        }}
                    >
                        <option value="">Choose</option>
                        {threads.map((t) => (
                            <option key={t.id} value={t.id.toString()}>
                                Parent {t.parent?.username || `#${t.parentId}`} ↔ Teacher {t.teacher?.username || `#${t.teacherId}`}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="field">
                    <label>New message</label>
                    <textarea value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} />
                    <button className="btn" type="button" onClick={sendMessage} style={{ marginTop: 6 }}>Send</button>
                </div>
                <ul className="muted">
                    {Array.isArray(messages) &&
                        messages.map((m) => (
                            <li key={m.id}>
                                [{m.sender?.role ?? "user"}] {m.sender?.username ?? "unknown"}: {m.body}
                            </li>
                        ))}
                </ul>

            </div>
        </main>
    );
}


