'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search as SearchIcon, FileText, File, Image as ImageIcon, SearchX } from 'lucide-react';
import { dbAPI, VFile, VCategory } from '@/lib/db';
import { triggerHapticTick } from './RewardSystem';
import HeaderFunction from '@/components/HeaderLabel'
export function SearchComponent({ onSelectFile }: { onSelectFile: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState<VFile[]>([]);
  const [categories, setCategories] = useState<VCategory[]>([]);
  
  useEffect(() => {
    dbAPI.getFiles().then(setFiles);
    dbAPI.getCategories().then(setCategories);
  }, []);

  const results = useMemo(() => {
    if (!query.trim()) return files.slice(0, 5); // recent 5
    const q = query.toLowerCase();
    return files.filter(f => {
        const cat = categories.find(c => c.id === f.categoryId);
        return f.name.toLowerCase().includes(q) || (cat && cat.name.toLowerCase().includes(q));
    });
  }, [query, files, categories]);

  const highlightMatches = (text: string) => {
    if(!query.trim()) return text;
    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => 
       regex.test(part) ? <span key={i} className="text-[#DC143C] font-bold">{part}</span> : part
    );
  };

  return (
    <div className="p-2 pt-5 pb-32">
      <div className="mb-8">
        <HeaderFunction label="Search" />
        <div className="relative">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input 
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search files, categories..."
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 pl-12 pr-4 text-gray-900 placeholder:text-gray-400 outline-none focus:border-[#DC143C] focus:bg-white transition-colors"
            />
        </div>
      </div>

      <div>
          {!query.trim() && files.length > 0 && <h3 className="text-sm font-bold text-gray-400 mb-4 px-1 uppercase tracking-wider">Recent Files</h3>}

          {results.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                      <SearchX className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-gray-500 text-sm">No results found for "{query}"</p>
              </div>
          ) : (
              <div className="space-y-3">
                  {results.map((f, i) => {
                      const isPdf = f.type.toLowerCase() === 'pdf';
                      const isDocx = f.type.toLowerCase() === 'docx';
                      const isImage = ['png', 'jpg', 'jpeg'].includes(f.type.toLowerCase());
                      const iconColor = isPdf ? 'text-red-500 bg-red-50' : isDocx ? 'text-blue-500 bg-blue-50' : 'text-gray-500 bg-gray-50';
                      const Icon = isImage ? ImageIcon : isDocx ? FileText : File;

                      return (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            key={f.id}
                            onClick={() => {
                                triggerHapticTick();
                                onSelectFile(f.id);
                            }}
                            className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center gap-4 cursor-pointer active:scale-95 transition-transform"
                          >
                               <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
                                  <Icon className="w-6 h-6" />
                               </div>
                               <div className="flex-1 min-w-0">
                                  <p className="text-gray-900 truncate">{highlightMatches(f.name)}</p>
                                  <p className="text-xs text-gray-500">{new Date(f.createdAt).toLocaleDateString()}</p>
                               </div>
                          </motion.div>
                      );
                  })}
              </div>
          )}
      </div>
    </div>
  );
}
