import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type {
  AppRole,
  Booking,
  BookingUpdateInput,
  CalendarAvailability,
  NewBookingInput,
  StaffSession,
  StudioSettings,
} from './types';
import { DEFAULT_SETTINGS } from './lib/catalog';
import {
  blockStudioDate,
  createBooking,
  createClientBooking,
  deleteBooking,
  fetchAvailability,
  fetchBookings,
  fetchCurrentStaffSession,
  fetchSettings,
  saveSettings,
  signInStaff,
  signOutStaff,
  unblockStudioDate,
  updateBooking,
} from './lib/api';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { Header } from './components/Header';
import { ClientView } from './components/ClientView';
import { EmployeeView } from './components/EmployeeView';
import { AdminView } from './components/AdminView';
import { OrderDetailDrawer } from './components/OrderDetailDrawer';
import { StaffAuthGate } from './components/StaffAuthGate';

const EMPTY_AVAILABILITY: CalendarAvailability = {
  max_per_day: 3,
  blocked_dates: [],
  counts: {},
  schemaReady: true,
};

export default function App() {
  const [role, setRole] = useState<AppRole>('client');
  const [staffSession, setStaffSession] = useState<StaffSession | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [availability, setAvailability] =
    useState<CalendarAvailability>(EMPTY_AVAILABILITY);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const s = await fetchSettings();
      setSettings(s);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the database. Please try refreshing.',
      );
    }
  }, []);

  const loadAvailability = useCallback(async () => {
    try {
      const avail = await fetchAvailability();
      setAvailability(avail);
    } catch {
      // Keep previous availability quietly if network hiccups
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      const b = await fetchBookings();
      setBookings(b);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load bookings. Please try signing in again.',
      );
    }
  }, []);

  // Initial load: settings & availability are public; bookings only load for authorized staff (or Demo Mode)
  useEffect(() => {
    let active = true;
    const init = async () => {
      setError(null);
      await Promise.all([loadSettings(), loadAvailability()]);
      if (isSupabaseConfigured && supabase) {
        const session = await fetchCurrentStaffSession();
        if (!active) return;
        setStaffSession(session);
        setAuthReady(true);
        if (session) {
          await loadBookings();
        } else {
          setBookings([]);
        }
      } else {
        await loadBookings();
      }
      if (active) setLoading(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadSettings, loadAvailability, loadBookings]);

  // Keep auth state synced across tabs
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setStaffSession(null);
        setBookings([]);
        setSelectedBooking(null);
      } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        void fetchCurrentStaffSession().then((session) => {
          setStaffSession(session);
          if (session) void loadBookings();
        });
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadBookings]);

  // Realtime updates (settings & blocked dates always; bookings ONLY when signed in as staff)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const channel = supabase
      .channel('khyxx-studio-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'studio_settings' },
        () => {
          void loadSettings();
          void loadAvailability();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blocked_dates' },
        () => {
          void loadAvailability();
        },
      );

    if (staffSession) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        () => {
          void loadBookings();
          void loadAvailability();
        },
      );
    }

    channel.subscribe();
    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [staffSession, loadSettings, loadAvailability, loadBookings]);

  const handleSignIn = async (email: string, password: string) => {
    const session = await signInStaff(email, password);
    setStaffSession(session);
    setError(null);
    await Promise.all([loadBookings(), loadAvailability()]);
  };

  const handleSignOut = async () => {
    await signOutStaff();
    setStaffSession(null);
    setBookings([]);
    setSelectedBooking(null);
    setRole('client');
  };

  const handleCreateClientBooking = async (
    input: NewBookingInput,
  ): Promise<Booking> => {
    const created = await createClientBooking(input);
    if (!isSupabaseConfigured || staffSession) {
      setBookings((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
    }
    await loadAvailability();
    return created;
  };

  const handleCreateStaffBooking = async (
    input: NewBookingInput,
  ): Promise<Booking> => {
    const created = await createBooking(input);
    setBookings((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
    await loadAvailability();
    return created;
  };

  const handleUpdateBooking = async (
    id: number,
    patch: BookingUpdateInput,
  ): Promise<Booking> => {
    const updated = await updateBooking(id, patch);
    setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    setSelectedBooking((cur) => (cur && cur.id === id ? updated : cur));
    await loadAvailability();
    return updated;
  };

  const handleDeleteBooking = async (id: number) => {
    await deleteBooking(id);
    setBookings((prev) => prev.filter((b) => b.id !== id));
    setSelectedBooking((cur) => (cur && cur.id === id ? null : cur));
    await loadAvailability();
  };

  const handleBlockDate = async (dateStr: string, reason: string) => {
    await blockStudioDate(dateStr, reason);
    await loadAvailability();
  };

  const handleUnblockDate = async (dateStr: string) => {
    await unblockStudioDate(dateStr);
    await loadAvailability();
  };

  const handleSaveSettings = async (
    next: Omit<StudioSettings, 'id' | 'updated_at'>,
  ) => {
    const updated = await saveSettings(next);
    setSettings(updated);
    await loadAvailability();
  };

  const employeeUnlocked = !isSupabaseConfigured || staffSession !== null;
  const adminUnlocked = !isSupabaseConfigured || staffSession?.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf9f7]">
      <Header
        role={role}
        onRoleChange={(nextRole) => {
          setRole(nextRole);
          setSelectedBooking(null);
        }}
        staffSession={staffSession}
        onSignOut={() => void handleSignOut()}
        settings={settings}
        bookings={employeeUnlocked ? bookings : []}
        onOpenBooking={(b) => setSelectedBooking(b)}
      />

      {error && (
        <div className="max-w-3xl mx-auto w-full px-3 sm:px-6 pt-4">
          <div className="rounded-xl bg-[#fdeceb] border border-[#f5c7c4] px-4 py-3 text-xs sm:text-sm text-[#9b2c2c] flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => {
                setError(null);
                void loadSettings();
                void loadAvailability();
                if (staffSession || !isSupabaseConfigured) void loadBookings();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#f0b9b6] text-xs font-semibold cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {loading || !authReady ? (
          <div className="flex flex-col items-center justify-center py-24 text-[#7c6a80] gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#6d4674]" />
            <span className="text-sm font-medium">Loading StudioManager…</span>
          </div>
        ) : role === 'client' ? (
          <ClientView
            settings={settings}
            availability={availability}
            onCreateBooking={handleCreateClientBooking}
          />
        ) : role === 'employee' ? (
          employeeUnlocked ? (
            <EmployeeView
              bookings={bookings}
              settings={settings}
              staffSession={staffSession}
              onUpdateBooking={async (id, patch) => {
                await handleUpdateBooking(id, patch);
              }}
              onOpenBooking={(b) => setSelectedBooking(b)}
            />
          ) : (
            <StaffAuthGate
              requiredRole="employee"
              session={staffSession}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onBackToClient={() => setRole('client')}
            />
          )
        ) : adminUnlocked ? (
          <AdminView
            bookings={bookings}
            settings={settings}
            availability={availability}
            onCreateBooking={handleCreateStaffBooking}
            onUpdateBooking={async (id, patch) => {
              await handleUpdateBooking(id, patch);
            }}
            onBlockDate={handleBlockDate}
            onUnblockDate={handleUnblockDate}
            onOpenBooking={(b) => setSelectedBooking(b)}
            onSaveSettings={handleSaveSettings}
          />
        ) : (
          <StaffAuthGate
            requiredRole="admin"
            session={staffSession}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onBackToClient={() => setRole('client')}
          />
        )}
      </main>

      <footer className="border-t border-[#efe9f1] py-4 text-center text-[11px] text-[#8d7b91]">
        {settings.studio_name} · {settings.studio_subtitle}
      </footer>

      <OrderDetailDrawer
        booking={selectedBooking}
        settings={settings}
        isAdmin={role === 'admin' && adminUnlocked}
        onClose={() => setSelectedBooking(null)}
        onUpdate={async (id, patch) => {
          await handleUpdateBooking(id, patch);
        }}
        onDelete={role === 'admin' && adminUnlocked ? handleDeleteBooking : undefined}
      />
    </div>
  );
}
