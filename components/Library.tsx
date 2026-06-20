'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { dbAPI, VFile, VCategory } from '@/lib/db';
import { FolderPlus, FileText, File, FileCode, MoreVertical, Plus, Image as ImageIcon } from 'lucide-react';
import { triggerReward, triggerHapticTick } from './RewardSystem';
import HeaderFunction from '@/components/HeaderLabel'
export function Library() {
  const [files, setFiles] = useState<VFile[]>([]);
  const [categories, setCategories] = useState<VCategory[]>([]);
  const [mode, setMode] = useState<'live' | 'imported' | 'none'>('none');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const f = await dbAPI.getFiles();
    const c = await dbAPI.getCategories();
    setFiles(f);
    setCategories(c);
  };

  useEffect(() => {
    loadData().then(() => setLoading(false));
  }, []);

  const connectFolderFallback = () => {
    const input = document.createElement('input');
    input.type = 'file';
    (input as any).webkitdirectory = true;
    input.multiple = true;
    input.onchange = async (e: any) => {
      setMode('imported');
      const uploadedFiles = Array.from(e.target.files || []) as File[];
      for (const file of uploadedFiles) {
        await dbAPI.addFile({
          name: file.name,
          type: file.name.split('.').pop() || '',
          categoryId: null,
          sourceHandleRef: null,
          createdAt: file.lastModified,
          lastModifiedAt: file.lastModified,
          sizeBytes: file.size,
          importedBlob: file,
        });
      }
      await loadData();
      triggerReward('first_folder_imported', 'Files imported!');
    };
    input.click();
  };

  const connectFolder = async () => {
    triggerHapticTick();
    try {
      if ('showDirectoryPicker' in window) {
        try {
          const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
          await dbAPI.setSetting('liveDirectoryHandle', handle);
          setMode('live');
          
          let fileCount = 0;
          for await (const entry of handle.values()) {
            if (entry.kind === 'file') {
              const file = await entry.getFile();
              await dbAPI.addFile({
                name: file.name,
                type: file.name.split('.').pop() || '',
                categoryId: null,
                sourceHandleRef: entry,
                createdAt: file.lastModified,
                lastModifiedAt: file.lastModified,
                sizeBytes: file.size,
              });
              await dbAPI.addHistory({ type: 'imported', fileId: entry.name, fileNameSnapshot: entry.name, fromCategoryId: null, toCategoryId: null });
              fileCount++;
            }
          }
          await loadData();
          triggerReward('first_folder', 'First folder connected!');
          if (fileCount > 0) triggerReward('first_files', `${fileCount} files catalogued!`);
        } catch (err: any) {
          if (err.message && err.message.includes('Cross origin')) {
            alert("Live Folders are disabled in the preview frame. Using Imported mode instead. To use Live Folders, open the app in a new tab!");
            connectFolderFallback();
          } else {
            console.error(err);
          }
        }
      } else {
        connectFolderFallback();
      }
    } catch (e) {
      console.error(e);
      // user cancelled
    }
  };

  if (loading) return null;

  return (
    <div className="p-2 pt-5 pb-32">
      <div className="flex items-center justify-between mb-8">
        <HeaderFunction label="Library" />
        {mode !== 'none' && (
          <span className="text-xs font-medium px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full">
            {mode === 'live' ? 'Live Folder' : 'Imported Copy'}
          </span>
        )}
      </div>

      {files.length === 0 && mode === 'none' ? (
        <div className="flex flex-col items-center justify-center h-[50vh] text-center">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
            <FolderPlus className="w-10 h-10 text-[#DC143C]" />
          </div>
          <h2 className="text-xl font-bold mb-2">Connect a folder to begin</h2>
          <p className="text-gray-500 mb-8 max-w-xs text-sm leading-relaxed">
            VaultKeep organizes your sermons and documents locally.
          </p>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={connectFolder}
            className="bg-[#DC143C] text-white font-bold py-4 px-8 rounded-2xl shadow-[0_4px_14px_rgba(220,20,60,0.3)]"
          >
            Choose Folder
          </motion.button>
        </div>
      ) : (
        <div className="space-y-8">
           {/* Categories */}
           <Categories categories={categories} onAddCategory={async (name, color) => {
               await dbAPI.addCategory({ name, color, createdAt: Date.now() });
               triggerReward('first_category', 'Category created!');
               loadData();
           }} />

           {/* Files */}
           <div>
              <h3 className="text-lg font-bold mb-4">All Files</h3>
              {files.length === 0 ? (
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-center text-sm text-gray-500">
                      Folder is empty.
                  </div>
              ) : (
                  <div className="space-y-3">
                    {files.map(f => <FileCard key={f.id} file={f} categories={categories} onDelete={async () => {
                        await dbAPI.deleteFile(f.id);
                        await dbAPI.addHistory({ type: 'deleted', fileId: f.id, fileNameSnapshot: f.name, fromCategoryId: f.categoryId, toCategoryId: null });
                        loadData();
                    }} onMove={async (catId) => {
                        await dbAPI.updateFile({ ...f, categoryId: catId || null });
                        await dbAPI.addHistory({ type: 'moved', fileId: f.id, fileNameSnapshot: f.name, fromCategoryId: f.categoryId, toCategoryId: catId || null });
                        loadData();
                    }} />)}
                  </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
}

function Categories({ categories, onAddCategory }: { categories: VCategory[], onAddCategory: (n: string, c: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold">Categories</h3>
        <button onClick={() => {
            triggerHapticTick();
            setAdding(!adding);
        }} className="text-[#DC143C] p-2 hover:bg-red-50 rounded-full transition-colors">
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {adding && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-4 flex gap-2">
            <input 
              value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. Sunday Sermons" 
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm outline-none focus:border-[#DC143C]"
            />
            <button onClick={() => {
                if(name.trim()){ onAddCategory(name.trim(), '#DC143C'); setName(''); setAdding(false); }
            }} className="bg-[#DC143C] text-white px-4 rounded-xl font-bold text-sm">Add</button>
        </motion.div>
      )}

      {categories.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No categories yet.</p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map(c => (
                <div key={c.id} className="collapse-0 shrink-0 border border-gray-100 shadow-sm rounded-2xl px-5 py-3 flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="font-medium text-sm">{c.name}</span>
                </div>
            ))}
        </div>
      )}
    </div>
  );
}

function FileCard({ file, categories, onDelete, onMove }: { file: VFile, categories: VCategory[], onDelete: () => void, onMove: (catId: string) => void }) {
    const isPdf = file.type.toLowerCase() === 'pdf';
    const isDocx = file.type.toLowerCase() === 'docx';
    const isImage = ['png', 'jpg', 'jpeg'].includes(file.type.toLowerCase());

    const iconColor = isPdf ? 'text-red-500 bg-red-50' : isDocx ? 'text-blue-500 bg-blue-50' : 'text-gray-500 bg-gray-50';
    const Icon = isImage ? ImageIcon : isDocx ? FileText : File;

    const [showMenu, setShowMenu] = useState(false);
    const [showMove, setShowMove] = useState(false);

    const activeCat = categories.find(c => c.id === file.categoryId);

    return (
        <div className="relative group bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
               <Icon className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
               <p className="font-bold text-gray-900 truncate">{file.name}</p>
               <div className="flex items-center gap-2 mt-1">
                   <p className="text-xs text-gray-500">{new Date(file.createdAt).toLocaleDateString()}</p>
                   {activeCat && (
                       <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md" style={{ color: activeCat.color, backgroundColor: `${activeCat.color}15` }}>
                           {activeCat.name}
                       </span>
                   )}
               </div>
            </div>
            <button onClick={() => {
                triggerHapticTick();
                setShowMenu(!showMenu);
                setShowMove(false);
            }} className="p-2 text-gray-400 hover:text-gray-600 rounded-full">
               <MoreVertical className="w-5 h-5" />
            </button>

            <AnimatePresence>
                {showMenu && !showMove && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute right-4 top-14 bg-white border border-gray-100 shadow-lg rounded-xl z-20 w-40 overflow-hidden"
                    >
                        <button className="w-full text-left px-4 py-3 text-sm font-medium hover:bg-gray-50" onClick={() => setShowMove(true)}>Move to category</button>
                        <button className="w-full text-left px-4 py-3 text-sm font-medium hover:bg-gray-50 text-[#DC143C]" onClick={onDelete}>Delete</button>
                    </motion.div>
                )}
                
                {showMenu && showMove && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute right-4 top-14 bg-white border border-gray-100 shadow-lg rounded-xl z-20 w-48 overflow-hidden max-h-48 overflow-y-auto"
                    >
                        <div className="px-4 py-2 bg-gray-50 text-xs font-bold text-gray-500 uppercase tracking-wider flex justify-between items-center">
                            Select Category
                            <button onClick={() => setShowMenu(false)} className="text-gray-400">&times;</button>
                        </div>
                        <button className="w-full text-left px-4 py-3 text-sm font-medium hover:bg-gray-50 border-b border-gray-50" onClick={() => { onMove(''); setShowMenu(false); }}>
                            (Remove category)
                        </button>
                        {categories.map(c => (
                            <button key={c.id} className="w-full text-left px-4 py-3 text-sm font-medium hover:bg-gray-50 flex items-center gap-2"
                                onClick={() => { onMove(c.id); setShowMenu(false); }}>
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                                <span className="truncate">{c.name}</span>
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
