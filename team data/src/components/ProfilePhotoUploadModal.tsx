import React, { useState, useRef } from 'react';
import {
  X,
  Camera,
  Upload,
  Check,
  Loader2,
  Trash2,
  Link2,
  AlertCircle,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { processGalleryImage } from '../utils/imageProcessor';
import { api } from '../services/api';
import type { User } from '../types';

interface ProfilePhotoUploadModalProps {
  user: User;
  onClose: () => void;
  onPhotoSaved: (updatedUser: User) => void;
}

export const ProfilePhotoUploadModal: React.FC<ProfilePhotoUploadModalProps> = ({
  user,
  onClose,
  onPhotoSaved,
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(user.profilePhotoUrl || null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'gallery' | 'url'>('gallery');
  const [customUrl, setCustomUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Trigger native phone gallery / file picker
  const handleOpenGallery = () => {
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Process selected file from gallery
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      setErrorMsg(null);
      const result = await processGalleryImage(file, 400, 0.88);
      setSelectedImage(result.dataUrl);
      setSuccessMsg(`Photo loaded from gallery (${Math.round(result.sizeBytes / 1024)} KB)`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to process gallery photo.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      setErrorMsg(null);
      const result = await processGalleryImage(file, 400, 0.88);
      setSelectedImage(result.dataUrl);
      setSuccessMsg('Photo uploaded and cropped successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to process photo.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Apply URL
  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    setSelectedImage(customUrl.trim());
    setSuccessMsg('Photo URL applied!');
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  // Save changes to backend
  const handleSavePhoto = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const updatedUser = await api.updateProfile(user.userId, {
        profilePhotoUrl: selectedImage || '',
      });
      onPhotoSaved(updatedUser);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save profile photo.');
      setIsSaving(false);
    }
  };

  // Remove photo
  const handleRemovePhoto = () => {
    setSelectedImage(null);
    setSuccessMsg('Photo removed. Initials will be displayed.');
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div
        id="profile-photo-upload-modal"
        className="relative w-full max-w-lg glass-modal rounded-3xl p-6 sm:p-7 shadow-2xl my-6 border border-white/10 text-[#F8FAFC]"
      >
        {/* Hidden File Input for Native Phone Gallery & Camera Roll */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Close Button */}
        <button
          id="btn-close-photo-modal"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full glass-pill text-slate-400 hover:text-white transition z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-1">
          <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm flex items-center gap-1">
            <Camera className="w-3 h-3" />
            Profile Picture
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
          Upload Profile Photo
        </h2>
        <p className="text-xs text-slate-400 mt-0.5 mb-5">
          Choose a photo from your phone's gallery, camera roll, or enter a photo URL.
        </p>

        {/* Feedback alerts */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Live Profile Photo Preview */}
        <div className="flex flex-col items-center justify-center p-5 rounded-2xl glass-panel-subtle border border-white/10 mb-5 text-center">
          <div className="relative group mb-3">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt="Profile Preview"
                className="w-28 h-28 rounded-3xl object-cover border-3 border-emerald-400 shadow-xl shadow-emerald-950/40"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-28 h-28 rounded-3xl bg-slate-800 border-3 border-dashed border-slate-600 flex flex-col items-center justify-center text-white font-extrabold text-3xl shadow-xl">
                <span>{user.name.charAt(0).toUpperCase()}</span>
                <span className="text-[9px] font-normal text-slate-400 mt-1 uppercase tracking-wider">No Photo</span>
              </div>
            )}

            {/* Quick camera badge */}
            <button
              onClick={handleOpenGallery}
              className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-emerald-500 text-black shadow-lg hover:bg-emerald-400 transition cursor-pointer active:scale-95"
              title="Upload from Gallery"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="text-sm font-bold text-white">{user.name}</div>
          <div className="text-xs text-slate-400">
            {selectedImage ? 'Ready to save' : 'Using default initials'}
          </div>
        </div>

        {/* Tab Selection: Gallery Upload / Web URL */}
        <div className="flex p-1 rounded-xl glass-panel-subtle border border-white/10 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'gallery'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Phone Gallery</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'url'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Photo URL</span>
          </button>
        </div>

        {/* Tab 1: Gallery Upload Box */}
        {activeTab === 'gallery' && (
          <div className="space-y-3 mb-5">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleOpenGallery}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition cursor-pointer flex flex-col items-center justify-center gap-2 ${
                isDragging
                  ? 'border-emerald-400 bg-emerald-500/15 scale-[1.01]'
                  : 'border-slate-700 hover:border-emerald-500/60 bg-slate-900/40 hover:bg-slate-900/70'
              }`}
            >
              <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {isProcessing ? (
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>

              <div>
                <p className="text-sm font-extrabold text-white">
                  {isProcessing ? 'Processing Photo...' : 'Tap to Choose from Gallery'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Supports JPG, PNG, WEBP & HEIC &bull; Auto-centered & cropped
                </p>
              </div>

              <button
                type="button"
                className="mt-1 px-4 py-2 rounded-xl bg-emerald-500 text-black font-extrabold text-xs uppercase tracking-wider hover:bg-emerald-400 transition shadow-md pointer-events-none"
              >
                Browse Photos
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Web Photo URL */}
        {activeTab === 'url' && (
          <form onSubmit={handleApplyUrl} className="space-y-3 mb-5">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Paste Image Link
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/my-photo.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl glass-input text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-white/10 transition cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
          <div>
            {selectedImage && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 border border-red-500/20 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl glass-pill text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-save-profile-photo"
              type="button"
              onClick={handleSavePhoto}
              disabled={isSaving || isProcessing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black text-xs font-extrabold uppercase tracking-wider shadow-lg transition disabled:opacity-50 cursor-pointer active:scale-95"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Save Photo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
