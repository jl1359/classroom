import { useState, useRef } from 'react';
import { Paperclip, X, Loader2, File } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

export interface UploadedFile {
  name: string;
  url: string;
  type: string;
  size: number;
}

interface FileUploaderProps {
  onUploadSuccess: (file: UploadedFile) => void;
  disabled?: boolean;
}

export default function FileUploader({ onUploadSuccess, disabled }: FileUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      toast.error('El archivo excede el límite de 50MB');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setIsUploading(true);
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onUploadSuccess(res.data as UploadedFile);
      toast.success('Archivo subido');
    } catch {
      toast.error('Error al subir el archivo. Verifica tu configuración de Cloudinary.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled || isUploading}
        className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-full transition-colors disabled:opacity-50"
        title="Adjuntar archivo"
      >
        {isUploading ? <Loader2 className="w-5 h-5 animate-spin text-primary-500" /> : <Paperclip className="w-5 h-5" />}
      </button>
    </div>
  );
}

export function AttachmentList({ 
  attachments, 
  onRemove 
}: { 
  attachments: UploadedFile[]; 
  onRemove?: (index: number) => void 
}) {
  if (!attachments.length) return null;
  
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {attachments.map((att, idx) => (
        <div key={idx} className="flex items-center gap-2 pl-3 pr-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg max-w-sm">
          <File className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="text-xs text-gray-700 font-medium truncate flex-1" title={att.name}>{att.name}</span>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(idx)}
              className="p-1 hover:bg-gray-200 rounded text-gray-500 transition-colors flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
