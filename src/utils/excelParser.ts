import * as XLSX from 'xlsx';
import { StoreMaster, WeeklySales } from '../types';

// Normalizes column names to camelCase standard keys
function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ''); // strip spaces, underscores, punctuation
}

export function parseStoreMasterExcel(fileBuffer: ArrayBuffer): StoreMaster[] {
  const workbook = XLSX.read(fileBuffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData: any[] = XLSX.utils.sheet_to_json(worksheet);

  return rawData.map((row) => {
    const normalizedRow: Record<string, any> = {};
    Object.keys(row).forEach((k) => {
      normalizedRow[normalizeKey(k)] = row[k];
    });

    const storeId = String(normalizedRow['storeid'] || normalizedRow['store'] || normalizedRow['id'] || '').trim();
    const storeName = String(normalizedRow['storename'] || normalizedRow['name'] || normalizedRow['store'] || `Store ${storeId}`).trim();
    const region = String(normalizedRow['region'] || 'Central').trim();
    const city = String(normalizedRow['city'] || 'Unknown').trim();
    const storeFormat = String(normalizedRow['storeformat'] || normalizedRow['format'] || 'Standard').trim();

    return {
      storeId,
      storeName,
      region: region.charAt(0).toUpperCase() + region.slice(1), // Capitalize
      city,
      storeFormat,
    };
  }).filter(item => item.storeId !== '');
}

export function parseWeeklySalesExcel(fileBuffer: ArrayBuffer): WeeklySales[] {
  const workbook = XLSX.read(fileBuffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData: any[] = XLSX.utils.sheet_to_json(worksheet);

  return rawData.map((row) => {
    const normalizedRow: Record<string, any> = {};
    Object.keys(row).forEach((k) => {
      normalizedRow[normalizeKey(k)] = row[k];
    });

    const storeId = String(normalizedRow['storeid'] || normalizedRow['store'] || normalizedRow['id'] || '').trim();
    const week = String(normalizedRow['week'] || normalizedRow['weekno'] || normalizedRow['date'] || 'Week 1').trim();
    const category = String(normalizedRow['productcategory'] || normalizedRow['category'] || 'General').trim();
    
    const netSales = Number(normalizedRow['netsales'] || normalizedRow['sales'] || normalizedRow['salesamount'] || 0);
    const salesTarget = Number(normalizedRow['salestarget'] || normalizedRow['target'] || normalizedRow['targetsales'] || netSales);
    const transactions = Number(normalizedRow['transactions'] || normalizedRow['transactioncount'] || normalizedRow['salescount'] || 1);
    
    // Fallbacks if visitor metrics aren't in the uploaded sheet
    const transactionsCount = transactions > 0 ? transactions : Math.max(1, Math.round(netSales / 50));
    const visitors = Number(normalizedRow['visitors'] || normalizedRow['traffic'] || normalizedRow['trafficcount'] || (transactionsCount * 4));
    
    const returnAmount = Number(normalizedRow['returnamount'] || normalizedRow['returns'] || normalizedRow['returnvalue'] || 0);
    const discountAmount = Number(normalizedRow['discountamount'] || normalizedRow['discount'] || normalizedRow['discountvalue'] || 0);
    const stockoutRisk = Number(normalizedRow['stockoutrisk'] || normalizedRow['stockout'] || normalizedRow['stockoutunits'] || 0);

    return {
      week,
      storeId,
      category,
      netSales,
      salesTarget,
      transactions: transactionsCount,
      visitors,
      returnAmount,
      discountAmount,
      stockoutRisk: stockoutRisk > 0 ? 1 : 0,
    };
  }).filter(item => item.storeId !== '');
}
