#!/usr/bin/env bash
set -euo pipefail

PAUSE="${PAUSE:-0.5}"   # override: PAUSE=0.5 ./run.sh

run() {
  echo
  echo "\$ $1"
  sleep "$PAUSE"
  eval "$1"
  sleep "$PAUSE"
}

run 'echo "test" > test.txt'
run 'git add .'
run 'git commit -m "test"'
run 'printf "\n\n" >> package.json'
run 'git add package.json'
run 'git commit -m "test: append newlines to package.json"'