import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import { useAuth } from "../context/AuthContext";

const emptyJob = {
  title: "", companyName: "", description: "", location: "", employmentType: "Full-time",
  workMode: "On-site", skills: "", eligibility: "", companyAbout: "", companyWebsite: "",
  minSalary: "", maxSalary: "", deadline: "",
};
const statusOptions = ["reviewing", "shortlisted", "interview", "rejected", "hired"];
const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : "—";

export default function DashboardPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(emptyJob);
  const [editingId, setEditingId] = useState("");
  const [selectedJob, setSelectedJob] = useState("");
  const [selectedApplications, setSelectedApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (user?.role === "recruiter") {
        const [jobRes, appRes] = await Promise.all([client.get("/jobs/mine"), client.get("/applications")]);
        setJobs(jobRes.data.jobs || []);
        setApplications(appRes.data.applications || []);
      } else if (user?.role === "applicant") {
        const [appRes, notificationRes] = await Promise.all([client.get("/applications"), client.get("/applications/notifications")]);
        setApplications(appRes.data.applications || []);
        setNotifications(notificationRes.data.notifications || []);
      } else if (user?.role === "admin") {
        const [overviewRes, usersRes, jobRes, appRes] = await Promise.all([
          client.get("/admin/overview"), client.get("/admin/users"), client.get("/jobs/mine"), client.get("/applications"), client.get("/reports"),
        ]);
        setStats(overviewRes.data.stats); setUsers(usersRes.data.users || []);
        setJobs(jobRes.data.jobs || []); setApplications(appRes.data.applications || []); setReports(reportsRes.data.reports || []);
      }
    } catch (e) {
      setError(e.response?.data?.message || "Could not load dashboard data. Please refresh.");
    } finally { setLoading(false); }
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const change = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  const startEdit = (job) => {
    setEditingId(job._id);
    setForm({
      ...emptyJob, ...job, skills: (job.skills || []).join(", "),
      minSalary: job.salary?.min ?? "", maxSalary: job.salary?.max ?? "",
      deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const saveJob = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const payload = {
      ...form, skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
      salary: { min: form.minSalary === "" ? undefined : Number(form.minSalary), max: form.maxSalary === "" ? undefined : Number(form.maxSalary) },
      deadline: form.deadline || undefined,
    };
    delete payload.minSalary; delete payload.maxSalary;
    try {
      if (editingId) await client.patch(`/jobs/${editingId}`, payload);
      else await client.post("/jobs", payload);
      setSuccess(editingId ? "Job listing updated." : "Job published successfully.");
      setEditingId(""); setForm(emptyJob); await load();
    } catch (e2) { setError(e2.response?.data?.message || "Could not save the job listing."); }
    finally { setBusy(false); }
  };
  const openApplicants = async (jobId) => {
    setSelectedJob(jobId); setError("");
    try {
      const { data } = await client.get(`/jobs/${jobId}/applications`);
      setSelectedApplications(data.applications || []);
    } catch (e) { setError(e.response?.data?.message || "Could not load applicants."); }
  };
  const changeStatus = async (applicationId, status) => {
    try {
      await client.patch(`/applications/${applicationId}/status`, { status });
      if (selectedJob) await openApplicants(selectedJob);
      await load();
      setSuccess("Application status updated and candidate notified.");
    } catch (e) { setError(e.response?.data?.message || "Could not update application."); }
  };
  const deleteJob = async (id) => {
    if (!window.confirm("Delete this job listing and its applications? This cannot be undone.")) return;
    try { await client.delete(`/jobs/${id}`); setSuccess("Job listing deleted."); setSelectedJob(""); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not delete this job."); }
  };
  const toggleUser = async (id, active) => {
    try { await client.patch(`/admin/users/${id}/active`, { active: !active }); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not update user."); }
  };
  const markRead = async (id) => {
    try { await client.patch(`/applications/notifications/${id}/read`); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not mark notification as read."); }
  };

  if (loading) return <section className="dashboard-page"><p>Loading your dashboard…</p></section>;
  if (!user) return <section className="dashboard-page"><h1>Please sign in</h1><Link className="button" to="/login">Sign in</Link></section>;

  return (
    <section className="dashboard-page" style={{ maxWidth: 1180, margin: "0 auto", padding: "2rem 1rem" }}>
      <div className="profile-topline">
        <div><p className="eyebrow">{user.role} workspace</p><h1>Welcome, {user.name}</h1><p className="lead">Manage your opportunities and account activity.</p></div>
        <Link className="button secondary" to="/profile">Edit profile</Link>
      </div>
      {(error || success) && <p className={error ? "error form-notice" : "success form-notice"} role="status">{error || success}</p>}

      {user.role === "recruiter" && <>
        <div className="profile-layout" style={{ alignItems: "start" }}>
          <form className="profile-form" onSubmit={saveJob}>
            <p className="eyebrow">Recruiter tools</p><h2>{editingId ? "Edit listing" : "Publish a job or internship"}</h2>
            <div className="profile-fields">
              <label>Job title<input name="title" value={form.title} onChange={change} required maxLength="160" /></label>
              <label>Company name<input name="companyName" value={form.companyName} onChange={change} required /></label>
              <label>Location<input name="location" value={form.location} onChange={change} required placeholder="e.g. Gurugram / Remote" /></label>
              <label>Employment type<select name="employmentType" value={form.employmentType} onChange={change}>{["Full-time","Part-time","Internship","Contract","Freelance"].map(x=><option key={x}>{x}</option>)}</select></label>
              <label>Work mode<select name="workMode" value={form.workMode} onChange={change}>{["On-site","Hybrid","Remote"].map(x=><option key={x}>{x}</option>)}</select></label>
              <label>Application deadline<input name="deadline" type="date" value={form.deadline} onChange={change} min={new Date().toISOString().slice(0,10)} /></label>
              <label>Minimum salary / stipend (INR)<input name="minSalary" type="number" min="0" value={form.minSalary} onChange={change} /></label>
              <label>Maximum salary / stipend (INR)<input name="maxSalary" type="number" min="0" value={form.maxSalary} onChange={change} /></label>
              <label className="field-full">Required skills (comma separated)<input name="skills" value={form.skills} onChange={change} placeholder="React, Node.js, MongoDB" /></label>
              <label className="field-full">Eligibility<input name="eligibility" value={form.eligibility} onChange={change} placeholder="Education, experience or other criteria" /></label>
              <label className="field-full">Company website<input name="companyWebsite" type="url" value={form.companyWebsite} onChange={change} placeholder="https://example.com" /></label>
              <label className="field-full">About the company<textarea name="companyAbout" rows="3" value={form.companyAbout} onChange={change} /></label>
              <label className="field-full">Job description<textarea name="description" rows="6" value={form.description} onChange={change} required /></label>
            </div>
            <div className="profile-form-footer"><button className="button" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Publish listing"}</button>{editingId && <button type="button" className="button secondary" onClick={()=>{setEditingId("");setForm(emptyJob);}}>Cancel edit</button>}</div>
          </form>
          <aside className="profile-summary"><p className="eyebrow">Your listings</p><h2>{jobs.length} jobs posted</h2><p className="muted">{applications.length} applications received</p><div className="profile-summary-rule" />
            {jobs.length ? jobs.map((job)=><div key={job._id} style={{padding:"1rem 0",borderBottom:"1px solid #e8e6df"}}>
              <strong>{job.title}</strong><p className="muted">{job.companyName} · {job.location}</p>
              <p className="muted">{job.applicationCount ?? applications.filter(a=>a.job?._id===job._id).length} applicants · {job.status}</p>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="button secondary" type="button" onClick={()=>startEdit(job)}>Edit</button><button className="button secondary" type="button" onClick={()=>openApplicants(job._id)}>Applicants</button><button className="button secondary" type="button" onClick={()=>deleteJob(job._id)}>Delete</button></div>
            </div>):<p className="muted">You have not published any listings yet.</p>}
          </aside>
        </div>
        {selectedJob && <div className="profile-form" style={{marginTop:24}}><h2>Applicants</h2>
          {selectedApplications.length ? <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr><th>Candidate</th><th>Skills / profile</th><th>Resume</th><th>Status</th><th>Update status</th></tr></thead><tbody>
            {selectedApplications.map((a)=><tr key={a._id}><td>{a.applicant?.name}<br/><small>{a.applicant?.email}</small></td><td>{a.applicant?.profile?.headline}<br/><small>{(a.applicant?.profile?.skills||[]).join(", ")}</small><p>{a.coverLetter}</p></td><td>{a.resume?.url ? <a href={a.resume.url} target="_blank" rel="noreferrer">View resume</a> : "Not attached"}</td><td>{a.status}</td><td><select value={a.status} onChange={e=>changeStatus(a._id,e.target.value)}>{["submitted",...statusOptions].map(x=><option key={x} value={x}>{x}</option>)}</select></td></tr>)}
          </tbody></table></div>:<p className="muted">No applications received for this listing yet.</p>}
        </div>}
      </>}

      {user.role === "applicant" && <>
        <div className="profile-summary" style={{marginBottom:24}}><p className="eyebrow">Application tracker</p><h2>{applications.length} applications</h2><p className="muted">Track every application and its latest recruiter update here.</p><Link className="button" to="/jobs">Find jobs and internships</Link></div>
        <div className="profile-form"><h2>My applications</h2>
          {applications.length ? applications.map(a=><div key={a._id} style={{padding:"1rem 0",borderBottom:"1px solid #e8e6df"}}>
            <h3>{a.job?.title || "Job listing"}</h3><p className="muted">{a.job?.companyName} · {a.job?.location}</p>
            <p>Status: <strong>{a.status}</strong> · Applied {dateLabel(a.createdAt)}</p>
            {a.resume?.url && <a href={a.resume.url} target="_blank" rel="noreferrer">View submitted resume</a>}
          </div>):<p className="muted">You have not applied to any jobs yet. <Link to="/jobs">Explore opportunities</Link>.</p>}
        </div>
        <div className="profile-form" style={{marginTop:24}}><h2>Notifications</h2>
          {notifications.length ? notifications.map(n=><div key={n._id} style={{padding:".8rem 0",borderBottom:"1px solid #eee"}}><p>{n.message}</p><small>{dateLabel(n.createdAt)} · {n.readAt ? "Read" : "Unread"}</small>{!n.readAt && <button className="button secondary" style={{marginLeft:12}} onClick={()=>markRead(n._id)}>Mark as read</button>}</div>):<p className="muted">No notifications yet.</p>}
        </div>
      </>}

      {user.role === "admin" && <>
        <div className="profile-fields" style={{marginBottom:24}}>
          {Object.entries(stats || {}).map(([key,value])=><div className="profile-summary" key={key}><p className="eyebrow">{key.replace(/[A-Z]/g," $&")}</p><h2>{value}</h2></div>)}
        </div>
        <div className="profile-form"><h2>User management</h2><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Account</th><th>Action</th></tr></thead><tbody>
          {users.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active ? "Active" : "Disabled"}</td><td>{u._id!==user.id && <button className="button secondary" onClick={()=>toggleUser(u._id,u.active)}>{u.active ? "Disable" : "Enable"}</button>}</td></tr>)}
        </tbody></table></div></div>
        <div className="profile-form" style={{marginTop:24}}><h2>Reported listings</h2>
          {reports.length ? reports.map(r=><div key={r._id} style={{padding:".8rem 0",borderBottom:"1px solid #eee"}}><strong>{r.job?.title || "Removed listing"}</strong> · {r.job?.companyName} <p>{r.reason}</p><small>Reported by {r.reporter?.name} · {r.status}</small><div style={{display:"flex",gap:8,marginTop:8}}><button className="button secondary" onClick={async()=>{await client.patch(`/reports/${r._id}`,{status:"reviewed"});await load();}}>Mark reviewed</button><button className="button secondary" onClick={async()=>{await client.patch(`/reports/${r._id}`,{status:"dismissed"});await load();}}>Dismiss</button></div></div>):<p className="muted">No listing reports.</p>}
        </div>
        <div className="profile-form" style={{marginTop:24}}><h2>Job listing moderation</h2>{jobs.map(j=><div key={j._id} style={{padding:".8rem 0",borderBottom:"1px solid #eee"}}><strong>{j.title}</strong> · {j.companyName} · {j.status}<div style={{display:"flex",gap:8,marginTop:8}}><button className="button secondary" onClick={async()=>{await client.patch(`/jobs/${j._id}`,{status:j.status==="open"?"closed":"open"});await load();}}> {j.status==="open"?"Close listing":"Reopen listing"}</button><button className="button secondary" onClick={()=>deleteJob(j._id)}>Delete</button></div></div>)}</div>
      </>}
    </section>
  );
}
