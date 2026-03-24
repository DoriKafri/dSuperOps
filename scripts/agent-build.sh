#!/bin/bash

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Building dSuperOps Agent...${NC}"

AGENT_DIR="packages/agent"

if [ ! -d "$AGENT_DIR" ]; then
    echo -e "${RED}Error: Agent directory not found at $AGENT_DIR${NC}"
    exit 1
fi

cd "$AGENT_DIR"

# Check if go.mod exists
if [ ! -f "go.mod" ]; then
    echo -e "${RED}Error: go.mod not found in $AGENT_DIR${NC}"
    exit 1
fi

BUILD_DIR="bin"
mkdir -p "$BUILD_DIR"

echo -e "${YELLOW}Building for macOS (Intel - amd64)...${NC}"
GOOS=darwin GOARCH=amd64 CGO_ENABLED=0 go build -ldflags="-s -w" -o "$BUILD_DIR/dsuperops-agent-darwin-amd64" .
echo -e "${GREEN}✓ Built: $BUILD_DIR/dsuperops-agent-darwin-amd64${NC}"

echo -e "${YELLOW}Building for macOS (ARM64)...${NC}"
GOOS=darwin GOARCH=arm64 CGO_ENABLED=0 go build -ldflags="-s -w" -o "$BUILD_DIR/dsuperops-agent-darwin-arm64" .
echo -e "${GREEN}✓ Built: $BUILD_DIR/dsuperops-agent-darwin-arm64${NC}"

echo -e "${YELLOW}Building for Linux (x86_64)...${NC}"
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -ldflags="-s -w" -o "$BUILD_DIR/dsuperops-agent-linux-amd64" .
echo -e "${GREEN}✓ Built: $BUILD_DIR/dsuperops-agent-linux-amd64${NC}"

echo -e "${YELLOW}Building for Linux (ARM64)...${NC}"
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -ldflags="-s -w" -o "$BUILD_DIR/dsuperops-agent-linux-arm64" .
echo -e "${GREEN}✓ Built: $BUILD_DIR/dsuperops-agent-linux-arm64${NC}"

echo -e "${YELLOW}Building for Windows (x86_64)...${NC}"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -ldflags="-s -w" -o "$BUILD_DIR/dsuperops-agent-windows-amd64.exe" .
echo -e "${GREEN}✓ Built: $BUILD_DIR/dsuperops-agent-windows-amd64.exe${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Agent built successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}Binaries available in: ${YELLOW}$AGENT_DIR/$BUILD_DIR/${NC}"
