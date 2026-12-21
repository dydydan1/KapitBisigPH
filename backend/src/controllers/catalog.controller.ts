import type { Request, Response } from 'express';
import type { Db } from '../db/types';
import { getCategories, getCommunities } from '../services/catalog.service';

export const communitiesController = (db: Db) => async (_req: Request, res: Response) => {
  res.json({ data: await getCommunities(db) });
};

export const categoriesController = (db: Db) => async (_req: Request, res: Response) => {
  res.json({ data: await getCategories(db) });
};
