'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { PenTool, FileText, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { triggerReward, triggerHapticTick } from './RewardSystem';
import { dbAPI } from '@/lib/db';
import { Document, Paragraph, Packer, TextRun } from 'docx';
import HeaderFunction from '@/components/HeaderLabel'
export function TextTransform() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [result, setResult] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadingMessages = [
    "Tidying up your paragraphs...",
    "Adding the finishing touches...",
    "Crafting clean headings...",
    "Almost there..."
  ];
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

  const handleTransform = async () => {
  if (!text.trim()) return;

  triggerHapticTick();
  setStatus("loading");

  const interval = setInterval(() => {
    setLoadingMsgIdx((i) => (i + 1) % loadingMessages.length);
  }, 2000);

  try {
    const res = await fetch("/api/transform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    clearInterval(interval);

    const data = await res.json();

    if (!res.ok) throw new Error(data.error);

    setResult(data.result);

    // optional: track usage in UI
    console.log("Usage:", data.usage);

    setStatus("success");

    triggerReward(
      "first_sermon_transformed",
      "Text Transformed successfully & formatted!"
    );
  } catch (e: any) {
    clearInterval(interval);
    setErrorMsg(e.message || "Something went wrong");
    setStatus("error");
  }
    };

  const handleSaveToDocx = async () => {
      triggerHapticTick();
      try {
          // generate docx
          const paragraphs = result.split('\n').filter(p => p.trim()).map(p => {
              return new Paragraph({
                  children: [new TextRun(p)]
              });
          });
          
          const doc = new Document({
              sections: [{
                  properties: {},
                  children: paragraphs
              }]
          });

          const blob = await Packer.toBlob(doc);
          
          // Try to handle with directoryPicker if in live mode
          const dirHandle = await dbAPI.getSetting('liveDirectoryHandle');
          if (dirHandle) {
              try {
                  const user_name = prompt('Give this document a title');
                  const newFileName = `${user_name ?? 'default_title'}.docx`;
                  const fileHandle = await dirHandle.getFileHandle(newFileName, { create: true });
                  const writable = await fileHandle.createWritable();
                  await writable.write(blob);
                  await writable.close();

                  await dbAPI.addFile({
                      name: newFileName,
                      type: 'docx',
                      categoryId: null,
                      sourceHandleRef: fileHandle,
                      createdAt: Date.now(),
                      lastModifiedAt: Date.now(),
                      sizeBytes: blob.size,
                  });
                  triggerReward('docx_saved', 'Saved to your folder!');
                  return;
              } catch (err) {
                  console.warn("Could not save to live folder directly, falling back to download", err);
              }
          }

          // Fallback share/download
          const file = new File([blob], `Notes_${Date.now()}.docx`, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
          if (navigator.share && navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: 'Transformed Notes' });
          } else {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = file.name;
              a.click();
              URL.revokeObjectURL(url);
          }

      } catch (e) {
          console.error(e);
      }
  };

  return (
    <div className="p-2 pt-5 pb-32">
      <div className="mb-8">
        <HeaderFunction label="ai text" />
        <p className="text-sm text-gray-500 mt-2">Paste messy notes. Get a structured document.</p>
      </div>

      {status === 'idle' || status === 'error' ? (
          <div className="space-y-6">
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Paste your raw sermon or teaching notes here..."
                className="w-full h-64 bg-gray-50 border border-gray-100 rounded-2xl p-5 text-gray-900 placeholder:text-gray-400 outline-none focus:border-[#DC143C] focus:bg-white transition-colors resize-none"
              />
              {status === 'error' && (
                  <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-3 text-sm font-medium">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {errorMsg}
                      <button onClick={() => setStatus('idle')} className="ml-auto underline">Try again</button>
                  </motion.div>
              )}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleTransform}
                disabled={!text.trim()}
                className="w-full bg-[#DC143C] text-white font-bold py-4 rounded-2xl shadow-[0_4px_14px_rgba(220,20,60,0.3)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
              >
                  <PenTool className="w-5 h-5" />
                  Transform Notes
              </motion.button>
          </div>
      ) : status === 'loading' ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
              <motion.div
                animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-6"
              >
                  <FileText className="w-8 h-8 text-[#DC143C]" />
              </motion.div>
              <h3 className="font-bold text-lg mb-2">Gemini is working...</h3>
              <p className="text-gray-500 text-sm">{loadingMessages[loadingMsgIdx]}</p>
          </div>
      ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="p-5 bg-green-50 border border-green-100 rounded-2xl flex flex-col items-center text-center">
                 <CheckCircle2 className="w-8 h-8 text-green-600 mb-3" />
                 <h3 className="font-bold text-green-900">Transformation Complete</h3>
              </div>
              
              <div className="relative">
                  <div className="h-64 overflow-y-auto bg-gray-50 border border-gray-100 rounded-2xl p-5 text-sm text-gray-800 whitespace-pre-wrap">
                      {result}
                  </div>
              </div>

              <div className="flex gap-3">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleSaveToDocx}
                    className="flex-1 bg-[#DC143C] text-white font-bold py-4 rounded-2xl shadow-[0_4px_14px_rgba(220,20,60,0.3)]"
                  >
                      Save as .docx
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                        setText('');
                        setResult('');
                        setStatus('idle');
                    }}
                    className="w-14 items-center justify-center flex bg-gray-100 text-gray-600 rounded-2xl"
                  >
                      <RefreshCw className="w-5 h-5" />
                  </motion.button>
              </div>
          </motion.div>
      )}
    </div>
  );
}
