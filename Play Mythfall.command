#!/bin/bash
cd "$(dirname "$0")"
if [ ! -f "dist/index.html" ]; then
  echo "Building Mythfall..."
  npm run build
fi
open "dist/index.html"
