import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, LogIn, BookOpen, Users, ClipboardList, ChevronDown, LogOut, User, Calendar as CalendarIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import NotificationBell from '../components/NotificationBell';
import api from '../lib/api';
import type { Class } from '../types';
import toast from 'react-hot-toast';

const CLASS_COLORS = [
  '#1a73e8', '#0f9d58', '#f4511e', '#8430ce', '#ff7537',
  '#39d2c0', '#e91e63', '#607d8b', '#795548', '#ff5722',
];

function ClassCard({ cls }: { cls: Class }) {
  return (
    <Link to={`/classes/${cls.id}`} className="card group cursor-pointer hover:shadow-card-hover transition-all duration-200">
      {/* Header */}
      <div
        className="h-24 relative p-4 flex flex-col justify-between"
        style={{ backgroundColor: cls.coverColor }}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-white font-semibold text-lg leading-tight line-clamp-1">{cls.name}</h3>
            {cls.section && <p className="text-white/80 text-sm mt-0.5">{cls.section}</p>}
          </div>
        </div>
        <div className="w-12 h-12 bg-white/20 rounded-full absolute bottom-3 right-3 flex items-center justify-center">
          <span className="text-white font-bold text-lg">
            {cls.teacher.name.charAt(0).toUpperCase()}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 border-t border-gray-100">
        <p className="text-sm text-gray-500 truncate">{cls.teacher.name}</p>
      </div>

      {/* Footer */}
      <div className="px-4 pb-4 flex items-center gap-4 text-xs text-gray-400">
        <span className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          {cls._count?.enrollments ?? 0} alumnos
        </span>
        <span className="flex items-center gap-1">
          <ClipboardList className="w-3.5 h-3.5" />
          {cls._count?.assignments ?? 0} tareas
        </span>
      </div>
    </Link>
  );
}

function CreateClassModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [section, setSection] = useState('');
  const [subject, setSubject] = useState('');
  const [selectedColor, setSelectedColor] = useState(CLASS_COLORS[0]);

  const { mutate, isPending } = useMutation({
    mutationFn: (data: object) => api.post('/classes', data).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Clase creada exitosamente');
      onClose();
    },
    onError: () => toast.error('Error al crear la clase'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-modal">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold">Crear clase</h2>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="label">Nombre de la clase *</label>
            <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Matemáticas 101" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Sección</label>
              <input className="input" value={section} onChange={e => setSection(e.target.value)} placeholder="Ej: Sección A" />
            </div>
            <div>
              <label className="label">Materia</label>
              <input className="input" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Ej: Matemáticas" />
            </div>
          </div>
          <div>
            <label className="label">Color de portada</label>
            <div className="flex gap-2 flex-wrap mt-1">
              {CLASS_COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-full transition-transform ${selectedColor === color ? 'scale-125 ring-2 ring-offset-2 ring-gray-400' : 'hover:scale-110'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary">Cancelar</button>
          <button
            disabled={!name.trim() || isPending}
            onClick={() => mutate({ name, section, subject, coverColor: selectedColor })}
            className="btn-primary"
          >
            {isPending ? 'Creando...' : 'Crear clase'}
          </button>
        </div>
      </div>
    </div>
  );
}

function JoinClassModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');

  const { mutate, isPending } = useMutation({
    mutationFn: (data: object) => api.post('/classes/join', data).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('¡Te uniste a la clase exitosamente!');
      onClose();
    },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Código inválido'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-modal">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold">Unirse a clase</h2>
        </div>
        <div className="p-6">
          <label className="label">Código de clase</label>
          <input
            className="input text-2xl tracking-widest font-mono uppercase text-center"
            maxLength={7}
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            placeholder="XXXXXXX"
          />
          <p className="text-xs text-gray-400 mt-2 text-center">Pide el código a tu profesor</p>
        </div>
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary">Cancelar</button>
          <button
            disabled={code.length < 5 || isPending}
            onClick={() => mutate({ code })}
            className="btn-primary"
          >
            {isPending ? 'Uniéndose...' : 'Unirse'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.classes as Class[]),
  });

  const classes = data || [];

  return (
    <div className="min-h-screen bg-surface-secondary">
      {/* Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">Classroom</span>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/calendar" className="text-gray-400 hover:text-primary-600 transition-colors p-2 rounded-full hover:bg-gray-50" title="Ver Calendario">
              <CalendarIcon className="w-5 h-5" />
            </Link>
            <NotificationBell />

            <div className="relative">
              <button
                id="user-menu-btn"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 px-3 py-2 hover:bg-surface-secondary rounded-lg transition-colors"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden bg-primary-500 flex items-center justify-center text-white text-sm font-semibold border border-gray-200">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user?.name.charAt(0).toUpperCase()
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-modal border border-gray-100 py-1 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                    <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-surface-secondary transition-colors"
                  >
                    <User className="w-4 h-4" />
                    Mi perfil
                  </Link>
                  <button
                    onClick={() => { logout(); setShowUserMenu(false); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mis clases</h1>
            <p className="text-gray-500 text-sm mt-1">
              {user?.role === 'TEACHER' ? 'Clases que impartes' : 'Clases en las que estás inscrito'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'STUDENT' && (
              <button onClick={() => setShowJoin(true)} className="btn-secondary" id="join-class-btn">
                <LogIn className="w-4 h-4" />
                Unirse a clase
              </button>
            )}
            {user?.role === 'TEACHER' && (
              <button onClick={() => setShowCreate(true)} className="btn-primary" id="create-class-btn">
                <Plus className="w-4 h-4" />
                Nueva clase
              </button>
            )}
          </div>
        </div>

        {/* Classes grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-24 bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : classes.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-surface-tertiary rounded-3xl flex items-center justify-center mx-auto mb-5">
              <BookOpen className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {user?.role === 'TEACHER' ? 'No has creado ninguna clase' : 'No estás inscrito en ninguna clase'}
            </h3>
            <p className="text-gray-500 text-sm mb-6">
              {user?.role === 'TEACHER' ? 'Crea tu primera clase para empezar' : 'Pide el código a tu profesor para unirte'}
            </p>
            {user?.role === 'TEACHER' ? (
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="w-4 h-4" />
                Crear primera clase
              </button>
            ) : (
              <button onClick={() => setShowJoin(true)} className="btn-primary">
                <LogIn className="w-4 h-4" />
                Unirse a clase
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {classes.map(cls => <ClassCard key={cls.id} cls={cls} />)}
          </div>
        )}
      </main>

      {showCreate && <CreateClassModal onClose={() => setShowCreate(false)} />}
      {showJoin && <JoinClassModal onClose={() => setShowJoin(false)} />}
    </div>
  );
}
