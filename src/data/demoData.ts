import { StoreMaster, WeeklySales, CombinedRecord } from '../types';

export const demoStores: StoreMaster[] = [
  { storeId: 'STR001', storeName: 'Metropolis flagship', region: 'North', city: 'Chicago', storeFormat: 'Flagship' },
  { storeId: 'STR002', storeName: 'Lakeside Express', region: 'North', city: 'Chicago', storeFormat: 'Express' },
  { storeId: 'STR003', storeName: 'Pacific Hub', region: 'West', city: 'Los Angeles', storeFormat: 'Supermarket' },
  { storeId: 'STR004', storeName: 'Sunset Boutique', region: 'West', city: 'Los Angeles', storeFormat: 'Boutique' },
  { storeId: 'STR005', storeName: 'Atlantic Plaza', region: 'East', city: 'New York', storeFormat: 'Flagship' },
  { storeId: 'STR006', storeName: 'Broadway Hub', region: 'East', city: 'New York', storeFormat: 'Supermarket' },
  { storeId: 'STR007', storeName: 'Gulfcoast Center', region: 'South', city: 'Houston', storeFormat: 'Supermarket' },
  { storeId: 'STR008', storeName: 'Metro Express', region: 'South', city: 'Houston', storeFormat: 'Express' },
  { storeId: 'STR009', storeName: 'Heartland Center', region: 'Central', city: 'Denver', storeFormat: 'Supermarket' },
  { storeId: 'STR010', storeName: 'Plaza Boutique', region: 'Central', city: 'Denver', storeFormat: 'Boutique' },
];

export const demoCategories = ['Electronics', 'Apparel', 'Home & Kitchen', 'Groceries', 'Beauty'];
export const demoWeeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];

export function generateDemoSales(): WeeklySales[] {
  const sales: WeeklySales[] = [];
  
  // Seed factors for category-specific performance
  const categoryFactors: Record<string, { baseSales: number, returnRate: number, discountRate: number, stockoutRate: number }> = {
    'Electronics': { baseSales: 8000, returnRate: 0.08, discountRate: 0.04, stockoutRate: 0.15 },
    'Apparel': { baseSales: 4000, returnRate: 0.12, discountRate: 0.15, stockoutRate: 0.10 },
    'Home & Kitchen': { baseSales: 5500, returnRate: 0.05, discountRate: 0.08, stockoutRate: 0.08 },
    'Groceries': { baseSales: 9000, returnRate: 0.01, discountRate: 0.02, stockoutRate: 0.05 },
    'Beauty': { baseSales: 3000, returnRate: 0.04, discountRate: 0.10, stockoutRate: 0.12 },
  };

  // Seed factors for store-specific scaling
  const storeFactors: Record<string, number> = {
    'STR001': 1.4, // Flagship (High sales)
    'STR002': 0.6, // Express (Low sales)
    'STR003': 1.2, // Supermarket
    'STR004': 0.7, // Boutique
    'STR005': 1.5, // Flagship
    'STR006': 1.1, // Supermarket
    'STR007': 1.0, // Supermarket
    'STR008': 0.5, // Express
    'STR009': 0.9, // Supermarket
    'STR010': 0.8, // Boutique
  };

  // Seed factors for week trends (simulating a slight holiday spike in week 4 and 5)
  const weekFactors: Record<string, number> = {
    'Week 1': 0.95,
    'Week 2': 0.98,
    'Week 3': 1.00,
    'Week 4': 1.15, // Holiday boost
    'Week 5': 1.10,
    'Week 6': 0.90, // After spike drop
  };

  for (const week of demoWeeks) {
    const wf = weekFactors[week] || 1.0;
    for (const store of demoStores) {
      const sf = storeFactors[store.storeId] || 1.0;
      for (const category of demoCategories) {
        const cf = categoryFactors[category];
        
        // Add pseudo-random variations to make data organic
        const rand = 0.85 + (Math.sin(store.storeId.charCodeAt(5) + category.charCodeAt(0) + week.charCodeAt(5)) * 0.15);
        
        const netSales = Math.round(cf.baseSales * sf * wf * rand);
        const salesTarget = Math.round(cf.baseSales * sf * wf * (0.9 + (rand - 1) * 0.5)); // slightly lower/different to simulate target variance
        const transactions = Math.round(netSales / (category === 'Electronics' ? 120 : category === 'Groceries' ? 35 : 55));
        const visitors = Math.round(transactions / (0.2 + (rand * 0.05))); // 20-25% conversion
        const returnAmount = Math.round(netSales * cf.returnRate * (0.8 + rand * 0.4));
        const discountAmount = Math.round(netSales * cf.discountRate * (0.7 + rand * 0.6));
        const stockoutRisk = (rand > 1.08 && Math.random() < cf.stockoutRate) ? 1 : 0;

        sales.push({
          week,
          storeId: store.storeId,
          category,
          netSales,
          salesTarget,
          transactions,
          visitors,
          returnAmount,
          discountAmount,
          stockoutRisk,
        });
      }
    }
  }

  return sales;
}

export function getCombinedDemoRecords(): CombinedRecord[] {
  const sales = generateDemoSales();
  return sales.map((sale, index) => {
    const store = demoStores.find(s => s.storeId === sale.storeId)!;
    return {
      id: `DEMO-${index}`,
      ...store,
      ...sale,
    };
  });
}
