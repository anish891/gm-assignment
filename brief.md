# General Machines: Generalist Assignment Brief

Copied from `start_assignment`. The access key and the personal PDF link were left out on purpose, because the link contains the key.

- Started: 2026-12-02T17:51:01Z (UTC)
- Deadline: 2026-12-04T17:51:01Z (UTC)

## 1. Constraints

| | |
|---|---|
| **Time** | 48 hours, from the moment you started. The clock runs on our server, and it stops accepting submissions at your deadline. |
| **Tools** | Anything is fair game, as long as the result runs in a browser. |
| **Questions** | We won't answer any. Make a call and write it down. |
| **Submit** | One doc, submitted through this MCP server with the `submit_application` tool. What goes in the doc is in section 5. The doc and every link in it must be viewable by anyone with the link. No email. |
| **Location** | Bangalore / hybrid |
| **Payment** | This assignment is unpaid. |

## 2. The problem

A real estate developer in Bangkok owns a plot. Before paying an architect, they want to know what they can build on it: how big, how tall, and what it might look like.

The answer depends on building regulations that change by zone. In Bangkok these are spread across separate documents, often only in Thai.

You don't need to know architecture or Thai building law going in.

## 3. What to build

A tool. Given a plot and a building type, it shows what's allowed and the concept designs that fit, in 3D.

- **Input:** the plot, its location or zone, the road it faces, and a building type (for example, a condo).
- **Output:** the rules that apply, such as floor area ratio, open space, setbacks and height. The space the building is allowed to fill. At least two designs that fit, each with a pass/fail checklist.
- **Scope:** one zone in Bangkok, done properly.

You have 48 hours, so we expect real execution, not a prototype:

- **Any plot shape:** the plot is drawn on a map. Real plots are rarely rectangles.
- **Accurate:** the allowed space follows the plot's real outline, each rule visibly changes it, and the floor areas add up.
- **Real site:** the plot sits in 3D among the actual buildings and roads around it, not on an empty grid.
- **Live:** change the plot, the road or the building type, and everything updates at once, with no reload.
- **Finished:** it runs smoothly on a normal laptop, and looks like something you could put in front of a client.

## 4. How we judge

| | |
|---|---|
| **Thinking** | How you think through a domain you've never seen: how deep your research went, and the calls you made where things were unclear. |
| **Working with AI** | How you work with AI from the first session. |
| **Execution** | How well the tool is built: accurate, on the real site, live, and finished. We will try to break it. |
| **Decisions and writing** | Clear, specific reasons for your choices, in few words. |

## 5. What to submit

One doc (Google Doc, Notion or similar), with these seven parts in this order. All seven are required.

| # | Part | What it is |
|---|---|---|
| 1 | Live link | The tool, open to anyone with the link. |
| 2 | Repo | The code. |
| 3 | One-pager | Your write-up, written in the doc. |
| 4 | Transcripts | Links to your AI sessions, from the very first one. |
| 5 | Your setup | Six short answers, written in the doc. |
| 6 | Your best project | One link to the most complete project you've owned end to end, and a line on which parts were yours. |
| 7 | About you | A short intro and your links. |

### Part 3: the one-pager
Four headings: What you understood / What you did, and why / Technical decisions, and why (stack, how the allowed space is worked out, where site data comes from, how it stays smooth) / What's still wrong, and what you'd do next.

### Part 4: the transcripts
Two or three raw, unedited transcripts of the first sessions, starting with the one that connected to the MCP server and started the assignment, through research and planning. Not coding sessions. Above the links, a short note: what did the AI miss, how did you know, what made you catch it, how did you research it?

### Part 5: your setup
1. Tools, models and agents used day to day, and for what.
2. How you run them (parallel sessions, rules files, skills, MCP servers, automations).
3. Tokens or money spent per month.
4. Most ambitious thing built mostly with AI, with a link. Where did the AI break?
5. How you get up to speed on an unfamiliar codebase or domain.
6. Experience with 3D, vision, diffusion, local or open-source models.

### Part 7: about you
Who you are; links (résumé, LinkedIn, GitHub, portfolio); projects; anything else.

## 6. How to submit
`submit_application` with email, access key, details, doc link, live link, repo link and résumé link. The server opens the four links and rejects the submission if any of them needs a sign-in. You can resubmit until the deadline, and the latest one is read. Keep the receipt ID and confirm it with `check_submission`.

## Next
A live call: walk them through the tool, show your setup, and take a new requirement on the spot.
