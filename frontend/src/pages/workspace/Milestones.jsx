import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Flag, Plus, CheckCircle, Calendar, Trash2, Edit2 } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const Milestones = () => {
  const { teamId } = useParams();
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchMilestones = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/workspaces/${teamId}/milestones`);
      const list = res.data?.milestones || [];
      setMilestones(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load milestones:', err);
      setMilestones([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMilestones();
  }, [teamId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      if (editingMilestone) {
        const mId = editingMilestone._id || editingMilestone.id;
        await api.patch(`/api/workspaces/${teamId}/milestones/${mId}`, {
          title,
          description,
          dueDate: dueDate || null,
        });
        toast.success('Milestone updated');
      } else {
        await api.post(`/api/workspaces/${teamId}/milestones`, {
          title,
          description,
          dueDate: dueDate || null,
        });
        toast.success('Milestone created');
      }
      setModalOpen(false);
      setEditingMilestone(null);
      setTitle('');
      setDescription('');
      setDueDate('');
      await fetchMilestones();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving milestone');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (milestone) => {
    const mId = milestone._id || milestone.id;
    const newStatus = milestone.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await api.patch(`/api/workspaces/${teamId}/milestones/${mId}`, {
        status: newStatus,
      });
      setMilestones((prev) =>
        prev.map((m) => (m._id === mId || m.id === mId ? { ...m, status: newStatus } : m))
      );
      toast.success(`Milestone marked as ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update milestone status');
    }
  };

  const handleDelete = async (mId) => {
    if (!window.confirm('Delete this milestone?')) return;
    try {
      await api.delete(`/api/workspaces/${teamId}/milestones/${mId}`);
      setMilestones((prev) => prev.filter((m) => m._id !== mId && m.id !== mId));
      toast.success('Milestone deleted');
    } catch (err) {
      toast.error('Failed to delete milestone');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Fetching sprint milestones..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Sprint Milestones</h2>
          <p className="text-xs text-slate-400">Track major delivery targets before the hackathon cutoff.</p>
        </div>
        <Button
          onClick={() => {
            setEditingMilestone(null);
            setTitle('');
            setDescription('');
            setDueDate('');
            setModalOpen(true);
          }}
          variant="primary"
          size="sm"
          icon={Plus}
        >
          Add Milestone
        </Button>
      </div>

      {milestones.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No Milestones Defined"
          description="Break your hackathon project into key checkpoints (e.g. Architecture Approval, MVP, Demo Video)."
          actionLabel="Add Milestone"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          {milestones.map((m, idx) => {
            const mId = m._id || m.id;
            const isCompleted = m.status === 'COMPLETED';

            return (
              <div
                key={mId}
                className={`glass-card rounded-2xl p-5 border transition-all flex items-start justify-between gap-4 ${
                  isCompleted ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    onClick={() => toggleStatus(m)}
                    className={`mt-1 w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                      isCompleted
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {isCompleted && <CheckCircle className="w-3.5 h-3.5" />}
                  </button>

                  <div>
                    <h3
                      className={`text-base font-semibold ${
                        isCompleted ? 'text-slate-400 line-through' : 'text-slate-100'
                      }`}
                    >
                      {m.title}
                    </h3>
                    {m.description && (
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {m.description}
                      </p>
                    )}

                    {m.dueDate && (
                      <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-violet-400" />
                        <span>Due: {new Date(m.dueDate).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingMilestone(m);
                      setTitle(m.title);
                      setDescription(m.description || '');
                      setDueDate(m.dueDate ? m.dueDate.substring(0, 10) : '');
                      setModalOpen(true);
                    }}
                    className="p-1.5 text-slate-500 hover:text-slate-300"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(mId)}
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMilestone ? 'Edit Milestone' : 'New Sprint Milestone'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Milestone Title"
            placeholder="e.g. Complete End-to-End API Integration"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="What does success look like for this milestone?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <Input
            label="Target Date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <div className="pt-4 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {editingMilestone ? 'Save Milestone' : 'Add Milestone'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Milestones;
