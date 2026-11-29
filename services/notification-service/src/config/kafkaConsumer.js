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
    case 'TASK_CREATED':
      return {
        recipientId: recipientId || actorId,
        title: 'Task Created 📋',
        message: metadata.assignedTo && metadata.assignedTo === recipientId
          ? `You were assigned to task "${metadata.title || 'New Task'}" in team "${teamName}".`
          : `New task "${metadata.title || 'New Task'}" was created in team "${teamName}".`,
      };
    case 'TASK_UPDATED':
      return {
        recipientId: recipientId || actorId,
        title: 'Task Updated ✏️',
        message: `Task "${metadata.title || 'Task'}" in team "${teamName}" was updated.`,
      };
    case 'TASK_STATUS_CHANGED':
      return {
        recipientId: recipientId || actorId,
        title: 'Task Status Updated 🔄',
        message: `Task "${metadata.title || 'Task'}" in team "${teamName}" moved to ${metadata.newStatus || 'new status'}.`,
      };
    case 'MILESTONE_COMPLETED':
      return {
        recipientId: recipientId || actorId,
        title: 'Milestone Completed 🏆',
        message: `Milestone "${metadata.title || 'Milestone'}" was completed in team "${teamName}"!`,
      };
    case 'WORKSPACE_UPDATED':
      return {
        recipientId: recipientId || actorId,
        title: 'Workspace Updated ⚙️',
        message: `Project workspace for team "${teamName}" was updated.`,
      };
    case 'MENTORSHIP_REQUEST_CREATED':
      return {
        recipientId,
        title: 'New Mentorship Request 🎓',
        message: `Team "${teamName}" requested your mentorship.`,
      };
    case 'MENTORSHIP_REQUEST_ACCEPTED':
      return {
        recipientId,
        title: 'Mentorship Request Accepted 🤝',
        message: `${metadata.mentorName || 'Your requested mentor'} accepted mentorship for team "${teamName}".`,
      };
    case 'MENTORSHIP_REQUEST_REJECTED':
      return {
        recipientId,
        title: 'Mentorship Request Declined',
        message: `${metadata.mentorName || 'The mentor'} is unable to mentor team "${teamName}" at this time.`,
      };
    case 'NEW_CHAT_MESSAGE':
      return {
        recipientId,
        title: `Message in "${teamName}" 💬`,
        message: `${metadata.senderName || 'Teammate'}: ${metadata.contentSnippet || 'Sent a message'}`,
      };
    default:
      return {
        recipientId: recipientId || actorId,
        title: 'Notification',
        message: metadata.message || `Event received: ${eventType}`,
      };
  }
}

async function ensureTopicsExist() {
  const admin = kafka.admin();
  try {
    await admin.connect();
    const existingTopics = await admin.listTopics();
    const topicsToCreate = [config.teamEventsTopic, config.workspaceEventsTopic]
      .filter((t) => !existingTopics.includes(t))
      .map((topic) => ({ topic, numPartitions: 1, replicationFactor: 1 }));

    if (topicsToCreate.length > 0) {
      await admin.createTopics({
        topics: topicsToCreate,
        waitForLeaders: true,
      });
      logger.info(`[KAFKA ADMIN] Created topics: ${topicsToCreate.map((t) => t.topic).join(', ')}`);
    }
  } catch (err) {
    logger.warn(`[KAFKA ADMIN WARN] Could not ensure topics: ${err.message}`);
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

  await ensureTopicsExist();

  consumer = kafka.consumer({
    groupId: 'notification-service-group',
    allowAutoTopicCreation: true,
  });

  try {
    await consumer.connect();
    isConnected = true;
    logger.info(`[KAFKA] Consumer connected to broker ${config.kafkaBroker}`);

    await consumer.subscribe({
      topics: [config.teamEventsTopic, config.workspaceEventsTopic],
      fromBeginning: false,
    });
    logger.info(`[KAFKA] Subscribed to topics: "${config.teamEventsTopic}", "${config.workspaceEventsTopic}"`);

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

          let relatedEntityType = 'TEAM';
          let relatedEntityId = teamId || null;
          if (eventType.startsWith('TASK_')) {
            relatedEntityType = 'TASK';
            relatedEntityId = event.taskId || teamId || null;
          } else if (eventType.startsWith('MILESTONE_')) {
            relatedEntityType = 'MILESTONE';
            relatedEntityId = event.milestoneId || teamId || null;
          } else if (eventType.startsWith('WORKSPACE_')) {
            relatedEntityType = 'WORKSPACE';
            relatedEntityId = teamId || null;
          } else if (eventType.startsWith('MENTORSHIP_')) {
            relatedEntityType = 'MENTORSHIP';
            relatedEntityId = metadata.requestId || teamId || null;
          } else if (eventType === 'NEW_CHAT_MESSAGE') {
            relatedEntityType = 'CHAT';
            relatedEntityId = teamId || null;
          }

          const notification = await Notification.create({
            eventId,
            recipientId: notificationData.recipientId,
            type: eventType,
            title: notificationData.title,
            message: notificationData.message,
            relatedEntityId,
            relatedEntityType,
            metadata: metadata || {},
          });

          logger.info(
            `[KAFKA PROCESSED] Event ${eventType} (${topic}) -> Notification ${notification._id} created for recipient ${notificationData.recipientId}`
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
