import express, { Response } from 'express';
import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { bookmarks } from '../db/schema.ts';
import { authenticateToken, AuthenticatedRequest } from './auth.ts';

const bookmarksRouter = express.Router();

// Toggle save/unsave a job or freelancer
bookmarksRouter.post('/toggle', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { targetType, targetId } = req.body;

    if (!['job', 'freelancer'].includes(targetType) || !Number.isInteger(Number(targetId))) {
      return res.status(400).json({ error: 'Invalid bookmark target.' });
    }

    const id = Number(targetId);

    const [existing] = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, userId),
          eq(bookmarks.targetType, targetType),
          eq(bookmarks.targetId, id)
        )
      );

    if (existing) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing.id));
      return res.json({ saved: false });
    }

    await db.insert(bookmarks).values({
      userId,
      targetType,
      targetId: id,
    });

    res.status(201).json({ saved: true });
  } catch (error) {
    console.error('Bookmark toggle error:', error);
    res.status(500).json({ error: 'Failed to update bookmark.' });
  }
});

// Get all bookmarks for the logged-in user
bookmarksRouter.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userBookmarks = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.userId, userId))
      .orderBy(desc(bookmarks.createdAt));

    res.json(userBookmarks);
  } catch (error) {
    console.error('Fetch bookmarks error:', error);
    res.status(500).json({ error: 'Failed to load bookmarks.' });
  }
});

export default bookmarksRouter;
