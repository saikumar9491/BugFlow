import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Send, Trash2, Edit3, Check, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/Toast';
import Spinner from '../ui/Spinner';

const TYPE_META = {
  comment: {
    label: 'Comment',
    badge: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  },
  technical_note: {
    label: 'Technical Note',
    badge: 'bg-brand-blue/10 text-brand-blue',
  },
  tester_feedback: {
    label: 'Tester Feedback',
    badge: 'bg-status-success/10 text-status-success',
  },
};

export default function CommentsSection({ bugId, onActivityChange }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [type, setType] = useState(
    user?.role === 'developer'
      ? 'technical_note'
      : user?.role === 'tester'
      ? 'tester_feedback'
      : 'comment'
  );
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/bugs/${bugId}/comments`);
      setComments(data.comments || []);
    } catch {
      showToast('Failed to load comments.', 'error');
    } finally {
      setLoading(false);
    }
  }, [bugId, showToast]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/bugs/${bugId}/comments`, {
        body: body.trim(),
        type,
      });
      setComments((prev) => [...prev, data.comment]);
      setBody('');
      onActivityChange?.();
      showToast('Comment posted.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to post comment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    if (!editText.trim()) return;
    try {
      const { data } = await api.patch(`/bugs/${bugId}/comments/${commentId}`, {
        body: editText.trim(),
      });
      setComments((prev) => prev.map((c) => (c._id === commentId ? data.comment : c)));
      setEditingId(null);
      setEditText('');
      showToast('Comment updated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update comment.', 'error');
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.delete(`/bugs/${bugId}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      showToast('Comment deleted.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete comment.', 'error');
    }
  };

  const allowedTypes =
    user?.role === 'admin'
      ? ['comment', 'technical_note', 'tester_feedback']
      : user?.role === 'developer'
      ? ['comment', 'technical_note']
      : ['comment', 'tester_feedback'];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-950 dark:text-white">
        <MessageSquare className="h-4 w-4 text-brand-indigo" />
        Comments &amp; Notes ({comments.length})
      </h2>

      {loading ? (
        <div className="flex justify-center py-6">
          <Spinner size="md" />
        </div>
      ) : comments.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          No comments yet. Start the discussion below.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {comments.map((c) => {
            const meta = TYPE_META[c.type] || TYPE_META.comment;
            const canManage = user?.role === 'admin' || c.user?._id === user?._id;
            const isEditing = editingId === c._id;

            return (
              <div
                key={c._id}
                className="rounded-xl border border-slate-100 bg-surface-light p-4 dark:border-slate-800 dark:bg-navy-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-navy-950 dark:text-white">
                      {c.user?.name || 'Unknown'}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(c.createdAt).toLocaleString()}
                      {c.editedAt && ' (edited)'}
                    </span>
                  </div>
                  {canManage && !isEditing && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c._id);
                          setEditText(c.body);
                        }}
                        aria-label="Edit comment"
                        className="rounded p-1 text-slate-400 hover:text-brand-indigo"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c._id)}
                        aria-label="Delete comment"
                        className="rounded p-1 text-slate-400 hover:text-status-critical"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2 space-y-2">
                    <textarea
                      rows={2}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(c._id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-indigo px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs dark:border-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                    {c.body}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          {allowedTypes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                type === t
                  ? 'bg-brand-indigo text-white'
                  : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {TYPE_META[t].label}
            </button>
          ))}
        </div>
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment, technical note, or tester feedback..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !body.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-indigo px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Post {TYPE_META[type].label}
          </button>
        </div>
      </form>
    </div>
  );
}
