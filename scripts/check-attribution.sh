#!/usr/bin/env bash
set -euo pipefail

readonly CREDIT_LINE='^[[:space:]]*co-authored-by:.*(claude|anthropic)|^[[:space:]]*claude-session:|generated (with|by) \[?claude|https://claude\.ai/code'
readonly CLAUDE_EMAIL='@anthropic\.com>'
readonly CLAUDE_BRANCH='^claude/'

usage() {
  echo "usage: $0 message <file> | commits <base> <head> | pull-request <number> <branch>" >&2
  exit 2
}

reject() {
  echo "${GITHUB_ACTIONS:+::error::}$1" >&2
  exit 1
}

reject_credit_in() {
  local source=$1 text=$2 credits
  if credits=$(grep -iE "$CREDIT_LINE" <<<"$text"); then
    reject "$source credits Claude, remove: $(head -n 1 <<<"$credits")"
  fi
}

reject_claude_identity_in() {
  local source=$1 identities=$2
  if grep -qiE "$CLAUDE_EMAIL" <<<"$identities"; then
    reject "$source has Claude as author or committer, set git user.name and user.email to yours"
  fi
}

check_message() {
  reject_credit_in "The commit message" "$(git stripspace --strip-comments <"$1")"
  reject_claude_identity_in "This commit" "$(git var GIT_AUTHOR_IDENT; git var GIT_COMMITTER_IDENT)"
}

check_commits() {
  local base=$1 head=$2 commits commit
  commits=$(git rev-list "$base..$head")
  for commit in $commits; do
    reject_credit_in "Commit $commit" "$(git log -1 --format=%B "$commit")"
    reject_claude_identity_in "Commit $commit" "$(git log -1 --format='<%ae> <%ce>' "$commit")"
  done
}

check_pull_request() {
  local number=$1 branch=$2 text
  if grep -qE "$CLAUDE_BRANCH" <<<"$branch"; then
    reject "Branch $branch would name Claude in the merge commit, open the pull request from a renamed branch"
  fi
  text=$(gh pr view "$number" --json title,body --jq '.title + "\n" + .body')
  reject_credit_in "The pull request description" "$text"
}

case "${1:-}:$#" in
  message:2) check_message "$2" ;;
  commits:3) check_commits "$2" "$3" ;;
  pull-request:3) check_pull_request "$2" "$3" ;;
  *) usage ;;
esac
