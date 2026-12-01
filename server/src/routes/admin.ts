import { Router } from 'express';
import { z } from 'zod';
import { ROLES, userIdOf } from '../auth.js';
import type { Db } from '../db.js';
import { HttpError } from '../errors.js';
import { idParam } from '../validation.js';

const usersQuery = z.object({ q: z.string().trim().max(200).optional() });
const roleBody = z.object({ role: z.enum(ROLES) });

/** Admin actions go to the log as JSON lines, so there's a record of who changed what. */
function audit(action: string, actorId: number, targetId: number, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level: 'info', msg: 'admin action', action, actorId, targetId, ...extra }));
}

/**
 * Account management for admins. Mounted behind requireAuth and requireAdmin.
 * Admins see account metadata and activity counts, not what people ate.
 */
export function adminRouter(db: Db): Router {
  const router = Router();

  router.get('/stats', async (_req, res) => {
    const { rows } = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM users)::int                                                AS users,
         (SELECT COUNT(*) FROM users WHERE role = 'admin')::int                           AS admins,
         (SELECT COUNT(*) FROM users WHERE created_at > now() - interval '7 days')::int   AS "newUsers7d",
         (SELECT COUNT(*) FROM food_entries)::int                                         AS entries,
         (SELECT COUNT(*) FROM food_entries WHERE created_at > now() - interval '7 days')::int AS "entries7d",
         (SELECT COUNT(DISTINCT user_id) FROM food_entries
           WHERE created_at > now() - interval '7 days')::int                             AS "activeUsers7d"`,
    );
    res.json({ stats: rows[0] });
  });

  router.get('/users', async (req, res) => {
    const { q } = usersQuery.parse(req.query);
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.role, u.created_at AS "createdAt",
              (p.user_id IS NOT NULL) AS "hasProfile",
              COUNT(e.id)::int AS "entryCount",
              MAX(e.created_at) AS "lastActiveAt"
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN food_entries e ON e.user_id = u.id
       WHERE $1::text IS NULL OR u.email ILIKE '%' || $1 || '%'
       GROUP BY u.id, p.user_id
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT 500`,
      [q || null],
    );
    res.json({ users: rows });
  });

  router.patch('/users/:id', async (req, res) => {
    const { id } = idParam.parse(req.params);
    const { role } = roleBody.parse(req.body);
    const actorId = userIdOf(req);
    // Stops an admin from removing their own access by accident.
    if (id === actorId) throw new HttpError(400, "You can't change your own role");

    const { rows } = await db.query(
      `UPDATE users SET role = $2 WHERE id = $1 RETURNING id, email, role`,
      [id, role],
    );
    if (!rows[0]) throw new HttpError(404, 'User not found');
    audit('set_role', actorId, id, { role });
    res.json({ user: rows[0] });
  });

  router.delete('/users/:id', async (req, res) => {
    const { id } = idParam.parse(req.params);
    const actorId = userIdOf(req);
    if (id === actorId) throw new HttpError(400, "You can't delete your own account here");

    // Goals, profile, and food entries go with it (ON DELETE CASCADE).
    const { rows } = await db.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    if (!rows[0]) throw new HttpError(404, 'User not found');
    audit('delete_user', actorId, id);
    res.status(204).end();
  });

  return router;
}
