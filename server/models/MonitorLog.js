import mongoose from 'mongoose';

const monitorLogSchema = new mongoose.Schema(
  {
    monitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Monitor',
      required: true,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    responseTimeMs: {
      type: Number,
      default: null,
    },
    ok: {
      type: Boolean,
      required: true,
    },
    error: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

monitorLogSchema.index({ monitor: 1, createdAt: -1 });

export const MonitorLog =
  mongoose.models.MonitorLog || mongoose.model('MonitorLog', monitorLogSchema);
export default MonitorLog;
