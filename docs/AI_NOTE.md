# Why I used AI this way

**The problem I picked:** monthly scores are easy to collect and hard to use. After six months a manager has 18 numbers and six comments per person, and nobody has time to read them side by side to see a pattern, explain it fairly, and turn it into a plan. Comments are also often rushed ("attendance poor, be careful"), and employees then can't act on them. So the AI does two things the numbers alone can't: it **reads the history** and it **improves the feedback**.

**Why this design:**
- **Code calculates, AI explains.** Trends, deltas and gaps are computed deterministically and passed to the model as facts. The model's job is to explain them and connect them to what the manager wrote. That removes the most damaging failure mode in performance tools: a made-up number or trend about a real person.
- **Evidence or nothing.** Every strength and improvement area has to cite months, scores or comments. The model may return *no* weaknesses for a consistent high performer rather than inventing one, and caveats about thin data ("based on a single review") come from code.
- **Human in control.** The comment assistant only suggests. The manager can apply, edit, undo or ignore it, and the AI never writes to the database. Its most useful output is often the *consistency check* ("Teamwork is scored 2 but the comment doesn't say why"), which makes reviews fairer for the employee.
- **Same truth for both sides.** The manager and the employee see the same analysis, built from the same RLS-scoped data, so the tool supports a conversation instead of creating two versions of the story.

**Value:** managers get a ready briefing for a one-to-one and better-written feedback in seconds. Employees get a clear "here's what's working, here's what to focus on next month" instead of a list of scores.

**With more time I would:**
- Add evaluation: a small set of review histories with expected findings, run on every prompt change, plus a check that each cited month or score really exists in the data.
- Add team-level insights for managers (e.g. "attendance dipped across Fleet & Logistics in the last two months") and nudges for reviews that are overdue or have unexplained low scores.
- Let employees respond to a review and track development-plan goals month to month, so the AI can check progress against last month's plan.
- Stream responses for faster perceived speed, add per-user rate limiting, and log prompts and outputs for audit.
- Replace demo accounts with SSO and add an HR-admin role.
