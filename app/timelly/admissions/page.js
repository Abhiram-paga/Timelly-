"use client";

import { useState } from "react";

export default function AdmissionsPage() {
  const [form, setForm] = useState({
    tenantCode: "",
    applicantName: "",
    studentName: "",
    phone: "",
    classPreference: "",
    notes: ""
  });
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [checkForm, setCheckForm] = useState({ applicationId: "", phone: "" });
  const [checkResult, setCheckResult] = useState("");

  function update(e) {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    setStatus("");
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append("document", file);

    const res = await fetch("/api/timelly/admissions", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.success) {
      setMessage(data.message || "Submission failed");
    } else {
      setMessage("Application submitted");
      setStatus(`Application ID: ${data.applicationId}, status: ${data.status}`);
      setForm({ tenantCode: "", applicantName: "", studentName: "", phone: "", classPreference: "", notes: "" });
      setFile(null);
    }
  }

  return (
    <main className="page">
      <div className="card" style={{ maxWidth: 600 }}>
        <h3>Admissions Application</h3>
        <form onSubmit={submit}>
          <div className="field">
            <label>School code</label>
            <input name="tenantCode" value={form.tenantCode} onChange={update} />
          </div>
          <div className="field">
            <label>Applicant name</label>
            <input name="applicantName" value={form.applicantName} onChange={update} />
          </div>
          <div className="field">
            <label>Student name</label>
            <input name="studentName" value={form.studentName} onChange={update} />
          </div>
          <div className="field">
            <label>Mobile (India)</label>
            <input name="phone" value={form.phone} onChange={update} />
          </div>
          <div className="field">
            <label>Class preference</label>
            <input name="classPreference" value={form.classPreference} onChange={update} />
          </div>
          <div className="field">
            <label>Notes</label>
            <textarea name="notes" value={form.notes} onChange={update} />
          </div>
          <div className="field">
            <label>Documents (PDF/Image)</label>
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <button className="btn" type="submit">Submit</button>
        </form>
        {message && <p className="muted" style={{ color: "#7ce38b", marginTop: 10 }}>{message}</p>}
        {status && <p className="muted">{status}</p>}

        <h4 style={{ marginTop: 20 }}>Track Application</h4>
        <div className="field">
          <label>Application ID</label>
          <input name="applicationId" value={checkForm.applicationId} onChange={(e) => setCheckForm((p) => ({ ...p, applicationId: e.target.value }))} />
        </div>
        <div className="field">
          <label>Mobile used</label>
          <input name="phone" value={checkForm.phone} onChange={(e) => setCheckForm((p) => ({ ...p, phone: e.target.value }))} />
        </div>
        <button
          className="btn"
          type="button"
          onClick={async () => {
            setCheckResult("");
            const res = await fetch(`/api/timelly/admissions/status?applicationId=${checkForm.applicationId}&phone=${encodeURIComponent(checkForm.phone)}`);
            const data = await res.json();
            if (data.success) setCheckResult(`Status: ${data.status}`);
            else setCheckResult(data.message || "Lookup failed");
          }}
        >
          Check status
        </button>
        {checkResult && <p className="muted" style={{ marginTop: 8 }}>{checkResult}</p>}
      </div>
    </main>
  );
}



