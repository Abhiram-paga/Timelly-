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

export default function TeacherPage() {
    const [message, setMessage] = useState("");
    const [classes, setClasses] = useState<any[]>([]);
    const [students, setStudents] = useState<any[]>([]);
    const [homework, setHomework] = useState<any[]>([]);
    const [parents, setParents] = useState<any[]>([]);
    const [marksForm, setMarksForm] = useState({ studentId: "", subject: "", score: "", total: "" });
    const [hwForm, setHwForm] = useState({ classId: "", title: "", description: "" });
    const [attendanceForm, setAttendanceForm] = useState({ studentId: "", status: "PRESENT" });
    const [threads, setThreads] = useState<Thread[]>([]);
    const [selectedThreadId, setSelectedThreadId] = useState("");
    const [chatMessage, setChatMessage] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const [newThreadParent, setNewThreadParent] = useState("");

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        const [cls, stu, hw, th, par] = await Promise.all([
            fetchJson("/api/timelly/classes"),
            fetchJson("/api/timelly/students"),
            fetchJson("/api/timelly/homework"),
            fetchJson("/api/timelly/chat/threads"),
            fetchJson("/api/timelly/parents")
        ]);
        if (cls.success) setClasses(cls.classes);
        if (stu.success) setStudents(stu.students);
        if (hw.success) setHomework(hw.homework);
        if (th.success) setThreads(th.threads);
        if (par.success) setParents(par.parents);
    }

    async function fetchJson(url: string, options?: RequestInit) {
        const res = await fetch(url, options);
        return res.json();
    }

    function updateForm(setter: any) {
        return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
            setter((prev: any) => ({ ...prev, [e.target.name]: e.target.value }));
        };
    }

    async function saveHomework(e: React.FormEvent) {
        e.preventDefault();
        const data = await fetchJson("/api/timelly/homework", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...hwForm, classId: Number(hwForm.classId) })
        });
        setMessage(data.message || (data.success ? "Homework added" : "Failed"));
        if (data.success) {
            setHwForm({ classId: "", title: "", description: "" });
            loadData();
        }
    }

    async function saveAttendance(e: React.FormEvent) {
        e.preventDefault();
        const data = await fetchJson("/api/timelly/attendance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...attendanceForm, studentId: Number(attendanceForm.studentId) })
        });
        setMessage(data.message || (data.success ? "Attendance marked" : "Failed"));
    }

    async function saveMarks(e: React.FormEvent) {
        e.preventDefault();
        const data = await fetchJson("/api/timelly/marks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ...marksForm,
                studentId: Number(marksForm.studentId),
                score: Number(marksForm.score),
                total: Number(marksForm.total)
            })
        });
        setMessage(data.message || (data.success ? "Marks saved" : "Failed"));
        if (data.success) setMarksForm({ studentId: "", subject: "", score: "", total: "" });
    }

    async function openThread() {
        if (!newThreadParent) {
            setMessage("Please select a parent");
            return;
        }
        // Get current user to get teacher username
        const userRes = await fetch("/api/auth/me");
        const userData = await userRes.json();
        if (!userData.success || !userData.user) {
            setMessage("Please login first");
            return;
        }
        const teacherUsername = userData.user.username;

        const data = await fetchJson("/api/timelly/chat/threads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ parentUsername: newThreadParent, teacherUsername })
        });
        setMessage(data.message || (data.success ? "Thread ready" : "Failed"));
        if (data.success) {
            loadData();
            setSelectedThreadId(data.thread.id.toString());
            loadMessages(data.thread.id.toString());
            setNewThreadParent("");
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
        const data = await fetchJson("/api/timelly/chat/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ threadId: Number(selectedThreadId), body: chatMessage })
        });
        setMessage(data.message || (data.success ? "Message sent" : "Failed"));
        if (data.success) {
            setChatMessage("");
            loadMessages(selectedThreadId);
        }
    }

    return (
        <main className="page">
            <div className="card" style={{ maxWidth: 900 }}>
                <h3>Teacher Workspace</h3>
                {message && <p className="muted" style={{ color: "#7ce38b" }}>{message}</p>}

                <h4>Add Homework</h4>
                <form onSubmit={saveHomework}>
                    <div className="field">
                        <label>Class</label>
                        <select name="classId" value={hwForm.classId} onChange={updateForm(setHwForm)}>
                            <option value="">Select</option>
                            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
                        </select>
                    </div>
                    <div className="field">
                        <label>Title</label>
                        <input name="title" value={hwForm.title} onChange={updateForm(setHwForm)} />
                    </div>
                    <div className="field">
                        <label>Description</label>
                        <textarea name="description" value={hwForm.description} onChange={updateForm(setHwForm)} />
                    </div>
                    <button className="btn" type="submit">Save</button>
                </form>

                <h4 style={{ marginTop: 20 }}>Mark Attendance</h4>
                <form onSubmit={saveAttendance}>
                    <div className="field">
                        <label>Student</label>
                        <select name="studentId" value={attendanceForm.studentId} onChange={updateForm(setAttendanceForm)}>
                            <option value="">Select</option>
                            {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
                        </select>
                    </div>
                    <div className="field">
                        <label>Status</label>
                        <select name="status" value={attendanceForm.status} onChange={updateForm(setAttendanceForm)}>
                            <option value="PRESENT">Present</option>
                            <option value="ABSENT">Absent</option>
                        </select>
                    </div>
                    <button className="btn" type="submit">Save</button>
                </form>

                <h4 style={{ marginTop: 20 }}>Add Marks</h4>
                <form onSubmit={saveMarks}>
                    <div className="field">
                        <label>Student</label>
                        <select name="studentId" value={marksForm.studentId} onChange={updateForm(setMarksForm)}>
                            <option value="">Select</option>
                            {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
                        </select>
                    </div>
                    <div className="field">
                        <label>Subject</label>
                        <input name="subject" value={marksForm.subject} onChange={updateForm(setMarksForm)} />
                    </div>
                    <div className="field">
                        <label>Score</label>
                        <input name="score" value={marksForm.score} onChange={updateForm(setMarksForm)} />
                    </div>
                    <div className="field">
                        <label>Total</label>
                        <input name="total" value={marksForm.total} onChange={updateForm(setMarksForm)} />
                    </div>
                    <button className="btn" type="submit">Save</button>
                </form>

                <h4 style={{ marginTop: 20 }}>Homework Feed</h4>
                <ul className="muted">
                    {homework.map((h) => <li key={h.id}>{h.title} — class {h.class?.name}</li>)}
                </ul>

                <h4 style={{ marginTop: 20 }}>Parent ↔ Teacher Chat (Username-based)</h4>
                <div className="field">
                    <label>Open thread with parent (username)</label>
                    <select value={newThreadParent} onChange={(e) => setNewThreadParent(e.target.value)}>
                        <option value="">Select parent</option>
                        {parents.map((p) => (
                            <option key={p.id} value={p.username}>{p.username}</option>
                        ))}
                    </select>
                    <button type="button" className="btn" style={{ marginTop: 6 }} onClick={openThread}>Open thread</button>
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


