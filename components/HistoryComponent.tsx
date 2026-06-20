'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { dbAPI, VHistory } from '@/lib/db';
import { RefreshCcw, FolderInput, FilePlus2, FileEdit, Trash2, Ghost } from 'lucide-react';
import { triggerHapticTick } from './RewardSystem';
import { formatDistanceToNow } from 'date-fns';
import HeaderFunction from '@/components/HeaderLabel'

export function HistoryComponent() {
  const [history, setHistory] = useState<VHistory[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const h = await dbAPI.getHistory();
    setHistory(h);
  };

  useEffect(() => {
    loadData().then(() => setLoading(false));
  }, []);

  const handleUndo = async (item: VHistory) => {
      triggerHapticTick();
      if(item.type === 'deleted') {
          // Restore mechanism would go here, requiring access to actual file if deleted from fs
          // For now, remove from history to clear
          await dbAPI.removeHistory(item.id);
          loadData();
      }
  };

  if(!loading && history.length === 0) {
      return (
          <div className="p-6 pt-12 pb-32 flex flex-col items-center justify-center h-screen -mt-20">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                 <Ghost className="w-10 h-10 text-gray-300" />
              </div>
              <h2 className="text-xl font-bold mb-2">It's quiet here</h2>
              <p className="text-gray-500 text-sm">Your catalog activity will appear here.</p>
          </div>
      );
  }

  return (
    <div className="p-2 pt-5 pb-32">
      <div className="mb-8">
        <HeaderFunction label="history" />
        <p className="text-sm text-gray-500 mt-2">Activity and recent changes</p>
      </div>

      <div className="relative border-l-2 border-gray-100 pl-6 space-y-8 ml-3">
          <AnimatePresence>
            {history.map((item, i) => {
                let icon, title, color;
                switch(item.type) {
                    case 'created':
                        icon = <FilePlus2 className="w-4 h-4 text-green-600" />;
                        color = 'bg-green-100 border-green-200 text-green-600';
                        title = 'Created';
                        break;
                    case 'imported':
                        icon = <FolderInput className="w-4 h-4 text-blue-600" />;
                        color = 'bg-blue-100 border-blue-200 text-blue-600';
                        title = 'Imported';
                        break;
                    case 'deleted':
                        icon = <Trash2 className="w-4 h-4 text-red-600" />;
                        color = 'bg-red-100 border-red-200 text-red-600';
                        title = 'Deleted';
                        break;
                    case 'renamed':
                    case 'moved':
                        icon = <FileEdit className="w-4 h-4 text-orange-600" />;
                        color = 'bg-orange-100 border-orange-200 text-orange-600';
                        title = item.type === 'moved' ? 'Moved' : 'Renamed';
                        break;
                }

                const isRecentDelete = item.type === 'deleted' && (Date.now() - item.timestamp < 10000); // 10s window

                return (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="relative"
                    >
                        <div className={`absolute -left-[37px] top-1 w-7 h-7 rounded-full border bg-white flex items-center justify-center shadow-sm z-10 ${color.split(' ')[1]}`}>
                           {icon}
                        </div>
                        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-4">
                            <div className="flex justify-between items-start mb-1">
                                <p className="font-bold text-gray-900 text-sm truncate pr-4">{item.fileNameSnapshot}</p>
                                <span className="text-xs text-gray-400 whitespace-nowrap">
                                    {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                                </span>
                            </div>
                            <div className="flex items-center justify-between mt-2">
                                <p className="text-xs text-gray-500 flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded-md font-medium text-[10px] uppercase tracking-wide ${color}`}>{title}</span>
                                    {item.toCategoryId && <span>to folder</span>}
                                </p>
                                {isRecentDelete && (
                                    <button onClick={() => handleUndo(item)} className="text-xs font-bold text-[#DC143C] flex items-center gap-1 hover:underline">
                                        <RefreshCcw className="w-3 h-3" /> Undo
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                );
            })}
          </AnimatePresence>
      </div>
    </div>
  );
}
