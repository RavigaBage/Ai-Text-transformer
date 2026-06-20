'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, PenTool, Search, Clock, X, Menu } from 'lucide-react';
import clsx from 'clsx';

export type TabType = 'library' | 'text' | 'search' | 'history';

interface BottomNavProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const [isOpen, setIsOpen] = useState(false);

  const tabs: { id: TabType; icon: React.ReactNode; label: string }[] = [
    { id: 'library', icon: <Home className="w-6 h-6" />, label: 'Library' },
    { id: 'text', icon: <PenTool className="w-6 h-6" />, label: 'Text' },
    { id: 'search', icon: <Search className="w-6 h-6" />, label: 'Search' },
    { id: 'history', icon: <Clock className="w-6 h-6" />, label: 'History' },
  ];

  const handleTabClick = (id: TabType) => {
    setIsOpen(false);
    onChangeTab(id);
    if (navigator.vibrate) navigator.vibrate(50);
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="mb-4  backdrop-blur-md border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.08)] rounded-full px-4 py-2 flex items-center space-x-6 bg-[#DC143C]"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleTabClick(tab.id)}
                  className={clsx(
                    "flex flex-col items-center justify-center p-2 rounded-xl transition-colors shrink-0",
                    isActive ? "text-[#FFD700]" : "text-[#fff] hover:text-gray-600"
                  )}
                >
                  {tab.icon}
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="w-1.5 h-1.5 rounded-full bg-[#fff] mt-1"
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
      
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => {
            setIsOpen(!isOpen);
            if (navigator.vibrate) navigator.vibrate(30);
        }}
        className="w-14 h-14 bg-[#DC143C] text-white rounded-full flex items-center justify-center shadow-[0_4px_14px_rgba(220,20,60,0.4)]"
      >
        <motion.div
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </motion.div>
      </motion.button>
    </div>
  );
}
