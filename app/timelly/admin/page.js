"use client";

import { useEffect, useState } from "react";

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");
  const [tenants, setTenants] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [news, setNews] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [parents, setParents] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [events, setEvents] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [certificates, setCertificates] = useState([]);

  const [tenantForm, setTenantForm] = useState({ name: "", code: "", adminUsername: "", adminPhone: "" });
  const [classForm, setClassForm] = useState({ name: "", section: "" });
  const [studentForm, setStudentForm] = useState({ firstName: "", lastName: "", rollNumber: "", classId: "", parentId: "" });
  const [newsForm, setNewsForm] = useState({ headline: "", content: "", image: null });
  const [teacherForm, setTeacherForm] = useState({ username: "", phone: "", classId: "" });
  const [parentForm, setParentForm] = useState({ username: "", phone: "" });
  const [eventForm, setEventForm] = useState({ title: "", description: "", date: "", location: "", capacity: "" });
  const [invoiceForm, setInvoiceForm] = useState({ studentId: "", amount: "", description: "", dueDate: "" });

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setUser(data.user);
          if (data.user.role === "superadmin") {
            loadTenants();
          } else {
            loadClasses();
            loadStudents();
            loadTeachers();
            loadParents();
            loadAdmissions();
            loadNews();
            loadEvents();
            loadInvoices();
            loadCertificates();
          }
        } else {
          setMessage("Please login first.");
        }
      });
  }, []);

  function updateForm(setter) {
    return (e) => setter((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function loadTenants() {
    const res = await fetch("/api/timelly/tenants");
    const data = await res.json();
    if (data.success) setTenants(data.tenants);
  }

  async function loadClasses() {
    const res = await fetch("/api/timelly/classes");
    const data = await res.json();
    if (data.success) setClasses(data.classes);
  }

  async function loadStudents() {
    const res = await fetch("/api/timelly/students");
    const data = await res.json();
    if (data.success) setStudents(data.students);
  }

  async function loadTeachers() {
    const res = await fetch("/api/timelly/teachers");
    const data = await res.json();
    if (data.success) setTeachers(data.teachers);
  }

  async function loadParents() {
    const res = await fetch("/api/timelly/parents");
    const data = await res.json();
    if (data.success) setParents(data.parents);
  }

  async function loadAdmissions() {
    const res = await fetch("/api/timelly/admissions");
    const data = await res.json();
    if (data.success) setAdmissions(data.admissions);
  }

  async function loadNews() {
    const res = await fetch("/api/timelly/news");
    const data = await res.json();
    if (data.success) setNews(data.news);
  }

  async function loadEvents() {
    const res = await fetch("/api/timelly/events");
    const data = await res.json();
    if (data.success) setEvents(data.events);
  }

  async function loadInvoices() {
    const res = await fetch("/api/timelly/fees/invoices");
    const data = await res.json();
    if (data.success) setInvoices(data.invoices);
  }

  async function loadCertificates() {
    const res = await fetch("/api/timelly/certificates");
    const data = await res.json();
    if (data.success) setCertificates(data.requests);
  }

  async function createTenant(e) {
    e.preventDefault();
    setMessage("");
    const res = await fetch("/api/timelly/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tenantForm)
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Tenant created" : "Failed"));
    if (data.success) {
      setTenantForm({ name: "", code: "", adminUsername: "", adminPhone: "" });
      loadTenants();
    }
  }

  async function createClass(e) {
    e.preventDefault();
    const res = await fetch("/api/timelly/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(classForm)
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Class added" : "Failed"));
    if (data.success) {
      setClassForm({ name: "", section: "" });
      loadClasses();
    }
  }

  async function createStudent(e) {
    e.preventDefault();
    const res = await fetch("/api/timelly/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...studentForm,
        classId: Number(studentForm.classId),
        parentId: studentForm.parentId ? Number(studentForm.parentId) : null
      })
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Student added" : "Failed"));
    if (data.success) {
      setStudentForm({ firstName: "", lastName: "", rollNumber: "", classId: "", parentId: "" });
      loadStudents();
    }
  }

  async function createTeacher(e) {
    e.preventDefault();
    const res = await fetch("/api/timelly/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...teacherForm,
        classId: teacherForm.classId ? Number(teacherForm.classId) : null
      })
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Teacher added" : "Failed"));
    if (data.success) {
      setTeacherForm({ username: "", phone: "", classId: "" });
      loadTeachers();
      loadClasses();
    }
  }

  async function createParent(e) {
    e.preventDefault();
    const res = await fetch("/api/timelly/parents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parentForm)
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Parent added" : "Failed"));
    if (data.success) {
      setParentForm({ username: "", phone: "" });
      loadParents();
    }
  }

  async function updateAdmissionStatus(id, status) {
    const res = await fetch(`/api/timelly/admissions/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Status updated" : "Failed"));
    if (data.success) loadAdmissions();
  }

  async function createNews(e) {
    e.preventDefault();
    const form = new FormData();
    form.append("headline", newsForm.headline);
    form.append("content", newsForm.content);
    if (newsForm.image) form.append("image", newsForm.image);

    const res = await fetch("/api/timelly/news", { method: "POST", body: form });
    const data = await res.json();
    setMessage(data.message || (data.success ? "News posted" : "Failed"));
    if (data.success) {
      setNewsForm({ headline: "", content: "", image: null });
      loadNews();
    }
  }

  async function createEvent(e) {
    e.preventDefault();
    const res = await fetch("/api/timelly/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...eventForm, capacity: eventForm.capacity ? Number(eventForm.capacity) : null })
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Event created" : "Failed"));
    if (data.success) {
      setEventForm({ title: "", description: "", date: "", location: "", capacity: "" });
      loadEvents();
    }
  }

  async function createInvoice(e) {
    e.preventDefault();
    const res = await fetch("/api/timelly/fees/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...invoiceForm,
        studentId: Number(invoiceForm.studentId),
        amount: Number(invoiceForm.amount)
      })
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Invoice created" : "Failed"));
    if (data.success) {
      setInvoiceForm({ studentId: "", amount: "", description: "", dueDate: "" });
      loadInvoices();
    }
  }

  async function updateCertificate(id, status) {
    const res = await fetch("/api/timelly/certificates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status })
    });
    const data = await res.json();
    setMessage(data.message || (data.success ? "Certificate updated" : "Failed"));
    if (data.success) loadCertificates();
  }

  if (!user) {
    return (
      <main className="page">
        <div className="card">
          <p className="muted">{message || "Loading..."}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="card" style={{ maxWidth: 900 }}>
        <h3>Admin Dashboard ({user.role})</h3>
        {message && <p className="muted" style={{ color: "#7ce38b" }}>{message}</p>}

        {user.role === "superadmin" && (
          <>
            <h4>Create School</h4>
            <form onSubmit={createTenant}>
              <div className="field">
                <label>School name</label>
                <input name="name" value={tenantForm.name} onChange={updateForm(setTenantForm)} />
              </div>
              <div className="field">
                <label>School code</label>
                <input name="code" value={tenantForm.code} onChange={updateForm(setTenantForm)} />
              </div>
              <div className="field">
                <label>Admin username</label>
                <input name="adminUsername" value={tenantForm.adminUsername} onChange={updateForm(setTenantForm)} />
              </div>
              <div className="field">
                <label>Admin mobile (India)</label>
                <input name="adminPhone" value={tenantForm.adminPhone} onChange={updateForm(setTenantForm)} />
              </div>
              <button className="btn" type="submit">Create tenant</button>
            </form>
            <h4 style={{ marginTop: 20 }}>Schools</h4>
            <ul className="muted">
              {tenants.map((t) => (
                <li key={t.id}>{t.name} — {t.code}</li>
              ))}
            </ul>
          </>
        )}

        {user.role === "school_admin" && (
          <>
            <h4>Add Class</h4>
            <form onSubmit={createClass}>
              <div className="field">
                <label>Name</label>
                <input name="name" value={classForm.name} onChange={updateForm(setClassForm)} />
              </div>
              <div className="field">
                <label>Section</label>
                <input name="section" value={classForm.section} onChange={updateForm(setClassForm)} />
              </div>
              <button className="btn" type="submit">Save class</button>
            </form>

            <h4 style={{ marginTop: 20 }}>Add Student</h4>
            <form onSubmit={createStudent}>
              <div className="field">
                <label>First name</label>
                <input name="firstName" value={studentForm.firstName} onChange={updateForm(setStudentForm)} />
              </div>
              <div className="field">
                <label>Last name</label>
                <input name="lastName" value={studentForm.lastName} onChange={updateForm(setStudentForm)} />
              </div>
              <div className="field">
                <label>Roll number</label>
                <input name="rollNumber" value={studentForm.rollNumber} onChange={updateForm(setStudentForm)} />
              </div>
              <div className="field">
                <label>Class</label>
                <select name="classId" value={studentForm.classId} onChange={updateForm(setStudentForm)}>
                  <option value="">Select class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} {c.section}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Parent (optional)</label>
                <select name="parentId" value={studentForm.parentId} onChange={updateForm(setStudentForm)}>
                  <option value="">Select parent</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>{p.username}</option>
                  ))}
                </select>
              </div>
              <button className="btn" type="submit">Save student</button>
            </form>

            <h4 style={{ marginTop: 20 }}>Add Teacher</h4>
            <form onSubmit={createTeacher}>
              <div className="field">
                <label>Username</label>
                <input name="username" value={teacherForm.username} onChange={updateForm(setTeacherForm)} />
              </div>
              <div className="field">
                <label>Mobile (India)</label>
                <input name="phone" value={teacherForm.phone} onChange={updateForm(setTeacherForm)} />
              </div>
              <div className="field">
                <label>Assign Class (optional)</label>
                <select name="classId" value={teacherForm.classId} onChange={updateForm(setTeacherForm)}>
                  <option value="">Select class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} {c.section}</option>
                  ))}
                </select>
              </div>
              <button className="btn" type="submit">Save teacher</button>
            </form>

            <h4 style={{ marginTop: 20 }}>Add Parent</h4>
            <form onSubmit={createParent}>
              <div className="field">
                <label>Username</label>
                <input name="username" value={parentForm.username} onChange={updateForm(setParentForm)} />
              </div>
              <div className="field">
                <label>Mobile (India)</label>
                <input name="phone" value={parentForm.phone} onChange={updateForm(setParentForm)} />
              </div>
              <button className="btn" type="submit">Save parent</button>
            </form>

            <h4 style={{ marginTop: 20 }}>Post News</h4>
            <form onSubmit={createNews}>
              <div className="field">
                <label>Headline</label>
                <input name="headline" value={newsForm.headline} onChange={updateForm(setNewsForm)} />
              </div>
              <div className="field">
                <label>Content</label>
                <textarea name="content" value={newsForm.content} onChange={updateForm(setNewsForm)} />
              </div>
              <div className="field">
                <label>Image</label>
                <input
                  type="file"
                  onChange={(e) => setNewsForm((p) => ({ ...p, image: e.target.files?.[0] || null }))}
                />
              </div>
              <button className="btn" type="submit">Publish</button>
            </form>

            <h4 style={{ marginTop: 20 }}>Classes</h4>
            <ul className="muted">
              {classes.map((c) => (
                <li key={c.id}>{c.name} {c.section ? `- ${c.section}` : ""}</li>
              ))}
            </ul>

            <h4>Students</h4>
            <ul className="muted">
              {students.map((s) => (
                <li key={s.id}>
                  {s.firstName} {s.lastName || ""} — {s.rollNumber || "no roll"}
                  {s.parent?.username ? ` (parent: ${s.parent.username})` : ""}
                </li>
              ))}
            </ul>

            <h4>Teachers</h4>
            <ul className="muted">
              {teachers.map((t) => (
                <li key={t.id}>{t.username} — {t.isOnboarded ? "onboarded" : "pending OTP"}</li>
              ))}
            </ul>

            <h4>Parents</h4>
            <ul className="muted">
              {parents.map((p) => (
                <li key={p.id}>{p.username} — {p.isOnboarded ? "onboarded" : "pending OTP"}</li>
              ))}
            </ul>

            <h4>Admissions</h4>
            <ul className="muted">
              {admissions.map((a) => (
                <li key={a.id} style={{ marginBottom: 8 }}>
                  {a.studentName} ({a.applicantName}) — {a.classPreference || "no class"} — {a.status}
                  {a.documentUrl ? ` [doc: ${a.documentUrl}]` : ""}
                  <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
                    <button type="button" className="btn" style={{ padding: "6px 10px" }} onClick={() => updateAdmissionStatus(a.id, "approved")}>Approve</button>
                    <button type="button" className="btn" style={{ padding: "6px 10px" }} onClick={() => updateAdmissionStatus(a.id, "rejected")}>Reject</button>
                    <button type="button" className="btn" style={{ padding: "6px 10px" }} onClick={() => updateAdmissionStatus(a.id, "pending")}>Pending</button>
                  </div>
                </li>
              ))}
            </ul>

            <h4>News</h4>
            <ul className="muted">
              {news.map((n) => (
                <li key={n.id}>{n.headline}</li>
              ))}
            </ul>

            <h4>Events / Workshops</h4>
            <form onSubmit={createEvent}>
              <div className="field">
                <label>Title</label>
                <input name="title" value={eventForm.title} onChange={updateForm(setEventForm)} />
              </div>
              <div className="field">
                <label>Date & time</label>
                <input type="datetime-local" name="date" value={eventForm.date} onChange={updateForm(setEventForm)} />
              </div>
              <div className="field">
                <label>Location</label>
                <input name="location" value={eventForm.location} onChange={updateForm(setEventForm)} />
              </div>
              <div className="field">
                <label>Capacity</label>
                <input name="capacity" value={eventForm.capacity} onChange={updateForm(setEventForm)} />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea name="description" value={eventForm.description} onChange={updateForm(setEventForm)} />
              </div>
              <button className="btn" type="submit">Create event</button>
            </form>
            <ul className="muted" style={{ marginTop: 10 }}>
              {events.map((ev) => (
                <li key={ev.id}>{ev.title} — {new Date(ev.date).toLocaleDateString()} {ev.location && `@ ${ev.location}`}</li>
              ))}
            </ul>

            <h4>Fee Invoices</h4>
            <form onSubmit={createInvoice}>
              <div className="field">
                <label>Student</label>
                <select name="studentId" value={invoiceForm.studentId} onChange={updateForm(setInvoiceForm)}>
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Amount</label>
                <input name="amount" value={invoiceForm.amount} onChange={updateForm(setInvoiceForm)} />
              </div>
              <div className="field">
                <label>Due date</label>
                <input type="date" name="dueDate" value={invoiceForm.dueDate} onChange={updateForm(setInvoiceForm)} />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea name="description" value={invoiceForm.description} onChange={updateForm(setInvoiceForm)} />
              </div>
              <button className="btn" type="submit">Create invoice</button>
            </form>
            <ul className="muted" style={{ marginTop: 10 }}>
              {invoices.map((inv) => (
                <li key={inv.id}>
                  #{inv.id} — {inv.student.firstName} {inv.student.lastName} — ₹{inv.amount} — {inv.status}
                </li>
              ))}
            </ul>

            <h4>Certificate Requests</h4>
            <ul className="muted">
              {certificates.map((c) => (
                <li key={c.id} style={{ marginBottom: 8 }}>
                  {c.student.firstName} {c.student.lastName} — {c.type} — {c.status}
                  <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                    <button type="button" className="btn" style={{ padding: "6px 10px" }} onClick={() => updateCertificate(c.id, "approved")}>Approve</button>
                    <button type="button" className="btn" style={{ padding: "6px 10px" }} onClick={() => updateCertificate(c.id, "rejected")}>Reject</button>
                    <button type="button" className="btn" style={{ padding: "6px 10px" }} onClick={() => updateCertificate(c.id, "ready")}>Mark ready</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}

