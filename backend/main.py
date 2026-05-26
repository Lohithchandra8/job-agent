from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
import os
from backend.jobs import fetch_and_save_jobs
from backend.agent import process_all_jobs

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.path.join(os.path.dirname(__file__), "jobs.db")

def get_db():
    return sqlite3.connect(DB_PATH)

class ResumeInput(BaseModel):
    resume_text: str

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/jobs")
def get_jobs():
    conn = get_db()
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM jobs ORDER BY match_score DESC")
    jobs = [dict(row) for row in c.fetchall()]
    conn.close()
    return {"jobs": jobs}

@app.get("/jobs/good")
def get_good_jobs():
    conn = get_db()
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM jobs WHERE match_score >= 60 ORDER BY match_score DESC")
    jobs = [dict(row) for row in c.fetchall()]
    conn.close()
    return {"jobs": jobs}

@app.post("/search")
def search(role: str = "Software Engineer", location: str = "United States"):
    count = fetch_and_save_jobs(role, location)
    process_all_jobs()
    return {"message": f"Found and processed {count} jobs"}

@app.post("/jobs/{job_id}/apply")
def mark_applied(job_id: int):
    conn = get_db()
    conn.execute("UPDATE jobs SET status = 'applied' WHERE id = ?", (job_id,))
    conn.commit()
    conn.close()
    return {"message": "Marked as applied"}

@app.post("/jobs/{job_id}/skip")
def skip_job(job_id: int):
    conn = get_db()
    conn.execute("UPDATE jobs SET status = 'skipped' WHERE id = ?", (job_id,))
    conn.commit()
    conn.close()
    return {"message": "Job skipped"}

@app.post("/resume")
def save_resume(data: ResumeInput):
    conn = get_db()
    conn.execute("DELETE FROM profile")
    conn.execute("INSERT INTO profile (resume_text) VALUES (?)", (data.resume_text,))
    conn.commit()
    conn.close()
    return {"message": "Resume saved!"}

@app.get("/resume")
def get_resume():
    conn = get_db()
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM profile LIMIT 1")
    row = c.fetchone()
    conn.close()
    return {"resume": dict(row) if row else None}