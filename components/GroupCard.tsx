import React, { useState } from 'react';
import { PdfGroup } from '../types';
import { FileText, Wand2, Download, Trash2, Check, Loader2, Layers, Square, CheckSquare } from 'lucide-react';
import { generateSmartName } from '../services/geminiService';

interface GroupCardProps {
  group: PdfGroup;
  isSelected: boolean;
  onToggleSelect: () => void;
  onMerge: (groupId: string, finalName: string) => void;
  onRemove: (groupId: string) => void;
  onRename: (groupId: string, newName: string) => void;
}

const GroupCard: React.FC<GroupCardProps> = ({ 
  group, 
  isSelected, 
  onToggleSelect, 
  onMerge, 
  onRemove, 
  onRename 
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(group.name);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAiRename = async () => {
    if (group.files.length === 0) return;
    setIsAnalyzing(true);
    try {
      // Analyze the first file to guess the content context
      const smartName = await generateSmartName(group.files[0].file);
      setEditedName(smartName);
      onRename(group.id, smartName);
    } catch (error) {
      console.error("Error AI renaming:", error);
      alert("Error al contactar con Gemini. Verifica tu API Key.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleMergeClick = () => {
    onMerge(group.id, editedName);
  };

  return (
    <div 
      className={`border rounded-lg p-5 shadow-lg flex flex-col gap-4 transition-all duration-200 
        ${isSelected 
          ? 'bg-slate-800/90 border-blue-500 shadow-blue-500/10' 
          : 'bg-slate-800 border-slate-700 hover:border-slate-600'
        }`}
    >
      <div className="flex justify-between items-start">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <button 
            onClick={onToggleSelect}
            className="mt-1 text-slate-400 hover:text-white focus:outline-none transition-colors"
          >
            {isSelected ? (
              <CheckSquare className="w-5 h-5 text-blue-500" />
            ) : (
              <Square className="w-5 h-5" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Grupo Detectado</span>
            </div>
            
            {isEditingName ? (
              <div className="flex gap-2 items-center mt-1">
                  <input 
                      type="text" 
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      className="bg-slate-900 border border-slate-600 text-white px-2 py-1 rounded text-sm w-full focus:outline-none focus:border-blue-500"
                      autoFocus
                      onBlur={() => {
                          setIsEditingName(false);
                          onRename(group.id, editedName);
                      }}
                      onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                              setIsEditingName(false);
                              onRename(group.id, editedName);
                          }
                      }}
                  />
              </div>
            ) : (
               <h3 
                  className="text-lg font-medium text-white truncate cursor-pointer hover:text-blue-300 flex items-center gap-2 group/title"
                  onClick={() => setIsEditingName(true)}
                  title="Click para editar nombre"
               >
                  {group.name}
                  <span className="text-slate-500 text-xs opacity-0 group-hover/title:opacity-100 transition-opacity">(Editar)</span>
               </h3>
            )}
            <p className="text-slate-400 text-sm mt-1">{group.files.length} archivos encontrados</p>
          </div>
        </div>
        
        <button 
            onClick={() => onRemove(group.id)}
            className="text-slate-500 hover:text-red-400 p-1 rounded transition-colors"
            title="Descartar grupo"
        >
            <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Files List Preview */}
      <div className="bg-slate-900/50 rounded-md p-3 max-h-32 overflow-y-auto space-y-2 border border-slate-800">
        {group.files.map((f, idx) => (
            <div key={f.id} className="flex items-center gap-2 text-sm text-slate-300">
                <FileText className="w-3 h-3 text-slate-500 flex-shrink-0" />
                <span className="truncate">{f.name}</span>
            </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-auto pt-2">
        <button
            onClick={handleAiRename}
            disabled={isAnalyzing || group.status === 'merging'}
            className="flex-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 py-2 rounded-md flex items-center justify-center gap-2 text-sm font-medium transition-all disabled:opacity-50"
            title="Usar IA para sugerir nombre basado en contenido"
        >
            {isAnalyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
                <Wand2 className="w-4 h-4" />
            )}
            {isAnalyzing ? "Analizando..." : "Auto-Nombre IA"}
        </button>

        <button
            onClick={handleMergeClick}
            disabled={group.status === 'merging'}
            className={`flex-1 py-2 rounded-md flex items-center justify-center gap-2 text-sm font-medium transition-all text-white shadow-md
                ${group.status === 'success' 
                    ? 'bg-green-600 hover:bg-green-500' 
                    : 'bg-blue-600 hover:bg-blue-500'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
            {group.status === 'merging' ? (
                <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Fusionando...
                </>
            ) : group.status === 'success' ? (
                <>
                    <Check className="w-4 h-4" />
                    ¡Listo!
                </>
            ) : (
                <>
                    <Download className="w-4 h-4" />
                    Fusionar PDF
                </>
            )}
        </button>
      </div>
    </div>
  );
};

export default GroupCard;