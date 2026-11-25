import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const teamInvitationSchema = new Schema(
  {
    teamId: {
      type: Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Team ID is required'],
      index: true,
    },
    inviterId: {
      type: String,
      required: [true, 'Inviter ID is required'],
      index: true,
    },
    inviteeId: {
      type: String,
      required: [true, 'Invitee ID is required'],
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
teamInvitationSchema.index({ teamId: 1, inviteeId: 1, status: 1 });
teamInvitationSchema.index({ inviteeId: 1, status: 1 });

const TeamInvitation = model('TeamInvitation', teamInvitationSchema);

export default TeamInvitation;
