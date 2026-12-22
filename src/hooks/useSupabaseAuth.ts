import { useCallback, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { Profile, Role, RoleKey } from '../types/sfe';
import { supabase } from '../services/supabaseClient';

interface SupabaseRoleRow {
  id: string;
  key: RoleKey;
  title: string;
  description: string;
  can_publish_cross_department: boolean;
  can_approve_deliverables: boolean;
  can_view_all_finance: boolean;
  can_manage_settings: boolean;
  notes: string | null;
}

interface SupabaseProfileRow {
  id: string;
  full_name: string;
  short_name: string;
  email: string;
  role_id: string;
  department_id: string;
  job_title: string;
  avatar_url: string;
  is_founding_member: boolean;
  active: boolean;
  created_at: string;
  roles: SupabaseRoleRow;
}

function mapRole(row: SupabaseRoleRow): Role {
  return {
    id: row.id,
    key: row.key,
    title: row.title,
    description: row.description,
    canPublishCrossDepartment: row.can_publish_cross_department,
    canApproveDeliverables: row.can_approve_deliverables,
    canViewAllFinance: row.can_view_all_finance,
    canManageSettings: row.can_manage_settings,
    notes: row.notes ?? undefined,
  };
}

function mapProfile(row: SupabaseProfileRow): Profile {
  return {
    id: row.id,
    fullName: row.full_name,
    shortName: row.short_name,
    email: row.email,
    roleId: row.role_id,
    roleKey: row.roles.key,
    departmentId: row.department_id,
    jobTitle: row.job_title,
    avatarUrl: row.avatar_url,
    isFoundingMember: row.is_founding_member,
    active: row.active,
    createdAt: row.created_at,
  };
}

export function useSupabaseAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<Role | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string | null) => {
    if (!userId) {
      setProfile(null);
      setRole(undefined);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select(
        'id,full_name,short_name,email,role_id,department_id,job_title,avatar_url,is_founding_member,active,created_at,roles(*)'
      )
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      setProfile(null);
      setRole(undefined);
      setError(profileError.message);
      setLoading(false);
      return;
    }

    if (!data) {
      setProfile(null);
      setRole(undefined);
      setError('This account is not authorized for SFE Command.');
      setLoading(false);
      await supabase.auth.signOut();
      return;
    }

    const profileRow = data as unknown as SupabaseProfileRow;
    setProfile(mapProfile(profileRow));
    setRole(mapRole(profileRow.roles));
    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!mounted) return;
      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }
      setSession(data.session);
      await loadProfile(data.session?.user.id ?? null);
    };

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      void loadProfile(nextSession?.user.id ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signInWithEmail = useCallback(async (email: string): Promise<string | null> => {
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
        shouldCreateUser: false,
      },
    });
    if (signInError) {
      const message =
        signInError.message.toLowerCase().includes('signups not allowed')
          ? 'Email sign-in is disabled in Supabase. Enable email OTP sign-in and allow signups for existing workspace accounts, then try again.'
          : signInError.message;
      setError(message);
      return message;
    }
    return null;
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setRole(undefined);
  }, []);

  return {
    session,
    profile,
    role,
    loading,
    error,
    signInWithEmail,
    signOut,
  };
}
