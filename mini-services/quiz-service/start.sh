#!/bin/bash
# Keep quiz-service running
cd "$(dirname "$0")"
while true; do
  echo "[$(date)] Starting quiz-service..."
  bun index.ts
  echo "[$(date)] quiz-service exited, restarting in 2s..."
  sleep 2
done