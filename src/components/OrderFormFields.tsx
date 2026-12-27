import { useRef, useState } from 'react';
import {
  FileText,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AddonKey, EventType, ReferenceFile } from '../types';
import {
  EVENT_CATALOG,
  getOrderFormSections,
  THEME_SUGGESTIONS,
} from '../lib/catalog';
import { formatBytes } from '../lib/format';
import { removeReferenceFile, uploadReferenceFiles } from '../lib/api';

interface OrderFormFieldsProps {
  orderCode: string;
  eventType: EventType;
  selectedAddons: AddonKey[];
  frontName: string;
  eventDate: string | null;
  theme: string;
  formData: Record<string, string>;
  referenceFiles: ReferenceFile[];
  onMetaChange: (patch: {
    front_name?: string;
    event_date?: string | null;
    theme?: string;
  }) => void;
  onFormDataChange: (next: Record<string, string>) => void;
  onFilesChange: (next: ReferenceFile[]) => void;
}

export function OrderFormFields({
  orderCode,
  eventType,
  selectedAddons,
  frontName,
  eventDate,
  theme,
  formData,
  referenceFiles,
  onMetaChange,
  onFormDataChange,
  onFilesChange,
}: OrderFormFieldsProps) {
  const catalog = EVENT_CATALOG[eventType];
  const sections = getOrderFormSections(eventType, selectedAddons);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleField = (key: string, value: string) => {
    onFormDataChange({ ...formData, [key]: value });
  };

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const files = Array.from(fileList);
      const uploaded = await uploadReferenceFiles(orderCode, files);
      onFilesChange([...referenceFiles, ...uploaded]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = async (file: ReferenceFile) => {
    onFilesChange(referenceFiles.filter((f) => f.path !== file.path));
    await removeReferenceFile(file).catch(() => {});
  };

  return (
    <div className="space-y-5">
      {/* Friendly note matching the Excel form header */}
      <div className="rounded-xl bg-[#f7f1f9] border border-[#e6d7ea] px-4 py-3 text-xs sm:text-sm text-[#4e3352] leading-relaxed">
        <strong>Quick tip:</strong> Please specify if you want names to include
        titles (e.g. Mr., Mrs., Ms., Hon., Dr., Dra., Atty., Mayor, Engr.) or
        written without titles. Double-check all names and spellings before
        submitting.
      </div>

      {/* Main summary fields mirroring mockup */}
      <section className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#2b1f2d]">
            Tell us about your {catalog.shortLabel.toLowerCase()}
          </h3>
          <p className="text-xs sm:text-sm text-[#746377] mt-0.5">
            These details appear right on your invitation cover and our tracker.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
              {catalog.frontNameLabel}
            </label>
            <input
              type="text"
              value={frontName}
              onChange={(e) => onMetaChange({ front_name: e.target.value })}
              placeholder={catalog.frontNamePlaceholder}
              className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
              {catalog.dateLabel}
            </label>
            <input
              type="date"
              value={eventDate ?? ''}
              onChange={(e) =>
                onMetaChange({ event_date: e.target.value || null })
              }
              className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
              {catalog.themeLabel}
            </label>
            <input
              type="text"
              list="khyxx-theme-options"
              value={theme}
              onChange={(e) => onMetaChange({ theme: e.target.value })}
              placeholder="e.g. Whimsical Garden"
              className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
            />
            <datalist id="khyxx-theme-options">
              {THEME_SUGGESTIONS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
        </div>
      </section>

      {/* Dynamic Event-Specific Sections */}
      {sections.map((section) => (
        <section
          key={section.id}
          className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-4"
        >
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#2b1f2d]">
              {section.title}
            </h4>
            {section.subtitle && (
              <p className="text-xs text-[#746377] mt-0.5">
                {section.subtitle}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {section.fields.map((field) => {
              const val = formData[field.key] ?? '';
              return (
                <div
                  key={field.key}
                  className={field.span === 2 ? 'sm:col-span-2' : ''}
                >
                  <label className="block text-xs font-semibold text-[#4e3c52] mb-1.5">
                    {field.label}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={val}
                      onChange={(e) => handleField(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674] resize-y"
                    />
                  ) : field.type === 'select' ? (
                    <select
                      value={val}
                      onChange={(e) => handleField(field.key, e.target.value)}
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
                    >
                      <option value="">Select an option…</option>
                      {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => handleField(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* Photos & design references upload */}
      <section className="bg-white rounded-2xl border border-[#ebe4ed] p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#2b1f2d] flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-[#6d4674]" />
              Photos & design references
            </h4>
            <p className="text-xs text-[#746377] mt-0.5">
              Upload prenup photos, inspiration screenshots, or PDF guides (up to 6 MB each).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full border-2 border-dashed border-[#d9cbe0] hover:border-[#6d4674] bg-[#faf6fc] hover:bg-[#f4ecf7] rounded-2xl px-4 py-6 text-center transition-colors cursor-pointer disabled:opacity-60"
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-[#5b3b62]">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-sm font-semibold">Uploading files…</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-[#5b3b62]">
              <Upload className="w-6 h-6" />
              <span className="text-sm font-semibold">
                Tap to choose photos or PDFs
              </span>
              <span className="text-xs text-[#85728a]">
                JPG, PNG, WEBP, GIF, or PDF
              </span>
            </div>
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
        />

        {uploadError && (
          <div className="text-xs text-[#a12a2a] bg-[#fdeceb] border border-[#f5c7c4] rounded-xl px-3.5 py-2">
            {uploadError}
          </div>
        )}

        {referenceFiles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {referenceFiles.map((file) => {
              const isImage = file.type?.startsWith('image/');
              return (
                <div
                  key={file.path}
                  className="flex items-center gap-3 p-2.5 rounded-xl border border-[#ebe4ed] bg-[#fcfafd]"
                >
                  {isImage ? (
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-[#e3d9e6]"
                    >
                      <img
                        src={file.url}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ) : (
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-12 h-12 rounded-lg bg-[#efe6f2] text-[#6d4674] flex items-center justify-center shrink-0"
                    >
                      <FileText className="w-5 h-5" />
                    </a>
                  )}
                  <div className="min-w-0 flex-1">
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-xs font-semibold text-[#2e1e31] truncate hover:text-[#6d4674]"
                    >
                      {file.name}
                    </a>
                    <div className="text-[11px] text-[#847287]">
                      {formatBytes(file.size)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(file)}
                    aria-label={`Remove ${file.name}`}
                    className="p-1.5 text-[#9a869e] hover:text-[#a62d2d] rounded-lg hover:bg-[#fdeceb] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
