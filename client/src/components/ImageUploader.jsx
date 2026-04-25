import React, { useRef } from 'react';
import { Plus, X, Image as ImageIcon } from 'lucide-react';

export default function ImageUploader({ imageData, setImageData }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload a valid image file (JPG, PNG).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size exceeds 5MB limit. Please upload a smaller image.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImageData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    setImageData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="relative shrink-0 flex items-center justify-center">
      <input 
        type="file" 
        accept="image/jpeg, image/png, image/webp" 
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      
      {!imageData ? (
        <button 
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-800 border border-slate-600 text-slate-400 hover:text-neon-cyan hover:border-neon-cyan hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all shrink-0"
          title="Attach Image Evidence"
        >
          <Plus size={20} />
        </button>
      ) : (
        <div 
          className="w-12 h-12 rounded-lg border border-neon-cyan/60 shadow-[0_0_10px_rgba(6,182,212,0.3)] relative group cursor-pointer overflow-hidden bg-slate-900"
          onClick={() => fileInputRef.current?.click()}
          title="Click to replace image"
        >
          <img 
            src={imageData} 
            alt="Upload Preview" 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" 
          />
          <button 
            type="button"
            onClick={handleRemove}
            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-red-400 z-10"
            title="Remove Image"
          >
            <X size={12} strokeWidth={3} />
          </button>
        </div>
      )}
    </div>
  );
}
