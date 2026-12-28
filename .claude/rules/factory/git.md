# Git

- **Base branch:** `development` if the repository has one, otherwise its default branch. Fetch it before branching, and branch off `origin/<base>`.
- **Branch names** are short and say what the change is: `feat/pause-jobs`, `fix/late-error`.
- **Commits** are small and stand on their own: checks pass after each one. Renaming a file is a commit of its own, so that the diff of its content stays readable.
- **Commit messages** use Conventional Commits, unless the project's history shows another style. An imperative header, a blank line, then a short body: the feature, or the problem and how this fixes it. Each paragraph is one line without manual breaks.
- **The base branch** changes only through a merged pull request.
- **Pull requests** start as drafts against the base branch, and only the stage Land marks them as ready. Their description starts with the line `<!-- factory -->`. They link their issue and list what is not verified. Write `Closes #…` only if every point under "Done when" is met, otherwise `Part of #…`.
- **After use**, remove temporary branches and worktrees, once `git log` shows that their work is safe on the real branch.
