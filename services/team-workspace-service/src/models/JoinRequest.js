import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const joinRequestSchema = new Schema(
  {
    teamId: {
      type: Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Team ID is required'],
      index: true,
    },
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      index: true,
    },
    message: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
        message: 'Status must be PENDING, ACCEPTED, REJECTED, or CANCELLED',
      },
      default: 'PENDING',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
joinRequestSchema.index({ teamId: 1, userId: 1, status: 1 });
joinRequestSchema.index({ userId: 1, status: 1 });

const JoinRequest = model('JoinRequest', joinRequestSchema);

export default JoinRequest;
