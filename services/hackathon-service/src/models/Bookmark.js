import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const bookmarkSchema = new Schema(
  {
    userId: {
      type: String,
      required: [true, 'User ID is required for bookmark'],
      index: true,
    },
    hackathonId: {
      type: Schema.Types.ObjectId,
      ref: 'Hackathon',
      required: [true, 'Hackathon ID is required for bookmark'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate bookmarks for the same user and hackathon
bookmarkSchema.index({ userId: 1, hackathonId: 1 }, { unique: true });

const Bookmark = model('Bookmark', bookmarkSchema);

export default Bookmark;
