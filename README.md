AI-Powered Interview Assistant

A React-based AI interview assistant that enables candidates to complete timed technical interviews and lets interviewers track performance via a synced dashboard.

Features

Interviewee (Chat Tab)

Upload resume (PDF/DOCX)

Extract Name, Email, Phone automatically

Timed interview with 6 questions (2 Easy → 2 Medium → 2 Hard)

Auto-submit answers when timer expires

Interviewer (Dashboard Tab)

View list of candidates with scores and summaries

Access chat history, answers, and AI-generated evaluations

Search and sort candidates

Persistence

Saves progress locally (timers, answers, scores)

“Welcome Back” modal for unfinished sessions

Tech Stack

React + Redux + redux-persist

Ant Design (UI)

PDF/DOCX parsing via pdfjs-dist & mammoth

Optional OpenAI integration for dynamic questions and scoring

Installation
# Clone repository
git clone https://github.com/your-username/ai-interview-assistant.git
cd ai-interview-assistant

# Install dependencies
npm install

# Run the app
npm run dev

Environment Variables (Optional)

To use OpenAI for better question generation and scoring:

VITE_OPENAI_API_KEY=sk-xxxx

How It Works

Candidate uploads a resume → missing info is collected.

AI generates questions one by one with timers.

Answers are scored automatically.

Interviewer can view candidates’ scores, chat history, and summaries in real-time.