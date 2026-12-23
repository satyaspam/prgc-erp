// Server-only: creates, resets and deactivates ERP logins for the principal.
// Uses the Supabase secret key, which must never reach the browser.
import { randomInt } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

// No look-alike characters, since these get read out or written down.
function temporaryPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const pick = (set: string) => set[randomInt(set.length)];
  const body = Array.from({ length: 11 }, () => pick(chars)).join('');
  return `${body}${pick('abcdefghjkmnpqrstuvwxyz')}${pick('ABCDEFGHJKMNPQRSTUVWXYZ')}${pick('23456789')}`;
}

const text = (value: unknown, max = 200) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function POST(request: Request): Promise<Response> {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return json(500, { error: 'The server is missing its Supabase settings.' });

  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const token = request.headers.get('authorization')?.replace(/^Bearer /i, '');
  if (!token) return json(401, { error: 'Please sign in again.' });
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller.user) return json(401, { error: 'Please sign in again.' });
  const { data: me } = await admin
    .from('profiles').select('role, active').eq('id', caller.user.id).maybeSingle();
  if (!me?.active || me.role !== 'principal') {
    return json(403, { error: 'Only the principal can manage accounts.' });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  if (body.action === 'create') {
    const role = body.role === 'trainer' ? 'trainer' : body.role === 'student' ? 'student' : null;
    const email = text(body.email).toLowerCase();
    const semester = Number(body.semester);
    const profile = {
      role,
      email,
      name: text(body.name),
      code: text(body.code, 40).toUpperCase(),
      title: text(body.title) || (role === 'trainer' ? 'Faculty & Trainer' : 'Undergraduate Scholar'),
      department: text(body.department),
      program: role === 'student' ? text(body.program) : null,
      semester: role === 'student' ? semester : null,
      active: true,
      must_change_password: true,
    };
    if (!role || !profile.name || !profile.code || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(400, { error: 'Name, ID and a valid email are required.' });
    }
    if (role === 'student' && !(Number.isInteger(semester) && semester >= 1 && semester <= 10)) {
      return json(400, { error: 'Choose a semester between 1 and 10.' });
    }

    const { data: codeOwner } = await admin
      .from('profiles').select('email').eq('code', profile.code).maybeSingle();
    if (codeOwner && codeOwner.email !== email) {
      return json(409, { error: `${profile.code} already belongs to another account.` });
    }

    const password = temporaryPassword();
    const { data: existing } = await admin
      .from('profiles').select('id, active, role').eq('email', email).maybeSingle();
    if (existing) {
      if (existing.active) return json(409, { error: 'An account with this email already exists.' });
      if (existing.role !== role) return json(409, { error: 'This email was used for a different role.' });
      // A returning person keeps their old records.
      const { error: authError } = await admin.auth.admin.updateUserById(existing.id, {
        password, ban_duration: 'none',
      });
      if (authError) return json(500, { error: 'Could not reactivate the account.' });
      const { error } = await admin.from('profiles').update(profile).eq('id', existing.id);
      if (error) return json(500, { error: 'Could not reactivate the account.' });
      return json(200, { id: existing.id, password, reactivated: true });
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
    });
    if (createError || !created.user) {
      return json(409, { error: 'Could not create the login. This email may already be in use.' });
    }
    const { error } = await admin.from('profiles').insert({ id: created.user.id, ...profile });
    if (error) {
      await admin.auth.admin.deleteUser(created.user.id);
      return json(500, { error: 'Could not save the profile, so no account was created.' });
    }
    return json(200, { id: created.user.id, password });
  }

  if (body.action === 'reset' || body.action === 'deactivate') {
    const id = text(body.id, 40);
    const { data: target } = await admin
      .from('profiles').select('id, role, active').eq('id', id).maybeSingle();
    if (!target?.active) return json(404, { error: 'Account not found.' });
    if (target.role === 'principal') return json(403, { error: 'The principal account cannot be changed here.' });

    if (body.action === 'deactivate') {
      // Records are kept; the person simply loses access straight away.
      const { error } = await admin.from('profiles').update({ active: false }).eq('id', id);
      if (error) return json(500, { error: 'Could not remove access.' });
      if (target.role === 'trainer') {
        await admin.from('subjects').update({ trainer_id: null }).eq('trainer_id', id);
      }
      await admin.auth.admin.updateUserById(id, { ban_duration: '876000h' });
      return json(200, { ok: true });
    }

    const password = temporaryPassword();
    const { error } = await admin.auth.admin.updateUserById(id, { password });
    if (error) return json(500, { error: 'Could not reset the password.' });
    await admin.from('profiles').update({ must_change_password: true }).eq('id', id);
    return json(200, { password });
  }

  return json(400, { error: 'Unknown action.' });
}
