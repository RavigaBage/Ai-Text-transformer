'use client';

import { useState, useEffect } from 'react';
import { BottomNav, TabType } from '@/components/BottomNav';
import { motion, AnimatePresence } from 'motion/react';
import { Library } from '@/components/Library';
import { TextTransform } from '@/components/TextTransform';
import { SearchComponent } from '@/components/SearchComponent';
import { HistoryComponent } from '@/components/HistoryComponent';
import { RewardSystem } from '@/components/RewardSystem';

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>('library');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-white relative pb-32">
      <RewardSystem />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="w-full h-full"
        >
          {activeTab === 'library' && <Library />}
          {activeTab === 'text' && <TextTransform />}
          {activeTab === 'search' && <SearchComponent onSelectFile={(id) => {
              // We could navigate or open it directly
          }} />}
          {activeTab === 'history' && <HistoryComponent />}
        </motion.div>
      </AnimatePresence>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </main>
  );
}
