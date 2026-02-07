# NoteVerse Monitoring Stack

## Overview

This directory contains the monitoring configuration for NoteVerse using Prometheus and Grafana.

## Components

- **Prometheus**: Time-series database for metrics collection
- **Grafana**: Metrics visualization and dashboards
- **App Metrics**: Custom application metrics exported via `/metrics` endpoint

## Quick Start

```bash
# Start all services including monitoring
docker-compose up -d

# Access Grafana Dashboard
open http://localhost:3000
# Default credentials: admin / admin

# Access Prometheus UI
open http://localhost:9090

# View raw metrics
curl http://localhost:3001/metrics
```

## Available Metrics

### HTTP Metrics
- `http_request_duration_seconds` - Request duration histogram
- `http_requests_total` - Total HTTP requests counter
- `http_request_size_bytes` - Request size histogram
- `http_response_size_bytes` - Response size histogram

### Node.js Metrics
- `nodejs_heap_size_total_bytes` - Total heap size
- `nodejs_heap_size_used_bytes` - Used heap size
- `nodejs_external_memory_bytes` - External memory
- `nodejs_eventloop_lag_seconds` - Event loop lag

### Custom Application Metrics
- `noteverse_notes_total` - Total number of notes
- `noteverse_users_total` - Total number of users
- `noteverse_database_query_duration_seconds` - Database query duration

## Configuration Files

- `prometheus.yml` - Prometheus scrape configuration
- `grafana/datasources/prometheus.yml` - Grafana datasource config
- `grafana/dashboards/dashboard.yml` - Dashboard provisioning config

## Health Checks

All services include health checks:
- App: `http://localhost:3001/health`
- Prometheus: `http://localhost:9090/-/healthy`
- Grafana: `http://localhost:3000/api/health`

## Data Retention

- Prometheus: 15 days (configurable in docker-compose.yml)
- Grafana: Persistent storage via Docker volumes

## Troubleshooting

```bash
# Check Prometheus targets
open http://localhost:9090/targets

# Check Grafana logs
docker logs noteverse-grafana

# Check Prometheus logs
docker logs noteverse-prometheus

# Verify metrics endpoint
curl http://localhost:3001/metrics
```

## Production Recommendations

1. **Security**: Change default Grafana password
2. **Persistence**: Ensure volumes are backed up
3. **Retention**: Adjust based on storage capacity
4. **Alerts**: Configure Prometheus alerting rules
5. **SSL/TLS**: Add reverse proxy (nginx/traefik) for HTTPS
