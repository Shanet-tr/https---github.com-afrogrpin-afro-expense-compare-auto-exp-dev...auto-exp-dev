import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { FileText, Trash2, ExternalLink, Image, Download } from 'lucide-react'
import DocumentUpload from '../../components/DocumentUpload'
import { documentApi } from '../../services/api'
import { downloadFromUrl } from '../../utils/download'

interface Doc {
  id: number
  fileName: string
  fileUrl: string
  fileDownloadUrl?: string
  fileType: string
  note: string | null
  uploadedAt: string
}

export default function Documents() {
  const [docs, setDocs] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [note, setNote] = useState('')

  const load = () => {
    setLoading(true)
    documentApi.getMyDocuments()
      .then(r => setDocs(r.data))
      .catch(() => toast.error('Failed to load documents'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleUpload = async (files: File[]) => {
    setUploading(true)
    try {
      await documentApi.upload(files, note || undefined)
      toast.success('Documents uploaded!')
      setNote('')
      load()
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this document?')) return
    try {
      await documentApi.deleteDocument(id)
      setDocs(prev => prev.filter(d => d.id !== id))
      toast.success('Deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  const isImage = (type: string) => type?.startsWith('image/')

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Documents</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-base font-semibold text-gray-800 mb-4">Upload New Document</h2>
        <div className="mb-3">
          <input
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="Add a note (optional)"
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <DocumentUpload onUpload={handleUpload} uploading={uploading} />
      </div>

      <div>
        <h2 className="text-base font-semibold text-gray-800 mb-3">Uploaded Documents</h2>
        {loading ? (
          <p className="text-gray-400 text-center py-10">Loading...</p>
        ) : docs.length === 0 ? (
          <p className="text-gray-400 text-center py-10">No documents uploaded yet.</p>
        ) : (
          <div className="space-y-3">
            {docs.map(doc => (
              <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                  {isImage(doc.fileType)
                    ? <Image size={22} className="text-blue-500" />
                    : <FileText size={22} className="text-gray-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{doc.fileName}</p>
                  {doc.note && <p className="text-xs text-gray-500 truncate">{doc.note}</p>}
                  <p className="text-xs text-gray-400 mt-0.5">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a href={doc.fileUrl} target="_blank" rel="noreferrer"
                    className="p-1.5 text-gray-400 hover:text-blue-600 transition" title="View">
                    <ExternalLink size={16} />
                  </a>
                  {doc.fileDownloadUrl && (
                    <button onClick={() => downloadFromUrl(doc.fileDownloadUrl!)}
                      className="p-1.5 text-gray-400 hover:text-green-600 transition" title="Download">
                      <Download size={16} />
                    </button>
                  )}
                  <button onClick={() => handleDelete(doc.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 transition" title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
