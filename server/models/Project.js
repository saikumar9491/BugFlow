import mongoose from 'mongoose';

export const PROJECT_CATEGORIES = [
  'Web App',
  'Mobile App',
  'API / Backend',
  'Desktop',
  'DevOps / Cloud',
  'Other',
];

export const PROJECT_STATUSES = [
  'Planning',
  'Active',
  'On Hold',
  'Completed',
  'Archived',
];

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    projectRole: {
      type: String,
      enum: ['manager', 'developer', 'tester'],
      default: 'developer',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      maxlength: [2000, 'Project description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      enum: PROJECT_CATEGORIES,
      default: 'Web App',
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'Active',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    repositoryUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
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

projectSchema.index({ owner: 1 });
projectSchema.index({ 'members.user': 1 });
projectSchema.index({ status: 1 });
projectSchema.index({ name: 'text', description: 'text' });

export const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);
export default Project;
