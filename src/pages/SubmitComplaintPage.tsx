import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ImagePlus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useFeedback } from '../components/FeedbackUI';
import type { Complaint, ComplaintCategory, ComplaintPriority } from '../types/domain';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../types/domain';
import type { AppRoute } from './LandingPage';

interface SubmitComplaintPageProps {
  onCreated: (complaint: Complaint) => void;
  onNavigate: (route: AppRoute, param?: string) => void;
}

export function SubmitComplaintPage({ onCreated, onNavigate }: SubmitComplaintPageProps) {
  const { notify } = useFeedback();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('Water Supply');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);
  const [copied, setCopied] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > 4) {
      notify('Maximum 4 images allowed', { variant: 'error' });
      return;
    }

    setUploadingImage(true);
    setError('');
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error('Only PNG, JPEG, or WebP images are supported.');
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 5 MB limit.`);
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read image file.'));
          reader.readAsDataURL(file);
        });
        const res = await api.uploadImage(dataUrl);
        uploadedUrls.push(res.url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
      notify('Photo attached', { variant: 'success' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setError(msg);
      notify(msg, { variant: 'error' });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 5) {
      setError('Complaint title must be at least 5 characters.');
      return;
    }
    if (location.trim().length < 3) {
      setError('Please enter a specific location or room/block.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please provide a detailed description (at least 15 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createComplaint({
        title: title.trim(),
        category,
        priority,
        location: location.trim(),
        description: description.trim(),
        images,
      });
      setSubmittedComplaint(res.complaint);
      onCreated(res.complaint);
      notify('Complaint submitted', {
        description: `Tracking ID ${res.complaint.complaintCode} generated.`,
        variant: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!submittedComplaint) return;
    void navigator.clipboard?.writeText(submittedComplaint.complaintCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleResetForm = () => {
    setTitle('');
    setCategory('Water Supply');
    setPriority('Medium');
    setLocation('');
    setDescription('');
    setImages([]);
    setSubmittedComplaint(null);
    setError('');
  };

  if (submittedComplaint) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-6 h-6 text-emerald-700" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Complaint Registered</h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
          Your complaint has been logged and routed for operations review. Save your unique
          tracking ID below to follow live progress.
        </p>

        <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-5 inline-flex flex-col items-center gap-2 min-w-[280px]">
          <span className="text-xs font-medium text-slate-500">Unique Complaint Tracking ID</span>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl font-bold font-mono text-blue-700 tracking-tight">
              {submittedComplaint.complaintCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="p-1.5 text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer"
              aria-label="Copy complaint ID"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <span className="text-xs text-slate-500">
            {submittedComplaint.category} · {submittedComplaint.priority} Priority
          </span>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('complaint-detail', submittedComplaint.id)}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
          >
            View Complaint Details
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-complaints')}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            My Complaints
          </button>
          <button
            type="button"
            onClick={handleResetForm}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Submit Another Issue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="mb-6 pb-5 border-b border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">Submit a New Complaint</h2>
        <p className="text-sm text-slate-600 mt-1">
          Provide accurate details and photos so our operations team can assign the right department quickly.
        </p>
      </div>

      {error && (
        <div className="mb-5 p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="cmp-title" className="block text-sm font-medium text-slate-700 mb-1.5">
            Complaint Title *
          </label>
          <input
            id="cmp-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Overhead water tank leakage near Hostel Block B"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cmp-category" className="block text-sm font-medium text-slate-700 mb-1.5">
              Category *
            </label>
            <select
              id="cmp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cmp-priority" className="block text-sm font-medium text-slate-700 mb-1.5">
              Priority Level *
            </label>
            <select
              id="cmp-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="cmp-location" className="block text-sm font-medium text-slate-700 mb-1.5">
            Exact Location / Building / Landmark *
          </label>
          <input
            id="cmp-location"
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Engineering Block, 2nd Floor Corridor outside Room 208"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label htmlFor="cmp-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
            Detailed Description *
          </label>
          <textarea
            id="cmp-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, when it started, and any immediate safety concerns..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Photo Evidence (Optional, up to 4 images)
          </label>
          <div className="border border-dashed border-slate-300 rounded-xl p-5 bg-slate-50/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ImagePlus className="w-5 h-5 text-blue-700 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Attach PNG, JPEG, or WebP photos
                  </p>
                  <p className="text-xs text-slate-500">Maximum 5 MB per image</p>
                </div>
              </div>
              <label className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer whitespace-nowrap">
                <span>{uploadingImage ? 'Uploading...' : 'Select Photos'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={uploadingImage}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((url, idx) => (
                  <div
                    key={url}
                    className="relative group aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-white"
                  >
                    <img
                      src={url}
                      alt={`Attached evidence ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((item) => item !== url))}
                      className="absolute top-1.5 right-1.5 p-1 bg-white/90 text-red-600 rounded-md shadow-sm hover:bg-white cursor-pointer"
                      aria-label="Remove attachment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
