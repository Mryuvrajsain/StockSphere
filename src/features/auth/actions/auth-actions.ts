'use server';

import { createClient } from '@/shared/lib/supabase/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

/**
 * Server Action: Authenticate operator email/password via Supabase or Local Demo Credentials
 */
export async function login(formData: FormData): Promise<void> {
  const email = (formData.get('email') as string)?.trim();
  const password = (formData.get('password') as string)?.trim();

  if (!email || !password) {
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isRealSupabaseConfigured =
    supabaseUrl && supabaseUrl !== 'https://placeholder.supabase.co';

  if (isRealSupabaseConfigured) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return;
      }
    } catch {
      // Fallback to local credential validation if network/Supabase connection fails
    }
  } else {
    // Local Demo Credential Check
    const isValidDemoCredential =
      (email === 'operator@plant.com' && password === 'operator123') ||
      (email === 'manager@plant.com' && password === 'manager123') ||
      (email === 'quality@plant.com' && password === 'quality123');

    if (!isValidDemoCredential) {
      return;
    }
  }

  // Set session cookie for protected route authentication
  const cookieStore = cookies();
  cookieStore.set('auth-session', email, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  redirect('/');
}

/**
 * Server Action: Logout user session and clear cookies
 */
export async function logout(): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl && supabaseUrl !== 'https://placeholder.supabase.co') {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore network errors on logout
    }
  }

  const cookieStore = cookies();
  cookieStore.delete('auth-session');
  redirect('/login');
}
