import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type {
  AppRole,
  Booking,
  BookingUpdateInput,
  NewBookingInput,
  StudioSettings,
} from './types';
import { DEFAULT_SETTINGS } from './lib/catalog';
import {
  createBooking,
  deleteBooking,
  fetchBookings,
  fetchSettings,
  saveSettings,
  updateBooking,
} from './lib/api';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { Header } from './components/Header';
import { ClientView } from './components/ClientView';
import { EmployeeView } from './components/EmployeeView';
import { AdminView } from './components/AdminView';
import { OrderDetailDrawer } from './components/OrderDetailDrawer';

export default function App() {
  const [role, setRole] = useState<AppRole>('client');
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [s, b] = await Promise.all([fetchSettings(), fetchBookings()]);
      setSettings(s);
      setBookings(b);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the database. Please try refreshing.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Keep Admin/Employee tracker updated live when connected to Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const channel = supabase
      .channel('khyxx-studio-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        () => {
          void fetchBookings().then(setBookings).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'studio_settings' },
        () => {
          void fetchSettings().then(setSettings).catch(() => {});
        },
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, []);

  const handleCreateBooking = async (input: NewBookingInput): Promise<Booking> => {
    const created = await createBooking(input);
    setBookings((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
    return created;
  };

  const handleUpdateBooking = async (
    id: number,
    patch: BookingUpdateInput,
  ): Promise<Booking> => {
    const updated = await updateBooking(id, patch);
    setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    setSelectedBooking((cur) => (cur && cur.id === id ? updated : cur));
    return updated;
  };

  const handleDeleteBooking = async (id: number) => {
    await deleteBooking(id);
    setBookings((prev) => prev.filter((b) => b.id !== id));
    setSelectedBooking((cur) => (cur && cur.id === id ? null : cur));
  };

  const handleSaveSettings = async (
    next: Omit<StudioSettings, 'id' | 'updated_at'>,
  ) => {
    const updated = await saveSettings(next);
    setSettings(updated);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf9f7]">
      <Header
        role={role}
        onRoleChange={(nextRole) => {
          setRole(nextRole);
          setSelectedBooking(null);
        }}
        settings={settings}
        bookings={bookings}
        onOpenBooking={(b) => setSelectedBooking(b)}
      />

      {error && (
        <div className="max-w-3xl mx-auto w-full px-3 sm:px-6 pt-4">
          <div className="rounded-xl bg-[#fdeceb] border border-[#f5c7c4] px-4 py-3 text-xs sm:text-sm text-[#9b2c2c] flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#f0b9b6] text-xs font-semibold cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-[#7c6a80] gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#6d4674]" />
            <span className="text-sm font-medium">Loading StudioManager…</span>
          </div>
        ) : role === 'client' ? (
          <ClientView
            settings={settings}
            onCreateBooking={handleCreateBooking}
            onUpdateBooking={handleUpdateBooking}
          />
        ) : role === 'employee' ? (
          <EmployeeView
            bookings={bookings}
            settings={settings}
            onUpdateBooking={async (id, patch) => {
              await handleUpdateBooking(id, patch);
            }}
            onOpenBooking={(b) => setSelectedBooking(b)}
          />
        ) : (
          <AdminView
            bookings={bookings}
            settings={settings}
            onCreateBooking={handleCreateBooking}
            onUpdateBooking={async (id, patch) => {
              await handleUpdateBooking(id, patch);
            }}
            onOpenBooking={(b) => setSelectedBooking(b)}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </main>

      <footer className="border-t border-[#efe9f1] py-4 text-center text-[11px] text-[#8d7b91]">
        {settings.studio_name} · {settings.studio_subtitle}
      </footer>

      <OrderDetailDrawer
        booking={selectedBooking}
        settings={settings}
        isAdmin={role === 'admin'}
        onClose={() => setSelectedBooking(null)}
        onUpdate={async (id, patch) => {
          await handleUpdateBooking(id, patch);
        }}
        onDelete={role === 'admin' ? handleDeleteBooking : undefined}
      />
    </div>
  );
}
