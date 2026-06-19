import { Request, Response } from 'express';
import * as revenueService from '../services/revenue.service';
import { getRevenueByDepartment } from '../services/revenue.service';

export const getRevenueSummary = async (
  req: Request,
  res: Response
) => {
  try {
    const data = await revenueService.getRevenueSummary();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: 'Revenue Summary Error'
    });
  }
};

export const getRevenueYTD = async (
  req: Request,
  res: Response
) => {
  try {
    const data = await revenueService.getRevenueYTD();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: 'Revenue YTD Error'
    });
  }
};

export const getRevenueTrend = async (
  req: Request,
  res: Response
) => {
  try {
    const data = await revenueService.getRevenueTrend();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: 'Revenue Trend Error'
    });
  }
};

export const getRevenueByPttype = async (
  req: Request,
  res: Response
) => {
  try {
    const data = await revenueService.getRevenueByPttype();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: 'Revenue PTTYPE Error'
    });
  }
};

export const revenueByDepartment = async (
  req:any,
  res:any
) => {

  try {

    const data =
      await getRevenueByDepartment();

    res.json(data);

  } catch(error){

    console.error(error);

    res.status(500).json({
      message:'Server Error'
    });

  }

};