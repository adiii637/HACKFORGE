import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    teamId: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: String,
      required: true,
    },
    senderName: {
      type: String,
      default: 'Anonymous',
    },
    content: {
      type: String,
      required: true,
      maxlength: 2000,
      trim: true,
    },
    type: {
      type: String,
      enum: ['TEXT', 'SYSTEM'],
      default: 'TEXT',
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ teamId: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;
