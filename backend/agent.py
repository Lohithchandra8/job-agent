import os
import sqlite3
import anthropic
from dotenv import load_dotenv

load_dotenv()

DB_PATH = os.path.join(os.path.dirname(__file__), "jobs.db")
client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

RESUME = """
Lohith Chandra Bijjala
Full-Stack Software Engineer | AI & ML Engineer

Experience:
- Software Engineer at Chimon Solutions (Aug 2023 - Dec 2024)
- Built RESTful APIs with ASP.NET Web API, reduced API response time by 250ms
- Implemented RabbitMQ message queue, reducing latency by 20%
- Integrated Docker into CI/CD pipeline

Skills: Python, C#, React, FastAPI, LangChain, OpenAI, ChromaDB, RAG pipelines,
Azure, AWS, Docker, Kubernetes, SQL Server, MongoDB

Projects:
- AI Research Assistant: RAG app using LangChain, OpenAI, ChromaDB - LIVE at vercel
- CT Image Denoising: Deep learning model, 15% PSNR improvement
- Social Media Ads Analysis: XGBoost, Logistic Regression

Education: MS Information Technology - University of Cincinnati (2025-2026)
"""

def score_job(job_title, job_description, company):
    prompt = f"""You are a job matching expert. Score how well this candidate matches this job.

CANDIDATE RESUME:
{RESUME}

JOB TITLE: {job_title}
COMPANY: {company}
JOB DESCRIPTION: {job_description[:2000]}

Respond in this exact format:
SCORE: [0-100]
REASON: [one sentence why]
VERDICT: [STRONG FIT / GOOD FIT / WEAK FIT]
"""
    message = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=200,
        messages=[{"role": "user", "content": prompt}]
    )
    return message.content[0].text

def generate_cover_letter(job_title, company, job_description):
    prompt = f"""Write a short, powerful cover letter for this job application.

CANDIDATE: Lohith Chandra Bijjala
RESUME HIGHLIGHTS:
{RESUME}

JOB TITLE: {job_title}
COMPANY: {company}
JOB DESCRIPTION: {job_description[:1500]}

Write a 3-paragraph cover letter. Be specific, confident, and mention the AI Research Assistant project.
Keep it under 250 words.
"""
    message = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=500,
        messages=[{"role": "user", "content": prompt}]
    )
    return message.content[0].text

def process_all_jobs():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT id, title, company, description FROM jobs WHERE match_score = 0")
    jobs = c.fetchall()
    print(f"Processing {len(jobs)} jobs...")

    for job_id, title, company, description in jobs:
        print(f"\nScoring: {title} at {company}")
        try:
            result = score_job(title, description, company)
            print(result)

            # Parse score
            score = 0
            for line in result.split('\n'):
                if line.startswith('SCORE:'):
                    score = float(line.replace('SCORE:', '').strip())
                    break

            # Generate cover letter for good matches
            cover_letter = ""
            if score >= 60:
                print("Good match! Generating cover letter...")
                cover_letter = generate_cover_letter(title, company, description)

            c.execute('''
                UPDATE jobs 
                SET match_score = ?, cover_letter = ?, status = ?
                WHERE id = ?
            ''', (score, cover_letter, 'reviewed', job_id))
            conn.commit()

        except Exception as e:
            print(f"Error processing job: {e}")

    conn.close()
    print("\nAll jobs processed!")

if __name__ == "__main__":
    process_all_jobs()