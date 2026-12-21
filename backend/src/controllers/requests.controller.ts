import type { Request, Response } from 'express';
import type { Db } from '../db/types';
import { getRequest, getRequests } from '../services/requests.service';
import { parseDetailId, parseRequestListParams } from '../utils/validation';

export const listRequestsController = (db: Db) => async (req: Request, res: Response) => {
  res.json(await getRequests(db, parseRequestListParams(req.query)));
};

export const getRequestController = (db: Db) => async (req: Request, res: Response) => {
  res.json({ data: await getRequest(db, parseDetailId(req.params.id)) });
};
