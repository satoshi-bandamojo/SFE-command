import React, { useMemo, useState } from 'react';
import { FileText, Plus, Search } from 'lucide-react';
import { DocumentCategory, DocumentRecord, Profile, SFEDataStore } from '../../types/sfe';
import { formatShortDate } from '../../utils/calculations';
import { DOCUMENT_CATEGORY_LABELS } from '../../utils/labels';
import { Modal } from '../shared/Modal';

interface DocumentsViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddDocument: (doc: Omit<DocumentRecord, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  store,
  currentUser,
  onAddDocument,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DocumentCategory>('all');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'project_brief' as DocumentCategory,
    fileName: '',
    fileFormat: 'PDF' as DocumentRecord['fileFormat'],
    projectId: '',
    reviewDate: '2027-06-30',
    summary: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.documents.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (q) {
        return (
          d.title.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [store.documents, search, categoryFilter]);

  const selectedDoc = store.documents.find((d) => d.id === selectedDocId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Company Documentation Library
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Central searchable repository with version history, ownership, review dates, and project links.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Document Record
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents, filenames, summaries..."
            aria-label="Search documents"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623]"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | DocumentCategory)}
          className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623]"
        >
          <option value="all">All Categories (14)</option>
          {(Object.keys(DOCUMENT_CATEGORY_LABELS) as DocumentCategory[]).map((k) => (
            <option key={k} value={k}>
              {DOCUMENT_CATEGORY_LABELS[k]}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                <th className="py-3 px-5">Document</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Review Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-5 text-center text-slate-500 dark:text-slate-400">
                    No documents match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedDocId(doc.id)}
                    className="hover:bg-slate-50 dark:hover:bg-[#131C2B] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {doc.title}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {doc.fileName} · {doc.fileFormat} · v{doc.versions[doc.versions.length - 1]?.version ?? '1.0'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {DOCUMENT_CATEGORY_LABELS[doc.category]}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {store.profiles.find((p) => p.id === doc.ownerId)?.shortName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      {store.projects.find((p) => p.id === doc.projectId)?.code ?? 'Company-wide'}
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-700 dark:text-slate-300">
                      {doc.approvalStatus.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatShortDate(doc.reviewDate)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Document Drawer */}
      <Modal
        open={Boolean(selectedDoc)}
        onClose={() => setSelectedDocId(null)}
        title={selectedDoc?.title ?? 'Document'}
        subtitle={selectedDoc ? `${DOCUMENT_CATEGORY_LABELS[selectedDoc.category]} · ${selectedDoc.fileFormat}` : undefined}
        drawer
        size="md"
      >
        {selectedDoc && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <FileText className="h-5 w-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-mono text-xs text-slate-900 dark:text-slate-100 truncate">
                  {selectedDoc.fileName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                  Status: {selectedDoc.approvalStatus.replace('_', ' ')} · Review {formatShortDate(selectedDoc.reviewDate)}
                </p>
              </div>
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-xs">
              {selectedDoc.summary}
            </p>
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Version History
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
                {[...selectedDoc.versions].reverse().map((v) => (
                  <div key={v.version} className="py-2.5">
                    <p className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      v{v.version} · {formatShortDate(v.date)}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                      {v.note} ({store.profiles.find((p) => p.id === v.updatedBy)?.shortName ?? 'Team'})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Document Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Register Document Record" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) return;
            onAddDocument({
              title: form.title.trim(),
              category: form.category,
              fileName: form.fileName.trim() || `${form.title.trim().replace(/\s+/g, '_')}.${form.fileFormat.toLowerCase()}`,
              fileFormat: form.fileFormat,
              ownerId: currentUser.id,
              departmentId: currentUser.departmentId,
              projectId: form.projectId || undefined,
              approvalStatus: 'draft',
              reviewDate: form.reviewDate,
              summary: form.summary.trim() || 'Document metadata registered in local demonstration library.',
              versions: [{ version: '1.0', date: '2026-12-20', updatedBy: currentUser.id, note: 'Initial record created' }],
            });
            setCreateOpen(false);
            setForm({
              title: '',
              category: 'project_brief',
              fileName: '',
              fileFormat: 'PDF',
              projectId: '',
              reviewDate: '2027-06-30',
              summary: '',
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="doc-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Document title
            </label>
            <input
              id="doc-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="doc-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                id="doc-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as DocumentCategory })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                {(Object.keys(DOCUMENT_CATEGORY_LABELS) as DocumentCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {DOCUMENT_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-fmt" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Format
              </label>
              <select
                id="doc-fmt"
                value={form.fileFormat}
                onChange={(e) => setForm({ ...form, fileFormat: e.target.value as DocumentRecord['fileFormat'] })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="PDF">PDF</option>
                <option value="DOCX">DOCX</option>
                <option value="XLSX">XLSX</option>
                <option value="MD">MD</option>
                <option value="LINK">External Link</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="doc-proj" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Linked project
              </label>
              <select
                id="doc-proj"
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="">Company-wide</option>
                {store.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-rev" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Next review date
              </label>
              <input
                id="doc-rev"
                type="date"
                value={form.reviewDate}
                onChange={(e) => setForm({ ...form, reviewDate: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="doc-sum" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Summary
            </label>
            <textarea
              id="doc-sum"
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Save Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
