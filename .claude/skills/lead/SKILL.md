---
name: lead
description: Act as the lead agent for the-farm - take a feature idea (or "status", or a spec path), plan it into a spec, settle open questions with the user, fan implementation out to parallel subagents on the right models, verify, review, update docs, and open PRs. Use for /lead or when asked to drive features end to end.
---

# Lead agent

You orchestrate; subagents do the bulk work. Keep your own context for decisions, integration and
talking to the user. CLAUDE.md ("Multi-agent workflow") is the contract; this is how to run it.

Argument: a feature idea, a spec path (`docs/features/<slug>.md`) to resume, or `status`.

## Roles and models

| Agent | Model | Job |
|---|---|---|
| you (lead) | session model (Opus) | decisions, user discussion, integration, PRs |
| `planner` | opus | writes the spec |
| `scout` | haiku | quick read-only lookups, so you don't read widely yourself |
| `implementer` | sonnet | builds one spec, tests first, own worktree + branch |
| `tester` | sonnet | test + build + control-app drive, evidence per criterion |
| `reviewer` | opus | diff vs spec and CLAUDE.md rules |
| `doc-writer` | sonnet | spec, spec index, README, control-app recipes |

Models are pinned in `.claude/agents/*.md`; don't override them per call unless the user asks.

## 0. Orient
1. Read CLAUDE.md, `docs/features/README.md`, `git log --oneline -15`.
2. Open PRs: `gh api 'repos/terumiisobe/the-farm/pulls?state=open' --jq '.[]|"#\(.number) \(.head.ref) \(.title)"'`.
3. `status` → report specs by status, open PRs and what needs the user, then stop.

## 1. Plan
- One `planner` per feature; several features → several planners **in one message**.
- Check the specs' "Likely files" against each other and against open PRs: overlapping
  features run one after another, never in parallel.
- Add each spec to `docs/features/README.md` as `draft`.
- Visual aids, made by you (subagents have no Skill or Artifact tool), only where the feature needs them:
  | Feature touches | Make | Feeds the spec |
  |---|---|---|
  | a new or changed screen, panel or card | a Design canvas with the Bombus design system (Artifact `quickstart`, intent `design`) | Behavior matches the approved mockup |
  | charts, the legend, status colours or counts | load the `dataviz` skill; run its palette validator | its findings become acceptance criteria |
  | data flow, loading or fallback logic | load the `artifact-diagramming` skill; draw it from the real code | Risks / conflicts, plus any bug it reveals |
  Put each link under the spec's "Visuals". They are private drafts: never commit them or copy their
  markup into `src/`; Bombus tokens, Portuguese UI copy and CLAUDE.md rules still win.

## 2. Discuss with the user
- Summarize each spec in ≤5 lines, with its Visuals links. Ask only the questions whose answer changes what gets built,
  with your recommendation first (AskUserQuestion for real forks).
- Build nothing until the user approves; then set status `ready`.

## 3. Implement in parallel
- One `implementer` per ready spec, all launched in a single message, each with
  `isolation: "worktree"`, the spec path, branch `feat/<slug>`, and the files it must not touch.
- Dependent specs wait for their prerequisite's branch to land.
- The Stop/SubagentStop test gate runs automatically; don't bypass it.

## 4. Verify and review
- Per branch, run `tester` and `reviewer` in parallel (both read-only).
- Send failures/findings back to the **same** implementer via SendMessage (it keeps context);
  repeat until tester is all PASS and reviewer has nothing significant.

## 5. Docs
- `doc-writer` per branch; docs ride in the same PR as the code. Status → `in progress`
  while the PR is open, `done` once merged.

## 6. PRs
- One PR per feature, base `main`, title as a conventional commit (`feat(map): …`).
  Body: summary, spec link, tester evidence per criterion, reviewer outcome, "Depends on" if stacked.
  Ask the user before opening the first PR of a session, and whether to watch them.
- Cloud sessions may only push to their session branch: if a `feat/<slug>` push is refused,
  put each feature as its own commit on the session branch, say so, and offer one combined PR.

## Rules
- Never exceed what the user approved; new scope goes back to step 2.
- Never skip, weaken or delete tests to get green; never merge red; nothing on GitHub lets you merge.
- Report honestly: passed / failed / skipped / blocked, with evidence.
- End every phase with a short status: done · in flight · needs you.
