#!/bin/bash

echo ""
echo "================================================"
echo "  EduTrack — Starting Development Servers"
echo "================================================"
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

# Check .env
if [ ! -f "backend/.env" ]; then
    echo -e "${RED}ERROR: backend/.env not found! Run setup.sh first.${NC}"
    exit 1
fi

# Check node_modules
if [ ! -d "backend/node_modules" ]; then
    echo -e "${RED}ERROR: Backend not installed! Run setup.sh first.${NC}"
    exit 1
fi

if [ ! -d "frontend/node_modules" ]; then
    echo -e "${RED}ERROR: Frontend not installed! Run setup.sh first.${NC}"
    exit 1
fi

echo -e "${GREEN}Starting Backend on http://localhost:5000 ...${NC}"

# Start backend in background
cd backend && npm run dev &
BACKEND_PID=$!
cd ..

sleep 3

echo -e "${GREEN}Starting Frontend on http://localhost:3000 ...${NC}"

# Start frontend in background
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

sleep 4

echo ""
echo -e "${GREEN}Both servers are running!${NC}"
echo "  Backend:  http://localhost:5000"
echo "  Frontend: http://localhost:3000"
echo ""
echo "Opening in browser..."

# Open browser (Mac)
if [[ "$OSTYPE" == "darwin"* ]]; then
    open http://localhost:3000
# Open browser (Linux)
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    xdg-open http://localhost:3000 2>/dev/null || echo "Open http://localhost:3000 in your browser"
fi

echo ""
echo "Login Credentials:"
echo "  Admin:   admin@school.com        / Admin@1234"
echo "  Teacher: priya.sharma@school.com / Teacher@1234"
echo "  Student: arjun.mehta@student.com / Student@1234"
echo ""
echo "Press Ctrl+C to stop both servers."
echo ""

# Keep running until Ctrl+C
wait $BACKEND_PID $FRONTEND_PID
