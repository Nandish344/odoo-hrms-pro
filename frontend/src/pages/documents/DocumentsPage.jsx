import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotificationContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/DataTable';
import {
  FileText,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  FileCheck,
  PlusCircle,
  ShieldCheck
} from 'lucide-react';

export const DocumentsPage = () => {
  const { user } = useAuth();
  const { notifySuccess, notifyError } = useNotify();
  const isHrOrAdmin = ['ADMIN', 'HR'].includes(user?.role);

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [uploadForm, setUploadForm] = useState({
    title: '',
    document_type: 'ID_PROOF',
    file: null
  });

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/documents');
      if (res.success) setDocuments(res.data.documents || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [user]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) return notifyError('Please choose a file to upload.');

    const formData = new FormData();
    formData.append('title', uploadForm.title || uploadForm.file.name);
    formData.append('document_type', uploadForm.document_type);
    formData.append('file', uploadForm.file);

    setUploading(true);
    try {
      const res = await api.upload('/documents/upload', formData);
      if (res.success) {
        notifySuccess('Document uploaded successfully!');
        setShowUploadModal(false);
        setUploadForm({ title: '', document_type: 'ID_PROOF', file: null });
        loadDocuments();
      }
    } catch (err) {
      notifyError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleVerify = async (id, status) => {
    try {
      const res = await api.put(`/documents/${id}/verify`, { status, comments: `Status updated to ${status} by HR` });
      if (res.success) {
        notifySuccess(`Document marked as ${status.toLowerCase()}.`);
        loadDocuments();
      }
    } catch (err) {
      notifyError(err.message || 'Verification update failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Document Management Vault</h2>
          <p className="text-xs text-slate-500 mt-0.5">Upload identity proofs, contracts, resumes, and HR verified files</p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="px-4 py-2 gradient-odoo text-white rounded-xl text-xs font-bold shadow-md shadow-odoo-600/25 flex items-center gap-2 hover:opacity-95"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Fetching document records..." />
      ) : documents.length === 0 ? (
        <Card className="py-12 text-center text-slate-400">
          <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold text-slate-600">No documents found in vault.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => (
            <Card key={doc.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="p-3 bg-odoo-50 text-odoo-600 rounded-2xl">
                    <FileCheck className="w-6 h-6" />
                  </div>
                  <Badge variant={doc.verification_status === 'VERIFIED' ? 'success' : doc.verification_status === 'REJECTED' ? 'danger' : 'warning'}>
                    {doc.verification_status}
                  </Badge>
                </div>

                <div className="mt-3">
                  <h4 className="font-bold text-slate-800 text-sm truncate">{doc.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{doc.document_type} • {Math.round((doc.file_size || 1000) / 1024)} KB</p>
                  {isHrOrAdmin && (
                    <p className="text-[11px] text-odoo-700 font-semibold mt-1">Owner: {doc.first_name} {doc.last_name}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                {isHrOrAdmin && doc.verification_status === 'PENDING' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleVerify(doc.id, 'VERIFIED')}
                      className="px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold"
                    >
                      Verify
                    </button>
                    <button
                      onClick={() => handleVerify(doc.id, 'REJECTED')}
                      className="px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400">
                    {new Date(doc.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}

                <a
                  href={`/${doc.file_path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 bg-slate-100 hover:bg-odoo-50 hover:text-odoo-700 text-slate-700 rounded-lg font-semibold flex items-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} title="Upload Document to Vault">
        <form onSubmit={handleUpload} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Document Title</label>
            <input
              type="text"
              placeholder="e.g. Government ID Passport"
              value={uploadForm.title}
              onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Document Category</label>
            <select
              value={uploadForm.document_type}
              onChange={(e) => setUploadForm({ ...uploadForm, document_type: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            >
              <option value="ID_PROOF">Identity Proof (Aadhaar / Passport / SSN)</option>
              <option value="RESUME">Resume / Curriculum Vitae</option>
              <option value="OFFER_LETTER">Signed Offer Letter</option>
              <option value="CONTRACT">Employment Contract & NDA</option>
              <option value="CERTIFICATE">Academic or Professional Certificate</option>
              <option value="OTHER">Other Official Document</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select File (.pdf, .png, .jpg, .docx)</label>
            <input
              type="file"
              required
              onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files[0] })}
              className="w-full p-2 border border-dashed border-slate-300 rounded-xl bg-slate-50"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2 gradient-odoo text-white font-bold rounded-xl shadow-md"
            >
              {uploading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
