import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";

const API = "http://127.0.0.1:8000";
const TABS = ["Dashboard", "Find Jobs", "Resume"];

export default function App() {
  const [tab, setTab] = useState("Dashboard");
  const [jobs, setJobs] = useState([]);
  const [allJobs, setAllJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [role, setRole] = useState("Software Engineer");
  const [location, setLocation] = useState("United States");
  const [filter, setFilter] = useState("all");
  const [resumeText, setResumeText] = useState("");
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeSaved, setResumeSaved] = useState(false);

  useEffect(() => { loadJobs(); }, []);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/jobs`);
      const data = await res.json();
      setAllJobs(data.jobs);
      setJobs(data.jobs.filter(j => j.match_score >= 60));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const searchJobs = async () => {
    setSearching(true);
    try {
      await fetch(`${API}/search?role=${encodeURIComponent(role)}&location=${encodeURIComponent(location)}`, { method: "POST" });
      await loadJobs();
    } catch (e) { alert("Search failed. Make sure backend is running."); }
    setSearching(false);
  };

  const applyJob = async (id) => {
    await fetch(`${API}/jobs/${id}/apply`, { method: "POST" });
    setJobs(jobs.map(j => j.id === id ? { ...j, status: "applied" } : j));
    setAllJobs(allJobs.map(j => j.id === id ? { ...j, status: "applied" } : j));
  };

  const skipJob = async (id) => {
    await fetch(`${API}/jobs/${id}/skip`, { method: "POST" });
    setJobs(jobs.filter(j => j.id !== id));
  };

  const filteredJobs = filter === "applied"
    ? allJobs.filter(j => j.status === "applied")
    : filter === "new"
    ? jobs.filter(j => j.status === "new" || j.status === "reviewed")
    : jobs;

  const stats = {
    total: allJobs.length,
    good: allJobs.filter(j => j.match_score >= 60).length,
    applied: allJobs.filter(j => j.status === "applied").length,
    skipped: allJobs.filter(j => j.status === "skipped").length,
  };

  const scoreColor = (s) => s >= 75 ? "#10b981" : s >= 60 ? "#f59e0b" : "#ef4444";
  const scoreBg = (s) => s >= 75 ? "#064e3b" : s >= 60 ? "#451a03" : "#450a0a";

  const renderMatchAnalysis = (bullets) => {
    if (!bullets) return null;
    const lines = bullets.split('\n');
    let section = '';
    return lines.map((line, i) => {
      if (!line.trim()) return null;
      if (line.startsWith('MATCHES:')) { section = 'match'; return <div key={i} style={s.analysisHeader}>✅ Strengths</div>; }
      if (line.startsWith('GAPS:')) { section = 'gap'; return <div key={i} style={{ ...s.analysisHeader, marginTop: 12 }}>❌ Gaps</div>; }
      if (line.startsWith('SUMMARY:')) { section = 'summary'; return <div key={i} style={{ ...s.analysisHeader, marginTop: 12 }}>📋 Summary</div>; }
      if (line.startsWith('SCORE:') || line.startsWith('VERDICT:')) return null;
      if (line.startsWith('- ')) {
        return (
          <div key={i} style={{ ...s.analysisLine, color: section === 'match' ? '#10b981' : section === 'gap' ? '#ef4444' : '#e5e7eb' }}>
            {section === 'match' ? '✅' : section === 'gap' ? '❌' : '•'} {line.slice(2)}
          </div>
        );
      }
      return <div key={i} style={{ ...s.analysisLine, color: '#e5e7eb' }}>{line}</div>;
    });
  };

  return (
    <div style={s.app}>
      {/* SIDEBAR */}
      <div style={s.sidebar}>
        <div style={s.brand}>
          <div style={s.brandIcon}>🤖</div>
          <div>
            <div style={s.brandName}>JobAgent AI</div>
            <div style={s.brandSub}>Powered by Claude</div>
          </div>
        </div>

        <nav style={s.nav}>
          {TABS.map(t => (
            <button key={t} style={{ ...s.navBtn, ...(tab === t ? s.navBtnActive : {}) }} onClick={() => setTab(t)}>
              <span>{t === "Dashboard" ? "📊" : t === "Find Jobs" ? "🔍" : "📄"}</span>
              {t}
            </button>
          ))}
        </nav>

        <div style={s.statsBox}>
          <div style={s.statsTitle}>Overview</div>
          <div style={s.statRow}><span>Total Jobs</span><span style={s.statNum}>{stats.total}</span></div>
          <div style={s.statRow}><span>Good Matches</span><span style={{ ...s.statNum, color: "#10b981" }}>{stats.good}</span></div>
          <div style={s.statRow}><span>Applied</span><span style={{ ...s.statNum, color: "#3b82f6" }}>{stats.applied}</span></div>
          <div style={s.statRow}><span>Skipped</span><span style={{ ...s.statNum, color: "#6b7280" }}>{stats.skipped}</span></div>
        </div>
      </div>

      {/* MAIN */}
      <div style={s.main}>

        {/* DASHBOARD TAB */}
        {tab === "Dashboard" && (
          <div>
            <div style={s.pageHeader}>
              <div>
                <h1 style={s.pageTitle}>Your Job Matches</h1>
                <p style={s.pageSubtitle}>AI-scored jobs ranked by fit with your profile</p>
              </div>
              <div style={s.filterRow}>
                {["all", "new", "applied"].map(f => (
                  <button key={f} style={{ ...s.filterBtn, ...(filter === f ? s.filterBtnActive : {}) }} onClick={() => setFilter(f)}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={s.empty}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
                <div>Loading jobs...</div>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div style={s.empty}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
                <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>No jobs yet</div>
                <div style={{ color: "#6b7280" }}>Go to "Find Jobs" tab to search</div>
              </div>
            ) : (
              filteredJobs.map(job => (
                <div key={job.id} style={s.card}>
                  <div style={s.cardHeader}>
                    <div style={s.cardInfo}>
                      <div style={s.jobTitle}>{job.title}</div>
                      <div style={s.company}>🏢 {job.company}</div>
                      <div style={s.meta}>
                        {job.location && <span style={s.metaItem}>📍 {job.location}</span>}
                        {job.salary && job.salary !== "None - None" && job.salary !== "N/A - N/A" && (
                          <span style={s.metaItem}>💰 {job.salary}</span>
                        )}
                        <span style={{ ...s.badge, background: job.status === "applied" ? "#1e3a5f" : "#1f2937", color: job.status === "applied" ? "#60a5fa" : "#9ca3af" }}>
                          {job.status === "applied" ? "✅ Applied" : "🆕 New"}
                        </span>
                      </div>
                    </div>
                    <div style={{ ...s.scoreBox, background: scoreBg(job.match_score), borderColor: scoreColor(job.match_score) }}>
                      <div style={{ ...s.scoreNum, color: scoreColor(job.match_score) }}>{Math.round(job.match_score)}%</div>
                      <div style={s.scoreLabel}>match</div>
                    </div>
                  </div>

                  <div style={s.cardActions}>
                    <button style={s.btnGhost} onClick={() => setExpanded(expanded === job.id ? null : job.id)}>
                      {expanded === job.id ? "▲ Hide Details" : "▼ View Details"}
                    </button>
                    {job.status !== "applied" && (
                      <>
                        {job.url && <a href={job.url} target="_blank" rel="noreferrer" style={s.btnPrimary}>Apply Now →</a>}
                        <button style={s.btnSuccess} onClick={() => applyJob(job.id)}>✓ Mark Applied</button>
                        <button style={s.btnDanger} onClick={() => skipJob(job.id)}>✕ Skip</button>
                      </>
                    )}
                  </div>

                  {expanded === job.id && (
                    <div style={s.expandedContent}>
                      {job.resume_bullets && (
                        <div style={s.section}>
                          <div style={s.sectionHeader}>🎯 AI Match Analysis</div>
                          <div style={s.analysisBox}>
                            {renderMatchAnalysis(job.resume_bullets)}
                          </div>
                        </div>
                      )}
                      {job.cover_letter && (
                        <div style={s.section}>
                          <div style={s.sectionHeader}>📝 AI Cover Letter</div>
                          <div style={s.coverLetter}>
                            <ReactMarkdown>{job.cover_letter}</ReactMarkdown>
                          </div>
                          <button style={s.copyBtn} onClick={() => navigator.clipboard.writeText(job.cover_letter)}>
                            📋 Copy to Clipboard
                          </button>
                        </div>
                      )}
                      <div style={s.section}>
                        <div style={s.sectionHeader}>📄 Job Description</div>
                        <div style={s.description}>{job.description?.slice(0, 1000)}...</div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* FIND JOBS TAB */}
        {tab === "Find Jobs" && (
          <div>
            <div style={s.pageHeader}>
              <div>
                <h1 style={s.pageTitle}>Find New Jobs</h1>
                <p style={s.pageSubtitle}>Search and score jobs with AI automatically</p>
              </div>
            </div>
            <div style={s.searchCard}>
              <div style={s.searchGrid}>
                <div style={s.formGroup}>
                  <label style={s.label}>Job Title / Role</label>
                  <input style={s.inputField} value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Software Engineer, AI Engineer" />
                </div>
                <div style={s.formGroup}>
                  <label style={s.label}>Location</label>
                  <input style={s.inputField} value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. United States, Remote" />
                </div>
              </div>
              <button style={{ ...s.btnPrimary, padding: "12px 32px", fontSize: 15 }} onClick={searchJobs} disabled={searching}>
                {searching ? "🔍 Searching & scoring..." : "🚀 Find & Score Jobs"}
              </button>
              {searching && (
                <div style={s.searchNote}>
                  ⏳ This takes 1-2 minutes — Claude is scoring each job against your profile...
                </div>
              )}
            </div>
            <div style={s.tipsCard}>
              <div style={s.sectionHeader}>💡 Search Tips</div>
              <div style={s.tipsList}>
                <div style={s.tip}>Try <strong>"AI Engineer"</strong> for AI-focused roles</div>
                <div style={s.tip}>Use <strong>"Remote"</strong> as location for remote-only jobs</div>
                <div style={s.tip}>Try <strong>"Full Stack Developer"</strong> for broader results</div>
                <div style={s.tip}>Results are filtered to jobs posted in the <strong>last 7 days</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* RESUME TAB */}
        {tab === "Resume" && (
          <div>
            <div style={s.pageHeader}>
              <div>
                <h1 style={s.pageTitle}>Your Resume</h1>
                <p style={s.pageSubtitle}>Paste your resume to improve AI matching accuracy</p>
              </div>
            </div>
            <div style={s.searchCard}>
              <div style={s.sectionHeader}>📄 Paste Your Resume</div>
              <p style={{ color: "#9ca3af", fontSize: 14, marginBottom: 16 }}>
                The more detail you provide, the better Claude can match and tailor cover letters for you.
              </p>
              <textarea
                style={s.textarea}
                value={resumeText}
                onChange={e => setResumeText(e.target.value)}
                placeholder="Paste your full resume here — skills, experience, projects, education..."
                rows={20}
              />
              <div style={{ display: "flex", gap: 12, marginTop: 16, alignItems: "center" }}>
                <button
                  style={{ ...s.btnPrimary, padding: "12px 32px" }}
                  onClick={async () => {
                    setResumeUploading(true);
                    try {
                      await fetch(`${API}/resume`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ resume_text: resumeText })
                      });
                      setResumeSaved(true);
                      setTimeout(() => setResumeSaved(false), 3000);
                    } catch (e) { alert("Failed to save resume"); }
                    setResumeUploading(false);
                  }}
                  disabled={resumeUploading || !resumeText.trim()}
                >
                  {resumeUploading ? "Saving..." : "💾 Save Resume"}
                </button>
                {resumeSaved && <div style={{ color: "#10b981", fontWeight: 500 }}>✅ Resume saved! Re-run job search for better matches.</div>}
              </div>
            </div>
            <div style={s.tipsCard}>
              <div style={s.sectionHeader}>💡 Why this matters</div>
              <div style={s.tipsList}>
                <div style={s.tip}>Claude uses your resume to <strong>score job matches</strong> accurately</div>
                <div style={s.tip}>Your resume is used to <strong>generate tailored cover letters</strong></div>
                <div style={s.tip}>After saving, go to <strong>Find Jobs</strong> and search again for better results</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  app: { display: "flex", minHeight: "100vh", background: "#111827", color: "#f9fafb", fontFamily: "'Inter', sans-serif" },
  sidebar: { width: 260, background: "#1f2937", borderRight: "1px solid #374151", display: "flex", flexDirection: "column", padding: 24, gap: 8, flexShrink: 0 },
  brand: { display: "flex", alignItems: "center", gap: 12, marginBottom: 32 },
  brandIcon: { fontSize: 32 },
  brandName: { fontSize: 18, fontWeight: 700 },
  brandSub: { fontSize: 12, color: "#6b7280" },
  nav: { display: "flex", flexDirection: "column", gap: 4 },
  navBtn: { display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 8, border: "none", background: "transparent", color: "#9ca3af", cursor: "pointer", fontSize: 14, fontWeight: 500, textAlign: "left" },
  navBtnActive: { background: "#374151", color: "#f9fafb" },
  statsBox: { marginTop: "auto", background: "#111827", borderRadius: 12, padding: 16 },
  statsTitle: { fontSize: 11, fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12 },
  statRow: { display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #1f2937", fontSize: 13, color: "#9ca3af" },
  statNum: { fontWeight: 700, color: "#f9fafb" },
  main: { flex: 1, padding: "32px 40px", overflowY: "auto" },
  pageHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 16 },
  pageTitle: { margin: 0, fontSize: 24, fontWeight: 700 },
  pageSubtitle: { margin: "4px 0 0", fontSize: 14, color: "#6b7280" },
  filterRow: { display: "flex", gap: 8 },
  filterBtn: { padding: "6px 16px", borderRadius: 20, border: "1px solid #374151", background: "transparent", color: "#9ca3af", cursor: "pointer", fontSize: 13 },
  filterBtnActive: { background: "#3b82f6", borderColor: "#3b82f6", color: "#fff" },
  empty: { textAlign: "center", padding: "80px 20px", color: "#6b7280", fontSize: 16 },
  card: { background: "#1f2937", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #374151" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 },
  cardInfo: { flex: 1 },
  jobTitle: { fontSize: 17, fontWeight: 600, marginBottom: 4 },
  company: { fontSize: 14, color: "#60a5fa", marginBottom: 8 },
  meta: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" },
  metaItem: { fontSize: 13, color: "#9ca3af" },
  badge: { padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 500 },
  scoreBox: { border: "2px solid", borderRadius: 12, padding: "10px 16px", textAlign: "center", flexShrink: 0 },
  scoreNum: { fontSize: 26, fontWeight: 800, lineHeight: 1 },
  scoreLabel: { fontSize: 11, color: "#6b7280", marginTop: 2 },
  cardActions: { display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" },
  btnPrimary: { padding: "8px 18px", borderRadius: 8, background: "#3b82f6", color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, textDecoration: "none", display: "inline-block" },
  btnSuccess: { padding: "8px 18px", borderRadius: 8, background: "#059669", color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 },
  btnDanger: { padding: "8px 18px", borderRadius: 8, background: "transparent", color: "#ef4444", border: "1px solid #ef4444", cursor: "pointer", fontSize: 13 },
  btnGhost: { padding: "8px 18px", borderRadius: 8, background: "#374151", color: "#9ca3af", border: "none", cursor: "pointer", fontSize: 13 },
  expandedContent: { marginTop: 20, borderTop: "1px solid #374151", paddingTop: 20 },
  section: { marginBottom: 20 },
  sectionHeader: { fontSize: 12, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12 },
  analysisBox: { background: "#111827", borderRadius: 8, padding: 16 },
  analysisHeader: { fontSize: 12, fontWeight: 700, color: "#f9fafb", marginBottom: 6, marginTop: 4 },
  analysisLine: { fontSize: 13, lineHeight: 1.6, padding: "2px 0", paddingLeft: 8 },
  coverLetter: { background: "#111827", borderRadius: 8, padding: 16, fontSize: 14, color: "#e5e7eb", lineHeight: 1.8 },
  copyBtn: { marginTop: 10, padding: "6px 14px", borderRadius: 6, background: "#374151", color: "#9ca3af", border: "none", cursor: "pointer", fontSize: 12 },
  description: { background: "#111827", borderRadius: 8, padding: 16, fontSize: 13, color: "#9ca3af", lineHeight: 1.7 },
  searchCard: { background: "#1f2937", borderRadius: 12, padding: 24, marginBottom: 20, border: "1px solid #374151" },
  searchGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 },
  formGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 13, fontWeight: 500, color: "#9ca3af" },
  inputField: { padding: "10px 14px", borderRadius: 8, border: "1px solid #374151", background: "#111827", color: "#f9fafb", fontSize: 14, outline: "none" },
  searchNote: { marginTop: 12, padding: "10px 14px", borderRadius: 8, background: "#111827", color: "#9ca3af", fontSize: 13 },
  tipsCard: { background: "#1f2937", borderRadius: 12, padding: 24, border: "1px solid #374151" },
  tipsList: { display: "flex", flexDirection: "column", gap: 10 },
  tip: { fontSize: 14, color: "#9ca3af", paddingLeft: 8, borderLeft: "2px solid #3b82f6" },
  textarea: { width: "100%", background: "#111827", border: "1px solid #374151", borderRadius: 8, padding: 14, color: "#f9fafb", fontSize: 13, lineHeight: 1.7, resize: "vertical", outline: "none", boxSizing: "border-box" },
};