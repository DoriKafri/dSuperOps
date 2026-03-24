# dSuperOps RMM Agent

A lightweight, cross-platform Remote Monitoring and Management (RMM) agent written in Go for the dSuperOps project.

## Features

- **System Monitoring**: Real-time collection of CPU, memory, disk, network, and process metrics
- **Hardware Inventory**: System information, installed software, hardware details
- **Remote Command Execution**: Execute bash, Python, and PowerShell scripts on remote systems
- **Offline Resilience**: Queue telemetry data when server is unavailable
- **Cross-Platform**: Optimized for macOS with support for Linux and Windows
- **WebSocket Control Channel**: Real-time bidirectional communication with RMM server
- **Automatic Registration**: Self-registration with central server
- **Graceful Shutdown**: Proper signal handling (SIGINT, SIGTERM)

## Project Structure

```
agent/
├── main.go                 # Entry point, signal handling, goroutine coordination
├── config/
│   └── config.go           # Configuration loading and saving
├── collector/              # Telemetry collection modules
│   ├── system.go          # OS, hostname, kernel info
│   ├── cpu.go             # CPU metrics and info
│   ├── memory.go          # Memory usage statistics
│   ├── disk.go            # Disk and partition information
│   ├── network.go         # Network interfaces and IP addresses
│   ├── process.go         # Running processes and metrics
│   ├── software.go        # Installed packages/applications
│   └── telemetry.go       # Aggregator that combines all collectors
├── client/                 # Server communication
│   ├── registration.go    # Agent registration endpoint
│   ├── heartbeat.go       # Periodic heartbeat messages
│   ├── telemetry.go       # Telemetry submission
│   └── websocket.go       # WebSocket command listener
├── executor/               # Script execution engine
│   └── script.go          # Execute bash, Python, PowerShell scripts
├── queue/                  # Offline data queuing
│   └── offline.go         # Local queue management for offline scenarios
├── go.mod                 # Go module definition
├── go.sum                 # Go dependencies checksums
├── Dockerfile             # Multi-stage Docker build
└── config.example.json    # Example configuration file
```

## Building

### Local Build

```bash
go mod download
go build -o agent .
```

### Docker Build

```bash
docker build -t dsuperops-agent:latest .
```

## Configuration

Copy `config.example.json` to `config.json` and customize:

```json
{
  "server_url": "http://rmm-server.example.com",
  "device_id": "",
  "tenant_id": "your-tenant-id",
  "heartbeat_interval": "30s",
  "telemetry_interval": "5m",
  "cert_path": "/etc/dsuperops/agent.crt",
  "key_path": "/etc/dsuperops/agent.key",
  "log_level": "info",
  "queue_dir": "./queue"
}
```

**Configuration Parameters:**
- `server_url`: URL of the RMM server (required)
- `device_id`: Unique device identifier (auto-generated on first run)
- `tenant_id`: Tenant/organization identifier (required)
- `heartbeat_interval`: How often to send heartbeats (default: 30s)
- `telemetry_interval`: How often to collect and send telemetry (default: 5m)
- `cert_path`: Path to TLS certificate for HTTPS communication
- `key_path`: Path to TLS private key for HTTPS communication
- `log_level`: Logging verbosity (debug, info, warn, error)
- `queue_dir`: Directory for storing offline telemetry queue

## Running

### Direct Execution

```bash
./agent --config config.json
```

### Docker Execution

```bash
docker run -d \
  --name dsuperops-agent \
  -v /etc/dsuperops:/etc/dsuperops \
  -v /var/log:/var/log \
  dsuperops-agent:latest \
  --config /etc/dsuperops/agent-config.json
```

## API Communication

### Registration Endpoint

**POST** `/api/agent/register`

Request:
```json
{
  "tenant_id": "...",
  "device_id": "...",
  "system": { ... },
  "cpu": { ... },
  "memory": { ... }
}
```

Response:
```json
{
  "success": true,
  "device_id": "uuid-here",
  "message": "Registration successful"
}
```

### Heartbeat Endpoint

**POST** `/api/agent/heartbeat`

Request:
```json
{
  "device_id": "...",
  "tenant_id": "...",
  "timestamp": "2026-03-24T...",
  "status": "online",
  "uptime_seconds": 3600
}
```

### Telemetry Endpoint

**POST** `/api/agent/telemetry`

Request:
```json
{
  "data": {
    "device_id": "...",
    "timestamp": "...",
    "cpu": { ... },
    "memory": { ... },
    "disks": [ ... ],
    "network": [ ... ],
    "os": { ... },
    "uptime_seconds": 3600
  }
}
```

### WebSocket Command Channel

**WS** `/api/agent/ws?device_id=...&tenant_id=...`

