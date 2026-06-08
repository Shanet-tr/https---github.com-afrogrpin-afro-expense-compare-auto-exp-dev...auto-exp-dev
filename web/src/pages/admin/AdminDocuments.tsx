import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { FileText, ExternalLink, Image, Upload, Download } from 'lucide-react'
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
  uploaderName: string
  uploaderRole: string
}

export default function AdminDocuments() {
  const [docs, setDocs] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [note, setNote] = useState('')
  const [filter, setFilter] = useState<'ALL' | 'EMPLOYEE' | 'ADMIN'>('ALL')

  const load = () => {
    setLoading(true)
    documentApi.getAllDocuments()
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
      setShowUpload(false)
      load()
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const isImage = (type: string) => type?.startsWith('image/')

  const filtered = docs.filter(d => filter === 'ALL' || d.uploaderRole === filter)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
        <button
          onClick={() => setShowUpload(v => !v)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition"
        >
          <Upload size={16} />
          Upload Document
        </button>
      </div>

      {showUpload && (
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
      )}

      <div className="flex gap-2 mb-5">
        {(['ALL', 'EMPLOYEE', 'ADMIN'] as const).map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              filter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'
            }`}>
            {s === 'ALL' ? 'All' : s === 'EMPLOYEE' ? 'Employees' : 'Admin'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-400 text-center py-10">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-400 text-center py-10">No documents found.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(doc => (
            <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                {isImage(doc.fileType)
                  ? <Image size={22} className="text-blue-500" />
                  : <FileText size={22} className="text-gray-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{doc.fileName}</p>
                <p className="text-xs text-gray-500">
                  <span className="font-medium">{doc.uploaderName}</span>
                  {' · '}
                  <span className={`inline-block px-1.5 py-0.5 rounded text-xs ${
                    doc.uploaderRole === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                  }`}>{doc.uploaderRole}</span>
                </p>
                {doc.note && <p className="text-xs text-gray-400 truncate mt-0.5">{doc.note}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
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
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
