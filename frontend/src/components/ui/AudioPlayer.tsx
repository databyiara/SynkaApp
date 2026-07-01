import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Loader2, Volume2 } from 'lucide-react';
import { db } from '../../db/db';
import { Button } from './Button';

interface AudioPlayerProps {
  attachmentId: string;
  speechRate?: string;
}

export function AudioPlayer({ attachmentId, speechRate = '1.0' }: AudioPlayerProps) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(() => {
    return parseFloat(localStorage.getItem('synka-playback-speed') || speechRate);
  });

  useEffect(() => {
    let objectUrl: string;

    const loadAudio = async () => {
      try {
        setIsLoading(true);
        setError(false);
        const attachment = await db.attachments.get(attachmentId);
        if (attachment && attachment.data) {
          objectUrl = URL.createObjectURL(attachment.data);
          setAudioUrl(objectUrl);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error("Failed to load audio attachment", err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    };

    if (attachmentId) {
      loadAudio();
    }

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [attachmentId]);

  useEffect(() => {
    if (audioUrl && !audioRef.current) {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      const applySpeed = () => {
        audio.playbackRate = playbackSpeed;
      };

      audio.onloadedmetadata = applySpeed;
      audio.onplay = applySpeed;
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        console.error("Error playing audio");
        setError(true);
        setIsPlaying(false);
      };
      
      applySpeed();
    } else if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [audioUrl, playbackSpeed]);

  const togglePlay = () => {
    if (!audioRef.current || error) return;
    
    if (isPlaying) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    } else {
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.play().then(() => {
        if (audioRef.current) {
          audioRef.current.playbackRate = playbackSpeed;
        }
      }).catch(err => {
        console.error("Playback failed:", err);
        setError(true);
      });
      setIsPlaying(true);
    }
  };

  const cycleSpeed = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    let nextSpeed = 1.0;
    if (playbackSpeed === 1.0) nextSpeed = 0.85;
    else if (playbackSpeed === 0.85) nextSpeed = 0.7;
    else if (playbackSpeed === 0.7) nextSpeed = 1.15;
    else if (playbackSpeed === 1.15) nextSpeed = 1.3;
    else nextSpeed = 1.0;

    setPlaybackSpeed(nextSpeed);
    localStorage.setItem('synka-playback-speed', nextSpeed.toString());
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  if (isLoading) {
    return (
      <button disabled className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 text-quantum-subtext">
        <Loader2 size={16} className="animate-spin" />
      </button>
    );
  }

  if (error || !audioUrl) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <button 
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); togglePlay(); }}
        className={`w-10 h-10 flex items-center justify-center rounded-full transition-all group border ${
          isPlaying 
          ? 'bg-quantum-accent/20 border-quantum-accent/50 text-quantum-accent shadow-[0_0_15px_rgba(0,229,255,0.3)]' 
          : 'bg-[#18181b] border-white/10 hover:border-quantum-accent/30 text-white/70 hover:text-white hover:bg-white/5'
        }`}
        title="Play Audio"
      >
        {isPlaying ? <Square size={16} className="fill-current" /> : <Volume2 size={20} className="group-hover:scale-110 transition-transform" />}
      </button>
      
      <button
        onClick={cycleSpeed}
        className="px-2.5 py-1 text-[10px] font-mono font-medium rounded-full bg-white/5 border border-white/10 text-quantum-subtext hover:text-white hover:bg-white/10 hover:border-white/20 transition-all active:scale-95 whitespace-nowrap"
        title="Adjust playback speed"
      >
        {playbackSpeed}x
      </button>
    </div>
  );
}
