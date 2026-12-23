#!/bin/bash
# Vẽ bằng Codex CLI: bash tools/3d/ve/ve.sh <mã,mã,mã> [câu dặn thêm]. Mỗi lệnh tối đa 3 hình (~2 phút); chạy song song nhiều lệnh được. Hình ra .cache/v/<mã>.png
cd "$(dirname "$0")" || exit 1; mkdir -p .cache/v; CODEX=${CODEX:-/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex}; L=.cache/log-${1//,/_}.txt
CO=(); for f in multi_agent plugins apps browser_use computer_use goals skill_search tool_suggest in_app_browser; do CO+=(--disable $f); done
for i in ${1//,/ }; do [[ $i == *-phai ]] && sips -f horizontal ".cache/v/${i%-phai}-ben.png" --out ".cache/v/${i%-phai}-lat.png" > /dev/null; [[ $i == *-cheophai ]] && sips -f horizontal ".cache/v/${i%-cheophai}-cheo.png" --out ".cache/v/${i%-cheophai}-latcheo.png" > /dev/null; done
python3 lenh.py "$1" "$2" | "$CODEX" exec -s workspace-write --skip-git-repo-check -C . "${CO[@]}" - > "$L" 2>&1
grep -iE "out of credits|usage limit" "$L" | head -2; for i in ${1//,/ }; do ls -l ".cache/v/$i.png" 2>&1 | awk '{print $5,$9}'; done
