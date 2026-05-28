import os
import sqlite3
import anthropic
from dotenv import load_dotenv

load_dotenv()

DB_PATH = os.path.join(os.path.dirname(__file__), "jobs.db")
client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

DEFAULT_RESUME = """
Lohith Chandra Bijjala
Full-Stack Software Engineer | AI & ML Engineer

Experience:
- Software Engineer at Chimon Solutions (Aug 2023 - Dec 2024)
- Built 7 RESTful APIs with ASP.NET Web API, reduced API response time by 250ms
- Implemented RabbitMQ message queue, reducing latency by 20%
- Integrated Docker into CI/CD pipeline, increasing deployment frequency by 20%
- Designed 15+ complex SQL queries, improving report generation by 20%

Skills: Python, C#, C++, JavaScript, TypeScript, React, FastAPI, LangChain,
OpenAI API, ChromaDB, RAG pipelines, Vector Databases, Prompt Engineering,
Azure (AKS, App Service, Blob), AWS (EC2, S3, Lambda), Docker, Kubernetes,
SQL Server, MySQL, MongoDB, xUnit, Moq, Selenium

Projects:
- AI Research Assistant: Production RAG app using LangChain, OpenAI, ChromaDB
  Live at: ai-research-assistant-snowy-beta.vercel.app
- CT Image Denoising: Deep learning self-attention model, 15% PSNR improvement
- Social Media Ads Analysis: XGBoost, Logistic Regression ML models
- Adani Ports Prediction: ARIMA time series, 95% forecasting accuracy

Education:
- MS Information Technology - University of Cincinnati (2025-2026)
- BTech Information Technology - Amrita Vishwa Vidyapeetham (2020-2024)
"""

def get_resume():
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()
        c.execute("SELECT resume_text FROM profile LIMIT 1")
        row = c.fetchone()
        conn.close()
        if row and row["resume_text"]:
            return row["resume_text"]
    except:
        pass
    return DEFAULT_RESUME

def score_job(job_title, job_description, company):
    resume = get_resume()
    prompt = f"""You are an expert recruiter and career coach. Analyze how well this candidate matches this specific job.

CANDIDATE RESUME:
{resume}

JOB TITLE: {job_title}
COMPANY: {company}
JOB DESCRIPTION: {job_description[:2000]}

Provide a detailed, HONEST assessment. Be specific and varied in your scoring.
Consider: required skills, experience level, location, salary fit, culture fit.

Respond in EXACTLY this format:
SCORE: [0-100 integer - be honest, vary scores meaningfully]
VERDICT: [STRONG FIT / GOOD FIT / WEAK FIT / NOT A FIT]
MATCHES:
- [specific skill or experience that matches]
- [specific skill or experience that matches]
- [specific skill or experience that matches]
GAPS:
- [specific missing skill or requirement]
- [specific missing skill or requirement]
SUMMARY: [2 sentences explaining the score]
"""
    message = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=400,
        messages=[{"role": "user", "content": prompt}]
    )
    return message.content[0].text

def generate_cover_letter(job_title, company, job_description):
    resume = get_resume()
    prompt = f"""Write a compelling, personalized cover letter for this specific job.

CANDIDATE RESUME:
{resume}

JOB TITLE: {job_title}
COMPANY: {company}
JOB DESCRIPTION: {job_description[:1500]}

Requirements:
- 3 paragraphs, under 250 words
- Be specific to THIS company and role
- Mention the AI Research Assistant RAG project if relevant
- Use concrete numbers and achievements from the resume
- Sound human and confident, not generic
- End with a clear call to action
"""
    message = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}]
    )
    return message.content[0].text

def parse_score(result):
    score = 50
    for line in result.split('\n'):
        if line.startswith('SCORE:'):
            try:
                score = float(line.replace('SCORE:', '').strip())
            except:
                pass
    return score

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
            score = parse_score(result)

            cover_letter = ""
            if score >= 60:
                print("Good match! Generating cover letter...")
                cover_letter = generate_cover_letter(title, company, description)

            c.execute('''
                UPDATE jobs 
                SET match_score = ?, cover_letter = ?, status = ?, resume_bullets = ?
                WHERE id = ?
            ''', (score, cover_letter, 'reviewed', result, job_id))
            conn.commit()

        except Exception as e:
            print(f"Error: {e}")

    conn.close()
    print("\nAll jobs processed!")

if __name__ == "__main__":
    # Reset scores to reprocess
    conn = sqlite3.connect(DB_PATH)
    conn.execute("UPDATE jobs SET match_score = 0, status = 'new'")
    conn.commit()
    conn.close()
    process_all_jobs()