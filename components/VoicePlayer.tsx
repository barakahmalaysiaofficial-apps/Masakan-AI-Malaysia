
import React, { useState, useRef } from 'react';
import { speakText, decodeAudioData } from '../services/geminiService';

interface VoicePlayerProps {
  text: string;
  label: string;
}

const VoicePlayer: React.FC<VoicePlayerProps> = ({ text, label }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const handlePlay = async () => {
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    try {
      setIsLoading(true);
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const audioBytes = await speakText(text);
      const audioBuffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => {
        setIsPlaying(false);
      };

      source.start();
      sourceRef.current = source;
      setIsPlaying(true);
    } catch (error) {
      console.error("Audio error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handlePlay}
      disabled={isLoading}
      className={`flex items-center gap-2 px-3 py-1 rounded-full transition-all ${
        isPlaying ? 'bg-orange-500 text-white' : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
      } disabled:opacity-50 text-sm font-medium`}
    >
      {isLoading ? (
        <i className="fas fa-spinner fa-spin"></i>
      ) : isPlaying ? (
        <i className="fas fa-stop"></i>
      ) : (
        <i className="fas fa-volume-up"></i>
      )}
      <span>{label}</span>
    </button>
  );
};

export default VoicePlayer;
