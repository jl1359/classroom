import { useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Users, ClipboardList, BookOpen, BarChart2,
  Copy, Check, Send, Trash2, MessageSquare, ChevronDown,
  ChevronUp, Plus, Calendar, Award, Clock, Mail
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { Class, Post, Assignment, Comment } from '../types';
import FileUploader, { AttachmentList } from '../components/FileUploader';
import type { UploadedFile } from '../components/FileUploader';
import toast from 'react-hot-toast';
import { format, formatDistanceToNow, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

type Tab = 'stream' | 'work' | 'people' | 'grades';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function Avatar({ name, avatar, size = 9 }: { name: string; avatar?: string | null; size?: number }) {
  const s = `w-${size} h-${size}`;
  if (avatar) return <img src={avatar} alt={name} className={`${s} rounded-full object-cover`} />;
  return (
    <div className={`${s} bg-primary-500 rounded-full flex items-center justify-center text-white font-semibold text-sm`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function timeAgo(date: string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: es });
}

// ─── Stream Tab ───────────────────────────────────────────────────────────────
function PostCard({ post, classId }: { post: Post; classId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');

  const canDelete = post.authorId === user?.id || post.author.role === 'TEACHER';

  const { mutate: deletePost } = useMutation({
    mutationFn: () => api.delete(`/posts/${post.id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts', classId] });
      toast.success('Anuncio eliminado');
    },
  });

  const { mutate: addComment, isPending: addingComment } = useMutation({
    mutationFn: (content: string) => api.post(`/posts/${post.id}/comments`, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts', classId] });
      setComment('');
    },
    onError: () => toast.error('Error al comentar'),
  });

  return (
    <div className="card overflow-hidden">
      {/* Post header */}
      <div className="p-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1">
          <Avatar name={post.author.name} avatar={post.author.avatar} size={10} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900 text-sm">{post.author.name}</span>
              {post.author.role === 'TEACHER' && (
                <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full font-medium">Profesor</span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">{timeAgo(post.createdAt)}</p>
          </div>
        </div>
        {canDelete && (
          <button
            onClick={() => { if (confirm('¿Eliminar anuncio?')) deletePost(); }}
            className="text-gray-300 hover:text-red-500 transition-colors p-1 rounded"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="px-5 pb-4">
        <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
      </div>

      {/* Attachments */}
      {post.attachments?.length > 0 && (
        <div className="px-5 pb-4 flex flex-wrap gap-2">
          {post.attachments.map(att => (
            <a
              key={att.id}
              href={att.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 bg-surface-secondary rounded-lg text-xs text-primary-600 hover:bg-primary-50 transition-colors border border-gray-200"
            >
              📎 {att.name}
            </a>
          ))}
        </div>
      )}

      {/* Comments toggle */}
      <div className="border-t border-gray-100 px-5 py-3">
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-700 transition-colors"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          {post._count.comments} comentario{post._count.comments !== 1 ? 's' : ''}
          {showComments ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showComments && (
          <div className="mt-3 space-y-3">
            {post.comments?.map((c: Comment) => (
              <div key={c.id} className="flex items-start gap-2">
                <Avatar name={c.author.name} avatar={c.author.avatar} size={7} />
                <div className="flex-1 bg-surface-secondary rounded-xl px-3 py-2">
                  <span className="text-xs font-semibold text-gray-800">{c.author.name}</span>
                  <p className="text-xs text-gray-600 mt-0.5">{c.content}</p>
                </div>
              </div>
            ))}

            {/* Add comment */}
            <div className="flex items-center gap-2 mt-2">
              <Avatar name={user?.name || ''} avatar={user?.avatar} size={7} />
              <div className="flex-1 flex items-center gap-2 bg-surface-secondary rounded-xl px-3 py-1.5">
                <input
                  className="flex-1 bg-transparent text-xs outline-none placeholder-gray-400"
                  placeholder="Añade un comentario..."
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && comment.trim() && addComment(comment.trim())}
                />
                <button
                  disabled={!comment.trim() || addingComment}
                  onClick={() => comment.trim() && addComment(comment.trim())}
                  className="text-primary-500 hover:text-primary-600 disabled:opacity-30 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StreamTab({ classId, coverColor }: { classId: string; coverColor: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['posts', classId],
    queryFn: () => api.get(`/posts/classes/${classId}`).then(r => r.data.posts as Post[]),
  });

  const { mutate: createPost, isPending } = useMutation({
    mutationFn: () => api.post(`/posts/classes/${classId}`, { content, attachments }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts', classId] });
      setContent('');
      setAttachments([]);
      toast.success('Anuncio publicado');
    },
    onError: () => toast.error('Error al publicar'),
  });

  return (
    <div className="space-y-4">
      {/* Post composer */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <Avatar name={user?.name || ''} avatar={user?.avatar} size={9} />
          <span className="text-sm text-gray-500">
            {user?.role === 'TEACHER' ? 'Comparte algo con tu clase...' : 'Comparte algo con tu profesor y compañeros...'}
          </span>
        </div>
        {/* Expanded composer */}
        <div
          className="p-4 cursor-pointer"
          onClick={() => textareaRef.current?.focus()}
        >
          <textarea
            ref={textareaRef}
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Escribe un anuncio..."
            rows={3}
            className="w-full resize-none text-sm text-gray-700 outline-none placeholder-gray-400 bg-transparent"
          />
          <AttachmentList attachments={attachments} onRemove={(idx) => setAttachments(prev => prev.filter((_, i) => i !== idx))} />
          
          {(content.trim() || attachments.length > 0) && (
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
              <FileUploader onUploadSuccess={file => setAttachments(prev => [...prev, file])} />
              <div className="flex gap-2">
                <button onClick={() => { setContent(''); setAttachments([]); }} className="btn-secondary text-sm">Cancelar</button>
                <button
                  disabled={isPending}
                  onClick={() => createPost()}
                  className="btn-primary text-sm"
                  style={{ backgroundColor: coverColor }}
                >
                  {isPending ? 'Publicando...' : 'Publicar'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Posts feed */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="flex gap-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-1/4" />
                  <div className="h-3 bg-gray-200 rounded w-3/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : data?.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Aún no hay anuncios. ¡Sé el primero en publicar!</p>
        </div>
      ) : (
        data?.map(post => <PostCard key={post.id} post={post} classId={classId} />)
      )}
    </div>
  );
}

// ─── Work Tab (Assignments) ───────────────────────────────────────────────────
function AssignmentCard({ assignment, classId }: { assignment: Assignment; classId: string }) {
  const isOverdue = assignment.dueDate && isPast(new Date(assignment.dueDate));

  return (
    <Link
      to={`/classes/${classId}/assignments/${assignment.id}`}
      className="card p-5 flex items-center gap-4 hover:shadow-card-hover transition-all duration-200 group"
    >
      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
        isOverdue ? 'bg-red-100 text-red-500' : 'bg-primary-100 text-primary-600'
      }`}>
        <ClipboardList className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-gray-900 group-hover:text-primary-600 transition-colors truncate">
          {assignment.title}
        </h3>
        <div className="flex items-center gap-3 mt-1 flex-wrap">
          {assignment.dueDate && (
            <span className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-500' : 'text-gray-400'}`}>
              <Clock className="w-3 h-3" />
              {isOverdue ? 'Venció ' : 'Vence '}
              {format(new Date(assignment.dueDate), "d 'de' MMM", { locale: es })}
            </span>
          )}
          {assignment.points && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Award className="w-3 h-3" />
              {assignment.points} pts
            </span>
          )}
        </div>
      </div>
      <ArrowLeft className="w-4 h-4 text-gray-300 rotate-180 group-hover:translate-x-1 transition-transform" />
    </Link>
  );
}

function CreateAssignmentModal({ classId, onClose }: { classId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [points, setPoints] = useState('100');
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);

  const { mutate, isPending } = useMutation({
    mutationFn: (data: object) => api.post(`/assignments/classes/${classId}/assignments`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignments', classId] });
      toast.success('Tarea creada');
      onClose();
    },
    onError: () => toast.error('Error al crear la tarea'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-modal max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Nueva tarea</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="label">Título *</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej: Tarea 1 — Ecuaciones" />
          </div>
          <div>
            <label className="label">Instrucciones</label>
            <textarea
              className="input resize-none"
              rows={4}
              value={instructions}
              onChange={e => setInstructions(e.target.value)}
              placeholder="Describe lo que deben hacer los alumnos..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Fecha límite</label>
              <input
                type="datetime-local"
                className="input"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Puntos máximos</label>
              <input
                type="number"
                className="input"
                value={points}
                onChange={e => setPoints(e.target.value)}
                min={0}
                max={1000}
              />
            </div>
          </div>
          <div>
            <label className="label">Archivos adjuntos</label>
            <div className="flex items-center gap-3 mt-1">
              <FileUploader onUploadSuccess={file => setAttachments(prev => [...prev, file])} />
              <span className="text-xs text-gray-400">Adjunta PDFs, imágenes o documentos</span>
            </div>
            <AttachmentList attachments={attachments} onRemove={(idx) => setAttachments(prev => prev.filter((_, i) => i !== idx))} />
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary">Cancelar</button>
          <button
            disabled={!title.trim() || isPending}
            onClick={() => mutate({ title, instructions, dueDate: dueDate || undefined, points: parseInt(points), attachments })}
            className="btn-primary"
          >
            {isPending ? 'Creando...' : 'Crear tarea'}
          </button>
        </div>
      </div>
    </div>
  );
}

function WorkTab({ classId }: { classId: string }) {
  const { user } = useAuth();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['assignments', classId],
    queryFn: () => api.get(`/assignments/classes/${classId}/assignments`).then(r => r.data.assignments as Assignment[]),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Tareas</h2>
        {user?.role === 'TEACHER' && (
          <button onClick={() => setShowCreateModal(true)} className="btn-primary text-sm" id="create-assignment-btn">
            <Plus className="w-4 h-4" />
            Nueva tarea
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="card p-5 animate-pulse h-16 bg-gray-50" />)}
        </div>
      ) : data?.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">
            {user?.role === 'TEACHER' ? 'Crea la primera tarea de la clase' : 'No hay tareas publicadas aún'}
          </p>
          {user?.role === 'TEACHER' && (
            <button onClick={() => setShowCreateModal(true)} className="btn-primary mt-4 text-sm">
              <Plus className="w-4 h-4" /> Crear tarea
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {data?.map(a => <AssignmentCard key={a.id} assignment={a} classId={classId} />)}
        </div>
      )}

      {showCreateModal && <CreateAssignmentModal classId={classId} onClose={() => setShowCreateModal(false)} />}
    </div>
  );
}

// ─── People Tab ───────────────────────────────────────────────────────────────
function PeopleTab({ classData }: { classData: Class }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showInviteModal, setShowInviteModal] = useState(false);

  const { mutate: removeMember } = useMutation({
    mutationFn: (userId: string) => api.delete(`/classes/${classData.id}/members/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['class', classData.id] });
      toast.success('Alumno eliminado');
    },
  });

  return (
    <div className="space-y-6">
      {/* Teacher */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4 pb-3 border-b border-gray-100">Profesor</h3>
        <div className="flex items-center gap-3">
          <Avatar name={classData.teacher.name} avatar={classData.teacher.avatar} size={10} />
          <p className="font-medium text-gray-900">{classData.teacher.name}</p>
        </div>
      </div>

      {/* Students */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4 pb-3 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Alumnos</span>
            <span className="text-sm font-normal text-gray-500 bg-surface-secondary px-2 py-0.5 rounded-full">
              {classData._count?.enrollments ?? 0}
            </span>
          </div>
          {user?.role === 'TEACHER' && (
            <button onClick={() => setShowInviteModal(true)} className="btn-secondary text-xs px-3 py-1.5 h-auto">
              <Mail className="w-3.5 h-3.5" />
              Invitar
            </button>
          )}
        </h3>
        {classData.enrollments?.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">Aún no hay alumnos inscritos</p>
        ) : (
          <div className="space-y-3">
            {classData.enrollments?.map(enrollment => (
              <div key={enrollment.id} className="flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-3">
                  <Avatar name={enrollment.user.name} avatar={enrollment.user.avatar} size={9} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{enrollment.user.name}</p>
                    <p className="text-xs text-gray-400">{enrollment.user.email}</p>
                  </div>
                </div>
                {user?.role === 'TEACHER' && (
                  <button
                    onClick={() => { if (confirm(`¿Expulsar a ${enrollment.user.name}?`)) removeMember(enrollment.userId); }}
                    className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {showInviteModal && <InviteStudentModal classId={classData.id} onClose={() => setShowInviteModal(false)} />}
    </div>
  );
}

function InviteStudentModal({ classId, onClose }: { classId: string; onClose: () => void }) {
  const [email, setEmail] = useState('');
  
  const { mutate, isPending } = useMutation({
    mutationFn: () => api.post(`/classes/${classId}/invite`, { email }),
    onSuccess: () => {
      toast.success('Invitación enviada');
      onClose();
    },
    onError: () => toast.error('Error al enviar invitación')
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-modal">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold">Invitar alumno</h2>
        </div>
        <div className="p-5">
          <label className="label">Correo electrónico</label>
          <input 
            type="email" 
            className="input" 
            placeholder="ejemplo@correo.com" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
          />
          <button 
            disabled={!email || isPending}
            onClick={() => mutate()} 
            className="btn-primary w-full justify-center mt-4"
          >
            {isPending ? 'Enviando...' : 'Enviar invitación'}
          </button>
          <button onClick={onClose} className="btn-ghost w-full justify-center mt-2 text-sm">Cancelar</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ClassPage ────────────────────────────────────────────────────────────
export default function ClassPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('stream');
  const [codeCopied, setCodeCopied] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['class', id],
    queryFn: () => api.get(`/classes/${id}`).then(r => r.data.class as Class),
  });

  const copyCode = () => {
    if (data?.code) {
      navigator.clipboard.writeText(data.code);
      setCodeCopied(true);
      toast.success('Código copiado');
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  if (isLoading) return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-500">Clase no encontrada</p>
        <Link to="/" className="btn-primary mt-4 inline-flex">Volver al inicio</Link>
      </div>
    </div>
  );

  const tabs = [
    { id: 'stream' as Tab, label: 'Tablón', icon: BookOpen },
    { id: 'work' as Tab, label: 'Trabajo en clase', icon: ClipboardList },
    { id: 'people' as Tab, label: 'Personas', icon: Users },
    ...(user?.role === 'TEACHER' ? [{ id: 'grades' as Tab, label: 'Calificaciones', icon: BarChart2 }] : []),
  ];

  return (
    <div className="min-h-screen bg-surface-secondary">
      {/* Class header */}
      <div className="relative h-48 flex flex-col" style={{ backgroundColor: data.coverColor }}>
        <div className="p-4">
          <Link to="/" className="flex items-center gap-2 text-white/80 hover:text-white transition-colors text-sm w-fit">
            <ArrowLeft className="w-4 h-4" />
            Inicio
          </Link>
        </div>
        <div className="flex-1 flex items-end px-6 pb-6">
          <div className="flex items-end justify-between w-full">
            <div>
              <h1 className="text-white text-3xl font-bold">{data.name}</h1>
              <p className="text-white/80 mt-1 text-sm">
                {[data.section, data.subject].filter(Boolean).join(' • ')}
              </p>
              <p className="text-white/70 text-sm mt-0.5">{data.teacher.name}</p>
            </div>
            {user?.role === 'TEACHER' && (
              <button
                onClick={copyCode}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white text-sm px-4 py-2 rounded-xl transition-colors backdrop-blur-sm"
              >
                {codeCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                Código: <span className="font-mono font-bold">{data.code}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4">
          <nav className="flex overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Teacher code card in stream */}
        {activeTab === 'stream' && user?.role === 'TEACHER' && (
          <div className="card p-4 flex items-center justify-between mb-4">
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Código de la clase</p>
              <p className="text-2xl font-bold text-primary-500 tracking-widest font-mono mt-1">{data.code}</p>
            </div>
            <button onClick={copyCode} className="btn-ghost">
              {codeCopied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}

        {activeTab === 'stream' && <StreamTab classId={id!} coverColor={data.coverColor} />}
        {activeTab === 'work' && <WorkTab classId={id!} />}
        {activeTab === 'people' && <PeopleTab classData={data} />}
        {activeTab === 'grades' && user?.role === 'TEACHER' && (
          <div className="card p-12 text-center text-gray-400">
            <BarChart2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-medium mb-4">Libro de calificaciones</p>
            <Link to={`/classes/${id}/grades`} className="btn-primary inline-flex text-sm">
              <Calendar className="w-4 h-4" />
              Ver calificaciones
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
