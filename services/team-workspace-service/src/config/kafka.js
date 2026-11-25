import { Kafka, logLevel } from 'kafkajs';
import crypto from 'crypto';

const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
export const TEAM_EVENTS_TOPIC = process.env.TEAM_EVENTS_TOPIC || 'team-events';

const kafka = new Kafka({
  clientId: 'team-workspace-service',
  brokers: [KAFKA_BROKER],
  logLevel: logLevel.WARN,
  retry: {
    initialRetryTime: 300,
    retries: 5,
  },
});

let producer = null;
let isConnected = false;

export async function getProducer() {
  if (producer && isConnected) {
    return producer;
  }

  if (!producer) {
    producer = kafka.producer({
      allowAutoTopicCreation: true,
    });
  }

  try {
    await producer.connect();
    isConnected = true;
    console.log(`[KAFKA] Producer connected to broker ${KAFKA_BROKER}`);
  } catch (err) {
    console.error(`[KAFKA WARN] Could not connect producer to broker (${err.message})`);
    isConnected = false;
  }

  return producer;
}

export async function disconnectProducer() {
  if (producer && isConnected) {
    try {
      await producer.disconnect();
      isConnected = false;
      console.log('[KAFKA] Producer disconnected cleanly');
    } catch (err) {
      console.error('[KAFKA WARN] Producer disconnect error:', err.message);
    }
  }
}

/**
 * Publish a standardized team domain event.
 * Only call AFTER successful database persistence.
 * If Kafka fails temporarily, logs error without crashing the HTTP request.
 */
export async function publishEvent(eventType, data) {
  const event = {
    eventId: crypto.randomUUID(),
    eventType,
    timestamp: new Date().toISOString(),
    teamId: data.teamId?.toString(),
    actorId: data.actorId?.toString(),
    recipientId: data.recipientId?.toString(),
    metadata: {
      teamName: data.teamName || '',
      requestId: data.requestId?.toString() || null,
      invitationId: data.invitationId?.toString() || null,
      message: data.message || '',
    },
  };

  try {
    const prod = await getProducer();
    if (!prod || !isConnected) {
      console.warn(`[KAFKA WARN] Skipping event ${eventType} - producer not connected`);
      return event;
    }

    await prod.send({
      topic: TEAM_EVENTS_TOPIC,
      messages: [
        {
          key: event.teamId || event.eventId,
          value: JSON.stringify(event),
          headers: {
            eventType: event.eventType,
            eventId: event.eventId,
          },
        },
      ],
    });

    console.log(`[KAFKA EVENT PUBLISHED] ${eventType} (ID: ${event.eventId}) to topic "${TEAM_EVENTS_TOPIC}"`);
    return event;
  } catch (err) {
    console.error(`[KAFKA ERROR] Failed to publish event ${eventType}:`, err.message);
    // Graceful degradation: do not re-throw so the HTTP operation remains successful
    return null;
  }
}
