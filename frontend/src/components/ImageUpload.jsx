import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Image, CheckCircle, AlertCircle, Loader2, X } from 'lucide-react';
import { api } from '../services/api';

export default function ImageUpload({ onItemCreated }) {
  const [uploads, setUploads] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [mode, setMode] = useState('single'); // 'single' or 'bulk'

  const onDrop = useCallback(async (acceptedFiles) => {
    setProcessing(true);
    
    if (mode === 'bulk') {
      // Bulk upload
      try {
        const result = await api.bulkAnalyze(acceptedFiles);
        setUploads(prev => [
          ...prev,
          ...result.items_created.map((item, i) => ({
            id: Date.now() + i,
            file: acceptedFiles[i],
            status: 'success',
            item,
          })),
          ...result.errors.map((err, i) => ({
            id: Date.now() + result.items_created.length + i,
            status: 'error',
            error: err,
          })),
        ]);
        onItemCreated?.();
      } catch (err) {
        console.error('Bulk upload failed:', err);
      }
    } else {
      // Single uploads (one by one for better UX)
      for (const file of acceptedFiles) {
        const uploadId = Date.now() + Math.random();
        
        // Add pending state
        setUploads(prev => [...prev, { id: uploadId, file, status: 'processing' }]);
        
        try {
          const item = await api.analyzeAndCreate(file);
          setUploads(prev => prev.map(u => 
            u.id === uploadId ? { ...u, status: 'success', item } : u
          ));
          onItemCreated?.();
        } catch (err) {
          setUploads(prev => prev.map(u => 
            u.id === uploadId ? { ...u, status: 'error', error: err.message } : u
          ));
        }
      }
    }
    
    setProcessing(false);
  }, [mode, onItemCreated]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    multiple: true,
    disabled: processing,
  });

  const removeUpload = (id) => {
    setUploads(prev => prev.filter(u => u.id !== id));
  };

  const categoryColors = {
    comics: 'bg-blue-500',
    action_figure: 'bg-red-500',
    trading_card: 'bg-purple-500',
    sports_card: 'bg-green-500',
    technology: 'bg-cyan-500',
    video_game: 'bg-yellow-500',
    other: 'bg-gray-500',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Upload Items</h2>
        <p className="text-white/60">Snap photos and let AI identify your collectibles</p>
      </div>

      {/* Upload Mode Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('single')}
          className={`px-4 py-2 rounded-lg transition-all ${
            mode === 'single' 
              ? 'bg-blue-600 text-white' 
              : 'bg-white/10 text-white/60 hover:bg-white/20'
          }`}
        >
          One by One
        </button>
        <button
          onClick={() => setMode('bulk')}
          className={`px-4 py-2 rounded-lg transition-all ${
            mode === 'bulk' 
              ? 'bg-blue-600 text-white' 
              : 'bg-white/10 text-white/60 hover:bg-white/20'
          }`}
        >
          Bulk Upload
        </button>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`card p-12 text-center cursor-pointer transition-all ${
          isDragActive ? 'border-blue-500 bg-blue-500/10' : 'hover:bg-white/5'
        } ${processing ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <input {...getInputProps()} />
        
        {processing ? (
          <div className="flex flex-col items-center">
            <Loader2 className="w-12 h-12 text-blue-400 animate-spin mb-4" />
            <p className="text-white">Processing images with AI...</p>
            <p className="text-white/60 text-sm mt-2">This may take a moment</p>
          </div>
        ) : isDragActive ? (
          <div className="flex flex-col items-center">
            <Upload className="w-12 h-12 text-blue-400 mb-4" />
            <p className="text-white text-lg">Drop images here</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <Image className="w-12 h-12 text-white/40 mb-4" />
            <p className="text-white text-lg mb-2">
              Drag & drop images here, or click to select
            </p>
            <p className="text-white/60 text-sm">
              {mode === 'bulk' 
                ? 'Select multiple images for bulk processing' 
                : 'Supports JPEG, PNG, WebP'}
            </p>
          </div>
        )}
      </div>

      {/* Upload Results */}
      {uploads.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">
            Processed Items ({uploads.length})
          </h3>
          
          <div className="grid gap-4">
            {uploads.map((upload) => (
              <div
                key={upload.id}
                className={`card p-4 flex items-start gap-4 ${
                  upload.status === 'success' ? 'border-green-500/50' : 
                  upload.status === 'error' ? 'border-red-500/50' : ''
                }`}
              >
                {/* Image Thumbnail */}
                {upload.file && (
                    {upload.file && (
                      <img
                        src={URL.createObjectURL(upload.file)}
                        alt="Uploaded"
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    )}
                )}
                
                {/* Content */}
                <div className="flex-1 min-w-0">
                  {upload.status === 'processing' && (
                    <div className="flex items-center gap-2 text-white/60">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing with AI...</span>
                    </div>
                  )}
                  
                  {upload.status === 'success' && upload.item && (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span className="text-white font-medium">
                          {upload.item.name}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm">
                        <span className={`px-2 py-0.5 rounded text-xs text-white ${categoryColors[upload.item.category] || 'bg-gray-500'}`}>
                          {upload.item.category.replace('_', ' ')}
                        </span>
                        {upload.item.year && (
                          <span className="text-white/60">{upload.item.year}</span>
                        )}
                        {upload.item.publisher && (
                          <span className="text-white/60">• {upload.item.publisher}</span>
                        )}
                      </div>
                      
                      {upload.item.estimated_value && (
                        <p className="text-green-400 font-semibold mt-2">
                          Est. ${upload.item.estimated_value.toFixed(2)}
                        </p>
                      )}
                      
                      {upload.item.condition && (
                        <p className="text-white/60 text-sm mt-1">
                          Condition: {upload.item.condition.replace('_', ' ')}
                        </p>
                      )}
                    </div>
                  )}
                  
                  {upload.status === 'error' && (
                    <div className="flex items-center gap-2 text-red-400">
                      <AlertCircle className="w-4 h-4" />
                      <span>{upload.error || 'Failed to process'}</span>
                    </div>
                  )}
                </div>
                
                {/* Remove Button */}
                <button
                  onClick={() => removeUpload(upload.id)}
                  className="text-white/40 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
