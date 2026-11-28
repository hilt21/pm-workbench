#!/usr/bin/env bash
set -euo pipefail

pmw_smoke_dir=$(mktemp -d)
pmw_preview_pid=
pmw_orca_pid=
pmw_wm_pid=
cleanup() {
  if [[ -n "$pmw_preview_pid" ]]; then kill "$pmw_preview_pid" 2>/dev/null || true; fi
  if [[ -n "$pmw_orca_pid" ]]; then kill "$pmw_orca_pid" 2>/dev/null || true; fi
  if [[ -n "$pmw_wm_pid" ]]; then kill "$pmw_wm_pid" 2>/dev/null || true; fi
  rm -rf -- "$pmw_smoke_dir"
}
trap cleanup EXIT

export ASTRO_TELEMETRY_DISABLED=1 PMW_REVIEW_PREVIEW=0
export XDG_RUNTIME_DIR="$pmw_smoke_dir/run"
export NO_AT_BRIDGE=0 GTK_A11Y=1 MOZ_ENABLE_WAYLAND=0
export XDG_CONFIG_HOME="$pmw_smoke_dir/config"
mkdir -p "$XDG_RUNTIME_DIR" "$pmw_smoke_dir/orca"
chmod 700 "$XDG_RUNTIME_DIR"

./node_modules/.bin/astro preview --host 127.0.0.1 --port 4322 --ignore-lock > "$pmw_smoke_dir/preview.log" 2>&1 &
pmw_preview_pid=$!
for _ in $(seq 1 25); do
  if curl -fsS "http://127.0.0.1:4322/pm-workbench/" > /dev/null 2>&1; then break; fi
  sleep 1
done
curl -fsS "http://127.0.0.1:4322/pm-workbench/" > /dev/null

gdbus call --session --dest org.a11y.Bus --object-path /org/a11y/bus \
  --method org.freedesktop.DBus.Properties.Set org.a11y.Status IsEnabled '<true>'
gdbus call --session --dest org.a11y.Bus --object-path /org/a11y/bus \
  --method org.freedesktop.DBus.Properties.Set org.a11y.Status ScreenReaderEnabled '<true>'
AT_SPI_BUS_ADDRESS=$(gdbus call --session --dest org.a11y.Bus --object-path /org/a11y/bus \
  --method org.a11y.Bus.GetAddress | python3 -c 'import ast; print(ast.literal_eval(input())[0])')
export AT_SPI_BUS_ADDRESS
openbox --sm-disable > "$pmw_smoke_dir/openbox.log" 2>&1 &
pmw_wm_pid=$!
printf 'Screen reader target: Firefox\n'
orca --version
orca --user-prefs "$pmw_smoke_dir/orca" --enable speech --debug-file "$pmw_smoke_dir/orca.log" \
  > "$pmw_smoke_dir/orca-process.log" 2>&1 &
pmw_orca_pid=$!
sleep 3
if ! kill -0 "$pmw_orca_pid"; then
  tail -n 25 "$pmw_smoke_dir/orca-process.log"
  exit 1
fi
if ! node scripts/screen-reader-smoke.mjs; then
  tail -n 20 "$pmw_smoke_dir/openbox.log" "$pmw_smoke_dir/orca-process.log"
  exit 1
fi
pmw_search=grep
if command -v rg > /dev/null; then pmw_search=rg; fi
for expected in '乐观值' '最可能值' '工作区名称'; do
  if ! "$pmw_search" -m 1 "SPEECH OUTPUT.*$expected" "$pmw_smoke_dir/orca.log"; then
    tail -n 20 "$pmw_smoke_dir/orca-process.log"
    "$pmw_search" 'SPEECH OUTPUT' "$pmw_smoke_dir/orca.log" | tail -n 20 || true
    exit 1
  fi
done
