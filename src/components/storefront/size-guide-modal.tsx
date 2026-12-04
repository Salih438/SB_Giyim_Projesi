'use client';

import { useState } from 'react';
import { ModalDialog } from '@/components/ui/modal-dialog';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName?: string;
}

export function SizeGuideModal({ isOpen, onClose }: SizeGuideModalProps) {
  const [activeTab, setActiveTab] = useState<'tops' | 'bottoms'>('tops');
  const [unit, setUnit] = useState<'cm' | 'inch'>('cm');

  if (!isOpen) return null;

  const topsData = [
    { size: 'S', col1: '92 - 96', col2: '80 - 84', col3: '63' },
    { size: 'M', col1: '96 - 100', col2: '84 - 88', col3: '64' },
    { size: 'L', col1: '100 - 106', col2: '88 - 94', col3: '65' },
    { size: 'XL', col1: '106 - 112', col2: '94 - 100', col3: '66' },
  ];

  const bottomsData = [
    { size: '30 / S', col1: '76 - 80', col2: '92 - 96', col3: '81' },
    { size: '32 / M', col1: '80 - 84', col2: '96 - 100', col3: '82' },
    { size: '34 / L', col1: '84 - 88', col2: '100 - 104', col3: '82' },
    { size: '36 / XL', col1: '88 - 92', col2: '104 - 108', col3: '83' },
  ];

  const currentRows = activeTab === 'tops' ? topsData : bottomsData;

  return (
    <ModalDialog labelId="size-guide-title" onClose={onClose} className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90dvh] overflow-y-auto bg-cream border border-stone-brand rounded-3xl p-4 sm:p-8 space-y-6 shadow-2xl backdrop:bg-black/60">
        {/* Header */}
        <div className="flex justify-between items-start border-b border-stone-brand pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
              Kalıp & Beden Rehberi
            </span>
            <h3 id="size-guide-title" className="font-serif text-2xl font-bold text-neutral-950">
              Beden Tablosu & Manken Ölçüleri
            </h3>
          </div>
          <button
            type="button"
            aria-label="Beden rehberini kapat"
            data-dialog-initial-focus
            onClick={onClose}
            className="w-8 h-8 shrink-0 rounded-full bg-white border border-stone-brand text-neutral-600 hover:text-neutral-950 flex items-center justify-center transition-colors text-sm"
          >
            ✕
          </button>
        </div>

        {/* Manken Ölçü Kartı */}
        <div className="bg-white border border-stone-brand rounded-2xl p-4 flex items-center justify-between text-xs text-neutral-700">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🧍‍♂️</span>
            <div>
              <span className="font-bold text-neutral-950 block">Manken Ölçüleri</span>
              <span className="text-neutral-500">Boy: 185 cm • Kilo: 78 kg • Göğüs: 98 cm</span>
            </div>
          </div>
          <span className="px-3 py-1 bg-cream border border-stone-brand rounded-full font-bold text-neutral-900 text-[11px]">
            Üzerindeki: M Beden
          </span>
        </div>

        {/* Tab & Unit Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('tops')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'tops'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white text-neutral-600 border border-stone-brand'
              }`}
            >
              Üst Giyim / Gömlek
            </button>
            <button
              onClick={() => setActiveTab('bottoms')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'bottoms'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white text-neutral-600 border border-stone-brand'
              }`}
            >
              Alt Giyim / Pantolon
            </button>
          </div>

          <div className="flex items-center bg-white border border-stone-brand rounded-xl p-0.5 text-xs">
            <button
              onClick={() => setUnit('cm')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                unit === 'cm' ? 'bg-neutral-900 text-white' : 'text-neutral-500'
              }`}
            >
              CM
            </button>
            <button
              onClick={() => setUnit('inch')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                unit === 'inch' ? 'bg-neutral-900 text-white' : 'text-neutral-500'
              }`}
            >
              INCH
            </button>
          </div>
        </div>

        {/* Measurement Table */}
        <div className="bg-white border border-stone-brand rounded-2xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs text-neutral-800">
            <thead className="bg-[#F8F6F0] text-[11px] uppercase tracking-wider text-neutral-500 border-b border-stone-brand">
              <tr>
                <th className="px-2 sm:px-5 py-3 font-bold">Beden</th>
                <th className="px-5 py-3 font-bold">{activeTab === 'tops' ? 'Göğüs' : 'Bel'} ({unit})</th>
                <th className="px-5 py-3 font-bold">{activeTab === 'tops' ? 'Bel' : 'Basen'} ({unit})</th>
                <th className="px-5 py-3 font-bold">{activeTab === 'tops' ? 'Kol Boyu' : 'İç Boy'} ({unit})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE1]">
              {currentRows.map((row) => (
                <tr key={row.size} className="hover:bg-cream transition-colors">
                  <td className="px-5 py-3.5 font-bold text-neutral-950">{row.size}</td>
                  <td className="px-5 py-3.5 font-mono text-neutral-700">{row.col1}</td>
                  <td className="px-5 py-3.5 font-mono text-neutral-700">{row.col2}</td>
                  <td className="px-5 py-3.5 font-mono text-neutral-700">{row.col3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Tip Footer */}
        <div className="text-[11px] text-neutral-500 leading-relaxed bg-[#F8F6F0] p-4 rounded-2xl border border-stone-brand">
          💡 <strong>Nasıl Ölçüm Alınır?</strong> Mezuranızı vücudunuza çok sıkmadan düz tutarak göğsünüzün ve belinizin en geniş noktasından ölçünüz. İki beden arasında kalırsanız, rahat kalıp için bir üst bedeni tercih etmenizi öneririz.
        </div>
    </ModalDialog>
  );
}
