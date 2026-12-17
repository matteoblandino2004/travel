// Permanently deletes the signed-in user's account, data and photos (App Store requirement).
import { admin, cors, json, requireUser } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await requireUser(req);
  if (!user) return json({ error: 'Sign in required' }, 401);

  const db = admin();
  // Remove photo files (rows are removed by ON DELETE CASCADE).
  for (;;) {
    const { data: files, error } = await db.storage.from('photos').list(user.id, { limit: 1000 });
    if (error || !files?.length) break;
    await db.storage.from('photos').remove(files.map((f) => `${user.id}/${f.name}`));
    if (files.length < 1000) break;
  }
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return json({ error: error.message }, 500);
  return json({ ok: true });
});
