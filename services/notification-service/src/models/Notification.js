import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    recipientId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'TEAM_CREATED',
        'JOIN_REQUEST_CREATED',
        'JOIN_REQUEST_ACCEPTED',
        'JOIN_REQUEST_REJECTED',
        'TEAM_INVITATION_CREATED',
        'TASK_CREATED',
        'TASK_UPDATED',
        'TASK_STATUS_CHANGED',
        'MILESTONE_COMPLETED',
        'WORKSPACE_UPDATED',
        'MENTORSHIP_REQUEST_CREATED',
        'MENTORSHIP_REQUEST_ACCEPTED',
        'MENTORSHIP_REQUEST_REJECTED',
        'NEW_CHAT_MESSAGE',
        'GENERAL',
      ],
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    relatedEntityId: {
      type: String,
      default: null,
    },
    relatedEntityType: {
      type: String,
      default: 'TEAM',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Optimize retrieval of user's unread / latest notifications
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
