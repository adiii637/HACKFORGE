import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, MoreVertical, Trash2, Edit2, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const COLUMNS = [
  { id: 'TODO', title: 'To Do', color: 'border-slate-700' },
  { id: 'IN_PROGRESS', title: 'In Progress', color: 'border-blue-500/40' },
  { id: 'IN_REVIEW', title: 'In Review', color: 'border-amber-500/40' },
  { id: 'DONE', title: 'Done', color: 'border-emerald-500/40' },
];

const priorityColors = {
  LOW: 'blue',
  MEDIUM: 'default',
  HIGH: 'yellow',
  URGENT: 'red',
};

const KanbanBoard = () => {
  const { teamId } = useParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/workspaces/${teamId}/tasks`);
      const list = res.data?.tasks || [];
      setTasks(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load tasks:', err);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [teamId]);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const newStatus = destination.droppableId;

    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t._id === draggableId || t.id === draggableId ? { ...t, status: newStatus } : t))
    );

    try {
      await api.patch(`/api/workspaces/${teamId}/tasks/${draggableId}/status`, {
        status: newStatus,
      });
    } catch (err) {
      toast.error('Failed to update task status');
      fetchTasks();
    }
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      if (editingTask) {
        const taskId = editingTask._id || editingTask.id;
        const res = await api.patch(`/api/workspaces/${teamId}/tasks/${taskId}`, {
          title,
          description,
          priority,
        });
        toast.success('Task updated');
      } else {
        const res = await api.post(`/api/workspaces/${teamId}/tasks`, {
          title,
          description,
          priority,
          status: 'TODO',
        });
        toast.success('Task created');
      }
      setModalOpen(false);
      setEditingTask(null);
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      await fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/api/workspaces/${teamId}/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId && t.id !== taskId));
      toast.success('Task deleted');
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  const openCreateModal = (status = 'TODO') => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setPriority('MEDIUM');
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority || 'MEDIUM');
    setModalOpen(true);
  };

  if (loading) {
    return <LoadingSpinner text="Loading Kanban boards..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Kanban Sprint Board</h2>
          <p className="text-xs text-slate-400">Drag cards across lanes to update real-time progress.</p>
        </div>
        <Button onClick={() => openCreateModal()} variant="primary" size="sm" icon={Plus}>
          New Task
        </Button>
      </div>

      {/* Drag & Drop Context */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((col) => {
            const columnTasks = tasks.filter((t) => (t.status || 'TODO') === col.id);

            return (
              <div
                key={col.id}
                className="glass-card bg-slate-900/60 rounded-2xl p-4 border border-slate-800 flex flex-col min-h-[500px]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                      {col.title}
                    </span>
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-[11px] font-bold text-slate-400 flex items-center justify-center">
                      {columnTasks.length}
                    </span>
                  </div>
                  <button
                    onClick={() => openCreateModal(col.id)}
                    className="text-slate-500 hover:text-slate-200 p-1 rounded-lg"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Droppable Area */}
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 space-y-3 transition-colors rounded-xl p-1 ${
                        snapshot.isDraggingOver ? 'bg-violet-950/20 ring-1 ring-violet-500/30' : ''
                      }`}
                    >
                      {columnTasks.map((task, index) => {
                        const taskId = task._id || task.id;
                        return (
                          <Draggable key={taskId} draggableId={taskId} index={index}>
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                className={`glass rounded-xl p-3.5 border transition-all ${
                                  dragSnapshot.isDragging
                                    ? 'shadow-2xl shadow-violet-500/30 border-violet-500 rotate-1'
                                    : 'border-slate-800/90 hover:border-slate-700 bg-slate-900/80'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <Badge color={priorityColors[task.priority] || 'default'} size="sm">
                                    {task.priority || 'MEDIUM'}
                                  </Badge>
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => openEditModal(task)}
                                      className="text-slate-500 hover:text-slate-300 p-1"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteTask(taskId)}
                                      className="text-slate-500 hover:text-rose-400 p-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <h4 className="text-sm font-semibold text-slate-200 mb-1 leading-snug">
                                  {task.title}
                                </h4>

                                {task.description && (
                                  <p className="text-xs text-slate-400 line-clamp-2 mb-2 leading-relaxed">
                                    {task.description}
                                  </p>
                                )}
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {/* Task Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Sprint Task' : 'Create New Sprint Task'}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <Input
            label="Task Title"
            placeholder="e.g. Implement Kafka event consumer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Task Details / Subtasks
            </label>
            <textarea
              rows="3"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-3 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
              placeholder="Provide technical requirements or test criteria..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Priority Tier
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent (Blocker)</option>
            </select>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {editingTask ? 'Update Task' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default KanbanBoard;
