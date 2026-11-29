import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Trophy,
  Globe,
  FileEdit,
  LogOut,
  ExternalLink,
  Search,
  Calendar,
  X,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  title: '',
  description: '',
  organizer: '',
  themes: '',
  eligibility: 'Open to all developers, students, and professionals',
  registrationUrl: '',
  registrationDeadline: '',
  eventStartDate: '',
  eventEndDate: '',
  status: 'UPCOMING',
  mode: 'ONLINE',
  isPublished: true,
  problemStatements: [],
  prizes: [],
};

const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [hackathons, setHackathons] = useState([]);
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0 });
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('ALL'); // ALL | PUBLISHED | DRAFT
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const fetchHackathons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/hackathons?includeDrafts=true&limit=50');
      const list = res.data?.hackathons || [];
      setHackathons(list);
      if (res.data?.stats) {
        setStats(res.data.stats);
      } else {
        const published = list.filter((h) => h.isPublished !== false).length;
        setStats({ total: list.length, published, draft: list.length - published });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load hackathons');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHackathons();
  }, [fetchHackathons]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (h) => {
    setEditingId(h._id || h.id);
    setForm({
      title: h.title || '',
      description: h.description || '',
      organizer: h.organizer || '',
      themes: Array.isArray(h.themes) ? h.themes.join(', ') : '',
      eligibility: h.eligibility || '',
      registrationUrl: h.registrationUrl || '',
      registrationDeadline: toDateInput(h.registrationDeadline),
      eventStartDate: toDateInput(h.eventStartDate),
      eventEndDate: toDateInput(h.eventEndDate),
      status: h.status || 'UPCOMING',
      mode: h.mode || 'ONLINE',
      isPublished: h.isPublished !== false,
      problemStatements: (h.problemStatements || []).map((ps) => ({
        title: ps.title || '',
        description: ps.description || '',
        category: ps.category || 'General',
        difficulty: ps.difficulty || 'MEDIUM',
      })),
      prizes: (h.prizes || []).map((p) => ({
        place: p.place || '',
        amount: p.amount || '',
        description: p.description || '',
      })),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        organizer: form.organizer.trim(),
        themes: form.themes
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        eligibility: form.eligibility.trim(),
        registrationUrl: form.registrationUrl.trim(),
        registrationDeadline: form.registrationDeadline,
        eventStartDate: form.eventStartDate,
        eventEndDate: form.eventEndDate,
        status: form.status,
        mode: form.mode,
        isPublished: Boolean(form.isPublished),
        problemStatements: form.problemStatements.filter((ps) => ps.title.trim() && ps.description.trim()),
        prizes: form.prizes.filter((p) => p.place.trim() && p.amount.trim()),
      };

      if (editingId) {
        await api.patch(`/api/hackathons/${editingId}`, payload);
        toast.success('Hackathon updated successfully');
      } else {
        await api.post('/api/hackathons', payload);
        toast.success('Hackathon created successfully');
      }

      setModalOpen(false);
      await fetchHackathons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save hackathon');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (h) => {
    const id = h._id || h.id;
    const nextPublished = h.isPublished === false;
    setBusyId(id);
    try {
      await api.patch(`/api/hackathons/${id}`, { isPublished: nextPublished });
      toast.success(nextPublished ? 'Hackathon published to public discovery' : 'Hackathon moved to drafts');
      await fetchHackathons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update publish status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (h) => {
    const id = h._id || h.id;
    if (!window.confirm(`Delete "${h.title}" permanently?`)) return;
    setBusyId(id);
    try {
      await api.delete(`/api/hackathons/${id}`);
      toast.success('Hackathon deleted');
      await fetchHackathons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete hackathon');
    } finally {
      setBusyId(null);
    }
  };

  const addProblemStatement = () => {
    setForm((prev) => ({
      ...prev,
      problemStatements: [
        ...prev.problemStatements,
        { title: '', description: '', category: 'General', difficulty: 'MEDIUM' },
      ],
    }));
  };

  const updateProblemStatement = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      problemStatements: prev.problemStatements.map((ps, i) =>
        i === index ? { ...ps, [field]: value } : ps
      ),
    }));
  };

  const removeProblemStatement = (index) => {
    setForm((prev) => ({
      ...prev,
      problemStatements: prev.problemStatements.filter((_, i) => i !== index),
    }));
  };

  const addPrize = () => {
    setForm((prev) => ({
      ...prev,
      prizes: [...prev.prizes, { place: '', amount: '', description: '' }],
    }));
  };

  const updatePrize = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      prizes: prev.prizes.map((p, i) => (i === index ? { ...p, [field]: value } : p)),
    }));
  };

  const removePrize = (index) => {
    setForm((prev) => ({
      ...prev,
      prizes: prev.prizes.filter((_, i) => i !== index),
    }));
  };

  const filteredHackathons = hackathons.filter((h) => {
    const isPub = h.isPublished !== false;
    if (filterTab === 'PUBLISHED' && !isPub) return false;
    if (filterTab === 'DRAFT' && isPub) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        h.title?.toLowerCase().includes(q) ||
        h.organizer?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-[#0b0f19]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/20">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-bold text-slate-100">HackForge Admin</span>
            <span className="ml-2 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
              {user?.role}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/hackathons">
            <Button variant="ghost" size="sm" icon={ExternalLink}>
              Public Site
            </Button>
          </Link>
          <Button
            onClick={() => {
              logout();
              navigate('/admin/login');
            }}
            variant="secondary"
            size="sm"
            icon={LogOut}
          >
            Sign Out
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Title & CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Hackathon Management Console
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Create, edit, publish, and manage hackathons across the HackForge platform.
            </p>
          </div>
          <Button onClick={openCreateModal} variant="primary" size="md" icon={Plus}>
            Create Hackathon
          </Button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card hover className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-100">{stats.total}</div>
              <div className="text-xs text-slate-400">Total Hackathons</div>
            </div>
          </Card>

          <Card hover className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-100">{stats.published}</div>
              <div className="text-xs text-slate-400">Published Hackathons</div>
            </div>
          </Card>

          <Card hover className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <FileEdit className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-100">{stats.draft}</div>
              <div className="text-xs text-slate-400">Draft Hackathons</div>
            </div>
          </Card>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {[
              { id: 'ALL', label: `All (${stats.total})` },
              { id: 'PUBLISHED', label: `Published (${stats.published})` },
              { id: 'DRAFT', label: `Drafts (${stats.draft})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  filterTab === tab.id
                    ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20'
                    : 'glass text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Filter by title or organizer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Hackathons List */}
        {loading ? (
          <LoadingSpinner text="Loading hackathons..." size="lg" />
        ) : filteredHackathons.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No Hackathons Found"
            description="Create a new hackathon or adjust your filter criteria."
            actionLabel="Create Hackathon"
            onAction={openCreateModal}
          />
        ) : (
          <div className="space-y-3">
            {filteredHackathons.map((h) => {
              const id = h._id || h.id;
              const isPublished = h.isPublished !== false;
              const isBusy = busyId === id;

              return (
                <Card key={id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge color={isPublished ? 'green' : 'yellow'} size="sm">
                        {isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      <Badge color="blue" size="sm">{h.status || 'UPCOMING'}</Badge>
                      <span className="text-xs text-slate-400 font-mono">
                        {h.organizer}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-100 truncate">
                      {h.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-1">
                      {h.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-violet-400" />
                        Deadline: {h.registrationDeadline ? new Date(h.registrationDeadline).toLocaleDateString() : 'N/A'}
                      </span>
                      <span>
                        Problems: {h.problemStatements?.length || 0}
                      </span>
                      <span>
                        Prizes: {h.prizes?.length || 0}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      onClick={() => handleTogglePublish(h)}
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      icon={isPublished ? EyeOff : Eye}
                    >
                      {isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button
                      onClick={() => openEditModal(h)}
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      icon={Edit2}
                    >
                      Edit
                    </Button>
                    <Button
                      onClick={() => handleDelete(h)}
                      variant="danger"
                      size="sm"
                      disabled={isBusy}
                      icon={Trash2}
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Hackathon' : 'Create New Hackathon'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Hackathon Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. HackForge Global AI 2026"
              required
            />
            <Input
              label="Organizer *"
              value={form.organizer}
              onChange={(e) => setForm({ ...form, organizer: e.target.value })}
              placeholder="e.g. HackForge Foundation"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Description *
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Themes (comma-separated)"
              value={form.themes}
              onChange={(e) => setForm({ ...form, themes: e.target.value })}
              placeholder="AI, FinTech, Open Source"
            />
            <Input
              label="Registration URL"
              type="url"
              value={form.registrationUrl}
              onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })}
              placeholder="https://hackforge.dev/register"
            />
          </div>

          <Input
            label="Eligibility Criteria"
            value={form.eligibility}
            onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Registration Deadline *"
              type="date"
              value={form.registrationDeadline}
              onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
              required
            />
            <Input
              label="Event Start Date *"
              type="date"
              value={form.eventStartDate}
              onChange={(e) => setForm({ ...form, eventStartDate: e.target.value })}
              required
            />
            <Input
              label="Event End Date *"
              type="date"
              value={form.eventEndDate}
              onChange={(e) => setForm({ ...form, eventEndDate: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              >
                <option value="UPCOMING">UPCOMING</option>
                <option value="ONGOING">ONGOING</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Mode</label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              >
                <option value="ONLINE">ONLINE</option>
                <option value="OFFLINE">OFFLINE</option>
                <option value="HYBRID">HYBRID</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="w-4 h-4 accent-violet-600"
              />
              <span className="text-sm text-slate-200 font-medium">
                Publish immediately
              </span>
            </label>
          </div>

          {/* Problem Statements */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">
                Problem Statements ({form.problemStatements.length})
              </span>
              <Button type="button" variant="ghost" size="sm" icon={Plus} onClick={addProblemStatement}>
                Add Problem
              </Button>
            </div>
            {form.problemStatements.map((ps, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Problem title"
                    value={ps.title}
                    onChange={(e) => updateProblemStatement(idx, 'title', e.target.value)}
                    className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                  />
                  <select
                    value={ps.difficulty}
                    onChange={(e) => updateProblemStatement(idx, 'difficulty', e.target.value)}
                    className="rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs text-slate-100"
                  >
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                    <option value="EXPERT">EXPERT</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeProblemStatement(idx)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows="2"
                  placeholder="Problem description..."
                  value={ps.description}
                  onChange={(e) => updateProblemStatement(idx, 'description', e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                />
              </div>
            ))}
          </div>

          {/* Prizes */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">
                Prize Details ({form.prizes.length})
              </span>
              <Button type="button" variant="ghost" size="sm" icon={Plus} onClick={addPrize}>
                Add Prize
              </Button>
            </div>
            {form.prizes.map((p, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Place (e.g. 1st Place)"
                  value={p.place}
                  onChange={(e) => updatePrize(idx, 'place', e.target.value)}
                  className="flex-1 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Amount (e.g. $5,000)"
                  value={p.amount}
                  onChange={(e) => updatePrize(idx, 'amount', e.target.value)}
                  className="flex-1 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => removePrize(idx)}
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? 'Save Changes' : 'Create Hackathon'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminDashboard;
