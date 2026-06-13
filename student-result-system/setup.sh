#!/bin/bash

echo ""
echo "================================================"
echo "  EduTrack — Student Result Management System"
echo "  Auto Setup Script (Mac/Linux)"
echo "================================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check Node.js
echo "[1/6] Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}ERROR: Node.js is NOT installed!${NC}"
    echo "Download it from: https://nodejs.org"
    exit 1
fi
echo -e "${GREEN}  Node.js $(node --version) found${NC}"
echo ""

# Install nodemon globally
echo "[2/6] Installing nodemon globally..."
npm install -g nodemon --silent
if [ $? -eq 0 ]; then
    echo -e "${GREEN}  nodemon installed${NC}"
else
    echo -e "${YELLOW}  nodemon install had issues, continuing...${NC}"
fi
echo ""

# Install backend
echo "[3/6] Installing backend dependencies..."
cd backend
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Backend npm install failed!${NC}"
    exit 1
fi
echo -e "${GREEN}  Backend packages installed${NC}"
echo ""

# Create .env
echo "[4/6] Setting up .env file..."
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${GREEN}  .env file created from template${NC}"
    echo ""
    echo -e "${YELLOW}  *** IMPORTANT: Open backend/.env and fill in: ***"
    echo "      MONGO_URI=your_mongodb_atlas_connection_string"
    echo -e "      JWT_SECRET=any_random_32_character_string${NC}"
    echo ""
else
    echo "  .env already exists, skipping"
fi
echo ""

# Install frontend
echo "[5/6] Installing frontend dependencies..."
cd ../frontend
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Frontend npm install failed!${NC}"
    exit 1
fi
echo -e "${GREEN}  Frontend packages installed${NC}"
echo ""

cd ..

echo "[6/6] Setup Complete!"
echo ""
echo "================================================"
echo -e "${GREEN}  SETUP FINISHED SUCCESSFULLY!${NC}"
echo "================================================"
echo ""
echo "NEXT STEPS:"
echo ""
echo "  1. Open backend/.env and set your MONGO_URI"
echo "     (Get it free from: https://mongodb.com/atlas)"
echo ""
echo "  2. Seed demo data (optional):"
echo "     cd backend && node utils/seed.js"
echo ""
echo "  3. Start the project:"
echo "     bash start.sh"
echo ""
echo "================================================"
