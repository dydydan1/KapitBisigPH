import type { Request, Response } from 'express';
import type { Db } from '../db/types';
import { getOffer, getOffers } from '../services/offers.service';
import { parseDetailId, parseOfferListParams } from '../utils/validation';

export const listOffersController = (db: Db) => async (req: Request, res: Response) => {
  res.json(await getOffers(db, parseOfferListParams(req.query)));
};

export const getOfferController = (db: Db) => async (req: Request, res: Response) => {
  res.json({ data: await getOffer(db, parseDetailId(req.params.id)) });
};
