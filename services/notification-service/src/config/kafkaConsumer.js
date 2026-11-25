import { Kafka, logLevel } from 'kafkajs';
import { config } from './env.js';
import { Notification } from '../models/Notification.js';
import { logger } from '../utils/logger.js';

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: [config.kafkaBroker],
  logLevel: logLevel.WARN,
  retry: {
    initialRetryTime: 300,
    retries: 5,
  },
});

let consumer = null;
let isConnected = false;

function buildNotificationData(event) {
  const { eventType, recipientId, actorId, teamId, metadata = {} } = event;
  const teamName = metadata.teamName || 'Team';

  switch (eventType) {
    case 'TEAM_CREATED':
      return {
        recipientId: recipientId || actorId,
        title: 'Team Created',
        message: `Your team "${teamName}" was created successfully.`,
      };
    case 'JOIN_REQUEST_CREATED':
      return {
        recipientId,
        title: 'New Join Request',
        message: `A developer requested to join your team "${teamName}".`,
      };
    case 'JOIN_REQUEST_ACCEPTED':
      return {
        recipientId,
        title: 'Join Request Accepted 🎉',
        message: `Congratulations! You have been accepted into team "${teamName}".`,
      };
    case 'JOIN_REQUEST_REJECTED':
      return {
        recipientId,
        title: 'Join Request Declined',
        message: `Your request to join team "${teamName}" was not accepted.`,
      };
    case 'TEAM_INVITATION_CREATED':
      return {
        recipientId,
        title: 'Team Invitation Received 📩',
        message: `You have been invited to join team "${teamName}".`,
      };
    default:
      return {
        recipientId: recipientId || actorId,
        title: 'Notification',
        message: metadata.message || `Event received: ${eventType}`,
      };
  }
}

async function ensureTopicExists() {
  const admin = kafka.admin();
  try {
    await admin.connect();
    const topics = await admin.listTopics();
    if (!topics.includes(config.teamEventsTopic)) {
      await admin.createTopics({
        topics: [{ topic: config.teamEventsTopic, numPartitions: 1, replicationFactor: 1 }],
        waitForLeaders: true,
      });
      logger.info(`[KAFKA ADMIN] Created topic "${config.teamEventsTopic}"`);
    }
  } catch (err) {
    logger.warn(`[KAFKA ADMIN WARN] Could not ensure topic: ${err.message}`);
  } finally {
    try {
      await admin.disconnect();
    } catch {}
  }
}

export async function startConsumer() {
  if (consumer && isConnected) {
    return consumer;
  }

  await ensureTopicExists();

  consumer = kafka.consumer({
    groupId: 'notification-service-group',
    allowAutoTopicCreation: true,
  });

  try {
    await consumer.connect();
    isConnected = true;
    logger.info(`[KAFKA] Consumer connected to broker ${config.kafkaBroker}`);

    await consumer.subscribe({
      topic: config.teamEventsTopic,
      fromBeginning: false,
    });
    logger.info(`[KAFKA] Subscribed to topic "${config.teamEventsTopic}"`);

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const rawValue = message.value?.toString();
          if (!rawValue) return;

          const event = JSON.parse(rawValue);
          const { eventId, eventType, teamId, metadata } = event;

          if (!eventId) {
            logger.warn('[KAFKA WARN] Skipping event without eventId');
            return;
          }

          // Idempotency check: avoid duplicate notifications on consumer replay
          const existing = await Notification.findOne({ eventId });
          if (existing) {
            logger.info(`[KAFKA IDEMPOTENT] Event ${eventId} already processed, skipping`);
            return;
          }

          const notificationData = buildNotificationData(event);
          if (!notificationData.recipientId) {
            logger.warn(`[KAFKA WARN] Event ${eventType} has no recipientId, skipping`);
            return;
          }

          const notification = await Notification.create({
            eventId,
            recipientId: notificationData.recipientId,
            type: eventType,
            title: notificationData.title,
            message: notificationData.message,
            relatedEntityId: teamId || null,
            relatedEntityType: 'TEAM',
            metadata: metadata || {},
          });

          logger.info(
            `[KAFKA PROCESSED] Event ${eventType} -> Notification ${notification._id} created for recipient ${notificationData.recipientId}`
          );
        } catch (msgErr) {
          logger.error(`[KAFKA ERROR] Error processing message: ${msgErr.message}`, msgErr);
        }
      },
    });
  } catch (err) {
    logger.error(`[KAFKA CONSUMER ERROR] Could not connect or subscribe: ${err.message}`, err);
    isConnected = false;
  }

  return consumer;
}

export async function stopConsumer() {
  if (consumer && isConnected) {
    try {
      await consumer.disconnect();
      isConnected = false;
      logger.info('[KAFKA] Consumer disconnected cleanly');
    } catch (err) {
      logger.error(`[KAFKA WARN] Consumer disconnect error: ${err.message}`);
    }
  }
}
