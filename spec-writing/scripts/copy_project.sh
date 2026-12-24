#!/usr/bin/env bash
# Copies assets/project/ into a new project byte for byte, makes the entries
# this skill doesn't keep, and checks the result.
#
#   bash copy_project.sh <project>
#
# It writes nothing when the project already has a different file in the way.
# Running it again on a finished copy changes nothing.
set -euo pipefail

if (($# != 1)) || [[ ! -d $1 ]]; then
  echo "usage: bash copy_project.sh <project directory>" >&2
  exit 2
fi
source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/../assets/project" && pwd)"
project="$(cd "$1" && pwd)"
cd "$source_dir"

conflicts=()
while IFS= read -r -d '' file; do
  target="$project/$file"
  if [[ -e $target || -L $target ]] && ! cmp -s "$file" "$target"; then
    conflicts+=("$file")
  fi
done < <(find . -type f -print0)

claude_md="$project/CLAUDE.md"
if [[ -e $claude_md && "$(cat "$claude_md")" != '@AGENTS.md' ]]; then
  conflicts+=("CLAUDE.md")
fi
skills_link="$project/.claude/skills"
if [[ -e $skills_link || -L $skills_link ]] &&
  [[ "$(readlink "$skills_link")" != '../.agents/skills' ]]; then
  conflicts+=(".claude/skills")
fi
if ((${#conflicts[@]})); then
  echo "nothing copied: the project already has a different" >&2
  printf '  %s\n' "${conflicts[@]}" >&2
  exit 1
fi

cp -R . "$project/"
printf '@AGENTS.md\n' > "$claude_md"
[[ -L $skills_link ]] || ln -s ../.agents/skills "$skills_link"
# Each round's worktree goes here, Phase 0's included.
ignored='.claude/worktrees/'
grep -qxF "$ignored" "$project/.gitignore" 2>/dev/null ||
  printf '\n%s\n' "$ignored" >> "$project/.gitignore"

failed=0
while IFS= read -r -d '' file; do
  cmp "$file" "$project/$file" || failed=1
done < <(find . -type f -print0)
[[ "$(cat "$claude_md")" == '@AGENTS.md' ]] || failed=1
grep -qxF "$ignored" "$project/.gitignore" || failed=1
diff -rq .agents/skills "$skills_link" || failed=1
if ((failed)); then
  echo 'copy check failed' >&2
  exit 1
fi
echo 'copy check passed'
