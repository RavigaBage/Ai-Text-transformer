'use client';

import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import { dbAPI } from '@/lib/db';

export function RewardSystem() {
  const [visibleReward, setVisibleReward] = useState<{ id: string, msg: string } | null>(null);

  useEffect(() => {
    const handleReward = async (e: CustomEvent<{ key: string, message: string }>) => {
      const { key, message } = e.detail;
      const isNew = await dbAPI.addAchievement(key);
      if (isNew) {
        showReward(message);
      }
    };

    window.addEventListener('vaultkeep-reward' as any, handleReward as any);
    return () => window.removeEventListener('vaultkeep-reward' as any, handleReward as any);
  }, []);

  const showReward = (msg: string) => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#DC143C', '#FFFFFF', '#FFD700']
    });
    
    if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

    const id = Date.now().toString();
    setVisibleReward({ id, msg });
    setTimeout(() => {
        setVisibleReward((prev) => prev?.id === id ? null : prev);
    }, 4000);
  };

  return (
    <AnimatePresence>
      {visibleReward && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[100] pointer-events-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -20 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="bg-white px-6 py-3 rounded-2xl shadow-[0_10px_40px_rgba(220,20,60,0.3)] border border-[#DC143C]/10 flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-[#DC143C]/10 flex items-center justify-center text-[#DC143C]">
              ✨
            </div>
            <p className="font-bold text-gray-900 tracking-tight">{visibleReward.msg}</p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export const triggerReward = (key: string, message: string) => {
  const event = new CustomEvent('vaultkeep-reward', { detail: { key, message } });
  window.dispatchEvent(event);
};

export const triggerHapticTick = () => {
   if (typeof navigator !== 'undefined' && navigator.vibrate) {
       navigator.vibrate(10);
   }
}