Message Format:
```json
{
  "id": "cmd-uuid",
  "type": "execute_script",
  "payload": {
    "language": "bash",
    "content": "echo 'Hello World'",
    "timeout_seconds": 30
  }
}
```

Response Format:
```json
{
  "id": "cmd-uuid",
  "success": true,
  "output": "Hello World\n",
  "duration_seconds": 0.25
}
```

#### Supported Command Types

- `execute_script`: Execute bash/python/powershell scripts
- `collect_telemetry`: Trigger immediate telemetry collection
- `update_agent`: Download and install agent updates
- `restart`: Restart the agent process

## Telemetry Collection

The agent collects the following metrics:

### System Information
- OS type and version
- Hostname and architecture
- Kernel version
- Uptime

### CPU Metrics
- Model name and frequency
- Physical and logical cores
- Current usage percentage

### Memory Metrics
- Total, used, available, and free memory
- Memory usage percentage

### Disk Information
- Mount points and devices
- Total, used, and free space
- Usage percentages
- Filesystem types

### Network Interfaces
- Interface names and status
- IP addresses (IPv4/IPv6)
- MAC addresses

### Process Information (on demand)
- PID, name, executable path
- User and command line
- CPU and memory usage
- Process status

### Installed Software (on demand)
- macOS: scans /Applications
- Linux: dpkg-query or rpm -qa
- Windows: registry query

## Offline Resilience

When the server is unreachable:
1. Telemetry data is written to local JSON files in `queue_dir`
2. Files are named with timestamps (e.g., `telemetry-1234567890.json`)
3. When connection is restored, queued data is replayed in order
4. Successful submissions are removed from queue

## Error Handling

- All endpoints have timeouts (5-10 seconds)
- Failed HTTP requests trigger offline queueing
- WebSocket disconnects trigger exponential backoff reconnection (1s - 5m)
- Script execution has configurable timeouts (default 30s)
- Graceful shutdown waits up to 10 seconds for goroutines

## Logging

The agent uses Go's `log/slog` package for structured logging:

```
INFO RMM Agent starting config_path=config.json
INFO Device ID not found, registering with server server_url=http://... tenant_id=...
INFO Agent registered successfully device_id=abc-123-def
INFO Heartbeat loop started interval=30s
INFO Telemetry loop started interval=5m
INFO Starting command listener
```

Set `log_level` in config to control verbosity:
- `debug`: Verbose logging
- `info`: Informational messages
- `warn`: Warnings and errors
- `error`: Only errors

## Dependencies

- `github.com/gorilla/websocket`: WebSocket client
- `github.com/shirou/gopsutil/v3`: System metrics
- `github.com/google/uuid`: UUID generation

## Platform-Specific Notes

### macOS
- Uses `sysctl` for hardware information
- Uses `system_profiler` for detailed hardware specs
- Scans `/Applications` for installed software
- Supports M1/M2 chips (arm64)

### Linux
- Reads `/etc/os-release` for distribution info
- Uses `dpkg-query` on Debian-based systems
- Falls back to `rpm -qa` on Red Hat-based systems
- Supports both x86_64 and ARM architectures

### Windows
- Uses WMI for system information
- Registry queries for installed software
- PowerShell for script execution
- Supports both 32-bit and 64-bit systems

## Development

### Adding New Collectors

1. Create new file in `collector/` package
2. Define data structure with JSON tags
3. Implement collector function
4. Add to `SystemTelemetry` struct in `telemetry.go`
5. Call from `CollectAll()` or `CollectFull()`

### Adding New Commands

1. Add command type to `Command` struct
2. Implement handler function in `client/websocket.go`
3. Add case to command switch statement
4. Return `CommandResponse` with success/output/error

## Performance

- Heartbeat: minimal overhead (one HTTP request per interval)
- Telemetry: ~100-200ms collection time on modern systems
- Script execution: depends on script complexity
- Memory footprint: ~15-30MB resident set
- CPU usage: <1% idle, <10% during collection

## Security

- Device IDs are UUIDs
- Bearer token authentication for API requests
- Optional TLS certificate support
- Scripts executed in isolated temp files (cleaned after execution)
- No credential storage in config files

## Troubleshooting

### Agent won't register
- Check server URL and network connectivity
- Verify tenant ID is correct
- Check agent logs for detailed errors

### Telemetry not sending
- Check queue directory has sufficient disk space
- Verify server is accessible
- Check firewall rules allow outbound connections

### High CPU/Memory usage
- Reduce `telemetry_interval` to collect less frequently
- Disable process/software collection if not needed
- Check for runaway scripts in command execution

### WebSocket disconnects frequently
- Check network stability
- Increase timeout values if server is slow
- Enable debug logging to see detailed errors

## License

Proprietary - dSuperOps Inc.
