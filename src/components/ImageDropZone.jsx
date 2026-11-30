import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, UploadCloud } from 'lucide-react';
import { uploadAdminImage } from '../services/api';

export default function ImageDropZone({
  value,
  onChange,
  label = 'Item Photo',
  onUploadError,
  onUploadSuccess,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAdminImage(file);
      onChange(res.url);
      onUploadSuccess?.('Photo uploaded and ready to save.');
    } catch (err) {
      onUploadError?.(err.message || 'Unable to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = async (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) await handleFile(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC]">
          {label}
        </span>
        <button
          type="button"
          onClick={() => setShowUrlInput((v) => !v)}
          className="text-[11px] font-medium text-[#D8AA54] hover:text-[#F4DF9B] hover:underline inline-flex items-center gap-1 transition-colors"
        >
          <Link2 className="w-3 h-3" />
          {showUrlInput ? 'Hide URL field' : 'Or paste URL'}
        </button>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative rounded-xl border border-dashed p-3.5 transition-all cursor-pointer bg-[#060E0B]/90 flex items-center gap-3.5 ${
          dragging
            ? 'border-[#20D890] bg-[#0B231A]'
            : 'border-[#D8AA54]/30 hover:border-[#20D890]/65'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />

        <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#040706] border border-[#D8AA54]/25 shrink-0 flex items-center justify-center">
          {uploading ? (
            <Loader2 className="w-5 h-5 text-[#20D890] animate-spin" />
          ) : value ? (
            <img src={value} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-6 h-6 text-[#93A69C]/70" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#F6F3EB] flex items-center gap-1.5">
            <UploadCloud className="w-4 h-4 text-[#20D890] shrink-0" />
            {uploading ? 'Uploading photo...' : 'Drop photo here or click to choose'}
          </div>
          <p className="text-[11px] text-[#93A69C] mt-0.5 truncate">
            {value ? `Selected: ${value}` : 'JPG, PNG or WebP (max 4 MB)'}
          </p>
        </div>
      </div>

      {showUrlInput && (
        <input
          required
          placeholder="Or enter /images/... or https://..."
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#060E0B]/95 border border-[#D8AA54]/28 text-xs text-[#F6F3EB] placeholder-[#8E9D95] focus:outline-none focus:border-[#20D890]"
        />
      )}
    </div>
  );
}
