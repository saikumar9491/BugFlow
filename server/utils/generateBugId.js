import Counter from '../models/Counter.js';

export async function generateBugId() {
  const counter = await Counter.findByIdAndUpdate(
    'bugId',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(counter.seq).padStart(3, '0');
  return `BUG-${padded}`;
}
