import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { UserType } from '@/lib/constants';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  user_type: UserType;
  main_course: string | null;
  avatar_url: string | null;
}

interface StudyGroup {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  area: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  studyGroup: StudyGroup | null;
  isGroupOwner: boolean;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, userType: UserType, groupName?: string, groupArea?: string, referralCode?: string) => Promise<{ error: Error | null; data?: { user: User | null; session: Session | null } }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [studyGroup, setStudyGroup] = useState<StudyGroup | null>(null);
  const [isGroupOwner, setIsGroupOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await (supabase as any).rpc('get_my_profile');

    if (!error && data) {
      setProfile(data as Profile);

      // First check if user owns a group
      const { data: ownedGroup } = await supabase
        .from('study_groups')
        .select('*')
        .eq('owner_id', userId)
        .maybeSingle();

      if (ownedGroup) {
        setStudyGroup(ownedGroup as StudyGroup);
        setIsGroupOwner(true);
      } else {
        // Otherwise, check if user is a member (admin) of any group
        const { data: membership } = await (supabase as any)
          .from('group_members')
          .select('group_id, role, study_groups(*)')
          .eq('user_id', userId)
          .maybeSingle();

        if (membership?.study_groups) {
          setStudyGroup(membership.study_groups as StudyGroup);
          setIsGroupOwner(membership.role === 'owner');
        } else {
          setStudyGroup(null);
          setIsGroupOwner(false);
        }
      }
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        setTimeout(() => {
          fetchProfile(session.user.id);
        }, 0);
      } else {
        setProfile(null);
        setStudyGroup(null);
        setIsGroupOwner(false);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (
    email: string, 
    password: string, 
    fullName: string, 
    userType: UserType,
    groupName?: string,
    groupArea?: string,
    referralCode?: string
  ) => {
    const redirectUrl = `${window.location.origin}/`;
    
    // Pass group_name and group_area in metadata so the database trigger
    // can create the study_group record atomically
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          user_type: userType,
          group_name: groupName,
          group_area: groupArea,
          // Processed by the handle_new_user trigger (student signups only)
          referred_by_code: referralCode,
        },
      },
    });

    return { error: error as Error | null, data: data ? { user: data.user, session: data.session } : undefined };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setStudyGroup(null);
    setIsGroupOwner(false);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error('Not authenticated') };

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);

    if (!error) {
      await fetchProfile(user.id);
    }

    return { error: error as Error | null };
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      studyGroup,
      isGroupOwner,
      loading,
      signUp,
      signIn,
      signOut,
      updateProfile,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
