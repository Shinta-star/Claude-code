import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, key);

export type Customer = {
  id?: number;
  company_name: string;
  contact_person: string;
  contact_info: string;
  status: string;
  created_by: number;
  assigned_to?: number;
  proposal_content?: string;
  action_plan?: string;
};

export type User = {
  id: number;
  username: string;
  display_name: string;
  email: string;
  hashed_password: string;
};
