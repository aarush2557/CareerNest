import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function JobDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [reportMessage, setReportMessage] = useState("");

  useEffect(() => {
    let active = true;
    client
      .get(`/jobs/${id}`)
      .then(({ data }) => {
        if (active) setJob(data.job);
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'This job could not be found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);



  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    setError("");
    if (!file) { setResumeFile(null); return; }
    const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Choose a PDF, DOC or DOCX resume no larger than 5 MB.");
      event.target.value = "";
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  }

  async function apply(event) {
    event.preventDefault();
    if (!user) { navigate("/login", { state: { from: `/jobs/${id}` } }); return; }
    if (user.role !== "applicant") { setError("Only candidate accounts can submit applications."); return; }
    setSubmitting(true); setError(""); setSuccess("");
    try {
      const payload = new FormData();
      payload.append("jobId", id);
      payload.append("coverLetter", coverLetter.trim());
      if (resumeFile) payload.append("resume", resumeFile);
      await client.post("/applications", payload);
      setSuccess("Application submitted! Track its progress from your dashboard.");
      setCoverLetter(""); setResumeFile(null);
      const input = document.getElementById("resume-upload");
      if (input) input.value = "";
    } catch (e) {
      setError(e.response?.data?.message || "Your application could not be submitted. Please try again.");
    } finally { setSubmitting(false); }
  }

  if (loading) return <section className="job-detail-page"><p className="muted">Loading role…</p></section>;
  if (!job) {
    return (
      <section className="job-detail-page">
        <p className="eyebrow">Role unavailable</p>
        <h1>We couldn't find this job.</h1>
        <p>{error}</p>
        <Link className="button" to="/jobs">Back to jobs</Link>
      </section>
    );
  }

  const company = job.companyName || job.company || 'Company';

  return (
    <section className="job-detail-page">
      <Link className="back-link" to="/jobs">← All open roles</Link>
      <div className="job-detail-layout">
        <article className="job-detail-main">
          <div className="job-detail-title">
            <div className="company-mark large">{company.slice(0, 1).toUpperCase()}</div>
            <div>
              <p className="eyebrow">{job.employmentType}</p>
              <h1>{job.title}</h1>
              <p className="job-company">{company} · {job.location} · {job.workMode || "On-site"}</p>
              <p className="muted">
                {job.createdAt ? `Posted ${new Date(job.createdAt).toLocaleDateString()}` : 'Open position'}
                {job.recruiter?.name ? ` · Posted by ${job.recruiter.name}` : ''}
              </p>
            </div>
          </div>
          <section className="detail-section">
            <h2>About the role</h2>
            <p className="job-description">{job.description}</p>
          </section>
          {job.eligibility && <section className="detail-section"><h2>Eligibility</h2><p className="job-description">{job.eligibility}</p></section>}
          {job.deadline && <section className="detail-section"><h2>Apply by</h2><p>{new Date(job.deadline).toLocaleDateString()}</p></section>}
          {job.skills?.length > 0 && (
            <section className="detail-section">
              <h2>Skills we're looking for</h2>
              <div className="skill-tags">
                {job.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            </section>
          )}
          <section className="detail-section">
            <h2>About {company}</h2>
            {job.companyAbout ? (
              <p className="job-description">{job.companyAbout}</p>
            ) : (
              <p className="muted">Company information will be shared by the recruiter soon.</p>
            )}
            {job.companyWebsite && (
              <p className="company-website">
                <a href={job.companyWebsite} target="_blank" rel="noreferrer">
                  Visit company website ↗
                </a>
              </p>
            )}
          </section>
          {job.salary && (job.salary.min || job.salary.max) && (
            <section className="detail-section">
              <h2>Compensation</h2>
              <p>
                {job.salary.min ? `₹${Number(job.salary.min).toLocaleString('en-IN')}` : 'Salary'}
                {job.salary.max ? ` – ₹${Number(job.salary.max).toLocaleString('en-IN')}` : '+'} per year
              </p>
            </section>
          )}
        </article>

        <aside className="apply-card">
          <p className="eyebrow">Interested?</p>
          <h2>Make your move.</h2>
          <p className="apply-intro">Apply directly and keep track of your application from your workspace.</p>

          {user?.role === 'recruiter' ? (
            <p className="muted">Recruiter accounts cannot apply for jobs. Sign in with an applicant account to apply.</p>
          ) : user?.role === 'admin' ? (
            <p className="muted">Admin accounts cannot submit applications.</p>
          ) : (
            <>
              {success ? (
                <p className="success" role="status">{success}</p>
              ) : !showForm ? (
                <button
                  type="button"
                  className="button apply-button"
                  onClick={() => setShowForm(true)}
                >
                  Apply now
                </button>
              ) : (
                <form className="apply-form" onSubmit={apply}>
                  <label htmlFor="cover-letter">
                    Cover letter <span className="field-hint">optional</span>
                  </label>
                  <textarea
                    id="cover-letter"
                    rows="4"
                    maxLength="3000"
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Tell the team why you're a great fit…"
                  />

                  <label htmlFor="resume-upload">
                    Résumé <span className="field-hint">PDF, DOC, or DOCX · 5 MB max</span>
                  </label>
                  <input
                    id="resume-upload"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileChange}
                  />

                  {resumeFile && <p className="file-selected">Selected: {resumeFile.name}</p>}
                  {!user && <p className="field-hint">Sign in as a candidate to submit your application.</p>}
                  {error && <p className="error" role="alert">{error}</p>}

                  <button
                    className="button apply-button"
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting…' : 'Submit application'}
                  </button>
                </form>
              )}
            </>
          )}

          {error && user?.role !== 'applicant' && <p className="error" role="alert">{error}</p>}
          {user?.role === "applicant" && <button type="button" className="text-link" onClick={async () => {
            const reason = window.prompt("Why are you reporting this listing?");
            if (!reason) return;
            try { await client.post(`/reports/jobs/${id}`, { reason }); setReportMessage("Report sent to the admin team."); }
            catch (e) { setReportMessage(e.response?.data?.message || "Could not submit report."); }
          }}>Report this listing</button>}
          {reportMessage && <p className="field-hint" role="status">{reportMessage}</p>}
          <p className="apply-footnote">Your application details are shared with the recruiter for this role.</p>
        </aside>
      </div>
    </section>
  );
}