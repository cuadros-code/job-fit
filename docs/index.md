---
layout: home

hero:
  name: JobFit
  text: Find remote jobs that fit you
  tagline: Search four job boards at once, rank every listing against your resume, and track where you applied. Runs on your computer. No account, nothing to deploy.
  image:
    src: /logo.svg
    alt: JobFit
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/cuadros-code/job-fit

features:
  - icon: 📄
    title: Starts from your resume
    details: Upload a PDF, Word or text file. JobFit picks out job titles, skills and locations; you keep the ones you want.
  - icon: 🔎
    title: Four boards, one search
    details: Get on Board, Remotive, Remote OK and Jobicy, searched together and filtered by your job titles.
  - icon: ✨
    title: Optional AI scoring
    details: With Claude or ChatGPT, each job gets a 0–100 fit score and a one-line reason. Without AI, keyword scores still work.
    link: /guide/connect-ai
    linkText: Connect AI
  - icon: 🗂️
    title: Track your applications
    details: Move jobs through New, Saved, Applied, Interview, Offer and Discarded, with notes on each one.
  - icon: 🔒
    title: Private by design
    details: Your resume, jobs and keys stay in a folder on your computer. The server only listens on localhost.
    link: /guide/privacy
    linkText: What leaves your computer
  - icon: ✋
    title: You stay in control
    details: JobFit never applies for you and never uses your job-board accounts. You decide where to apply.
---

<div class="home-body vp-doc">

<div class="app-shot">
  <img class="light-only" src="/app-light.png" alt="JobFit ranking remote jobs: a React Developer role scored 94, Great fit, with the AI's reason" width="1280" height="800" loading="lazy">
  <img class="dark-only" src="/app-dark.png" alt="JobFit ranking remote jobs: a React Developer role scored 94, Great fit, with the AI's reason" width="1280" height="800" loading="lazy">
</div>
<p class="shot-caption">Sample data. Every job gets a score, and with AI, a reason.</p>

## Run it in three steps

1. **Install [Node.js](https://nodejs.org) 22 or later** (the LTS version is fine).
2. **[Download the ZIP](https://github.com/cuadros-code/job-fit/archive/refs/heads/main.zip)** and unzip it.
3. **Double-click the start file** for your system: `start.command` on macOS, `start.bat` on Windows, `start.sh` on Linux.

JobFit opens in your browser at **http://localhost:4747**. The first start installs what it needs; after that it opens in seconds.

[Read the full guide →](/guide/getting-started)

## No coding experience? Let your AI agent set it up

If you use Claude Code or Codex, paste this into it:

```text
Clone https://github.com/cuadros-code/job-fit.git, then inside the job-fit folder
run `npm install` and `npm start`. Check that Node.js 22 or later is installed first;
if it isn't, tell me how to install it. When JobFit is running, open
http://localhost:4747 and walk me through uploading my resume and running my first search.
```

## What it does

- **Reads your resume** and suggests the job titles, skills and places you can work.
- **Searches four remote job boards** in one click and hides jobs with words you don't want, like "senior".
- **Ranks every job** by how well it fits you:
  <div class="score-demo"><span class="score-great">92 · Great fit</span><span class="score-good">64 · Good fit</span><span class="score-low">18 · Low fit</span></div>
- **Explains each AI score** in one line: *"Asks for 5+ years of Go; your resume shows 2."*
- **Keeps your search going**: statuses and notes for every job you're tracking.

You read the job, apply on the original site, and move it to **Applied**.

## Who is it for?

**People looking for remote work** who are tired of checking the same boards every day and scrolling past jobs that were never a fit.

**People who don't code.** Double-click a file, use it in your browser. No terminal needed.

**Developers** who want a small, local tool they can read and change: plain Node.js, four dependencies, no database.

## Show your support

<div class="cards">
  <a href="https://github.com/cuadros-code/job-fit" target="_blank" rel="noreferrer">
    <strong>⭐ Star the repo</strong>
    <span>It helps other job seekers find JobFit.</span>
  </a>
  <a href="https://github.com/cuadros-code/job-fit/issues/new" target="_blank" rel="noreferrer">
    <strong>💬 Suggest a job board</strong>
    <span>Know a remote board with a public feed? Open an issue.</span>
  </a>
  <a href="https://github.com/cuadros-code/job-fit/issues" target="_blank" rel="noreferrer">
    <strong>🐞 Report a bug</strong>
    <span>Something broke? Tell us what you did and what you saw.</span>
  </a>
</div>

</div>
