#!/bin/bash

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Running database seed...${NC}"

cd "$(dirname "$0")/.."

if [ ! -f "packages/db/seed.ts" ]; then
    echo -e "${RED}Error: seed.ts not found at packages/db/seed.ts${NC}"
    exit 1
fi

# Run the seed script using tsx (TypeScript executor)
if ! npx tsx packages/db/seed.ts; then
    echo -e "${RED}Database seeding failed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Database seeded successfully${NC}"
