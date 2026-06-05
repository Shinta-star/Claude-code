import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabase } from '@/lib/supabase';
import { getSession } from '@/lib/session';

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  const { data: users, error } = await supabase
    .from('users')
    .select('id, username, display_name, hashed_password, is_active')
    .eq('username', username)
    .limit(1);

  if (error || !users?.length) {
    return NextResponse.json({ error: 'ユーザー名またはパスワードが間違っています' }, { status: 401 });
  }

  const user = users[0];

  if (!user.is_active) {
    return NextResponse.json({ error: 'アカウントが無効です' }, { status: 403 });
  }

  const valid = await bcrypt.compare(password, user.hashed_password);
  if (!valid) {
    return NextResponse.json({ error: 'ユーザー名またはパスワードが間違っています' }, { status: 401 });
  }

  const session = await getSession();
  session.userId = user.id;
  session.username = user.username;
  session.displayName = user.display_name;
  await session.save();

  return NextResponse.json({ ok: true });
}
