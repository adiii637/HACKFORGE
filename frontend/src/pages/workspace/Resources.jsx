import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { FolderOpen, Plus, ExternalLink, Trash2, FileCode, Link as LinkIcon, Book } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const Resources = () => {
  const { teamId } = useParams();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState('DOCUMENTATION');
  const [submitting, setSubmitting] = useState(false);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/workspaces/${teamId}/resources`);
      const list = res.data?.resources || [];
      setResources(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load resources:', err);
      setResources([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [teamId]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;

    setSubmitting(true);
    try {
      const res = await api.post(`/api/workspaces/${teamId}/resources`, {
        title,
        url,
        type,
      });

      if (res.data?.success) {
        toast.success('Resource link saved');
        setModalOpen(false);
        setTitle('');
        setUrl('');
        await fetchResources();
      } else {
        toast.error(res.data?.message || 'Failed to save resource');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving resource');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (resId) => {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await api.delete(`/api/workspaces/${teamId}/resources/${resId}`);
      setResources((prev) => prev.filter((r) => r._id !== resId && r.id !== resId));
      toast.success('Resource deleted');
    } catch (err) {
      toast.error('Failed to delete resource');
    }
  };

  if (loading) {
    return <LoadingSpinner text="Retrieving project resources..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Team Resources & Links</h2>
          <p className="text-xs text-slate-400">
            Share Figma specs, API documents, research papers, and deploy links.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} variant="primary" size="sm" icon={Plus}>
          Add Resource
        </Button>
      </div>

      {resources.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No Shared Resources"
          description="Keep your team's essential tools, mockups, and docs organized in one place."
          actionLabel="Add Resource"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {resources.map((res) => {
            const resId = res._id || res.id;
            return (
              <Card key={resId} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-violet-400">
                      {res.type || 'LINK'}
                    </span>
                    <button
                      onClick={() => handleDelete(resId)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-100 mb-1">{res.title || res.name}</h3>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-sky-400 hover:underline truncate block mb-4"
                  >
                    {res.url}
                  </a>
                </div>

                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Link
                </a>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Shared Team Resource"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <Input
            label="Resource Name"
            placeholder="e.g. Figma Design System"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Input
            label="URL Link"
            placeholder="https://..."
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Category
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
            >
              <option value="DOCUMENTATION">Documentation</option>
              <option value="DESIGN">Design / Figma</option>
              <option value="REPOSITORY">Code Repository</option>
              <option value="API_SPEC">API Specification</option>
              <option value="DATASET">Dataset / Weights</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Add Resource
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Resources;
