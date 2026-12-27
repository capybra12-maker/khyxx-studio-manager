import { useEffect, useState } from 'react';
import { Check, Plus, Save, X } from 'lucide-react';
import type { AddonKey, ServiceType, StudioSettings } from '../types';
import { ADDON_CATALOG, SERVICE_CATALOG } from '../lib/catalog';

interface SettingsTabProps {
  settings: StudioSettings;
  onSave: (next: Omit<StudioSettings, 'id' | 'updated_at'>) => Promise<void>;
}

export function SettingsTab({ settings, onSave }: SettingsTabProps) {
  const [studioName, setStudioName] = useState(settings.studio_name);
  const [subtitle, setSubtitle] = useState(settings.studio_subtitle);
  const [contactNote, setContactNote] = useState(settings.contact_note);
  const [commissionRate, setCommissionRate] = useState(String(settings.commission_rate));
  const [maxPerDay, setMaxPerDay] = useState(String(settings.max_bookings_per_day ?? 3));
  const [editors, setEditors] = useState<string[]>(settings.editors);
  const [newEditor, setNewEditor] = useState('');
  const [platforms, setPlatforms] = useState<string[]>(settings.platforms);
  const [newPlatform, setNewPlatform] = useState('');
  const [packagePrices, setPackagePrices] = useState(settings.package_prices);
  const [addonPrices, setAddonPrices] = useState(settings.addon_prices);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setStudioName(settings.studio_name);
    setSubtitle(settings.studio_subtitle);
    setContactNote(settings.contact_note);
    setCommissionRate(String(settings.commission_rate));
    setMaxPerDay(String(settings.max_bookings_per_day ?? 3));
    setEditors(settings.editors);
    setPlatforms(settings.platforms);
    setPackagePrices(settings.package_prices);
    setAddonPrices(settings.addon_prices);
  }, [settings]);

  const addEditor = () => {
    const clean = newEditor.trim();
    if (!clean || editors.includes(clean)) return;
    setEditors([...editors, clean]);
    setNewEditor('');
  };

  const addPlatform = () => {
    const clean = newPlatform.trim();
    if (!clean || platforms.includes(clean)) return;
    setPlatforms([...platforms, clean]);
    setNewPlatform('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        studio_name: studioName.trim() || 'Khyxx Digitals',
        studio_subtitle: subtitle.trim() || 'STUDIOMANAGER',
        contact_note: contactNote.trim(),
        commission_rate: Math.max(0, Math.min(100, Number(commissionRate) || 0)),
        max_bookings_per_day: Math.max(1, Math.min(20, Math.round(Number(maxPerDay) || 3))),
        editors,
        platforms,
        package_prices: packagePrices,
        addon_prices: addonPrices,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-[#2b1f2d]">Studio Profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
              Studio name
            </label>
            <input
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
              Header subtitle
            </label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
              Booking confirmation note (shown to clients)
            </label>
            <textarea
              rows={2}
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
              Editor commission rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              className="w-36 rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
              Max bookings per day
            </label>
            <input
              type="number"
              min="1"
              max="20"
              value={maxPerDay}
              onChange={(e) => setMaxPerDay(e.target.value)}
              className="w-36 rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
            <p className="text-[11px] text-[#847287] mt-1">
              Dates show as Full on the client calendar once this limit is reached.
            </p>
          </div>
        </div>
      </div>

      {/* Editors & Platforms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 shadow-xs space-y-3">
          <h3 className="text-base font-bold text-[#2b1f2d]">Editors</h3>
          <p className="text-[11px] text-[#756478]">
            Create each editor&apos;s login in Supabase Authentication → Users
            using their name in the email (e.g. <strong>shayra@…</strong>,{' '}
            <strong>milky@…</strong>). Once the auto-role SQL migration is run,
            new accounts are added as employees automatically.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {editors.map((ed) => (
              <span
                key={ed}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f3ecf5] text-[#4e3352] text-xs font-semibold"
              >
                {ed}
                <button
                  type="button"
                  onClick={() => setEditors(editors.filter((x) => x !== ed))}
                  className="hover:text-[#9e2828] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newEditor}
              onChange={(e) => setNewEditor(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addEditor();
                }
              }}
              placeholder="Add editor name…"
              className="flex-1 rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addEditor}
              className="px-3.5 py-2 rounded-xl bg-[#f1ebf3] hover:bg-[#e5d8ea] text-[#362038] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 shadow-xs space-y-3">
          <h3 className="text-base font-bold text-[#2b1f2d]">Lead Platforms</h3>
          <div className="flex flex-wrap gap-1.5">
            {platforms.map((p) => (
              <span
                key={p}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f3ecf5] text-[#4e3352] text-xs font-semibold"
              >
                {p}
                <button
                  type="button"
                  onClick={() => setPlatforms(platforms.filter((x) => x !== p))}
                  className="hover:text-[#9e2828] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newPlatform}
              onChange={(e) => setNewPlatform(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addPlatform();
                }
              }}
              placeholder="Add platform (e.g. Threads)…"
              className="flex-1 rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addPlatform}
              className="px-3.5 py-2 rounded-xl bg-[#f1ebf3] hover:bg-[#e5d8ea] text-[#362038] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Prices */}
      <div className="bg-white rounded-2xl border border-[#ebe4ed] p-5 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-[#2b1f2d]">Package Prices (₱)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(SERVICE_CATALOG) as ServiceType[]).map((key) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1">
                {SERVICE_CATALOG[key].shortLabel}
              </label>
              <input
                type="number"
                min="0"
                value={packagePrices[key] ?? 0}
                onChange={(e) =>
                  setPackagePrices({
                    ...packagePrices,
                    [key]: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <h3 className="text-base font-bold text-[#2b1f2d] pt-3 border-t border-[#f2edf4]">
          Add-on Prices (₱)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {(Object.keys(ADDON_CATALOG) as AddonKey[]).map((key) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-[#4e3c52] mb-1 truncate">
                {ADDON_CATALOG[key].label}
              </label>
              <input
                type="number"
                min="0"
                value={addonPrices[key] ?? 0}
                onChange={(e) =>
                  setAddonPrices({
                    ...addonPrices,
                    [key]: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded-xl border border-[#ded3e2] px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
        >
          {saved ? (
            <>
              <Check className="w-4 h-4" />
              Settings Saved
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              {saving ? 'Saving…' : 'Save Settings'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
