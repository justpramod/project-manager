import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getImageUrl } from '../utils/getImageUrl';
import EditAvatarModal from '../components/ui/EditAvatarModal';

const preferenceDefaults = {
    emailNotifications: true,
    taskReminders: true,
    workspaceUpdates: true,
    compactTasks: false,
};

const Toggle = ({ checked, onChange, label }) => (
    <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-indigo-600' : 'bg-slate-300'}`}
    >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
);

const Settings = () => {
    const { user, logout, updateAvatarUrl } = useAuth();
    const navigate = useNavigate();
    const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
    const [savedMessage, setSavedMessage] = useState('');
    const [preferences, setPreferences] = useState(preferenceDefaults);

    useEffect(() => {
        try {
            const stored = JSON.parse(localStorage.getItem('projectManagerPreferences') || '{}');
            setPreferences({ ...preferenceDefaults, ...stored });
        } catch {
            setPreferences(preferenceDefaults);
        }
    }, []);

    useEffect(() => {
        if (!savedMessage) return;
        const timeout = window.setTimeout(() => setSavedMessage(''), 2500);
        return () => window.clearTimeout(timeout);
    }, [savedMessage]);

    const updatePreference = (key, value) => {
        setPreferences((current) => {
            const updated = { ...current, [key]: value };
            localStorage.setItem('projectManagerPreferences', JSON.stringify(updated));
            setSavedMessage('Preferences saved');
            return updated;
        });
    };

    const handleAvatarSuccess = (newAvatarUrl) => {
        updateAvatarUrl(newAvatarUrl);
        setIsAvatarModalOpen(false);
        setSavedMessage('Profile photo updated');
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const preferencesList = [
        { key: 'emailNotifications', title: 'Email notifications', description: 'Receive important account and project updates by email.' },
        { key: 'taskReminders', title: 'Task reminders', description: 'Get reminded when tasks are due or their status changes.' },
        { key: 'workspaceUpdates', title: 'Workspace activity', description: 'Stay informed when members or projects are updated.' },
        { key: 'compactTasks', title: 'Compact task view', description: 'Show more tasks on screen with a denser card layout.' },
    ];

    return (
        <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-7 lg:px-9">
            <div className="mx-auto max-w-6xl">
                <header className="mb-6">
                    <p className="mb-1 text-sm font-medium text-indigo-600">Account</p>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
                    <p className="mt-2 text-sm text-slate-500">Manage your profile, project preferences, and account session.</p>
                </header>

                {savedMessage && (
                    <div className="fixed right-6 top-20 z-40 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-700 shadow-lg">
                        {savedMessage}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
                    <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex flex-col items-center border-b border-slate-100 px-6 py-7">
                            <img
                                src={getImageUrl(user?.avatarUrl)}
                                alt={user?.username || 'Profile'}
                                className="h-24 w-24 rounded-full border-4 border-slate-100 object-cover"
                            />
                            <h2 className="mt-4 text-lg font-semibold text-slate-900">{user?.username || 'Project member'}</h2>
                            <p className="mt-1 max-w-full truncate text-sm text-slate-500">{user?.email}</p>
                            <button
                                type="button"
                                onClick={() => setIsAvatarModalOpen(true)}
                                className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                                Change photo
                            </button>
                        </div>
                        <div className="px-5 py-4">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-500">Account status</span>
                                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Active</span>
                            </div>
                        </div>
                    </aside>

                    <div className="space-y-6">
                        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-6 py-5">
                                <h2 className="font-semibold text-slate-900">Profile information</h2>
                                <p className="mt-1 text-sm text-slate-500">Your account details are used across workspaces and projects.</p>
                            </div>
                            <div className="grid gap-5 px-6 py-6 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">Username</label>
                                    <input
                                        value={user?.username || ''}
                                        readOnly
                                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
                                    <input
                                        value={user?.email || ''}
                                        readOnly
                                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none"
                                    />
                                </div>
                            </div>
                        </section>

                        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-6 py-5">
                                <h2 className="font-semibold text-slate-900">Notifications & appearance</h2>
                                <p className="mt-1 text-sm text-slate-500">Choose how the project manager keeps you up to date.</p>
                            </div>
                            <div className="divide-y divide-slate-100 px-6">
                                {preferencesList.map((item) => (
                                    <div key={item.key} className="flex items-center justify-between gap-6 py-5">
                                        <div>
                                            <p className="text-sm font-medium text-slate-800">{item.title}</p>
                                            <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                                        </div>
                                        <Toggle
                                            checked={preferences[item.key]}
                                            onChange={(value) => updatePreference(item.key, value)}
                                            label={item.title}
                                        />
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 px-6 py-5">
                                <h2 className="font-semibold text-slate-900">Session</h2>
                            </div>
                            <div className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm font-medium text-slate-800">Sign out of this device</p>
                                    <p className="mt-1 text-sm text-slate-500">End your current session and return to the login page.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                                >
                                    Sign out
                                </button>
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            <EditAvatarModal
                isOpen={isAvatarModalOpen}
                onClose={() => setIsAvatarModalOpen(false)}
                onSuccess={handleAvatarSuccess}
            />
        </main>
    );
};

export default Settings;
