import React, { useCallback } from 'react';
import { Upload, FileUp } from 'lucide-react';

interface DropZoneProps {
  onFilesDropped: (files: File[]) => void;
}

const DropZone: React.FC<DropZoneProps> = ({ onFilesDropped }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const files = Array.from<File>(e.dataTransfer.files).filter(
        (file) => file.type === 'application/pdf'
      );
      if (files.length > 0) {
        onFilesDropped(files);
      }
    },
    [onFilesDropped]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from<File>(e.target.files).filter(
        (file) => file.type === 'application/pdf'
      );
      if (files.length > 0) {
        onFilesDropped(files);
      }
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className="w-full border-2 border-dashed border-slate-600 hover:border-blue-500 bg-slate-800/50 hover:bg-slate-800 transition-all rounded-xl p-10 text-center cursor-pointer group"
    >
      <input
        type="file"
        multiple
        accept=".pdf"
        className="hidden"
        id="file-upload"
        onChange={handleFileInput}
      />
      <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
        <div className="bg-slate-700 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform group-hover:bg-blue-600/20">
          <Upload className="w-8 h-8 text-blue-400" />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Arrastra tus archivos PDF aquí</h3>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          O haz clic para explorar. Los archivos se agruparán automáticamente basándose en su nombre (omitiendo los últimos 2 caracteres).
        </p>
      </label>
    </div>
  );
};

export default DropZone;