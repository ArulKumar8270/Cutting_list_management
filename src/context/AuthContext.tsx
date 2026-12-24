import { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, companyName: string, phoneNumber: number) => Promise<void>;
  signOut: () => Promise<void>;
  isAuthenticated: boolean;
  subscriptionData: any | null;
  onUpdateSubscription : (subscriptionData: any) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  signIn: async (email: string, password: string) => { },
  signUp: async (email: string, password: string) => { },
  signOut: async () => { },
  isAuthenticated: false,
  subscriptionData: null,
  onUpdateSubscription : (subscriptionData: any) => { },
  isLoading: true
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subscriptionData, setSubscriptionData] = useState<any | null>(null); // Adjust the type as needed
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);

      // if (event === 'SIGNED_IN') {
      //   navigate('/');
      // } else if (event === 'SIGNED_OUT') {
      //   navigate('/login');
      // }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  const signIn = async (email: string, password: string) => {
    try {
      setError(null);
      const { error: signInError, data } = await supabase.auth.signInWithPassword({ email, password });
      if (data) {
        const { data: subscriptionData, error: subscriptionError } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('customer_id', data?.user?.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
          setSubscriptionData(subscriptionData)
      }
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
      throw err;
    }
  };

  const signUp = async (email: string, password: string, companyName: string, phoneNumber: number) => {
    try {
      setError(null);
      const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) throw signUpError;

      // If signup is successful and a user is returned, insert company details
      if (data.user) {
        const { error: companyDetailsError } = await supabase
          .from('company_details')
          .insert([
            { user_id: data.user.id, company_name: companyName, phone_number: phoneNumber }
          ]);

        if (companyDetailsError) {
          // Optionally, you might want to handle this error more gracefully,
          // e.g., by deleting the newly created auth user if company details insertion fails.
          console.error('Error inserting company details:', companyDetailsError);
          throw companyDetailsError;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
      throw err;
    }
  };

  const onUpdateSubscription = async (subscriptionData: any) => {
    setSubscriptionData(subscriptionData);
  };

  return (
    <AuthContext.Provider value={{ session, user, signIn, signUp, signOut, isAuthenticated: !!session, subscriptionData, onUpdateSubscription: onUpdateSubscription, isLoading:loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);