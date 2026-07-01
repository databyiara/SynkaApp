import React from 'react';
import { cn } from '../../utils/cn';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <div className={cn(
        "relative w-full max-w-lg bg-quantum-dark/90 border border-white/10 rounded-2xl p-6 shadow-2xl",
        "animate-in fade-in zoom-in-95 duration-200"
      )}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-medium text-white m-0">{title}</h3>
          <button 
            onClick={onClose}
            className="text-quantum-subtext hover:text-white transition-colors p-1"
          >
            <X size={20} />
          </button>
        </div>
        
        <div>
          {children}
        </div>
      </div>
    </div>
  );
}
