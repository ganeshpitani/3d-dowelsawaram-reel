#!/bin/sh
cd "$(dirname "$0")" && npx esbuild src/main.jsx --bundle --outfile=dist/bundle.js --format=iife --jsx=automatic --loader:.js=jsx --define:process.env.NODE_ENV='"production"' --minify-syntax --log-level=warning
