import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, KeyRound, Save, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import api from '../../services/api';
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from '../../utils/constants';
import Spinner from '../../components/ui/Spinner';

export default function ProfileSettingsPage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const [showPwd, setShowPwd] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: savingProfile },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      jobTitle: user?.jobTitle || '',
      avatar: user?.avatar || '',
    },
  });

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwd,
    formState: { errors: pwdErrors, isSubmitting: savingPwd },
  } = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    try {
      const { data } = await api.patch('/auth/me', values);
      updateUser(data.user);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    }
  };

  const onChangePassword = async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    try {
      await api.patch('/auth/me/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPwd();
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to change password.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your account details and password.
        </p>
      </div>

      {/* Profile Info */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-brand-indigo" />
            <h2 className="text-base font-semibold text-navy-950 dark:text-white">
              Account Details
            </h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              ROLE_BADGE_CLASSES[user?.role] || ''
            }`}
          >
            {ROLE_LABELS[user?.role] || user?.role}
          </span>
        </div>

        <form onSubmit={handleProfileSubmit(onSaveProfile)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                {...registerProfile('name', {
                  required: 'Name is required',
                  minLength: { value: 2, message: 'At least 2 characters' },
                })}
              />
              {profileErrors.name && (
                <p className="mt-1 text-xs text-status-critical">{profileErrors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Email address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-title"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Job title
              </label>
              <input
                id="profile-title"
                type="text"
                placeholder="e.g. Senior QA Engineer"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                {...registerProfile('jobTitle', { maxLength: 80 })}
              />
            </div>

            <div>
              <label
                htmlFor="profile-avatar"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Avatar URL <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="profile-avatar"
                type="url"
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                {...registerProfile('avatar')}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {savingProfile ? (
                <Spinner size="sm" className="border-white border-t-transparent" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-brand-purple" />
            <h2 className="text-base font-semibold text-navy-950 dark:text-white">
              Change Password
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowPwd((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-950 dark:hover:text-white"
          >
            {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPwd ? 'Hide' : 'Show'}
          </button>
        </div>

        <form onSubmit={handlePwdSubmit(onChangePassword)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="currentPassword"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Current password
            </label>
            <input
              id="currentPassword"
              type={showPwd ? 'text' : 'password'}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...registerPwd('currentPassword', { required: 'Current password is required' })}
            />
            {pwdErrors.currentPassword && (
              <p className="mt-1 text-xs text-status-critical">
                {pwdErrors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                New password
              </label>
              <input
                id="newPassword"
                type={showPwd ? 'text' : 'password'}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                {...registerPwd('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 8, message: 'At least 8 characters' },
                  validate: (val) =>
                    (/[A-Za-z]/.test(val) && /[0-9]/.test(val)) ||
                    'Include at least one letter and one number',
                })}
              />
              {pwdErrors.newPassword && (
                <p className="mt-1 text-xs text-status-critical">{pwdErrors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                type={showPwd ? 'text' : 'password'}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                {...registerPwd('confirmPassword', { required: 'Please confirm your password' })}
              />
              {pwdErrors.confirmPassword && (
                <p className="mt-1 text-xs text-status-critical">
                  {pwdErrors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPwd}
              className="inline-flex items-center gap-2 rounded-xl bg-navy-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-brand-indigo dark:hover:bg-indigo-500"
            >
              {savingPwd ? (
                <Spinner size="sm" className="border-white border-t-transparent" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Update Password
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
