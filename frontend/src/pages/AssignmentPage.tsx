import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardList, FileText, CheckCircle2, User, Send } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { Assignment, Submission } from '../types';
import FileUploader, { AttachmentList } from '../components/FileUploader';
import type { UploadedFile } from '../components/FileUploader';
import toast from 'react-hot-toast';
import { format, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

function Avatar({ name, avatar, size = 9 }: { name: string; avatar?: string | null; size?: number }) {
  const s = `w-${size} h-${size}`;
  if (avatar) return <img src={avatar} alt={name} className={`${s} rounded-full object-cover`} />;
  return (
    <div className={`${s} bg-primary-500 rounded-full flex items-center justify-center text-white font-semibold text-sm`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

// ─── Teacher View ─────────────────────────────────────────────────────────────
function TeacherView({ assignment }: { assignment: Assignment }) {
  const queryClient = useQueryClient();
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [gradeInput, setGradeInput] = useState('');
  const [feedbackInput, setFeedbackInput] = useState('');

  const submissions = assignment.submissions || [];
  const selectedSubmission = submissions.find(s => s.id === selectedSubmissionId);

  const { mutate: gradeSubmission, isPending: grading } = useMutation({
    mutationFn: () => api.patch(`/submissions/${selectedSubmission?.id}/grade`, {
      grade: parseFloat(gradeInput),
      feedback: feedbackInput
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment', assignment.id] });
      toast.success('Calificación guardada');
    },
    onError: () => toast.error('Error al calificar'),
  });

  const { mutate: returnSubmission, isPending: returning } = useMutation({
    mutationFn: () => api.patch(`/submissions/${selectedSubmission?.id}/return`, {
      feedback: feedbackInput
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment', assignment.id] });
      toast.success('Entrega devuelta');
    },
    onError: () => toast.error('Error al devolver'),
  });

  const handleSelectSubmission = (sub: Submission) => {
    setSelectedSubmissionId(sub.id);
    setGradeInput(sub.grade?.toString() || '');
    setFeedbackInput(sub.feedback || '');
  };

  const gradedCount = submissions.filter(s => s.status === 'GRADED' || s.status === 'RETURNED').length;
  const turnedInCount = submissions.filter(s => s.status === 'SUBMITTED').length;

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Left sidebar: Student list */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900 truncate" title={assignment.title}>{assignment.title}</h2>
          <div className="flex items-center gap-4 mt-3">
            <div className="text-center">
              <span className="block text-2xl font-light text-primary-600">{turnedInCount}</span>
              <span className="text-xs text-gray-500 uppercase tracking-wide">Entregaron</span>
            </div>
            <div className="w-px h-8 bg-gray-200" />
            <div className="text-center">
              <span className="block text-2xl font-light text-gray-900">{gradedCount}</span>
              <span className="text-xs text-gray-500 uppercase tracking-wide">Calificadas</span>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {submissions.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-400">No hay entregas registradas aún.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {submissions.map(sub => (
                <button
                  key={sub.id}
                  onClick={() => handleSelectSubmission(sub)}
                  className={`w-full p-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors ${
                    selectedSubmissionId === sub.id ? 'bg-primary-50 hover:bg-primary-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={sub.student?.name || ''} avatar={sub.student?.avatar} size={8} />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{sub.student?.name}</p>
                      <p className={`text-xs ${
                        sub.status === 'SUBMITTED' ? 'text-green-600 font-medium' :
                        sub.status === 'GRADED' ? 'text-gray-500' : 'text-orange-500'
                      }`}>
                        {sub.status === 'SUBMITTED' ? 'Entregado' :
                         sub.status === 'GRADED' ? 'Calificado' :
                         sub.status === 'RETURNED' ? 'Devuelto' : 'Asignado'}
                      </p>
                    </div>
                  </div>
                  {sub.grade !== null && sub.grade !== undefined && (
                    <span className="text-sm font-semibold text-gray-700">{sub.grade}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right side: Grading Panel */}
      <div className="flex-1 bg-surface-secondary overflow-y-auto p-8">
        {!selectedSubmission ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400">
            <User className="w-16 h-16 opacity-30 mb-4" />
            <p>Selecciona a un alumno para ver su entrega y calificar</p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="card p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Avatar name={selectedSubmission.student?.name || ''} avatar={selectedSubmission.student?.avatar} size={12} />
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{selectedSubmission.student?.name}</h2>
                  <p className="text-sm text-gray-500">{selectedSubmission.student?.email}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  selectedSubmission.status === 'SUBMITTED' ? 'bg-green-100 text-green-800' :
                  selectedSubmission.status === 'GRADED' ? 'bg-gray-100 text-gray-800' : 'bg-orange-100 text-orange-800'
                }`}>
                  {selectedSubmission.status === 'SUBMITTED' ? 'Entregado' :
                   selectedSubmission.status === 'GRADED' ? 'Calificado' :
                   selectedSubmission.status === 'RETURNED' ? 'Devuelto' : 'Asignado'}
                </span>
                {selectedSubmission.submittedAt && (
                  <p className="text-xs text-gray-400 mt-2">
                    Entregado el {format(new Date(selectedSubmission.submittedAt), "d 'de' MMM, HH:mm", { locale: es })}
                  </p>
                )}
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Archivos entregados</h3>
              {selectedSubmission.attachments?.length === 0 ? (
                <p className="text-sm text-gray-500 italic">No se adjuntaron archivos.</p>
              ) : (
                <div className="space-y-2">
                  {selectedSubmission.attachments?.map(att => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <FileText className="w-5 h-5 text-primary-500" />
                      <span className="text-sm text-gray-700">{att.name}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Calificación y comentarios</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Calificación {assignment.points ? `(sobre ${assignment.points})` : ''}</label>
                  <input
                    type="number"
                    className="input max-w-[200px]"
                    value={gradeInput}
                    onChange={e => setGradeInput(e.target.value)}
                    max={assignment.points || 100}
                    min={0}
                    placeholder="Ej: 95"
                  />
                </div>
                <div>
                  <label className="label">Comentarios privados</label>
                  <textarea
                    className="input resize-none"
                    rows={4}
                    value={feedbackInput}
                    onChange={e => setFeedbackInput(e.target.value)}
                    placeholder="Añade un comentario para el alumno..."
                  />
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                  <button
                    disabled={returning || grading}
                    onClick={() => returnSubmission()}
                    className="btn-secondary"
                  >
                    Devolver
                  </button>
                  <button
                    disabled={!gradeInput || grading || returning}
                    onClick={() => gradeSubmission()}
                    className="btn-primary"
                  >
                    {grading ? 'Guardando...' : 'Calificar y Devolver'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Student View ─────────────────────────────────────────────────────────────
function StudentView({ assignment }: { assignment: Assignment }) {
  const queryClient = useQueryClient();
  const submission = assignment.submissions?.[0];
  const isOverdue = assignment.dueDate && isPast(new Date(assignment.dueDate)) && submission?.status !== 'SUBMITTED' && submission?.status !== 'GRADED';
  const [attachments, setAttachments] = useState<UploadedFile[]>(
    (submission?.attachments || []).map(a => ({ ...a, size: a.size || 0 }))
  );

  const { mutate: turnIn, isPending } = useMutation({
    mutationFn: () => api.post(`/submissions/assignments/${assignment.id}/submit`, { attachments }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment', assignment.id] });
      toast.success('¡Tarea entregada!');
    },
    onError: () => toast.error('Error al entregar la tarea'),
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left column: Assignment Details */}
        <div className="flex-1 space-y-6">
          <div className="flex gap-4">
            <div className="w-12 h-12 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-medium text-gray-900">{assignment.title}</h1>
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                <span>{assignment.createdBy?.name}</span>
                <span>•</span>
                <span>{format(new Date(assignment.createdAt), "d 'de' MMM", { locale: es })}</span>
              </div>
              <div className="flex items-center gap-4 mt-3 text-sm font-medium border-b border-primary-500 pb-4">
                {assignment.points && <span>{assignment.points} puntos</span>}
                {assignment.dueDate && (
                  <span className={`${isOverdue ? 'text-red-500' : 'text-gray-500'}`}>
                    Fecha límite: {format(new Date(assignment.dueDate), "d 'de' MMM, HH:mm", { locale: es })}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pl-16 text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">
            {assignment.instructions}
          </div>

          {assignment.attachments?.length > 0 && (
            <div className="pl-16 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {assignment.attachments.map(att => (
                  <a
                    key={att.id}
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <FileText className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700 truncate">{att.name}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Comments section placeholder */}
          <div className="pl-16 pt-8 border-t border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" /> Comentarios de la clase
            </h3>
            <p className="text-sm text-gray-500">Los comentarios estarán disponibles pronto.</p>
          </div>
        </div>

        {/* Right column: Your Work Panel */}
        <div className="w-full lg:w-80 flex flex-col gap-6">
          <div className="card p-5 shadow-card-hover border-t-4 border-t-primary-500">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-medium text-gray-900">Tu trabajo</h2>
              <span className={`text-sm font-medium ${
                submission?.status === 'SUBMITTED' ? 'text-green-600' :
                submission?.status === 'GRADED' ? 'text-gray-600' :
                isOverdue ? 'text-red-500' : 'text-gray-500'
              }`}>
                {submission?.status === 'SUBMITTED' ? 'Entregada' :
                 submission?.status === 'GRADED' ? 'Calificada' :
                 submission?.status === 'RETURNED' ? 'Devuelta' :
                 isOverdue ? 'Sin entregar' : 'Asignada'}
              </span>
            </div>

            {submission?.status === 'GRADED' && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-100 flex justify-between items-center">
                <span className="text-sm text-gray-600">Calificación:</span>
                <span className="font-bold text-gray-900 text-lg">
                  {submission.grade} {assignment.points ? `/ ${assignment.points}` : ''}
                </span>
              </div>
            )}

            <div className="space-y-3">
              {submission?.status === 'SUBMITTED' || submission?.status === 'GRADED' ? (
                <button
                  disabled
                  className="w-full btn-secondary opacity-70 cursor-not-allowed flex justify-center items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-green-500" /> Tarea entregada
                </button>
              ) : (
                <>
                  <div className="mb-4">
                    <AttachmentList attachments={attachments} onRemove={(idx) => setAttachments(prev => prev.filter((_, i) => i !== idx))} />
                    <div className="mt-3 flex justify-center w-full">
                       <div className="w-full relative h-10 border border-gray-200 rounded-lg flex items-center justify-center text-primary-600 hover:bg-primary-50 transition-colors cursor-pointer text-sm font-medium">
                         <div className="absolute inset-0 opacity-0 overflow-hidden cursor-pointer flex justify-center w-full">
                           <FileUploader onUploadSuccess={file => setAttachments(prev => [...prev, file])} />
                         </div>
                         Añadir archivo
                       </div>
                    </div>
                  </div>
                  <button
                    disabled={isPending}
                    onClick={() => turnIn()}
                    className="w-full btn-primary flex justify-center items-center"
                  >
                    {isPending ? 'Entregando...' : attachments.length > 0 ? 'Entregar' : 'Marcar como completado'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Private comments */}
          <div className="card p-5">
            <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2 text-sm">
              <User className="w-4 h-4 text-gray-400" /> Comentarios privados
            </h3>
            {submission?.feedback && (
              <div className="mb-4 bg-primary-50 p-3 rounded-lg border border-primary-100">
                <p className="text-xs font-semibold text-primary-700 mb-1">{assignment.createdBy?.name}</p>
                <p className="text-sm text-gray-800">{submission.feedback}</p>
              </div>
            )}
            <div className="flex gap-2">
              <Avatar name="Tú" size={8} />
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Añadir comentario..."
                  className="w-full pl-3 pr-10 py-2 bg-gray-50 border border-gray-200 rounded-full text-sm outline-none focus:bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition-all"
                />
                <button className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-primary-500 transition-colors">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page Component ──────────────────────────────────────────────────────
import { Users } from 'lucide-react'; // Moved icons here to fix scoping

export default function AssignmentPage() {
  const { classId, id } = useParams();
  const { user } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ['assignment', id],
    queryFn: () => api.get(`/assignments/${id}`).then(r => r.data.assignment as Assignment),
  });

  if (isLoading) return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-500">Tarea no encontrada</p>
        <Link to={`/classes/${classId}`} className="btn-primary mt-4 inline-flex">Volver a la clase</Link>
      </div>
    </div>
  );

  const isTeacher = user?.id === data.createdBy?.id || user?.role === 'TEACHER';

  return (
    <div className="min-h-screen bg-surface-secondary flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 h-14 flex items-center gap-4 flex-shrink-0 z-10 sticky top-0">
        <Link to={`/classes/${classId}`} className="p-2 hover:bg-gray-100 rounded-full transition-colors group">
          <ArrowLeft className="w-5 h-5 text-gray-500 group-hover:text-gray-900" />
        </Link>
        <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
          <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center">
            <ClipboardList className="w-4 h-4" />
          </div>
          <span className="font-medium text-gray-900 truncate max-w-[300px] sm:max-w-md">{data.title}</span>
        </div>
      </header>
      
      {isTeacher ? <TeacherView assignment={data} /> : <StudentView assignment={data} />}
    </div>
  );
}
