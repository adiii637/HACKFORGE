#!/usr/bin/env bash
# ==============================================================================
# HACKFORGE - KAFKA TOPICS INITIALIZATION SCRIPT
# Ensures all required event topics exist with appropriate partitions
# ==============================================================================

set -e

BOOTSTRAP_SERVER="${KAFKA_BOOTSTRAP_SERVER:-localhost:9092}"
PARTITIONS="${KAFKA_TOPIC_PARTITIONS:-1}"
REPLICATION="${KAFKA_TOPIC_REPLICATION:-1}"

TOPICS=(
  "team-events"
  "workspace-events"
)

echo "Connecting to Kafka broker at: $BOOTSTRAP_SERVER"

for TOPIC in "${TOPICS[@]}"; do
  echo "Checking topic: $TOPIC..."
  if docker exec hackforge-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list 2>/dev/null | grep -q "^$TOPIC$"; then
    echo "  Topic '$TOPIC' already exists."
  else
    echo "  Creating topic '$TOPIC' (partitions: $PARTITIONS, replication: $REPLICATION)..."
    docker exec hackforge-kafka /opt/kafka/bin/kafka-topics.sh \
      --bootstrap-server localhost:9092 \
      --create \
      --topic "$TOPIC" \
      --partitions "$PARTITIONS" \
      --replication-factor "$REPLICATION"
    echo "  Topic '$TOPIC' created successfully."
  fi
done

echo ""
echo "Current Kafka Topics on Cluster:"
docker exec hackforge-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list
echo ""
echo "Kafka topics initialization complete."
