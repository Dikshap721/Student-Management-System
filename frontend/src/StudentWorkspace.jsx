import { useCallback, useEffect, useState } from "react";
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const PROFILE_API = `${BASE_URL}/profiles`;
const emptyProfile = { phone: "", dateOfBirth: "", address: "", city: "", state: "", postalCode: "", previousSchool: "", qualification: "", passingYear: "" };

function StudentWorkspace({ user, onStudentAccountCreated }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [documents, setDocuments] = useState([]);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);
  const [reviewNotes, setReviewNotes] = useState({});
  const [newAccount, setNewAccount] = useState({ name: "", email: "", password: "" });

  const loadReviewQueue = useCallback(async () => {
    try {
      const { data } = await axios.get(`${PROFILE_API}/review-queue`, { withCredentials: true });
      setError("");
      setQueue(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.response?.data?.message || "Could not load submitted documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const isStudent = user.role === "student";
    const request = isStudent
      ? axios.get(`${PROFILE_API}/me`, { withCredentials: true })
      : axios.get(`${PROFILE_API}/review-queue`, { withCredentials: true });

    request
      .then(({ data }) => {
        if (!active) return;
        setError("");
        if (isStudent) {
          const p = data.profile || {};
          const values = {};
          Object.keys(emptyProfile).forEach((key) => {
            values[key] = p[key] || "";
          });
          setProfile(values);
          setDocuments(p.documents || []);
        } else {
          setQueue(Array.isArray(data) ? data : []);
        }
      })
      .catch((e) => {
        if (!active) return;
        setError(
          e.response?.data?.message ||
          (isStudent ? "Could not load your profile." : "Could not load submitted documents.")
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user.role]);

  const saveProfile = async (e) => {
    e.preventDefault(); setSaving(true); setMessage(""); setError("");
    try { const { data } = await axios.patch(`${PROFILE_API}/me`, profile, { withCredentials: true }); setProfile({ ...emptyProfile, ...data.profile }); setMessage("Your profile details have been saved."); }
    catch (e2) { setError(e2.response?.data?.message || "Could not save profile."); }
    finally { setSaving(false); }
  };

  const uploadDocument = async (e) => {
    e.preventDefault(); if (!file) { setError("Please choose a document first."); return; }
    if (file.size > 3 * 1024 * 1024) { setError("Document must be smaller than 3 MB."); return; }
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) { setError("Only PDF, JPG, PNG or WEBP files are allowed."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      const { data } = await axios.post(`${PROFILE_API}/me/documents`, { fileName: file.name, mimeType: file.type, data: dataUrl }, { withCredentials: true });
      setDocuments(data.profile.documents || []); setFile(null); e.target.reset(); setMessage("Document uploaded. It is now Pending verification.");
    } catch (e2) { setError(e2.response?.data?.message || "Document upload failed."); }
    finally { setSaving(false); }
  };

  const downloadDocument = async (userId, doc) => {
    try {
      const response = await axios.get(`${PROFILE_API}/${userId}/documents/${doc._id}/file`, { withCredentials: true, responseType: "blob" });
      const url = URL.createObjectURL(response.data); const a = document.createElement("a"); a.href = url; a.download = doc.fileName; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { setError(e.response?.data?.message || "Could not download document."); }
  };

  const createStudentAccount = async (e) => {
    e.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      await axios.post(`${BASE_URL}/users/students`, newAccount, { withCredentials: true });
      setNewAccount({ name: "", email: "", password: "" });
      setMessage("Student login account created. You can now link it while adding/editing the student's official record.");
      if (onStudentAccountCreated) await onStudentAccountCreated();
    } catch (e2) { setError(e2.response?.data?.message || "Could not create student account."); }
    finally { setSaving(false); }
  };

  const review = async (userId, docId, status) => {
    try {
      await axios.patch(`${PROFILE_API}/${userId}/documents/${docId}/review`, { status, reviewNote: reviewNotes[docId] || "" }, { withCredentials: true });
      setMessage(`Document marked ${status.toLowerCase()}.`); await loadReviewQueue();
    } catch (e) { setError(e.response?.data?.message || "Could not update document status."); }
  };

  if (loading) return <section className="workspace-card"><p>Loading {user.role === "student" ? "your profile" : "submitted documents"}...</p></section>;

  return (
    <section className="workspace-card" id={user.role === "student" ? "profile-completion" : "document-verification"}>
      <div className="workspace-heading">
        <div><p className="student-card-eyebrow">{user.role === "student" ? "STUDENT SELF SERVICE" : "STUDENT DOCUMENTS"}</p><h2>{user.role === "student" ? "Complete Your Profile" : "Document Verification"}</h2><p>{user.role === "student" ? "Add your personal and previous education details. Official academic records remain managed by your teacher or admin." : "Review student-uploaded documents. Only approve documents after checking them."}</p></div>
        <span className="workspace-lock">{user.role === "student" ? "Your account" : "Staff access"}</span>
      </div>
      {(error || message) && <p className={error ? "error-message" : "success-message"}>{error || message}</p>}

      {user.role === "student" ? <>
        <form className="workspace-form" onSubmit={saveProfile}>
          <h3>Personal Information</h3>
          <div className="workspace-fields">
            <label>Full Name<input value={user.name || ""} readOnly /></label>
            <label>Email<input value={user.email || ""} readOnly /></label>
            <label>Phone Number<input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} maxLength={20} /></label>
            <label>Date of Birth<input type="date" value={profile.dateOfBirth} onChange={e => setProfile({ ...profile, dateOfBirth: e.target.value })} /></label>
            <label className="wide-field">Address<textarea value={profile.address} onChange={e => setProfile({ ...profile, address: e.target.value })} maxLength={500} rows={2} /></label>
            <label>City<input value={profile.city} onChange={e => setProfile({ ...profile, city: e.target.value })} /></label>
            <label>State<input value={profile.state} onChange={e => setProfile({ ...profile, state: e.target.value })} /></label>
            <label>Postal Code<input value={profile.postalCode} onChange={e => setProfile({ ...profile, postalCode: e.target.value })} maxLength={12} /></label>
          </div>
          <h3>Previous Education</h3>
          <div className="workspace-fields">
            <label>Previous School / College<input value={profile.previousSchool} onChange={e => setProfile({ ...profile, previousSchool: e.target.value })} maxLength={180} /></label>
            <label>Last Qualification<input value={profile.qualification} onChange={e => setProfile({ ...profile, qualification: e.target.value })} maxLength={120} placeholder="e.g. 12th / Diploma" /></label>
            <label>Passing Year<input value={profile.passingYear} onChange={e => setProfile({ ...profile, passingYear: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" maxLength={4} /></label>
          </div>
          <button className="student-add-btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Save Profile Details"}</button>
        </form>

        <div className="workspace-documents">
          <h3>Upload Documents</h3><p>Accepted formats: PDF, JPG, PNG, WEBP. Maximum size: 3 MB per file.</p>
          <form className="document-upload-form" onSubmit={uploadDocument}>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] || null)} />
            <button className="student-add-btn" type="submit" disabled={saving}>{saving ? "Uploading..." : "Upload for Verification"}</button>
          </form>
          <h3>My Submitted Documents</h3>
          {documents.length === 0 ? <p>No documents uploaded yet.</p> : <div className="document-list">{documents.map(doc => <div className="document-row" key={doc._id}><div><strong>{doc.fileName}</strong><small>Uploaded {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : "recently"}</small>{doc.reviewNote && <small>Review note: {doc.reviewNote}</small>}</div><div className="student-document-actions"><span className={`document-status ${doc.status.toLowerCase()}`}>{doc.status}</span><button type="button" className="clear-filter-btn" onClick={() => downloadDocument(user.id || user._id, doc)}>Download</button></div></div>)}</div>}
        </div>
      </> : <>
        <div className="workspace-account-create">
          <h3>Create Student Login Account</h3>
          <p>Create the student's login first. Then link this account to their official student record using Add Student or Edit.</p>
          <form className="workspace-fields" onSubmit={createStudentAccount}>
            <label>Student Name<input value={newAccount.name} onChange={e => setNewAccount({ ...newAccount, name: e.target.value })} required maxLength={80} /></label>
            <label>Student Email<input type="email" value={newAccount.email} onChange={e => setNewAccount({ ...newAccount, email: e.target.value })} required /></label>
            <label>Temporary / Initial Password<input type="password" value={newAccount.password} onChange={e => setNewAccount({ ...newAccount, password: e.target.value })} required minLength={8} maxLength={128} /></label>
            <div><button className="student-add-btn" type="submit" disabled={saving}>{saving ? "Creating..." : "Create Student Account"}</button></div>
          </form>
        </div>
        <div className="review-queue">
          <h3>Student Profiles & Document Verification</h3>
          {queue.length === 0 ? <p>No student profiles have been completed yet.</p> : queue.map(item => (
            <article className="review-document" key={item.user?._id || "profile-unknown"}>
              <div className="review-document-top">
                <div>
                  <strong>{item.user?.name || "Student"}</strong>
                  <small>{item.user?.email || ""}</small>
                  <p className="staff-profile-summary">
                    Phone: {item.profile?.phone || "—"} · DOB: {item.profile?.dateOfBirth || "—"}<br />
                    Address: {[item.profile?.address, item.profile?.city, item.profile?.state, item.profile?.postalCode].filter(Boolean).join(", ") || "—"}<br />
                    Previous education: {[item.profile?.previousSchool, item.profile?.qualification, item.profile?.passingYear].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
                <span className="document-status">Profile</span>
              </div>
              {item.documents.length === 0 ? <p>No documents uploaded.</p> : item.documents.map(doc => (
                <div className="staff-document-item" key={doc._id}>
                  <div className="review-document-top"><b>{doc.fileName}</b><span className={`document-status ${doc.status.toLowerCase()}`}>{doc.status}</span></div>
                  <div className="review-actions">
                    <button type="button" className="clear-filter-btn" onClick={() => downloadDocument(item.user._id, doc)}>Download & Review</button>
                    <input placeholder="Optional reason / note" value={reviewNotes[doc._id] || ""} onChange={e => setReviewNotes({ ...reviewNotes, [doc._id]: e.target.value })} />
                    <button type="button" className="edit-btn" onClick={() => review(item.user._id, doc._id, "Approved")}>Approve</button>
                    <button type="button" className="delete-btn" onClick={() => review(item.user._id, doc._id, "Rejected")}>Reject</button>
                  </div>
                </div>
              ))}
            </article>
          ))}
        </div></>}
    </section>
  );
}

export default StudentWorkspace;
