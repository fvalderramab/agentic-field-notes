# Guide

Checklists for the things I do by hand in this repo. Claude Code does the drafting; these are the steps where I decide, paste, review or approve.

Each checklist is written in the milestone that builds its workflow. The ones not written yet are outlined at the end.

## 1. I found a useful video, article, repo or post

1. **Decide whether it's worth capturing.** It should help with one of these:
   - an open question in [ROADMAP.md](ROADMAP.md), or a setup item with weak evidence
   - a tip that would change how I work day to day

   If it's only popular, skip it.
2. **Find the primary source.** If it's a compilation, a summary video or a post that relays someone else, find what that person actually said or wrote, and capture that instead. Examples are howborisusesclaudecode.com and a video quoting Boris Cherny. The relay can still be cited as a secondary source.
3. **Start a branch:** `git switch -c capture/<short-name>`. Several captures can share one branch.
4. **Run `/capture <url>`** in Claude Code, in this repo.
5. **If the fetch fails** (a 403, a bot check, a page that needs JavaScript, or any YouTube page), get the text yourself:
   1. Save it as `inbox/<short-name>.md`, with the source URL on the first line and the text below it. Nothing in `inbox/` is committed.
   2. Run `/capture inbox/<short-name>.md`.
6. **For a video, get its words in this order:**
   1. **The same talk somewhere else.** Conference talks often have a page with a transcript, such as ai.engineer/talks for AI Engineer talks. Speakers often turn a talk into a blog post or thread too. That is usually the better source, since it's the speaker's own written words.
   2. **The YouTube mobile app.** The transcript sometimes appears there when it doesn't on desktop: expand the description and scroll to the end.
   3. **NotebookLM.** It accepts YouTube links as sources: add the video, then open the source to see its text. Check on one video first that it shows the full transcript and timestamps.
   4. **Notes while watching.** Put the URL on the first line, then one point per line, each with a timestamp and the point in your own words. Save the file to `inbox/`. `/capture` treats it like a pasted transcript.

   Without timestamps, `/capture` can't quote a video, so it paraphrases instead. That's fine for most claims.
7. **Read the summary `/capture` prints:**
   - the entries it created or merged into
   - gated changes it proposes, such as raising evidence to E2
   - claims it skipped, and why
   - flags, such as instructions aimed at an AI found in the text
8. **Review each draft entry:**
   - The claim matches what the source says.
   - Quotes are at most two sentences and 300 characters, attributed, and timestamped for talks and videos.
   - The evidence level fits: E1 only for first-party sources.
   - "Why it matters" names a real setup need or tip.
9. **Make any gated change yourself** if you agree with it, such as a promotion or E2. The status-gate hook asks you to confirm.
10. **If it's a tip I'll use,** add a line to [TIPS.md](TIPS.md) under the right situation, linking the entry. `/capture` suggests the line in its summary.
11. **Finish:** run `npm run check`, add a CHANGELOG line, commit, push, and open a pull request. Then review it with checklist 2.

## 2. I review and approve a pull request

1. **Open it:** `gh pr view <number> --web`, or from the repository's Pull requests tab.
2. **Read the description.** Check what changed, the entries touched, the setup and playbook items touched, and the list of human-gated changes.
3. **Check the CI results:**
   - *CI*, *Markdown lint* and *Links* should be green.
   - *Human gate* stays red while the pull request has gated changes. That's expected until you approve.
   - The *Human gate* log lists the gated changes it found. They must match the description's list. With no gated changes, it passes on its own.
4. **Read the diff, by type of file:**
   - **Entries:**
     - every source has an `accessed` date
     - the levels make sense
     - quotes are short and attributed
     - the claim is in the author's own words
     - no transcript or article text is pasted in
   - **Setup and playbook items:**
     - each item cites entries in `justified_by`
     - open those entries and check that they really support the item
     - the item's explanation is clear on what it does, why, how I use it, and when not to
   - **Scripts and tests:** the tests cover the change. If you're unsure, run `gh pr checkout <number>`, then `npm run check`.
   - **CHANGELOG.md:** it covers anything a reader would notice.
5. **To ask for changes,** comment on the pull request, then ask Claude in a session to address the comments on that pull request.
6. **To approve a pull request with gated changes,** apply the `human-approved` label *after* the last push. Use the Labels menu on the pull request, or run `gh pr edit <number> --add-label human-approved` yourself; Claude is blocked from labeling. If anything is pushed after you label it, remove the label and apply it again, so your approval covers the latest commits.
7. **Merge** once every check is green. Squash and merge keeps one commit per pull request on main.
8. **Clean up:**
   1. Delete the branch on GitHub.
   2. Locally, run `git switch main`, `git pull`, then `git branch -D <branch>`. After a squash merge, `-d` refuses because the branch's own commits aren't on main.
9. **Next:** tell Claude to start the next chunk in [milestones/M3.md](milestones/M3.md), or note where things stand there.

## Coming later

| Checklist | Written in | Until then |
| --- | --- | --- |
| 3. I start a new project | M3, once `/bootstrap` works | Not possible yet |
| 4. I finish a slice and run a retro | M4, with `/retro` | Note lessons in the slice file |
| 5. I pull setup updates into a project | M4, with `/sync-setup` | Not possible yet |
| 6. I promote an entry or raise it to E2 | M4, with the first experiment | Edit the entry; the status-gate hook asks you; list the change in the pull request |
| 7. Claude Code releases a new version | M7, with the changelog check | Read the [changelog](https://code.claude.com/docs/en/changelog), run `/doctor prompt-audit`, and look for entries and setup items about the features that changed |
