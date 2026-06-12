import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ArrowLeft, Camera } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import toast from 'react-hot-toast';

const schema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
});
type FormData = z.infer<typeof schema>;

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [isUploading, setIsUploading] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty } } = useForm<FormData>({
    defaultValues: { name: user?.name || '' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      const res = await api.patch('/users/me', data);
      updateUser(res.data.user);
      toast.success('Perfil actualizado');
    } catch {
      toast.error('Error al actualizar el perfil');
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(res.data.user);
      toast.success('Avatar actualizado');
    } catch {
      toast.error('Error al subir el avatar');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-secondary">
      <header className="bg-white border-b border-gray-200 px-6 h-14 flex items-center gap-4">
        <Link to="/" className="btn-ghost p-2">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="font-semibold text-gray-900">Mi perfil</span>
      </header>

      <main className="max-w-lg mx-auto px-4 py-8">
        <div className="card p-8">
          {/* Avatar */}
          <div className="flex flex-col items-center mb-8">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-primary-500 flex items-center justify-center text-white text-3xl font-bold overflow-hidden">
                {user?.avatar ? (
                  <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.name.charAt(0).toUpperCase()
                )}
              </div>
              <label className={`absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center cursor-pointer border border-gray-200 hover:bg-gray-50 transition-colors ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <Camera className="w-4 h-4 text-gray-600" />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} disabled={isUploading} />
              </label>
            </div>
            <div className="mt-3 text-center">
              <p className="font-semibold text-gray-900">{user?.name}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
              <span className={`badge mt-1 ${user?.role === 'TEACHER' ? 'badge-blue' : 'badge-green'}`}>
                {user?.role === 'TEACHER' ? 'Profesor' : 'Estudiante'}
              </span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label" htmlFor="profile-name">Nombre completo</label>
              <input
                id="profile-name"
                className={`input ${errors.name ? 'border-red-400' : ''}`}
                {...register('name')}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="label">Correo electrónico</label>
              <input className="input bg-gray-50 text-gray-500 cursor-not-allowed" value={user?.email} disabled />
              <p className="text-xs text-gray-400 mt-1">El correo no puede ser modificado</p>
            </div>

            <button
              type="submit"
              disabled={!isDirty || isSubmitting}
              className="btn-primary w-full justify-center"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
