import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session.userId) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { company_name, contact_person, contact_info, action_plan } = await req.json();

  if (!company_name || !contact_person) {
    return NextResponse.json({ error: '会社名と担当者名は必須です' }, { status: 400 });
  }

  const { data, error } = await supabase.from('customers').insert({
    company_name,
    contact_person,
    contact_info: contact_info || '',
    action_plan: action_plan || '',
    status: 'リード',
    created_by: session.userId,
    assigned_to: session.userId,
  }).select().single();

  if (error) {
    console.error('Supabase insert error:', error);
    return NextResponse.json({ error: '保存に失敗しました: ' + error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, customer: data });
}
