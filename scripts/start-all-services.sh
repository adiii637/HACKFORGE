#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== Terminating any existing service processes on ports 5000-5008 ==="
for port in 5000 5001 5002 5003 5004 5005 5006 5007 5008; do
  pids=$(lsof -ti :$port 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "Killing processes on port $port: $pids"
    kill -9 $pids 2>/dev/null || true
  fi
done
sleep 1

mkdir -p /tmp/hackforge-logs

echo "=== Starting 8 Microservices ==="
SERVICES=(
  "auth-user-service:services/auth-user-service:5001"
  "hackathon-service:services/hackathon-service:5002"
  "team-workspace-service:services/team-workspace-service:5003"
  "matching-service:services/matching-service:5004"
  "notification-service:services/notification-service:5005"
  "chat-service:services/chat-service:5006"
  "ai-orchestration-service:services/ai-orchestration-service:5007"
  "integration-service:services/integration-service:5008"
)

for entry in "${SERVICES[@]}"; do
  IFS=":" read -r name dir port <<< "$entry"
  echo "Starting $name on port $port..."
  (cd "$ROOT_DIR/$dir" && nohup node src/server.js > "/tmp/hackforge-logs/$name.log" 2>&1 &)
done

echo "Waiting for microservices to initialize..."
sleep 3

echo "=== Starting API Gateway ==="
echo "Starting api-gateway on port 5000..."
(cd "$ROOT_DIR/api-gateway" && nohup node src/server.js > "/tmp/hackforge-logs/api-gateway.log" 2>&1 &)
sleep 2

echo "=== Verifying Health of All Services ==="
ALL_HEALTHY=true
for entry in "${SERVICES[@]}"; do
  IFS=":" read -r name dir port <<< "$entry"
  status=$(curl -s -o /dev/null -w "%{http_code}" -m 3 "http://127.0.0.1:$port/health" || true)
  if [ "$status" = "200" ]; then
    echo "  ✅ $name (port $port): HEALTHY (HTTP 200)"
  else
    echo "  ❌ $name (port $port): UNHEALTHY (HTTP $status)"
    ALL_HEALTHY=false
    echo "     Last 5 log lines:"
    tail -n 5 "/tmp/hackforge-logs/$name.log" 2>/dev/null || true
  fi
done

gw_status=$(curl -s -o /dev/null -w "%{http_code}" -m 3 "http://127.0.0.1:5000/health" || true)
if [ "$gw_status" = "200" ]; then
  echo "  ✅ api-gateway (port 5000): HEALTHY (HTTP 200)"
else
  echo "  ❌ api-gateway (port 5000): UNHEALTHY (HTTP $gw_status)"
  ALL_HEALTHY=false
  tail -n 5 "/tmp/hackforge-logs/api-gateway.log" 2>/dev/null || true
fi

if [ "$ALL_HEALTHY" = true ]; then
  echo "🚀 All 8 services and API Gateway are successfully running and healthy!"
  exit 0
else
  echo "⚠️ Some services failed to start properly. Check logs in /tmp/hackforge-logs/"
  exit 1
fi
