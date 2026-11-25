import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const milestoneSchema = new Schema(
  {
    teamId: {
      type: String,
      required: [true, 'Team ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Milestone title is required'],
      trim: true,
      maxlength: [200, 'Milestone title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      default: '',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
      default: 'PENDING',
    },
    linkedTasks: {
      type: [Schema.Types.ObjectId],
      ref: 'Task',
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Milestone = model('Milestone', milestoneSchema);

export default Milestone;
