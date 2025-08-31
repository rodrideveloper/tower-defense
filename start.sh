#!/bin/bash

echo "🏰 Starting Tower Defense Local Server..."
echo ""

# Check if Python is available
if command -v python3 &> /dev/null; then
    echo "Using Python 3 to serve files..."
    echo "🌐 Game will be available at: http://localhost:8000"
    echo "🎮 Open your browser and go to the URL above"
    echo ""
    echo "Press Ctrl+C to stop the server"
    echo ""
    python3 -m http.server 8000
elif command -v python &> /dev/null; then
    echo "Using Python 2 to serve files..."
    echo "🌐 Game will be available at: http://localhost:8000"
    echo "🎮 Open your browser and go to the URL above"
    echo ""
    echo "Press Ctrl+C to stop the server"
    echo ""
    python -m SimpleHTTPServer 8000
else
    echo "❌ Python not found!"
    echo "Please install Python or use another web server"
    echo ""
    echo "Alternative: If you have Node.js installed, run:"
    echo "  npx serve ."
    echo ""
    echo "Or use any other static file server"
fi
