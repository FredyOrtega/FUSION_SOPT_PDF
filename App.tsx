import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip';
import DropZone from './components/DropZone';
import GroupCard from './components/GroupCard';
import { PdfFile, PdfGroup } from './types';
import { mergePdfFiles } from './services/pdfService';
import { FileStack, AlertCircle, CheckSquare, Square, DownloadCloud, Trash2, Loader2, RotateCcw } from 'lucide-react';

const App: React.FC = () => {
  const [groups, setGroups] = useState<PdfGroup[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(new Set());
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [isBulkMerging, setIsBulkMerging] = useState(false);

  useEffect(() => {
    if (!process.env.API_KEY) {
      setApiKeyMissing(true);
    }
  }, []);

  const processFiles = (files: File[]) => {
    const getGroupKey = (filename: string): string => {
      const nameWithoutExt = filename.substring(0, filename.lastIndexOf('.'));
      if (nameWithoutExt.length <= 2) return nameWithoutExt;
      return nameWithoutExt.slice(0, -2);
    };

    const newGroupsMap = new Map<string, PdfFile[]>();

    files.forEach(file => {
      const key = getGroupKey(file.name);
      if (!newGroupsMap.has(key)) {
        newGroupsMap.set(key, []);
      }
      newGroupsMap.get(key)?.push({
        id: uuidv4(),
        file,
        name: file.name
      });
    });

    setGroups(prevGroups => {
      const updatedGroups = [...prevGroups];

      newGroupsMap.forEach((newFiles, key) => {
        const existingGroupIndex = updatedGroups.findIndex(g => g.name === key);
        
        if (existingGroupIndex >= 0) {
          const mergedFiles = [...updatedGroups[existingGroupIndex].files, ...newFiles];
          mergedFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
          
          updatedGroups[existingGroupIndex] = {
            ...updatedGroups[existingGroupIndex],
            files: mergedFiles,
            status: 'idle'
          };
        } else {
          newFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
          
          updatedGroups.push({
            id: uuidv4(),
            name: key,
            files: newFiles,
            status: 'idle'
          });
        }
      });
      return updatedGroups;
    });
  };

  // Selection Logic
  const toggleSelectGroup = (id: string) => {
    const newSelected = new Set(selectedGroupIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedGroupIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedGroupIds.size === groups.length && groups.length > 0) {
      setSelectedGroupIds(new Set());
    } else {
      setSelectedGroupIds(new Set(groups.map(g => g.id)));
    }
  };

  const handleBulkMerge = async () => {
    const groupsToMerge = groups.filter(g => selectedGroupIds.has(g.id));
    if (groupsToMerge.length === 0) return;

    setIsBulkMerging(true);

    try {
      // If only one group, standard merge
      if (groupsToMerge.length === 1) {
        const group = groupsToMerge[0];
        await handleMerge(group.id, group.name);
      } else {
        // Multiple groups: ZIP them
        const zip = new JSZip();
        
        // Update statuses
        setGroups(prev => prev.map(g => 
          selectedGroupIds.has(g.id) ? { ...g, status: 'merging' } : g
        ));

        for (const group of groupsToMerge) {
          try {
            const fileObjects = group.files.map(f => f.file);
            const mergedBlob = await mergePdfFiles(fileObjects);
            const fileName = group.name.toLowerCase().endsWith('.pdf') ? group.name : `${group.name}.pdf`;
            zip.file(fileName, mergedBlob);
            
            // Mark individual as success internally
            setGroups(prev => prev.map(g => g.id === group.id ? { ...g, status: 'success' } : g));
          } catch (e) {
            console.error(`Failed to merge group ${group.name}`, e);
            setGroups(prev => prev.map(g => g.id === group.id ? { ...g, status: 'error' } : g));
          }
        }

        const zipContent = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(zipContent);
        const link = document.createElement('a');
        link.href = url;
        link.download = `pdfs_fusionados_${new Date().getTime()}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
      
      // Clear selection after success? Optional. Let's keep it but maybe reset statuses later
      setTimeout(() => {
        setGroups(prev => prev.map(g => selectedGroupIds.has(g.id) && g.status === 'success' ? { ...g, status: 'idle' } : g));
        setIsBulkMerging(false);
      }, 2000);

    } catch (error) {
      console.error("Bulk merge error", error);
      alert("Hubo un error en el proceso masivo.");
      setIsBulkMerging(false);
    }
  };

  const handleBulkDelete = () => {
    if (confirm(`¿Estás seguro de eliminar ${selectedGroupIds.size} grupos?`)) {
      setGroups(prev => prev.filter(g => !selectedGroupIds.has(g.id)));
      setSelectedGroupIds(new Set());
    }
  };

  const handleReset = () => {
    if (groups.length === 0) return;
    if (confirm('¿Estás seguro de que quieres eliminar TODOS los grupos y empezar de cero?')) {
        setGroups([]);
        setSelectedGroupIds(new Set());
    }
  };

  const handleMerge = async (groupId: string, finalName: string) => {
    const groupIndex = groups.findIndex(g => g.id === groupId);
    if (groupIndex === -1) return;

    // Update status
    setGroups(prev => prev.map(g => g.id === groupId ? { ...g, status: 'merging' } : g));

    try {
        const group = groups.find(g => g.id === groupId);
        if(!group) return;

        const fileObjects = group.files.map(f => f.file);
        const mergedBlob = await mergePdfFiles(fileObjects);
        
        const url = URL.createObjectURL(mergedBlob);
        const link = document.createElement('a');
        link.href = url;
        const downloadName = finalName.toLowerCase().endsWith('.pdf') ? finalName : `${finalName}.pdf`;
        link.download = downloadName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setGroups(prev => prev.map(g => g.id === groupId ? { ...g, status: 'success' } : g));
        
        setTimeout(() => {
             setGroups(prev => prev.map(g => g.id === groupId && g.status === 'success' ? { ...g, status: 'idle' } : g));
        }, 3000);

    } catch (error) {
        console.error("Merge error", error);
        setGroups(prev => prev.map(g => g.id === groupId ? { ...g, status: 'error' } : g));
        alert("Hubo un error al fusionar los archivos.");
    }
  };

  const removeGroup = (groupId: string) => {
    setGroups(prev => prev.filter(g => g.id !== groupId));
    if (selectedGroupIds.has(groupId)) {
        const newSet = new Set(selectedGroupIds);
        newSet.delete(groupId);
        setSelectedGroupIds(newSet);
    }
  };

  const renameGroup = (groupId: string, newName: string) => {
    setGroups(prev => prev.map(g => g.id === groupId ? { ...g, name: newName } : g));
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-3 rounded-lg shadow-lg shadow-blue-900/20">
              <FileStack className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">PDF Fusion Pro</h1>
              <p className="text-slate-400">Organiza y fusiona tus documentos inteligentemente</p>
            </div>
          </div>
          {apiKeyMissing && (
             <div className="flex items-center gap-2 bg-yellow-500/10 text-yellow-500 px-4 py-2 rounded-full border border-yellow-500/20 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>Funciones IA limitadas (Falta API Key)</span>
             </div>
          )}
        </header>

        {/* Main Content */}
        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Upload */}
          <section className="lg:col-span-1 space-y-6">
             <div className="sticky top-8">
                <h2 className="text-xl font-semibold text-white mb-4">Añadir Archivos</h2>
                <DropZone onFilesDropped={processFiles} />
                
                <div className="mt-6 bg-slate-800/50 rounded-lg p-5 border border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">Cómo funciona</h3>
                    <ul className="space-y-3 text-sm text-slate-400">
                        <li className="flex gap-2">
                            <span className="bg-slate-700 text-white w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold shrink-0">1</span>
                            Sube múltiples archivos PDF.
                        </li>
                        <li className="flex gap-2">
                            <span className="bg-slate-700 text-white w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold shrink-0">2</span>
                            El sistema agrupa archivos similares (omite últimos 2 caracteres).
                        </li>
                        <li className="flex gap-2">
                            <span className="bg-slate-700 text-white w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold shrink-0">3</span>
                            Selecciona los grupos y usa "Fusionar Seleccionados" para descargar todo en un ZIP.
                        </li>
                    </ul>
                </div>
             </div>
          </section>

          {/* Right Column: Groups */}
          <section className="lg:col-span-2">
            <div className="flex flex-col gap-4 mb-4">
                 <div className="flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-white">
                        Grupos Detectados 
                        <span className="ml-2 bg-slate-800 px-2 py-0.5 rounded-full text-sm text-slate-400 border border-slate-700">
                            {groups.length}
                        </span>
                    </h2>
                    
                    {groups.length > 0 && (
                        <div className="flex gap-2">
                            <button 
                                onClick={handleReset}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700 hover:border-slate-600 transition-all"
                                title="Eliminar todos los grupos y empezar de cero"
                            >
                                <RotateCcw className="w-4 h-4" />
                                <span className="hidden sm:inline">Resetear</span>
                            </button>

                            <button 
                                onClick={handleBulkDelete}
                                disabled={selectedGroupIds.size === 0}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                                    ${selectedGroupIds.size > 0 
                                        ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' 
                                        : 'text-slate-600 cursor-not-allowed'}`}
                            >
                                <Trash2 className="w-4 h-4" />
                                <span className="hidden sm:inline">Eliminar</span>
                            </button>
                        </div>
                    )}
                 </div>

                 {/* Bulk Actions Toolbar */}
                 {groups.length > 0 && (
                     <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={toggleSelectAll}
                                className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
                            >
                                {selectedGroupIds.size > 0 && selectedGroupIds.size === groups.length ? (
                                    <CheckSquare className="w-5 h-5 text-blue-500" />
                                ) : (
                                    <Square className="w-5 h-5" />
                                )}
                                <span className="text-sm font-medium">Seleccionar Todo</span>
                            </button>
                            <span className="text-slate-500 text-sm border-l border-slate-600 pl-3">
                                {selectedGroupIds.size} seleccionados
                            </span>
                        </div>

                        <button 
                            onClick={handleBulkMerge}
                            disabled={selectedGroupIds.size === 0 || isBulkMerging}
                            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-bold shadow-md transition-all
                                ${selectedGroupIds.size > 0 
                                    ? 'bg-blue-600 hover:bg-blue-500 text-white' 
                                    : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
                        >
                            {isBulkMerging ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <DownloadCloud className="w-4 h-4" />
                            )}
                            Fusionar Seleccionados
                        </button>
                     </div>
                 )}
            </div>

            {groups.length === 0 ? (
                <div className="border-2 border-dashed border-slate-800 rounded-xl h-64 flex flex-col items-center justify-center text-slate-600">
                    <FileStack className="w-12 h-12 mb-3 opacity-20" />
                    <p>No hay grupos todavía. Sube algunos archivos.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {groups.map(group => (
                        <GroupCard 
                            key={group.id} 
                            group={group} 
                            isSelected={selectedGroupIds.has(group.id)}
                            onToggleSelect={() => toggleSelectGroup(group.id)}
                            onMerge={handleMerge}
                            onRemove={removeGroup}
                            onRename={renameGroup}
                        />
                    ))}
                </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};

export default App;