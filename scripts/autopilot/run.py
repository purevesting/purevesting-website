"""
RUN ONE JOB, SAFELY (step 1.6, 24 Dec 2026)
Shows on: nothing you can see. Every timer in .github/workflows/ starts here.

    python3 scripts/autopilot/run.py videos

(The names are in jobs.py. On your own computer, run the job's own file
instead: this one saves to GitHub and opens issues.)

  1. Runs the job.
  2. The website did not open? Nothing changes; it tries again next time.
  3. The job says something looks wrong? Nothing changes, and MAS gets a
     message (an issue on GitHub, which GitHub sends as an email).
  4. Something changed? It checks that only the files this job may change
     changed, then runs the checker and all the tests. One ERROR or one
     failed test: nothing is saved, and MAS gets a message.
  5. All good? It saves. On `main` that puts it live. Then it closes the
     old message, if one was open.

It writes worked=true for GitHub, so the timer's step "It worked" runs.
The watchman reads that step to know when a job last worked.
"""

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import NOT_TODAY, SITE, close_issue, date_words, open_issue, prompt_box, today  # noqa: E402
from jobs import JOBS  # noqa: E402

BOT = ["-c", "user.name=github-actions[bot]",
       "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com"]


def shell(command, extra=None):
    """Runs a command in the site's folder, shows what it says, and gives
    back (its number, its words)."""
    done = subprocess.run(command, cwd=SITE, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                          env={**os.environ, **(extra or {})})
    print(f"$ {' '.join(command)}\n{done.stdout}", flush=True)
    return done.returncode, done.stdout


def last_reason(words):
    """The line that says why a job stopped, without its label."""
    lines = [line.strip() for line in words.splitlines() if line.strip()]
    for line in reversed(lines):
        for label in ("STOPPED: ", "NOT TODAY: ", "Stopped, nothing changed: ", "Stopped: "):
            if line.startswith(label):
                return line[len(label):]
    return lines[-1] if lines else "The job stopped without saying why."


def problem_words(job, reason):
    """The message MAS gets when a job is stuck."""
    link = (f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{os.environ.get('GITHUB_REPOSITORY', '')}"
            f"/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}")
    prompt = (f"The autopilot job \"{job['name']}\" is stuck since {date_words(today())}.\n"
              f"It said: {reason}\n"
              f"The run: {link}\n"
              f"Read CLAUDE.md, then README.md (\"The autopilot\"), find the cause and fix it on a branch. "
              f"Run the job, the tests and the checker, show me the result, and wait for my \"go live\".")
    return (f"**What happened.** On {date_words(today())}, this job stopped: {job['name']}.\n\n"
            f"> {reason}\n\n"
            f"**What the site shows now.** {job['shows']} Nothing wrong went live.\n\n"
            f"**What happens next.** It tries again by itself the next time it runs. Once it works, this message "
            f"closes by itself.\n\n"
            f"**If this message is still open after 2 days:**\n\n{prompt_box(prompt)}\n\n"
            f"[What the job wrote]({link})\n")


def undo():
    """Puts every file back as it was on GitHub."""
    shell(["git", "reset", "--hard", "--quiet"])
    shell(["git", "clean", "-fdq", "--", "data", "screener", "videos", "assets", "worker"])


def save(job):
    """Checks, tests and saves the job's changes. Gives back (did it save
    something, why it could not)."""
    # Every job may save the light stylesheet: if somebody changed site.css and
    # forgot the page maker, the next job that runs it puts that right.
    shell(["git", "add", "-A", "--"] + [path for path in job["saves"] + ["assets/site.min.css"]
                                         if "*" in path or (SITE / path).exists()])
    _, left_over = shell(["git", "status", "--porcelain"])
    strange = [line[3:] for line in left_over.splitlines() if line[1] != " "]
    if strange:
        return False, f"It changed files it may not change: {', '.join(strange[:5])}."
    if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=SITE).returncode == 0:
        print("Nothing new: nothing to save.")
        return False, None

    code, words = shell([sys.executable, "scripts/check_site.py"])
    if code:
        errors = [line.strip() for line in words.splitlines() if "ERROR" in line]
        return False, f"The checker found a mistake in the new pages: {errors[0] if errors else 'see the run'}"
    code, words = shell(["node", "--test", "tests/"])
    if code:
        failed = [line.strip() for line in words.splitlines() if line.strip().startswith("not ok") or "✖" in line]
        return False, f"A test failed on the new pages: {failed[0] if failed else 'see the run'}"

    code, words = shell(["git", *BOT, "commit", "-m", f"Autopilot: {job['message']}"])
    if code:
        return False, "GitHub did not accept the save."
    # Another save may have landed in the meantime: put ours on top of it.
    for _ in range(4):
        code, words = shell(["git", *BOT, "pull", "--rebase", "--quiet", "origin",
                              os.environ.get("GITHUB_REF_NAME", "main")])
        if code:
            shell(["git", "rebase", "--abort"])
            return False, "Somebody changed the same lines at the same time, so the save did not fit."
        code, words = shell(["git", "push"])
        if not code:
            return True, None
    return False, "GitHub did not take the save (four tries)."


def main():
    name = sys.argv[1] if len(sys.argv) > 1 else ""
    if name not in JOBS or not JOBS[name]["command"]:
        sys.exit("Which job? " + ", ".join(key for key, job in JOBS.items() if job["command"]))
    job = JOBS[name]

    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as basket:
        news_file = Path(basket.name)
    code, words = shell(job["command"], {"AUTOPILOT_NEWS": str(news_file)})

    worked, reason = False, None
    if code == NOT_TODAY:
        print("The website did not open today. Nothing changed. It tries again next time.")
        undo()
    elif code:
        reason = last_reason(words)
    else:
        _, reason = save(job)
        worked = reason is None

    if reason:
        undo()
        open_issue(job["problem"], problem_words(job, reason))
    if worked:
        for line in news_file.read_text(encoding="utf-8").splitlines():
            news = json.loads(line)
            if "done" in news:
                close_issue(news["done"], news["words"], starts_with=True)
            else:
                open_issue(news["title"], news["words"])
        close_issue(job["problem"], f"It works again since {date_words(today())}. Nothing to do.")
        # The same for the message of a run that broke halfway
        # (.github/actions/autopilot-job/action.yml writes it).
        close_issue(f"The autopilot broke while running a job: {name}", f"It works again since {date_words(today())}. Nothing to do.")
    # The gold rate's job looks at the watchman, who looks at all the others.
    if worked and name == "gold":
        from watchman import look_at
        try:
            look_at("watchman")
        except OSError as problem:             # GitHub did not answer: the rate itself is fine
            print(f"The watchman could not be looked at today: {problem}")
    news_file.unlink()

    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            output.write(f"worked={'true' if worked else 'false'}\n")


if __name__ == "__main__":
    main()
