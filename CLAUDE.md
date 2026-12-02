# General Machines: Generalist Assignment (Anish)

Put this file at the root of an empty project folder (for example `~/gm-assignment/`) and open Claude Code there.
Claude Code reads `CLAUDE.md` automatically, so the rules below apply from the very first session.
That first session is the one whose transcript you submit, so keep it clean and on-topic.

---

## 0. Before you start the clock (do these the day before)

- [ ] Two full days clear (a weekend). Nothing from TCS planned.
- [ ] Résumé PDF uploaded somewhere anyone can open (Google Drive "anyone with link" or anishtejwani.dev/resume.pdf). **Test it in a private window.**
- [ ] LinkedIn URL and GitHub URL (github.com/anish891) ready.
- [ ] Vercel (or Netlify) logged in and a test deploy works.
- [ ] Empty public GitHub repo created, e.g. `anish891/gm-assignment`.
- [ ] One Google Doc (or Notion page) created and shared as "anyone with the link can view". This becomes the submission doc.
- [ ] Phone with country code (+91…), current city: Thane.
- [ ] Decide your Bangalore answer: `Yes`, `Yes, would relocate`, or `No`.
- [ ] Warm-up done: a small Three.js scene, plus one test of turning a floor plan image into extruded 3D walls.

## 1. Connect the server in Claude Code

```bash
mkdir -p ~/gm-assignment && cd ~/gm-assignment
# copy this CLAUDE.md into the folder, then:
git init
claude mcp add --transport http general-machines https://generalmachines.ai/hiring/mcp/
claude
```

Inside Claude Code, run `/mcp` to check that `general-machines` is connected (tools: get_assignment, start_assignment, time_left, submit_application, check_submission).

## 2. First prompt to paste (this starts the transcript they will read)

> Read the General Machines assignment with get_assignment. Don't start anything yet.
> Then show me the start warning exactly as written. My name is Anish Tejwani and my email is <YOUR EMAIL>.
> Only call start_assignment after I type "yes".

When start_assignment returns:
- Save the **access key** right away in a password manager (not in the repo, not in a commit).
- Save the full brief to `brief.md` in this folder. Section 5 lists the 7 parts the submission doc needs, so copy those headings into `writeup.md` straight away.

---

## Rules for Claude in this project

1. **Never call `start_assignment` unless Anish has just typed an explicit yes** after seeing the server's warning word for word.
2. Never write the access key into any file that gets committed. Keep it in conversation or in `.env.local`, which is gitignored.
3. Every meaningful decision goes into `DECISIONS.md` (format below), at the time it's made, not afterwards.
4. Get something deployed early: a working version live within the first ~8 hours, then improve it.
5. The result must run in a browser. Prefer a static or Vercel-hosted frontend; keep any backend minimal.
6. Call `time_left` at each checkpoint below and before submitting.
7. The write-up must be in Anish's own words. Claude can suggest structure and fix facts, but not write the prose.
8. Don't invent anything for `submit_application`. Ask Anish for any value that's missing.

---

## 3. 48-hour plan (adjust once you've read the brief)

| Hours | Goal | Checkpoint |
|---|---|---|
| 0–2 | Read the brief twice. Research the domain (Silicon Bricks: plot → building). List the unknowns and make a call on each. | `DECISIONS.md` has 5+ entries. Scope written down. |
| 2–4 | Pick the approach and stack. Scaffold the repo, deploy hello-world to Vercel. | Live URL exists. |
| 4–14 | Core pipeline working end to end on 1 real example, even if ugly. | Live URL does the main thing. `time_left` check. |
| 14–20 | **Sleep.** Seriously. |  |
| 20–32 | Make it solid: more inputs, edge cases, UI, error handling. Add an eval or test set if it fits. | Works on 3+ inputs. |
| 32–38 | Polish, README, a demo GIF or screenshots. | Repo public and clean. |
| 38–44 | Write the submission doc (7 parts). Export transcripts. | Doc complete and shared. |
| 44–46 | Submit via `submit_application`. Run `check_submission` with the receipt ID. | Receipt saved. |
| 46–48 | Buffer. Don't use this as build time. |  |

Possible stack, if the brief involves turning plans or photos into 3D:
- Frontend: Next.js or Vite + React Three Fiber / Three.js, deployed on Vercel.
- Vision: a Claude or Gemini vision model to read the plan into structured JSON (walls, rooms, openings, dimensions), then plain geometry code to extrude it into 3D. This is usually more reliable than end-to-end 3D generation.
- Export: glTF/GLB download.
- Diffusion or 3D generation: only where it clearly adds something (textures, facade renders).

---

## 4. DECISIONS.md format

```markdown
## D-001: <short title>  (hour 1.5)
- Unclear: <what the brief didn't say>
- Options: A) ... B) ... C) ...
- Call: B
- Why: <one or two lines>
- Would change if: <what evidence would flip it>
```

## 5. Transcripts to keep

- The Claude Code session where you started the clock (this folder). Claude Code saves them under `~/.claude/projects/<folder>/*.jsonl`. Copy them into a `transcripts/` folder before you submit.
- Any other sessions you used (Cursor, ChatGPT, claude.ai chats). Export or share-link each one.
- Upload them where anyone with the link can open them, and link them from the doc.

## 6. submit_application checklist

| Field | Value |
|---|---|
| full_name | Anish Tejwani |
| email | (same as start) |
| access_key | (from start, kept private) |
| phone | +91 … |
| current_city | Thane |
| bangalore_hybrid | Yes / Yes, would relocate / No |
| linkedin_url | |
| github_url | https://github.com/anish891 |
| x_handle | @anish_891 (optional) |
| portfolio_url | https://anishtejwani.dev (optional) |
| project_links | ChainDeck, GridMend, GraphSentinel links (optional, one per line) |
| doc_url | submission doc, viewable by anyone with the link |
| live_url | Vercel URL, open to anyone |
| repo_url | public GitHub repo |
| resume_url | viewable by anyone with the link |
| note | your own words (optional) |

The server opens doc_url, live_url and repo_url and rejects the submission if any of them needs a sign-in. Test all of them in a private window first.
