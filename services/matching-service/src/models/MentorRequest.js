import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const mentorRequestSchema = new Schema(
  {
    teamId: { type: String, required: true, index: true },
    teamName: { type: String, default: '' },
    leaderId: { type: String, required: true },
    mentorId: { type: String, required: true, index: true },
    mentorName: { type: String, default: '' },
    message: { type: String, default: '' },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    domain: { type: String, default: '' },
  },
  { timestamps: true }
);

const MentorRequest = model('MentorRequest', mentorRequestSchema);

export default MentorRequest;
