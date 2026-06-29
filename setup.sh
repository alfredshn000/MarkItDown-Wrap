#!/bin/bash
# MarkItDown - One-time setup
set -e
cd "$(dirname "$0")"

echo "MarkItDown - Setup"
echo "=================="

# Check Python
if ! command -v python3 &>/dev/null; then
    echo "Error: python3 not found. Install Python 3.10+ first."
    exit 1
fi

# Create venv
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Install dependencies
echo "Installing dependencies..."
source venv/bin/activate
pip install -q -r requirements.txt

echo ""
echo "Setup complete! Run ./run.sh to start."
