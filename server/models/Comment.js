import mongoose from 'mongoose';

export const COMMENT_TYPES = ['comment', 'technical_note', 'tester_feedback'];

const commentSchema = new mongoose.Schema(
  {
    bug: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bug',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [4000, 'Comment cannot exceed 4000 characters'],
    },
    type: {
      type: String,
      enum: COMMENT_TYPES,
      default: 'comment',
    },
    editedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

commentSchema.index({ bug: 1, createdAt: 1 });

export const Comment =
  mongoose.models.Comment || mongoose.model('Comment', commentSchema);
export default Comment;
