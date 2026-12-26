import { useCallback, useEffect, useState } from 'react';
import { Activity, Play, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';

export default function ApiHealthMonitorPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [monitors, setMonitors] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingId, setCheckingId] = useState(null);

  const [form, setForm] = useState({
    project: '',
    name: '',
    url: '',
    expectedStatus: 200,
    autoBugThreshold: 3,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, pRes] = await Promise.all([api.get('/monitors'), api.get('/projects')]);
      setMonitors(mRes.data.monitors || []);
      setProjects(pRes.data.projects || []);
    } catch {
      showToast('Failed to load API monitors.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/monitors', form);
      setMonitors((prev) => [data.monitor, ...prev]);
      setForm({ project: '', name: '', url: '', expectedStatus: 200, autoBugThreshold: 3 });
      showToast('API monitor registered.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add monitor.', 'error');
    }
  };

  const handleCheck = async (monitorId) => {
    setCheckingId(monitorId);
    try {
      const { data } = await api.post(`/monitors/${monitorId}/check`);
      setMonitors((prev) => prev.map((m) => (m._id === monitorId ? data.monitor : m)));
      if (data.autoCreatedBug) {
        showToast(`Threshold reached — created bug ${data.autoCreatedBug.bugId}.`, 'info');
      } else {
        showToast(
          data.log.ok
            ? `Endpoint UP (${data.log.statusCode}, ${data.log.responseTimeMs}ms)`
            : `Endpoint DOWN: ${data.log.error}`,
          data.log.ok ? 'success' : 'error'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Health check failed.', 'error');
    } finally {
      setCheckingId(null);
    }
  };

  const handleDelete = async (monitorId) => {
    if (!window.confirm('Delete this monitor and its logs?')) return;
    try {
      await api.delete(`/monitors/${monitorId}`);
      setMonitors((prev) => prev.filter((m) => m._id !== monitorId));
      showToast('Monitor deleted.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete monitor.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
          <Activity className="h-6 w-6 text-status-success" />
          API Health Monitor
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Monitor authorized public endpoints. SSRF protection blocks localhost, private networks,
          cloud metadata IPs, and unsafe redirects.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          Only monitor endpoints you own or have explicit permission to probe. Internal/private
          addresses are automatically rejected.
        </span>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900 md:grid-cols-6"
        >
          <select
            required
            value={form.project}
            onChange={(e) => setForm((p) => ({ ...p, project: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
          >
            <option value="">Project...</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Endpoint name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
          />
          <input
            required
            type="url"
            placeholder="https://api.example.com/health"
            value={form.url}
            onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2 dark:border-slate-700 dark:bg-navy-950"
          />
          <input
            type="number"
            min={100}
            max={599}
            value={form.expectedStatus}
            onChange={(e) => setForm((p) => ({ ...p, expectedStatus: Number(e.target.value) }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
            title="Expected HTTP status"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-indigo px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : monitors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-navy-900">
          No API endpoints registered yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {monitors.map((m) => (
            <div
              key={m._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        m.status === 'up'
                          ? 'bg-status-success'
                          : m.status === 'down'
                          ? 'bg-status-critical'
                          : 'bg-slate-400'
                      }`}
                    />
                    <h2 className="truncate text-base font-bold text-navy-950 dark:text-white">
                      {m.name}
                    </h2>
                  </div>
                  <p className="mt-1 truncate font-mono text-xs text-slate-500">{m.url}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={checkingId === m._id}
                    onClick={() => handleCheck(m._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                  >
                    <Play className="h-3.5 w-3.5 text-brand-indigo" />
                    {checkingId === m._id ? 'Checking...' : 'Check'}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(m._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-status-critical"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-surface-light p-2 dark:bg-navy-950">
                  <div className="text-slate-400">Status</div>
                  <div className="font-semibold uppercase">{m.status}</div>
                </div>
                <div className="rounded-lg bg-surface-light p-2 dark:bg-navy-950">
                  <div className="text-slate-400">HTTP Code</div>
                  <div className="font-semibold">{m.lastStatusCode ?? '—'}</div>
                </div>
                <div className="rounded-lg bg-surface-light p-2 dark:bg-navy-950">
                  <div className="text-slate-400">Latency</div>
                  <div className="font-semibold">
                    {m.lastResponseTimeMs != null ? `${m.lastResponseTimeMs}ms` : '—'}
                  </div>
                </div>
              </div>
              {m.lastError && (
                <p className="mt-2.5 text-xs text-status-critical">{m.lastError}</p>
              )}
              <div className="mt-3 flex justify-between text-[11px] text-slate-400">
                <span>Project: {m.project?.name || '—'}</span>
                <span>
                  Last check:{' '}
                  {m.lastCheckedAt ? new Date(m.lastCheckedAt).toLocaleString() : 'Never'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
