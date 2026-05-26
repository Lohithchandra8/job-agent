import { useState, useEffect } from "react";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [role, setRole] = useState("Software Engineer");
  const [location, setLocation] = useState("United States");

  useEffect(() => { loadJobs(); }, []);

  const loadJobs = async () => {
    setLoading(true);
    const res = await fetch(`${API}/jobs/good`);
    const data = await res.json();
    setJobs(data.jobs);
    setLoading(false);
  };

  const searchJobs = async () => {
    setSearching(true);
    await fetch(`${API}/search?role=${role}&location=${location}`, { method: "POST" });
    await loadJobs();
    setSearching(false);
  };

  const applyJob = async (id) => {
    await fetch(`${API}/jobs/${id}/apply`, { method: "POST" });
    setJobs(jobs.map(j => j.id === id ? { ...j, status: "applied" } : j));
  };

  const skipJob = async (id) => {
    await fetch(`${API}/jobs/${id}/skip`, { method: "POST" });
    setJobs(jobs.filter(j => j.id !== id));
  };

  const scoreColor = (score) => {
    if (score >= 75) return "#22c55e";
    if (score >= 60) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div style={s.app}>
      <div style={s.header}>
        <div>
          <h1 style={s.title}>🤖 Job Agent</h1>
          <p style={s.subtitle}>AI-powered job matching — only showing {jobs.length} good fits</p>
        </div>
        <div style={s.searchBar}>
          <input style={s.input} value={role} onChange={e => setRole(e.target.value)} placeholder="Role" />
          <input style={s.input} value={location} onChange={e => setLocation(e.target.value)} placeholder="Location" />
          <button style={s.searchBtn} onClick={searchJobs} disabled={searching}>
            {searching ? "Searching..." : "Find Jobs"}
          </button>
        </div>
      </div>

      <div style={s.content}>
        {loading ? (
          <div style={s.center}>Loading jobs...</div>
        ) : jobs.length === 0 ? (
          <div style={s.center}>No good matches yet. Click "Find Jobs" to search!</div>
        ) : (
          jobs.map(job => (
            <div key={job.id} style={s.card}>
              <div style={s.cardTop}>
                <div style={s.cardLeft}>
                  <div style={s.jobTitle}>{job.title}</div>
                  <div style={s.company}>{job.company}</div>
                  <div style={s.location}>📍 {job.location} · 💰 {job.salary}</div>
                </div>
                <div style={s.cardRight}>
                  <div style={{ ...s.score, color: scoreColor(job.match_score) }}>
                    {Math.round(job.match_score)}%
                  </div>
                  <div style={s.verdict}>match</div>
                  {job.status === "applied" && <div style={s.appliedBadge}>✅ Applied</div>}
                </div>
              </div>

              <div style={s.actions}>
                <button style={s.expandBtn} onClick={() => setExpanded(expanded === job.id ? null : job.id)}>
                  {expanded === job.id ? "Hide details" : "View cover letter"}
                </button>
                {job.status !== "applied" && (
                  <>
                    <a href={job.url} target="_blank" rel="noreferrer" style={s.applyBtn}>Apply Now</a>
                    <button style={s.applyDoneBtn} onClick={() => applyJob(job.id)}>Mark Applied</button>
                    <button style={s.skipBtn} onClick={() => skipJob(job.id)}>Skip</button>
                  </>
                )}
              </div>

              {expanded === job.id && (
                <div style={s.details}>
                  {job.cover_letter && (
                    <div style={s.section}>
                      <div style={s.sectionTitle}>📝 Cover Letter</div>
                      <div style={s.coverLetter}>{job.cover_letter}</div>
                    </div>
                  )}
                  <div style={s.section}>
                    <div style={s.sectionTitle}>📄 Job Description</div>
                    <div style={s.description}>{job.description?.slice(0, 800)}...</div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const s = {
  app: { minHeight: "100vh", background: "#0f172a", color: "#f1f5f9", fontFamily: "sans-serif" },
  header: { background: "#1e293b", padding: "24px 32px", borderBottom: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 },
  title: { margin: 0, fontSize: 24, fontWeight: 700, color: "#f1f5f9" },
  subtitle: { margin: "4px 0 0", fontSize: 14, color: "#94a3b8" },
  searchBar: { display: "flex", gap: 8, flexWrap: "wrap" },
  input: { padding: "8px 12px", borderRadius: 8, border: "1px solid #334155", background: "#0f172a", color: "#f1f5f9", fontSize: 14, width: 180 },
  searchBtn: { padding: "8px 20px", borderRadius: 8, background: "#3b82f6", color: "#fff", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600 },
  content: { padding: "24px 32px", maxWidth: 900, margin: "0 auto" },
  center: { textAlign: "center", padding: 80, color: "#94a3b8", fontSize: 18 },
  card: { background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #334155" },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" },
  cardLeft: { flex: 1 },
  cardRight: { textAlign: "center", marginLeft: 16 },
  jobTitle: { fontSize: 18, fontWeight: 600, color: "#f1f5f9", marginBottom: 4 },
  company: { fontSize: 15, color: "#3b82f6", marginBottom: 4 },
  location: { fontSize: 13, color: "#94a3b8" },
  score: { fontSize: 32, fontWeight: 700 },
  verdict: { fontSize: 12, color: "#94a3b8" },
  appliedBadge: { marginTop: 6, fontSize: 12, color: "#22c55e" },
  actions: { display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" },
  expandBtn: { padding: "6px 14px", borderRadius: 6, background: "#334155", color: "#f1f5f9", border: "none", cursor: "pointer", fontSize: 13 },
  applyBtn: { padding: "6px 14px", borderRadius: 6, background: "#3b82f6", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 600 },
  applyDoneBtn: { padding: "6px 14px", borderRadius: 6, background: "#22c55e", color: "#fff", border: "none", cursor: "pointer", fontSize: 13 },
  skipBtn: { padding: "6px 14px", borderRadius: 6, background: "#334155", color: "#94a3b8", border: "none", cursor: "pointer", fontSize: 13 },
  details: { marginTop: 16, borderTop: "1px solid #334155", paddingTop: 16 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: 600, color: "#94a3b8", marginBottom: 8, textTransform: "uppercase" },
  coverLetter: { fontSize: 14, color: "#e2e8f0", lineHeight: 1.7, whiteSpace: "pre-wrap" },
  description: { fontSize: 13, color: "#94a3b8", lineHeight: 1.6 },
};