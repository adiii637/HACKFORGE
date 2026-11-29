import { getProducer } from '../config/kafka.js';
import crypto from 'crypto';

export const WORKSPACE_EVENTS_TOPIC =
  process.env.WORKSPACE_EVENTS_TOPIC || 'workspace-events';

/**
 * Publish a workspace domain event to the workspace-events Kafka topic.
 * Gracefully degrades if Kafka is unavailable — never re-throws.
 *
 * @param {string} eventType - e.g. TASK_CREATED, TASK_UPDATED, MILESTONE_COMPLETED
 * @param {object} data - { teamId, actorId, taskId?, milestoneId?, ...extra }
 */
export async function publishWorkspaceEvent(eventType, data) {
  const event = {
    eventId: crypto.randomUUID(),
    eventType,
    timestamp: new Date().toISOString(),
    teamId: data.teamId?.toString() || null,
    actorId: data.actorId?.toString() || null,
    taskId: data.taskId?.toString() || null,
    milestoneId: data.milestoneId?.toString() || null,
    recipientId: data.recipientId?.toString() || null,
    metadata: data.metadata || {},
  };

  try {
    const producer = await getProducer();
    if (!producer) {
      console.warn(
        `[KAFKA WARN] Skipping workspace event ${eventType} - producer not available`
      );
      return event;
    }

    await producer.send({
      topic: WORKSPACE_EVENTS_TOPIC,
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

    console.log(
      `[KAFKA EVENT PUBLISHED] ${eventType} (ID: ${event.eventId}) to topic "${WORKSPACE_EVENTS_TOPIC}"`
    );
    return event;
  } catch (err) {
    console.error(
      `[KAFKA ERROR] Failed to publish workspace event ${eventType}:`,
      err.message
    );
    // Graceful degradation: do not re-throw so the HTTP operation remains successful
    return null;
  }
}
