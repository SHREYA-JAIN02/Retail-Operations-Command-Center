export interface StoreMaster {
  storeId: string;
  storeName: string;
  region: string;
  city: string;
  storeFormat: string;
}

export interface WeeklySales {
  week: string;
  storeId: string;
  category: string;
  netSales: number;
  salesTarget: number;
  transactions: number;
  visitors: number;
  returnAmount: number;
  discountAmount: number;
  stockoutRisk: number; // 0 or 1, or number of incidents
}

export interface CombinedRecord extends StoreMaster, WeeklySales {
  id: string;
}

export interface UploadHistoryItem {
  id: string;
  fileName: string;
  fileType: 'sales' | 'stores';
  uploadedAt: string;
  rowCount: number;
}

export interface KPIStats {
  netSales: number;
  targetAchievement: number;
  atv: number; // Average Transaction Value
  conversionRate: number;
  returnRate: number;
  discountRate: number;
  stockoutRate: number;
}
