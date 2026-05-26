import sqlite3
import os

DB_PATH = "backend/jobs.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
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
    
    c.execute('''
        CREATE TABLE IF NOT EXISTS profile (
            id INTEGER PRIMARY KEY,
            resume_text TEXT,
            target_role TEXT,
            target_location TEXT
        )
    ''')
    
    conn.commit()
    conn.close()
    print("Database initialized!")

def get_db():
    return sqlite3.connect(DB_PATH)

if __name__ == "__main__":
    init_db()
