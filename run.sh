#!/bin/bash
# MarkItDown - Launch
set -e
cd "$(dirname "$0")"

# Auto-setup if venv missing
if [ ! -d "venv" ]; then
    echo "First run - setting up..."
    bash setup.sh
fi

source venv/bin/activate
python3 app.py
