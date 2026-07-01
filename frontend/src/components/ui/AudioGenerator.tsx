import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Volume2, Loader2, Play, Download, Trash } from 'lucide-react';
import { generateAudio } from '../../utils/edge-tts';

interface AudioGeneratorProps {
  htmlContent: string;
  onAudioGenerated: (blob: Blob | null) => void;
  existingAudioUrl?: string | null;
  voice: string;
  rate: string;
  onRateChange: (rate: string) => void;
}

export function AudioGenerator({ htmlContent, onAudioGenerated, existingAudioUrl, voice, rate, onRateChange }: AudioGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(existingAudioUrl || null);

  useEffect(() => {
    setAudioUrl(existingAudioUrl || null);
  }, [existingAudioUrl]);

  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      // Strip HTML to get plain text for TTS
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlContent;
      const text = tempDiv.textContent || tempDiv.innerText || '';
      
      if (!text.trim()) {
        alert("No text to generate audio for.");
        return;
      }

      if (!voice) {
        alert("Please select a voice first.");
        return;
      }

      // Always generate TTS at normal speed, playback speed will be managed dynamically by HTML5 audio
      const blob = await generateAudio(text, voice, "+0%");
      
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      onAudioGenerated(blob);
    } catch (err) {
      console.error("Audio generation failed", err);
      alert("Failed to generate audio. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = () => {
    setAudioUrl(null);
    onAudioGenerated(null);
  };

  const playAudio = () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      const speedVal = parseFloat(rate || '1.0');
      audio.playbackRate = speedVal;
      audio.onplay = () => { audio.playbackRate = speedVal; };
      audio.onloadedmetadata = () => { audio.playbackRate = speedVal; };
      audio.play().then(() => {
        audio.playbackRate = speedVal;
      });
    }
  };

  return (
    <div className="flex items-center gap-3 p-2 border border-white/5 bg-white/[0.02] rounded-lg mt-2">
      <Button 
        type="button" 
        onClick={handleGenerate} 
        disabled={isGenerating || !voice}
        variant="ghost" 
        className="h-8 px-3 text-xs flex items-center gap-2"
      >
        {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}
        {isGenerating ? "Generating..." : "Generate Audio"}
      </Button>

      <div className="flex items-center gap-2">
        <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-medium">Speed:</span>
        <select
          value={rate}
          onChange={(e) => onRateChange(e.target.value)}
          className="bg-[#18181b] border border-white/10 rounded-md px-2 py-1 text-[11px] text-white focus:outline-none focus:border-quantum-accent cursor-pointer"
        >
          <option value="0.7">0.7x (Slow)</option>
          <option value="0.85">0.85x (Slightly Slow)</option>
          <option value="1.0">1.0x (Normal)</option>
          <option value="1.15">1.15x (Slightly Fast)</option>
          <option value="1.3">1.3x (Fast)</option>
        </select>
      </div>

      {audioUrl && (
        <>
          <div className="w-px h-4 bg-white/10 mx-1" />
          <Button type="button" onClick={playAudio} variant="ghost" className="h-8 w-8 p-0 flex items-center justify-center rounded-full hover:bg-quantum-accent/20 hover:text-quantum-accent text-white" title="Play generated audio">
            <Play size={14} />
          </Button>
          <a href={audioUrl} download="tts_audio.mp3" className="h-8 w-8 p-0 flex items-center justify-center rounded-full hover:bg-white/10 text-quantum-subtext hover:text-white transition-colors" title="Download Audio">
            <Download size={14} />
          </a>
          <Button type="button" onClick={handleDelete} variant="ghost" className="h-8 w-8 p-0 flex items-center justify-center rounded-full hover:bg-red-500/20 text-red-400 hover:text-red-400 transition-colors" title="Remove Audio">
            <Trash size={14} />
          </Button>
        </>
      )}
    </div>
  );
}
