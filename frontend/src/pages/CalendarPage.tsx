import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import type { Event } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { es } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Calendar as CalendarIcon, Filter } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import NotificationBell from '../components/NotificationBell';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, User, LogOut } from 'lucide-react';

const locales = {
  'es': es,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface UpcomingAssignment {
  id: string;
  title: string;
  dueDate: string;
  classId: string;
  class: {
    id: string;
    name: string;
    coverColor: string;
  };
}

export default function CalendarPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');

  const { data: assignments = [], isLoading } = useQuery<UpcomingAssignment[]>({
    queryKey: ['assignments', 'upcoming'],
    queryFn: () => api.get('/assignments/upcoming').then(res => res.data.assignments),
  });

  // Extract unique classes for the filter dropdown
  const classes = useMemo(() => {
    const map = new Map<string, { id: string, name: string, coverColor: string }>();
    assignments.forEach(a => map.set(a.class.id, a.class));
    return Array.from(map.values());
  }, [assignments]);

  // Filter assignments based on selection
  const filteredAssignments = useMemo(() => {
    if (selectedClassId === 'ALL') return assignments;
    return assignments.filter(a => a.classId === selectedClassId);
  }, [assignments, selectedClassId]);

  // Convert assignments to BigCalendar events
  const events: Event[] = useMemo(() => {
    return filteredAssignments.map(a => {
      const date = new Date(a.dueDate);
      return {
        id: a.id,
        title: `${a.title} (${a.class.name})`,
        start: date,
        end: date,
        resource: a,
      };
    });
  }, [filteredAssignments]);

  const eventStyleGetter = (event: Event) => {
    const assignment = event.resource as UpcomingAssignment;
    const backgroundColor = assignment.class.coverColor || '#3b82f6';
    return {
      style: {
        backgroundColor,
        borderRadius: '4px',
        opacity: 0.9,
        color: '#fff',
        border: '0px',
        display: 'block'
      }
    };
  };

  const handleSelectEvent = (event: Event) => {
    const assignment = event.resource as UpcomingAssignment;
    navigate(`/classes/${assignment.classId}/assignments/${assignment.id}`);
  };

  return (
    <div className="min-h-screen bg-surface-secondary flex flex-col">
      {/* Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-gray-900 text-lg hidden sm:block">Classroom</span>
            </Link>
            
            <div className="h-6 w-px bg-gray-200 mx-1"></div>
            
            <div className="flex items-center gap-2 text-primary-600 bg-primary-50 px-3 py-1.5 rounded-full font-medium text-sm">
              <CalendarIcon className="w-4 h-4" />
              <span>Calendario</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />

            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 px-2 py-2 hover:bg-surface-secondary rounded-lg transition-colors"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden bg-primary-500 flex items-center justify-center text-white text-sm font-semibold border border-gray-200">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user?.name.charAt(0).toUpperCase()
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-gray-500 hidden sm:block" />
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

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col h-[calc(100vh-4rem)]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Calendario de tareas</h1>
            <p className="text-sm text-gray-500 mt-1">Fechas de entrega de tus clases</p>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="input py-2 text-sm max-w-[200px]"
            >
              <option value="ALL">Todas las clases</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 card p-4 bg-white min-h-[500px]">
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <BigCalendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              culture="es"
              messages={{
                next: "Siguiente",
                previous: "Anterior",
                today: "Hoy",
                month: "Mes",
                week: "Semana",
                day: "Día",
                agenda: "Agenda",
                date: "Fecha",
                time: "Hora",
                event: "Evento",
                noEventsInRange: "No hay tareas pendientes en este rango.",
                showMore: total => `+ Ver más (${total})`
              }}
              style={{ height: '100%' }}
              eventPropGetter={eventStyleGetter}
              onSelectEvent={handleSelectEvent}
              popup
            />
          )}
        </div>
      </main>
    </div>
  );
}
