"use client";

import { useEffect, useState } from "react";

export default function TeacherPage() {
  const [message, setMessage] = useState("");
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [homework, setHomework] = useState([]);
  const [marksForm, setMarksForm] = useState({ studentId: "", subject: "", score: "", total: "" });
  const [hwForm, setHwForm] = useState({ classId: "", title: "", description: "" });
  const [attendanceForm, setAttendanceForm] = useState({ studentId: "", status: "PRESENT" });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [cls, stu, hw] = await Promise.all([fetchJson("/api/timelly/classes"), fetchJson("/api/timelly/students"), fetchJson("/api/timelly/homework")]);
    if (cls.success) setClasses(cls.classes);
    if (stu.success) setStudents(stu.students);
    if (hw.success) setHomework(hw.homework);
  }

  async function fetchJson(url, options) {
    const res = await fetch(url, options);
    return res.json();
  }

  function updateForm(setter) {
    return (e) => setter((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function saveHomework(e) {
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

  async function saveAttendance(e) {
    e.preventDefault();
    const data = await fetchJson("/api/timelly/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...attendanceForm, studentId: Number(attendanceForm.studentId) })
    });
    setMessage(data.message || (data.success ? "Attendance marked" : "Failed"));
  }

  async function saveMarks(e) {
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
      </div>
    </main>
  );
}



