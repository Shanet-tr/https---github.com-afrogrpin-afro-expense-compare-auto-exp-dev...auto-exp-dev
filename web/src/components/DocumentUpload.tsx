import React, { useRef, useState, useCallback } from 'react'
import { Upload, Camera, X, FileText, Image } from 'lucide-react'
import toast from 'react-hot-toast'

interface UploadedDoc {
  file: File
  preview: string | null
  name: string
}

interface DocumentUploadProps {
  onUpload: (files: File[]) => Promise<void>
  uploading?: boolean
}

export default function DocumentUpload({ onUpload, uploading = false }: DocumentUploadProps) {
  const [docs, setDocs] = useState<UploadedDoc[]>([])
  const [cameraOpen, setCameraOpen] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const addFiles = (files: FileList | File[]) => {
    const arr = Array.from(files)
    const valid = arr.filter(f => {
      if (f.size > 10 * 1024 * 1024) {
        toast.error(`${f.name} exceeds 10MB limit`)
        return false
      }
      return true
    })
    const newDocs: UploadedDoc[] = valid.map(f => ({
      file: f,
      preview: f.type.startsWith('image/') ? URL.createObjectURL(f) : null,
      name: f.name,
    }))
    setDocs(prev => [...prev, ...newDocs])
  }

  const openCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      setStream(s)
      setCameraOpen(true)
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = s
      }, 100)
    } catch {
      toast.error('Camera access denied or not available')
    }
  }

  const closeCamera = () => {
    stream?.getTracks().forEach(t => t.stop())
    setStream(null)
    setCameraOpen(false)
  }

  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)
    canvas.toBlob(blob => {
      if (!blob) return
      const file = new File([blob], `scan-${Date.now()}.jpg`, { type: 'image/jpeg' })
      addFiles([file])
      closeCamera()
      toast.success('Document scanned!')
    }, 'image/jpeg', 0.92)
  }

  const remove = (idx: number) => {
    setDocs(prev => {
      const d = prev[idx]
      if (d.preview) URL.revokeObjectURL(d.preview)
      return prev.filter((_, i) => i !== idx)
    })
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files)
  }, [])

  const handleSubmit = async () => {
    if (!docs.length) return toast.error('Add at least one document')
    await onUpload(docs.map(d => d.file))
    docs.forEach(d => { if (d.preview) URL.revokeObjectURL(d.preview) })
    setDocs([])
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => fileRef.current?.click()}
        className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition"
      >
        <Upload className="mx-auto text-gray-400 mb-3" size={36} />
        <p className="text-gray-600 font-medium">Drop files here or click to browse</p>
        <p className="text-gray-400 text-sm mt-1">JPG, PNG, PDF · Max 10MB each</p>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        className="hidden"
        onChange={e => e.target.files && addFiles(e.target.files)}
      />

      {/* Camera scan button */}
      <button
        type="button"
        onClick={openCamera}
        className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-blue-400 hover:text-blue-600 transition"
      >
        <Camera size={16} />
        Scan with Camera
      </button>

      {/* Camera modal */}
      {cameraOpen && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl overflow-hidden w-full max-w-lg">
            <div className="flex items-center justify-between p-4 border-b">
              <span className="font-semibold text-gray-900">Scan Document</span>
              <button onClick={closeCamera}><X size={20} /></button>
            </div>
            <div className="relative bg-black">
              <video ref={videoRef} autoPlay playsInline className="w-full" />
            </div>
            <div className="p-4 flex justify-center">
              <button
                onClick={capture}
                className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-lg transition"
              >
                <Camera size={24} />
              </button>
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      {/* Staged files */}
      {docs.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">Ready to upload ({docs.length})</p>
          {docs.map((doc, i) => (
            <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3 border border-gray-200">
              {doc.preview ? (
                <img src={doc.preview} alt="" className="w-10 h-10 object-cover rounded" />
              ) : (
                <FileText size={20} className="text-gray-400 shrink-0" />
              )}
              <span className="flex-1 text-sm text-gray-700 truncate">{doc.name}</span>
              <button onClick={() => remove(i)} className="text-gray-400 hover:text-red-500 transition">
                <X size={16} />
              </button>
            </div>
          ))}
          <button
            onClick={handleSubmit}
            disabled={uploading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-2.5 text-sm transition disabled:opacity-60"
          >
            {uploading ? 'Uploading...' : `Upload ${docs.length} Document${docs.length > 1 ? 's' : ''}`}
          </button>
        </div>
      )}
    </div>
  )
}
