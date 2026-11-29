import { Kafka, logLevel } from 'kafkajs';
import crypto from 'crypto';

const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
export const TEAM_EVENTS_TOPIC = process.env.TEAM_EVENTS_TOPIC || 'team-events';

const kafka = new Kafka({
  clientId: 'matching-service',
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
    console.log(`[KAFKA] matching-service producer connected to broker ${KAFKA_BROKER}`);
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
    } catch (err) {
      console.error('[KAFKA WARN] Producer disconnect error:', err.message);
    }
  }
}

/**
 * Standardized mentorship domain event publisher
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
      mentorId: data.mentorId?.toString() || null,
      mentorName: data.mentorName || '',
      leaderId: data.leaderId?.toString() || null,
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
    return null;
  }
}
