import httpx
import os
import sqlite3
from dotenv import load_dotenv

load_dotenv()

JSEARCH_KEY = os.getenv("JSEARCH_API_KEY")
DB_PATH = os.path.join(os.path.dirname(__file__), "jobs.db")

def get_db():
    return sqlite3.connect(DB_PATH)

def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id TEXT UNIQUE,
            title TEXT,
            company TEXT,
            location TEXT,
            description TEXT,
            url TEXT,
            salary TEXT,
            match_score REAL DEFAULT 0,
            status TEXT DEFAULT 'new',
            cover_letter TEXT,
            resume_bullets TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

def search_jobs(role, location):
    print(f"Searching jobs for: {role} in {location}")
    url = "https://jsearch.p.rapidapi.com/search"
    headers = {
        "X-RapidAPI-Key": JSEARCH_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com"
    }
    params = {
        "query": f"{role} in {location}",
        "page": "1",
        "num_pages": "1",
        "date_posted": "week"
    }
    response = httpx.get(url, headers=headers, params=params, timeout=30.0)
    data = response.json()
    jobs = data.get("data", [])
    print(f"Found {len(jobs)} jobs")
    return jobs

def save_jobs(jobs):
    conn = get_db()
    c = conn.cursor()
    saved = 0
    for job in jobs:
        try:
            city = job.get("job_city") or ""
            state = job.get("job_state") or ""
            location = f"{city}, {state}".strip(", ")
            min_sal = job.get("job_min_salary")
            max_sal = job.get("job_max_salary")
            salary = f"{min_sal} - {max_sal}" if min_sal else "Not specified"
            c.execute('''
                INSERT OR IGNORE INTO jobs 
                (job_id, title, company, location, description, url, salary)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                job.get("job_id"),
                job.get("job_title"),
                job.get("employer_name"),
                location,
                job.get("job_description", ""),
                job.get("job_apply_link", ""),
                salary
            ))
            saved += 1
        except Exception as e:
            print(f"Error saving job: {e}")
    conn.commit()
    conn.close()
    print(f"Saved {saved} new jobs!")

def fetch_and_save_jobs(role, location):
    init_db()
    jobs = search_jobs(role, location)
    save_jobs(jobs)
    return len(jobs)

if __name__ == "__main__":
    fetch_and_save_jobs("Software Engineer", "United States")