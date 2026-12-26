import mongoose from 'mongoose';

const aiAnalysisSchema = new mongoose.Schema(
  {
    bug: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bug',
      default: null,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    input: {
      errorMessage: { type: String, default: '' },
      stackTrace: { type: String, default: '' },
      description: { type: String, default: '' },
      codeSnippet: { type: String, default: '' },
      language: { type: String, default: '' },
      framework: { type: String, default: '' },
    },
    result: {
      errorExplanation: { type: String, default: '' },
      rootCauses: { type: [String], default: [] },
      suggestedSolutions: { type: [String], default: [] },
      recommendedCode: { type: String, default: '' },
      suggestedSeverity: { type: String, default: '' },
      suggestedPriority: { type: String, default: '' },
      debuggingSteps: { type: [String], default: [] },
      recommendedTestCases: { type: [String], default: [] },
      potentialSideEffects: { type: [String], default: [] },
    },
    provider: {
      type: String,
      default: '',
    },
    model: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['completed', 'failed'],
      default: 'completed',
    },
    errorMessage: {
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

aiAnalysisSchema.index({ bug: 1, createdAt: -1 });
aiAnalysisSchema.index({ user: 1, createdAt: -1 });

export const AIAnalysis =
  mongoose.models.AIAnalysis || mongoose.model('AIAnalysis', aiAnalysisSchema);
export default AIAnalysis;
