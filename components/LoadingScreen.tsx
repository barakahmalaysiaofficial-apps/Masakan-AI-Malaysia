
import React, { useState, useEffect } from 'react';

const LoadingScreen: React.FC = () => {
  const messages = [
    "Chef AI sedang mengasah pisau...",
    "Mencari bahan-bahan segar dalam pangkalan data...",
    "Mengatur langkah-langkah memasak...",
    "Menyusun hiasan pinggan anda...",
    "Hampir siap! Aroma sudah mula terhidu..."
  ];
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
      <div className="relative w-24 h-24 mb-8">
        <div className="absolute inset-0 border-4 border-orange-200 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-t-orange-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <i className="fas fa-utensils text-orange-500 text-3xl animate-bounce"></i>
        </div>
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Sila Tunggu Sebentar</h2>
      <p className="text-gray-500 text-lg transition-opacity duration-500">
        {messages[msgIndex]}
      </p>
    </div>
  );
};

export default LoadingScreen;
