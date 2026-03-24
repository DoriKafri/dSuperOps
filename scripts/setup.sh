#!/bin/bash

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}dSuperOps Development Environment Setup${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Check for required tools
check_requirement() {
    local tool=$1
    local min_version=$2
    local version_cmd=$3

    echo -n "Checking for $tool... "

    if ! command -v "$tool" &> /dev/null; then
        echo -e "${RED}NOT FOUND${NC}"
        echo -e "${RED}Error: $tool is required but not installed.${NC}"
        return 1
    fi

    if [ -n "$version_cmd" ]; then
        local version=$($version_cmd 2>/dev/null || echo "0.0.0")
        echo -e "${GREEN}OK${NC} ($version)"
    else
        echo -e "${GREEN}OK${NC}"
    fi

    return 0
}

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"
check_requirement "node" "20" "node --version" || exit 1
check_requirement "npm" "10" "npm --version" || exit 1
check_requirement "go" "1.22" "go version | cut -d' ' -f3" || exit 1
check_requirement "docker" "" "docker --version" || exit 1
check_requirement "docker-compose" "" "docker-compose --version" || exit 1

echo ""
echo -e "${YELLOW}Installing dependencies...${NC}"
npm install

echo ""
echo -e "${YELLOW}Starting Docker services...${NC}"
docker-compose up -d

echo -e "${YELLOW}Waiting for services to be healthy...${NC}"

# Wait for PostgreSQL
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker exec dsuperops-postgres pg_isready -U postgres &> /dev/null; then
        echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
        break
    fi
    attempt=$((attempt + 1))
    echo "Waiting for PostgreSQL... ($attempt/$max_attempts)"
    sleep 2
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}PostgreSQL failed to start${NC}"
    exit 1
fi

# Wait for Redis
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker exec dsuperops-redis redis-cli ping &> /dev/null; then
        echo -e "${GREEN}✓ Redis is ready${NC}"
        break
    fi
    attempt=$((attempt + 1))
    echo "Waiting for Redis... ($attempt/$max_attempts)"
    sleep 2
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}Redis failed to start${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}Running database migrations...${NC}"
npm run db:migrate

echo ""
echo -e "${YELLOW}Seeding database...${NC}"
npm run db:seed

echo ""
echo -e "${YELLOW}Building Go agent...${NC}"
./scripts/agent-build.sh

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Setup completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}\n"

echo -e "${BLUE}Next steps:${NC}"
echo "1. Start the development server: ${YELLOW}npm run dev${NC}"
echo "2. Open the web app: ${YELLOW}http://localhost:3000${NC}"
echo ""
echo -e "${BLUE}Service URLs:${NC}"
echo "  Web App:     ${YELLOW}http://localhost:3000${NC}"
echo "  API:         ${YELLOW}http://localhost:3000/api${NC}"
echo "  Docs:        ${YELLOW}http://localhost:3000/docs${NC}"
echo "  PostgreSQL:  ${YELLOW}localhost:5432${NC}"
echo "  Redis:       ${YELLOW}localhost:6379${NC}"
echo ""
echo -e "${BLUE}Demo credentials:${NC}"
echo "  Email:    ${YELLOW}admin@demo.dsuperops.local${NC}"
echo "  Password: ${YELLOW}Admin123!${NC}"
echo ""
