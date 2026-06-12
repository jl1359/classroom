import { useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BarChart2, Download, Search, Calendar as CalendarIcon } from 'lucide-react';
import api from '../lib/api';
import type { User, Assignment, Submission } from '../types';

interface GradesData {
  assignments: (Assignment & { submissions: (Submission & { student: User })[] })[];
  students: User[];
}

function Avatar({ name, avatar, size = 8 }: { name: string; avatar?: string | null; size?: number }) {
  const s = `w-${size} h-${size}`;
  if (avatar) return <img src={avatar} alt={name} className={`${s} rounded-full object-cover`} />;
  return (
    <div className={`${s} bg-primary-500 rounded-full flex items-center justify-center text-white font-semibold text-xs`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export default function GradesPage() {
  const { id } = useParams<{ id: string }>();
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['grades', id],
    queryFn: () => api.get(`/submissions/classes/${id}/grades`).then(r => r.data as GradesData),
  });

  const assignments = useMemo(() => {
    if (!data?.assignments) return [];
    return [...data.assignments].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [data]);

  const students = useMemo(() => {
    if (!data?.students) return [];
    let filtered = data.students;
    if (searchTerm) {
      filtered = filtered.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }, [data, searchTerm]);

  const calculateAverage = (studentId: string) => {
    if (!assignments.length) return null;
    let earned = 0;
    let max = 0;
    
    assignments.forEach(assignment => {
      const sub = assignment.submissions?.find(s => s.studentId === studentId);
      if (sub?.grade !== null && sub?.grade !== undefined) {
        earned += sub.grade;
        max += assignment.points || 100;
      }
    });

    if (max === 0) return null;
    return ((earned / max) * 100).toFixed(1);
  };

  const exportToCSV = () => {
    if (!data) return;
    
    const headers = ['Alumno', 'Email', 'Promedio General (%)', ...assignments.map(a => a.title)];
    
    const rows = data.students.map(student => {
      const studentGrades = assignments.map(assignment => {
        const sub = assignment.submissions?.find(s => s.studentId === student.id);
        return sub?.grade !== null && sub?.grade !== undefined ? sub.grade : '';
      });
      
      const avg = calculateAverage(student.id) || '';
      return [student.name, student.email, avg, ...studentGrades];
    });
    
    const csvContent = [headers, ...rows].map(e => e.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `calificaciones_${id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen bg-surface-secondary flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-500">Error al cargar el libro de calificaciones</p>
        <Link to={`/classes/${id}`} className="btn-primary mt-4 inline-flex">Volver a la clase</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-secondary flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 h-14 flex items-center justify-between flex-shrink-0 z-20 sticky top-0">
        <div className="flex items-center gap-4">
          <Link to={`/classes/${id}`} className="p-2 hover:bg-gray-100 rounded-full transition-colors group">
            <ArrowLeft className="w-5 h-5 text-gray-500 group-hover:text-gray-900" />
          </Link>
          <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
            <div className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
              <BarChart2 className="w-4 h-4" />
            </div>
            <span className="font-medium text-gray-900">Libro de calificaciones</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/calendar" className="text-gray-400 hover:text-primary-600 transition-colors p-2 rounded-full hover:bg-gray-50" title="Ver Calendario">
            <CalendarIcon className="w-5 h-5" />
          </Link>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar alumno..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-400 focus:bg-white w-64"
            />
          </div>
          <button onClick={exportToCSV} className="btn-secondary text-sm">
            <Download className="w-4 h-4" /> Exportar CSV
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden inline-block min-w-full">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky left-0 bg-gray-50 border-r border-gray-200 min-w-[250px]">
                  Alumno
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[120px] border-r border-gray-200">
                  Promedio
                </th>
                {assignments.map(assignment => (
                  <th key={assignment.id} className="px-6 py-4 text-center text-xs font-medium text-gray-600 tracking-wider min-w-[150px] max-w-[200px]">
                    <div className="truncate mb-1 font-semibold text-gray-800" title={assignment.title}>
                      {assignment.title}
                    </div>
                    <div className="text-gray-400 font-normal">
                      sobre {assignment.points || 100}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={assignments.length + 2} className="px-6 py-8 text-center text-gray-500 text-sm">
                    {data.students.length === 0 ? 'No hay alumnos inscritos en la clase' : 'No se encontraron alumnos'}
                  </td>
                </tr>
              ) : (
                students.map(student => {
                  const avg = calculateAverage(student.id);
                  return (
                    <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap sticky left-0 bg-white border-r border-gray-200 group-hover:bg-gray-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.name} avatar={student.avatar} size={8} />
                          <div>
                            <div className="text-sm font-medium text-gray-900">{student.name}</div>
                            <div className="text-xs text-gray-500">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center border-r border-gray-200">
                        {avg ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            parseFloat(avg) >= 90 ? 'bg-green-100 text-green-800' :
                            parseFloat(avg) >= 70 ? 'bg-blue-100 text-blue-800' :
                            parseFloat(avg) >= 60 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {avg}%
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                      {assignments.map(assignment => {
                        const sub = assignment.submissions?.find(s => s.studentId === student.id);
                        return (
                          <td key={assignment.id} className="px-6 py-4 whitespace-nowrap text-center text-sm">
                            {sub?.grade !== null && sub?.grade !== undefined ? (
                              <span className="font-semibold text-gray-900">{sub.grade}</span>
                            ) : sub?.status === 'SUBMITTED' ? (
                              <span className="text-green-600 font-medium text-xs bg-green-50 px-2 py-1 rounded">Entregado</span>
                            ) : sub?.status === 'RETURNED' ? (
                              <span className="text-orange-500 font-medium text-xs bg-orange-50 px-2 py-1 rounded">Devuelto</span>
                            ) : (
                              <span className="text-gray-300">-</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
