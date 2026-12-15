# CLAUDE.md — project working agreement

Claude Code Local and Claude Cloud both read this file, so every AI session
starts with the same rules. Keep it short and current.

## 1. Golden rules (never override)

1. **Never read, print, copy or commit `.env` files or any credential file**
   (`.env*` except `*.example`, `*.pem`, `*.key`, broker/Dhan API tokens,
   Telegram tokens, account exports). Use `.env.example` to document variables.
2. **Never commit or push secrets.** If a secret ever gets staged, stop and
   tell the user; removing it from history is a human decision.
3. **Work on a feature branch only** — `feature/<slug>` or `claude/<slug>`.
   Never commit directly to the default branch (`master` for this repo). Never force-push (`--force`,
   `--force-with-lease`) and never rewrite shared history.
4. **Never overwrite uncommitted work.** Do not run `git checkout -- .`,
   `git reset --hard`, `git clean -fd`, `git stash drop/clear`, or switch
   branches while the working tree is dirty. Ask the user first.
5. **No production access from an AI session.** Do not `ssh`, `scp`, `rsync`,
   deploy, restart containers, run migrations, or trigger `deploy.yml` /
   `rollback.yml` unless the user explicitly asks for that exact action in the
   current conversation.
6. **Never mark a task complete if tests failed.** If a check could not be run
   (for example no Docker on the Windows PC), say so explicitly and point to
   the CI job that will run it.
7. **Preserve existing behaviour, configuration and files.** Do not delete or
   rewrite unrelated code, configs, docs or `deploy/` assets.
8. **Do not invent credentials, hosts, ports, users or API details.** Ask.
9. **Commit attribution:** end commit messages with
   `Co-Authored-By: Claude Code <noreply@anthropic.com>` and PR descriptions
   with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## 2. Project facts

- **Project name:** ATLAS AI 3.0 — AI Trading Agent (localhost v1) (GitHub `sameer9patel/atlas-ai-trading-agent-localhost-v1`)
- **Production host / user / dir:** not assigned — no VPS deployment target configured for this repo yet (see DEPLOYMENT_RUNBOOK.md)
- **Runtime:** Python 3.10+ per README (3.12 on the Windows PC and in CI; not pinned) · FastAPI (uvicorn, httpx, python-dotenv, tzdata in `requirements.txt`) · no Node / no frontend build (static HTML/CSS/JS served by FastAPI)
- **Databases:** SQLite files in `data/` (`market_ticks.db`, `backtest_cache.db`, `notifications.db`); JSON state files at repo root (`paper_state.json`, `bot_config.json`)
- **Entry points:** `app.py` (FastAPI, mounts `static/`); Windows launchers `launch_terminal.bat`, `run_windows.bat`; README lists local URL `http://127.0.0.1:8002`. Paper/research only — README says no live trading or order placement.

## 3. Layout

- repo root — single FastAPI app: `app.py`, strategy modules (`trading_brain.py`, etc.), `static/`, `data/`, `requirements.txt`, `.env.example`, local test scripts, `.venv/` (local, never commit)
- `data/` — SQLite databases and runtime data (do not delete or overwrite)
- `deploy/scripts/akp_remote_deploy.sh` — VPS deploy helper used by `deploy.yml` / `rollback.yml` (not yet configured for this repo)
- `.github/workflows/` — `ci.yml` (tests), `docker-build.yml`, `deploy.yml`, `rollback.yml`
- `.claude/settings.json` — Claude Code deny/ask/allow rules for this repo

**Default branch is `master`, not `main`.** All branch, base and push
references in this repo use `master`.

## 4. Commands

| Purpose | Command |
| --- | --- |
| Python tests | `python -m pytest test_arbitrage_bot_e2e.py test_trading_brain.py -q` (needs `fastapi`, `httpx`, `pytest`, `python-dotenv`) |
| Frontend install / build | none — static files served by FastAPI (no `package.json`) |
| Lint / typecheck | not configured |
| Compose validation | no compose file in this repo; CI `docker-config` skips |

CI jobs: `secret-guard` runs (only `.env.example` is tracked). `python-tests`,
`frontend-build` and `docker-config` report **skipped** because the CI
detector looks for `tests/` or `backend/tests/` and `frontend/package.json`,
while the two test files above sit at the repo root with no pytest config.
`docker-build` skips (no Dockerfile). Run the test command locally and report
its real result — a skipped CI job is not a passed test.

## 5. Branch / PR workflow

1. `git fetch origin` and read the latest `origin/master` before branching.
2. `git switch -c feature/<short-slug> origin/master` (or `claude/<slug>`).
3. Make focused changes; run the commands above.
4. `git push -u origin <branch>` and open a PR with:
   - what changed and why,
   - exact test commands run and their outcome,
   - anything not verified (e.g. Docker build — runs in CI),
   - `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
5. Check `gh pr checks` before saying the work is done. Green CI + review by
   the user is required before merge. The AI never merges (`gh pr merge`) itself.
6. This repo's default branch is `master`: open PRs with `--base master`, and
   when running `deploy.yml` / `rollback.yml` pass `ref: master` (the workflow's
   default input is `main`).

## 6. Definition of done

A task is complete only when: changed files are on a feature branch, the test
gates in §4 pass (locally or in CI), the PR summary lists the evidence, and
no secrets or `.env` files appear in the diff.

## 7. Ask the user before

- Installing or upgrading dependencies, or changing lockfiles broadly.
- Changing schemas, migrations, `deploy/` scripts, workflows or `.claude/settings.json`.
- Touching anything under `/etc/`, systemd units, or production data.
- Deleting files, branches, Docker volumes or database rows.
- Pushing branches, opening PRs, merging, or running any GitHub workflow.
