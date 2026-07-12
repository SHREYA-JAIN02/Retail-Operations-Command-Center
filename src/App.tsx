import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  Filter, 
  RefreshCw, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Percent, 
  ShoppingBag, 
  Users, 
  AlertTriangle, 
  FileText, 
  Download, 
  Copy, 
  Check, 
  Clock, 
  Calendar, 
  ChevronRight, 
  Bookmark, 
  Award,
  ChevronDown
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Legend, 
  Line,
  ComposedChart
} from 'recharts';
import { StoreMaster, WeeklySales, CombinedRecord, UploadHistoryItem, KPIStats } from './types';
import { getCombinedDemoRecords, demoStores, generateDemoSales } from './data/demoData';
import { parseStoreMasterExcel, parseWeeklySalesExcel } from './utils/excelParser';
import MarkdownViewer from './components/MarkdownViewer';
import MetricsGlossary from './components/MetricsGlossary';
import ExportModal from './components/ExportModal';

export default function App() {
  // --- STATE DECLARATIONS ---
  const [stores, setStores] = useState<StoreMaster[]>([]);
  const [sales, setSales] = useState<WeeklySales[]>([]);
  const [uploadHistory, setUploadHistory] = useState<UploadHistoryItem[]>([]);
  const [savedSessions, setSavedSessions] = useState<{ id: string; name: string; date: string; filters: any; aiSummary: string; kpis: KPIStats }[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Filter values
  const [selectedWeeks, setSelectedWeeks] = useState<string[]>([]);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<string[]>([]);
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // UI States
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [showFilterDropdown, setShowFilterDropdown] = useState(true);
  const [uploadError, setUploadError] = useState<string>('');
  const [uploadSuccess, setUploadSuccess] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'visuals' | 'leaderboard' | 'ai'>('visuals');

  // Custom Hub Dropdowns & Export Modal States
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [showIngestionDropdown, setShowIngestionDropdown] = useState(false);
  const [showSessionsDropdown, setShowSessionsDropdown] = useState(false);

  // Multi-select search terms
  const [storeSearch, setStoreSearch] = useState('');
  const [citySearch, setCitySearch] = useState('');

  // Refs for uploads
  const storeInputRef = useRef<HTMLInputElement>(null);
  const salesInputRef = useRef<HTMLInputElement>(null);

  // --- INITIAL LOAD & LOCAL STORAGE RESTORATION ---
  useEffect(() => {
    // 1. Try to load saved store/sales data and upload logs from localStorage
    try {
      const storedStores = localStorage.getItem('retail_stores');
      const storedSales = localStorage.getItem('retail_sales');
      const storedHistory = localStorage.getItem('retail_upload_history');
      const storedSessions = localStorage.getItem('retail_saved_sessions');

      if (storedStores && storedSales) {
        setStores(JSON.parse(storedStores));
        setSales(JSON.parse(storedSales));
      } else {
        // Load default demo database on first visit so dashboard is never empty
        setStores(demoStores);
        setSales(generateDemoSales());
      }

      if (storedHistory) {
        setUploadHistory(JSON.parse(storedHistory));
      } else {
        // Mock default history for demo database
        const defaultHistory: UploadHistoryItem[] = [
          {
            id: 'demo-stores-log',
            fileName: 'store_master_demo.xlsx',
            fileType: 'stores',
            uploadedAt: new Date(Date.now() - 3600000 * 2).toLocaleString(),
            rowCount: demoStores.length,
          },
          {
            id: 'demo-sales-log',
            fileName: 'retail_weekly_sales_demo.xlsx',
            fileType: 'sales',
            uploadedAt: new Date(Date.now() - 3600000).toLocaleString(),
            rowCount: generateDemoSales().length,
          }
        ];
        setUploadHistory(defaultHistory);
        localStorage.setItem('retail_upload_history', JSON.stringify(defaultHistory));
      }

      if (storedSessions) {
        setSavedSessions(JSON.parse(storedSessions));
      }
    } catch (e) {
      console.error('Failed to load from local storage', e);
      // Fallback
      setStores(demoStores);
      setSales(generateDemoSales());
    }
  }, []);

  // Sync data to localStorage
  const saveCurrentStateToLocalStorage = (newStores: StoreMaster[], newSales: WeeklySales[]) => {
    try {
      localStorage.setItem('retail_stores', JSON.stringify(newStores));
      localStorage.setItem('retail_sales', JSON.stringify(newSales));
    } catch (e) {
      console.error('Storage limit exceeded, unable to cache datasets in localStorage.', e);
    }
  };

  // --- HANDLERS: DEMO DATA LOAD ---
  const handleLoadDemoData = () => {
    setIsLoadingDemo(true);
    setUploadError('');
    setUploadSuccess('');
    setTimeout(() => {
      setStores(demoStores);
      const demoSales = generateDemoSales();
      setSales(demoSales);
      
      const newHistoryItemStores: UploadHistoryItem = {
        id: `demo-stores-${Date.now()}`,
        fileName: 'store_master_demo.xlsx',
        fileType: 'stores',
        uploadedAt: new Date().toLocaleString(),
        rowCount: demoStores.length
      };
      
      const newHistoryItemSales: UploadHistoryItem = {
        id: `demo-sales-${Date.now()}`,
        fileName: 'retail_weekly_sales_demo.xlsx',
        fileType: 'sales',
        uploadedAt: new Date().toLocaleString(),
        rowCount: demoSales.length
      };

      const updatedHistory = [newHistoryItemStores, newHistoryItemSales, ...uploadHistory].slice(0, 20);
      setUploadHistory(updatedHistory);
      localStorage.setItem('retail_upload_history', JSON.stringify(updatedHistory));
      saveCurrentStateToLocalStorage(demoStores, demoSales);
      
      // Clear filters so they see everything
      resetFilters();
      setAiSummary('');
      setUploadSuccess('Successfully reloaded demo retail intelligence databases!');
      setIsLoadingDemo(false);
    }, 600);
  };

  // --- HANDLERS: EXCEL PARSING & INGESTION ---
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'stores' | 'sales') => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError('');
    setUploadSuccess('');

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result as ArrayBuffer;
          if (!data) throw new Error('Could not read file data.');

          if (type === 'stores') {
            const parsedStores = parseStoreMasterExcel(data);
            if (parsedStores.length === 0) {
              throw new Error('No valid store entries found. Please ensure correct headers exist (e.g. Store ID, Region, City, Store Format).');
            }
            const updatedStores = [...parsedStores]; // Overwrite or merge
            setStores(updatedStores);
            
            // Add to log
            const log: UploadHistoryItem = {
              id: `upload-${Date.now()}`,
              fileName: file.name,
              fileType: 'stores',
              uploadedAt: new Date().toLocaleString(),
              rowCount: parsedStores.length,
            };
            const updatedHistory = [log, ...uploadHistory].slice(0, 30);
            setUploadHistory(updatedHistory);
            localStorage.setItem('retail_upload_history', JSON.stringify(updatedHistory));
            
            saveCurrentStateToLocalStorage(updatedStores, sales);
            setUploadSuccess(`Store Master File Ingested: ${parsedStores.length} stores mapped successfully.`);
          } else {
            const parsedSales = parseWeeklySalesExcel(data);
            if (parsedSales.length === 0) {
              throw new Error('No valid sales rows found. Please ensure correct headers exist (e.g. Store ID, Week, Product Category, Net Sales, Sales Target, Transactions, Visitors).');
            }
            const updatedSales = [...parsedSales]; // Overwrite or merge
            setSales(updatedSales);
            
            // Add to log
            const log: UploadHistoryItem = {
              id: `upload-${Date.now()}`,
              fileName: file.name,
              fileType: 'sales',
              uploadedAt: new Date().toLocaleString(),
              rowCount: parsedSales.length,
            };
            const updatedHistory = [log, ...uploadHistory].slice(0, 30);
            setUploadHistory(updatedHistory);
            localStorage.setItem('retail_upload_history', JSON.stringify(updatedHistory));
            
            saveCurrentStateToLocalStorage(stores, updatedSales);
            setUploadSuccess(`Sales Performance File Ingested: ${parsedSales.length} records loaded successfully.`);
          }
          
          setAiSummary(''); // clear outdated AI summary
          resetFilters();
        } catch (err: any) {
          setUploadError(err.message || 'Error processing Excel file format.');
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (err: any) {
      setUploadError('Failed to read Excel file. Please use standard XLSX spreadsheet files.');
    } finally {
      // Clear input so same file can be uploaded again if modified
      event.target.value = '';
    }
  };

  // --- FILTERS PRE-COMPUTATIONS (Unique options from active dataset) ---
  const uniqueWeeks = useMemo(() => {
    return Array.from(new Set(sales.map(s => s.week))).sort((a: string, b: string) => a.localeCompare(b, undefined, { numeric: true }));
  }, [sales]);

  const uniqueRegions = useMemo(() => {
    return Array.from(new Set(stores.map(s => s.region))).sort();
  }, [stores]);

  const uniqueCities = useMemo(() => {
    return Array.from(new Set(stores.map(s => s.city))).sort();
  }, [stores]);

  const uniqueFormats = useMemo(() => {
    return Array.from(new Set(stores.map(s => s.storeFormat))).sort();
  }, [stores]);

  const uniqueStoreOptions = useMemo(() => {
    return stores.map(s => ({ id: s.storeId, name: `${s.storeName} (${s.storeId})` })).sort((a, b) => a.name.localeCompare(b.name));
  }, [stores]);

  const uniqueCategories = useMemo(() => {
    return Array.from(new Set(sales.map(s => s.category))).sort();
  }, [sales]);

  // Group stores by geographic region for grouped selectors
  const storesByRegion = useMemo(() => {
    const groups: Record<string, StoreMaster[]> = {};
    stores.forEach(s => {
      if (!groups[s.region]) {
        groups[s.region] = [];
      }
      groups[s.region].push(s);
    });
    // Sort regions alphabetically, and stores inside them
    const sortedGroups: Record<string, StoreMaster[]> = {};
    Object.keys(groups).sort().forEach(reg => {
      sortedGroups[reg] = [...groups[reg]].sort((a, b) => a.storeName.localeCompare(b.storeName));
    });
    return sortedGroups;
  }, [stores]);

  // --- FILTER TOGGLE HELPERS ---
  const toggleFilter = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    if (list.includes(val)) {
      setList(list.filter(item => item !== val));
    } else {
      setList([...list, val]);
    }
  };

  // Toggle all store IDs within a specific region
  const handleToggleAllRegionStores = (region: string, select: boolean) => {
    const regionStoreIds = (storesByRegion[region] || []).map(s => s.storeId);
    if (select) {
      setSelectedStoreIds(prev => {
        const union = new Set([...prev, ...regionStoreIds]);
        return Array.from(union);
      });
    } else {
      setSelectedStoreIds(prev => prev.filter(id => !regionStoreIds.includes(id)));
    }
  };

  const resetFilters = () => {
    setSelectedWeeks([]);
    setSelectedRegions([]);
    setSelectedCities([]);
    setSelectedFormats([]);
    setSelectedStoreIds([]);
    setSelectedCategories([]);
    setStoreSearch('');
    setCitySearch('');
  };

  // --- DYNAMIC DATA INTERSECTION & PERFORMANCE SYNCHRONIZATION ---
  const filteredRecords = useMemo(() => {
    const storeMap = new Map<string, StoreMaster>();
    stores.forEach(s => storeMap.set(s.storeId, s));

    const records: CombinedRecord[] = [];

    sales.forEach((sale, index) => {
      const store = storeMap.get(sale.storeId);
      if (!store) return; // Drop unmapped stores to prevent corrupt records

      // Apply Filter conditions
      if (selectedWeeks.length > 0 && !selectedWeeks.includes(sale.week)) return;
      if (selectedCategories.length > 0 && !selectedCategories.includes(sale.category)) return;
      if (selectedRegions.length > 0 && !selectedRegions.includes(store.region)) return;
      if (selectedCities.length > 0 && !selectedCities.includes(store.city)) return;
      if (selectedFormats.length > 0 && !selectedFormats.includes(store.storeFormat)) return;
      if (selectedStoreIds.length > 0 && !selectedStoreIds.includes(sale.storeId)) return;

      records.push({
        id: `rec-${index}`,
        ...store,
        ...sale
      });
    });

    return records;
  }, [stores, sales, selectedWeeks, selectedRegions, selectedCities, selectedFormats, selectedStoreIds, selectedCategories]);

  // --- DETAILED COMPUTATIONS (KPI & INSIGHT STATES) ---
  const metrics = useMemo<KPIStats>(() => {
    if (filteredRecords.length === 0) {
      return { netSales: 0, targetAchievement: 0, atv: 0, conversionRate: 0, returnRate: 0, discountRate: 0, stockoutRate: 0 };
    }

    let totalSales = 0;
    let totalTarget = 0;
    let totalTransactions = 0;
    let totalVisitors = 0;
    let totalReturnAmount = 0;
    let totalDiscountAmount = 0;
    let stockoutCount = 0;

    filteredRecords.forEach((r) => {
      totalSales += r.netSales;
      totalTarget += r.salesTarget;
      totalTransactions += r.transactions;
      totalVisitors += r.visitors;
      totalReturnAmount += r.returnAmount;
      totalDiscountAmount += r.discountAmount;
      if (r.stockoutRisk > 0) {
        stockoutCount++;
      }
    });

    return {
      netSales: totalSales,
      targetAchievement: totalTarget > 0 ? (totalSales / totalTarget) * 100 : 0,
      atv: totalTransactions > 0 ? totalSales / totalTransactions : 0,
      conversionRate: totalVisitors > 0 ? (totalTransactions / totalVisitors) * 100 : 0,
      returnRate: totalSales > 0 ? (totalReturnAmount / totalSales) * 100 : 0,
      discountRate: totalSales > 0 ? (totalDiscountAmount / totalSales) * 100 : 0,
      stockoutRate: (stockoutCount / filteredRecords.length) * 100,
    };
  }, [filteredRecords]);

  // --- CHART DATA GENERATION ---
  
  // 1. Weekly Sales trend
  const weeklyTrendData = useMemo(() => {
    const weekMap = new Map<string, { week: string; Sales: number; Target: number }>();
    
    // Initialize empty weeks
    uniqueWeeks.forEach(w => {
      if (selectedWeeks.length === 0 || selectedWeeks.includes(w)) {
        weekMap.set(w, { week: w, Sales: 0, Target: 0 });
      }
    });

    filteredRecords.forEach(r => {
      const data = weekMap.get(r.week);
      if (data) {
        data.Sales += r.netSales;
        data.Target += r.salesTarget;
      }
    });

    return Array.from(weekMap.values()).sort((a, b) => a.week.localeCompare(b.week, undefined, { numeric: true }));
  }, [filteredRecords, uniqueWeeks, selectedWeeks]);

  // 2. Sales by Region
  const regionalSalesData = useMemo(() => {
    const regionMap = new Map<string, { region: string; Sales: number; Target: number }>();
    
    // Initialize 5 regions
    ['North', 'South', 'East', 'West', 'Central'].forEach(reg => {
      if (selectedRegions.length === 0 || selectedRegions.includes(reg)) {
        regionMap.set(reg, { region: reg, Sales: 0, Target: 0 });
      }
    });

    filteredRecords.forEach(r => {
      const data = regionMap.get(r.region);
      if (data) {
        data.Sales += r.netSales;
        data.Target += r.salesTarget;
      } else if (selectedRegions.length === 0) {
        // dynamic regions if uploaded custom regions
        regionMap.set(r.region, { region: r.region, Sales: r.netSales, Target: r.salesTarget });
      }
    });

    return Array.from(regionMap.values())
      .filter(item => item.Sales > 0 || item.Target > 0)
      .map(item => ({
        ...item,
        Achievement: item.Target > 0 ? Math.round((item.Sales / item.Target) * 100) : 0
      }));
  }, [filteredRecords, selectedRegions]);

  // 3. Category Performance
  const categoryPerformanceData = useMemo(() => {
    const catMap = new Map<string, { category: string; Sales: number; Target: number; ReturnRate: number }>();

    filteredRecords.forEach(r => {
      if (!catMap.has(r.category)) {
        catMap.set(r.category, { category: r.category, Sales: 0, Target: 0, ReturnRate: 0 });
      }
      const data = catMap.get(r.category)!;
      data.Sales += r.netSales;
      data.Target += r.salesTarget;
    });

    return Array.from(catMap.values()).map(item => ({
      ...item,
      SalesK: Math.round(item.Sales / 1000),
      TargetK: Math.round(item.Target / 1000),
      Achievement: item.Target > 0 ? Math.round((item.Sales / item.Target) * 100) : 0
    })).sort((a, b) => b.Sales - a.Sales);
  }, [filteredRecords]);

  // 4. Stockout Risk by Store Format
  const stockoutRiskData = useMemo(() => {
    const formatMap = new Map<string, { format: string; totalRecords: number; stockoutRecords: number }>();

    filteredRecords.forEach(r => {
      if (!formatMap.has(r.storeFormat)) {
        formatMap.set(r.storeFormat, { format: r.storeFormat, totalRecords: 0, stockoutRecords: 0 });
      }
      const stats = formatMap.get(r.storeFormat)!;
      stats.totalRecords++;
      if (r.stockoutRisk > 0) {
        stats.stockoutRecords++;
      }
    });

    return Array.from(formatMap.values()).map(item => ({
      format: item.format,
      riskRate: item.totalRecords > 0 ? Math.round((item.stockoutRecords / item.totalRecords) * 100) : 0,
      incidents: item.stockoutRecords
    })).sort((a, b) => b.riskRate - a.riskRate);
  }, [filteredRecords]);

  // --- STORE LEADERBOARD CALCULATIONS (Top 5 & Bottom 5) ---
  const storePerformanceLeaderboard = useMemo(() => {
    const storeMap = new Map<string, { storeId: string; storeName: string; region: string; city: string; sales: number; target: number; returns: number; transactions: number }>();

    filteredRecords.forEach(r => {
      if (!storeMap.has(r.storeId)) {
        storeMap.set(r.storeId, {
          storeId: r.storeId,
          storeName: r.storeName,
          region: r.region,
          city: r.city,
          sales: 0,
          target: 0,
          returns: 0,
          transactions: 0
        });
      }
      const stats = storeMap.get(r.storeId)!;
      stats.sales += r.netSales;
      stats.target += r.salesTarget;
      stats.returns += r.returnAmount;
      stats.transactions += r.transactions;
    });

    const list = Array.from(storeMap.values()).map(item => {
      const achievement = item.target > 0 ? (item.sales / item.target) * 100 : 0;
      const atv = item.transactions > 0 ? item.sales / item.transactions : 0;
      const returnRate = item.sales > 0 ? (item.returns / item.sales) * 100 : 0;
      
      return {
        ...item,
        achievement,
        atv,
        returnRate
      };
    });

    return list.sort((a, b) => b.sales - a.sales);
  }, [filteredRecords]);

  const topStores = useMemo(() => {
    return [...storePerformanceLeaderboard].slice(0, 5);
  }, [storePerformanceLeaderboard]);

  const bottomStores = useMemo(() => {
    return [...storePerformanceLeaderboard]
      .filter(s => s.achievement < 100)
      .sort((a, b) => a.achievement - b.achievement)
      .slice(0, 5);
  }, [storePerformanceLeaderboard]);

  // --- EXPORT TO CSV HELPER ---
  const handleExportFilteredData = () => {
    if (filteredRecords.length === 0) return;

    // Build standard CSV
    const headers = ['Record ID', 'Store ID', 'Store Name', 'Region', 'City', 'Format', 'Week', 'Category', 'Net Sales ($)', 'Sales Target ($)', 'Achievement (%)', 'Transactions', 'Visitors', 'Conversion (%)', 'Returns ($)', 'Discounts ($)', 'Stockout Risk'];
    const rows = filteredRecords.map((r, i) => [
      `REC-${i+1}`,
      r.storeId,
      `"${r.storeName.replace(/"/g, '""')}"`,
      r.region,
      r.city,
      r.storeFormat,
      r.week,
      r.category,
      r.netSales,
      r.salesTarget,
      r.salesTarget > 0 ? Math.round((r.netSales / r.salesTarget) * 100) : 0,
      r.transactions,
      r.visitors,
      r.visitors > 0 ? Math.round((r.transactions / r.visitors) * 100) : 0,
      r.returnAmount,
      r.discountAmount,
      r.stockoutRisk > 0 ? 'YES' : 'NO'
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `retail_sales_performance_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- SAVE CURRENT REPORT SESSION (HISTORY RETENTION) ---
  const handleSaveSession = () => {
    const sessionName = prompt('Enter a name for this analysis report:', `Report for ${new Date().toLocaleDateString()}`);
    if (!sessionName) return;

    const newSession = {
      id: `session-${Date.now()}`,
      name: sessionName,
      date: new Date().toLocaleString(),
      filters: {
        weeks: [...selectedWeeks],
        regions: [...selectedRegions],
        cities: [...selectedCities],
        formats: [...selectedFormats],
        stores: [...selectedStoreIds],
        categories: [...selectedCategories]
      },
      aiSummary: aiSummary,
      kpis: { ...metrics }
    };

    const updatedSessions = [newSession, ...savedSessions];
    setSavedSessions(updatedSessions);
    localStorage.setItem('retail_saved_sessions', JSON.stringify(updatedSessions));
    setActiveSessionId(newSession.id);
    setUploadSuccess('Successfully saved the current filter.');
  };

  const handleLoadSession = (session: typeof savedSessions[0]) => {
    setSelectedWeeks(session.filters?.weeks || []);
    setSelectedRegions(session.filters?.regions || []);
    setSelectedCities(session.filters?.cities || []);
    setSelectedFormats(session.filters?.formats || []);
    setSelectedStoreIds(session.filters?.stores || []);
    setSelectedCategories(session.filters?.categories || []);
    setAiSummary(session.aiSummary || '');
    setActiveSessionId(session.id);
    setUploadSuccess(`Loaded saved analysis report: "${session.name}"`);
    setActiveTab('visuals');
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = savedSessions.filter(s => s.id !== id);
    setSavedSessions(filtered);
    localStorage.setItem('retail_saved_sessions', JSON.stringify(filtered));
    if (activeSessionId === id) setActiveSessionId(null);
  };

  // --- AI EXECUTIVE INTELLIGENCE SUMMARY (GEMINI CALL) ---
  const handleGenerateAISummary = async () => {
    setIsGeneratingAI(true);
    setAiError('');
    setActiveTab('ai');

    try {
      // Summarize data to send to Gemini (keep payload lightweight)
      const kpiData = metrics;
      
      const regionsData = regionalSalesData.map(r => ({
        region: r.region,
        sales: r.Sales,
        target: r.Target,
        achievementPercent: r.Achievement
      }));

      const categoryData = categoryPerformanceData.map(c => ({
        category: c.category,
        sales: c.Sales,
        target: c.Target,
        achievementPercent: c.Achievement
      }));

      const storePerformance = {
        topPerformers: topStores.map(t => ({
          storeName: t.storeName,
          region: t.region,
          sales: t.sales,
          achievementPercent: Math.round(t.achievement)
        })),
        missingTargetPerformers: bottomStores.map(b => ({
          storeName: b.storeName,
          region: b.region,
          sales: b.sales,
          achievementPercent: Math.round(b.achievement)
        }))
      };

      const stockoutData = stockoutRiskData.map(s => ({
        format: s.format,
        riskPercentage: s.riskRate,
        incidentsCount: s.incidents
      }));

      const response = await fetch('/api/insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          kpiData,
          regionsData,
          categoryData,
          storePerformance,
          stockoutData,
          filters: {
            weeks: selectedWeeks,
            regions: selectedRegions,
            categories: selectedCategories,
            formats: selectedFormats
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server error generating insights.');
      }

      const result = await response.json();
      setAiSummary(result.text);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Unable to connect to the Gemini intelligence server. Check that your API key is correctly entered in Settings.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(aiSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSummaryMarkdown = () => {
    if (!aiSummary) return;
    const blob = new Blob([aiSummary], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `retail_intelligence_ai_summary_${Date.now()}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- SEARCH PRE-FILTERED LISTS ---
  const filteredCityOptions = uniqueCities.filter(city => 
    city.toLowerCase().includes(citySearch.toLowerCase())
  );

  const filteredStoreOptions = uniqueStoreOptions.filter(store => 
    store.name.toLowerCase().includes(storeSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans antialiased pb-12">
      {/* --- HEADER BANNER WITH VISUAL POLISH --- */}
      <header className="bg-olive-950 text-white relative z-50 shadow-lg border-b border-olive-900">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-green-900/50 via-olive-950 to-green-950 opacity-95"></div>
        
        {/* Subtle grid pattern overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#374625_1px,transparent_1px),linear-gradient(to_bottom,#374625_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black_70%)] opacity-25"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2 text-olive-400 text-sm font-semibold tracking-wider uppercase">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Retail Analytics
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-2 font-sans">
                Retail Operations Command Center
              </h1>
              <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
                Welcome, Shreya! Let's analyze your enterprise KPI trends, slice performance effortlessly across regions and stores, and generate intelligent summaries instantly.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
              <button
                id="load-demo-btn"
                onClick={handleLoadDemoData}
                disabled={isLoadingDemo}
                className="flex items-center gap-2 bg-olive-600 hover:bg-olive-500 disabled:bg-olive-700/50 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-all shadow-md shadow-olive-900/30 active:scale-98 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingDemo ? 'animate-spin' : ''}`} />
                {isLoadingDemo ? 'Syncing Demo...' : 'Load Demo Database'}
              </button>

              {/* DATA INGESTION DROPDOWN */}
              <div className="relative">
                <button
                  id="header-ingestion-btn"
                  onClick={() => {
                    setShowIngestionDropdown(!showIngestionDropdown);
                    setShowSessionsDropdown(false);
                  }}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-all border border-slate-700 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-olive-400" />
                  Data Ingestion
                  <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${showIngestionDropdown ? 'rotate-180' : ''}`} />
                </button>
                
                {showIngestionDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowIngestionDropdown(false)}></div>
                    <div className="absolute right-0 mt-2 w-88 bg-white text-gray-800 rounded-2xl border border-gray-200 shadow-2xl p-5 z-50 space-y-4 animate-fade-in text-left">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                        <span className="font-bold text-xs uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
                          <FileSpreadsheet className="w-4 h-4 text-olive-600" />
                          Spreadsheet Ingestion
                        </span>
                        <button 
                          onClick={() => setShowIngestionDropdown(false)}
                          className="text-gray-400 hover:text-gray-600 font-bold text-base cursor-pointer"
                        >
                          &times;
                        </button>
                      </div>

                      <div className="p-3 bg-olive-50/50 border border-olive-100 rounded-xl text-[11px] text-olive-950 leading-relaxed space-y-1">
                        <strong className="text-olive-900">💡 Ingestion vs Demo Database:</strong>
                        <p>
                          Ingesting files allows you to sync your own active store maps and weekly metrics, whereas <em>Load Demo Database</em> loads our five-region high-fidelity playground data instantly!
                        </p>
                      </div>

                      {/* STORE MASTER UPLOADER */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                          1. Store Master (Store Details)
                        </label>
                        <input
                          type="file"
                          accept=".xlsx, .xls"
                          ref={storeInputRef}
                          onChange={(e) => handleFileUpload(e, 'stores')}
                          className="hidden"
                        />
                        <button
                          onClick={() => {
                            storeInputRef.current?.click();
                            setShowIngestionDropdown(false);
                          }}
                          className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-300 hover:border-olive-400 hover:bg-olive-50/20 py-2.5 px-3 rounded-xl text-xs font-semibold text-gray-600 transition-all cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-olive-500" />
                          Upload Store Master XLSX
                        </button>
                      </div>

                      {/* WEEKLY SALES UPLOADER */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                          2. Weekly Sales Performance
                        </label>
                        <input
                          type="file"
                          accept=".xlsx, .xls"
                          ref={salesInputRef}
                          onChange={(e) => handleFileUpload(e, 'sales')}
                          className="hidden"
                        />
                        <button
                          onClick={() => {
                            salesInputRef.current?.click();
                            setShowIngestionDropdown(false);
                          }}
                          className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-300 hover:border-olive-400 hover:bg-olive-50/20 py-2.5 px-3 rounded-xl text-xs font-semibold text-gray-600 transition-all cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-olive-500" />
                          Upload Weekly Sales XLSX
                        </button>
                      </div>

                      {/* INGESTED HISTORY LOG */}
                      <div className="pt-2.5 border-t border-gray-100">
                        <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Recently Ingested Files</span>
                        {uploadHistory.length === 0 ? (
                          <p className="text-[11px] text-gray-400 italic">No files loaded yet.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            {uploadHistory.map((historyItem) => (
                              <div key={historyItem.id} className="p-2 bg-gray-50 rounded-lg text-[10px] border border-gray-150 flex flex-col gap-0.5">
                                <div className="flex justify-between items-start font-medium text-gray-800">
                                  <span className="truncate max-w-[130px] font-bold" title={historyItem.fileName}>{historyItem.fileName}</span>
                                  <span className={`px-1.5 py-0.5 rounded-full text-[8px] uppercase font-bold ${historyItem.fileType === 'stores' ? 'bg-amber-100 text-amber-800' : 'bg-olive-100 text-olive-800'}`}>
                                    {historyItem.fileType === 'stores' ? 'Stores' : 'Sales'}
                                  </span>
                                </div>
                                <div className="flex justify-between text-gray-400 mt-1">
                                  <span>Rows: {historyItem.rowCount}</span>
                                  <span>{historyItem.uploadedAt}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* SAVED SESSIONS DROPDOWN */}
              <div className="relative">
                <button
                  id="header-sessions-btn"
                  onClick={() => {
                    setShowSessionsDropdown(!showSessionsDropdown);
                    setShowIngestionDropdown(false);
                  }}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-all border border-slate-700 cursor-pointer"
                >
                  <Bookmark className="w-4 h-4 text-emerald-400" />
                  Saved Sessions
                  <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${showSessionsDropdown ? 'rotate-180' : ''}`} />
                </button>
                
                {showSessionsDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowSessionsDropdown(false)}></div>
                    <div className="absolute right-0 mt-2 w-88 bg-white text-gray-800 rounded-2xl border border-gray-200 shadow-2xl p-5 z-50 space-y-4 animate-fade-in text-left">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                        <span className="font-bold text-xs uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
                          <Bookmark className="w-3.5 h-3.5 text-emerald-600" />
                          Saved Session Archives
                        </span>
                        <button 
                          onClick={() => {
                            handleSaveSession();
                            setShowSessionsDropdown(false);
                          }}
                          className="text-[10px] text-olive-600 hover:text-olive-800 font-bold cursor-pointer bg-olive-50 px-2.5 py-1 rounded-lg border border-olive-100"
                        >
                          + Save Active
                        </button>
                      </div>

                      {savedSessions.length === 0 ? (
                        <div className="text-center py-6 border border-dashed border-gray-200 rounded-xl">
                          <p className="text-xs text-gray-400 italic">No saved analysis sessions</p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {savedSessions.map((session) => (
                            <div
                              key={session.id}
                              onClick={() => {
                                handleLoadSession(session);
                                setShowSessionsDropdown(false);
                              }}
                              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between group text-xs ${
                                activeSessionId === session.id 
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950' 
                                  : 'bg-gray-50 hover:bg-gray-100 border-gray-100'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-bold truncate text-gray-800 group-hover:text-gray-950">
                                  {session.name}
                                </p>
                                <p className="text-[9px] text-gray-400 mt-0.5">
                                  {session.date}
                                </p>
                                <p className="text-[10px] font-mono text-olive-600 mt-1">
                                  Sales: ${session.kpis.netSales.toLocaleString()}
                                </p>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteSession(session.id, e);
                                }}
                                className="text-gray-400 hover:text-rose-600 p-1 rounded-md ml-1.5 text-base cursor-pointer"
                                title="Delete Session"
                              >
                                &times;
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <button
                id="export-hub-btn"
                onClick={() => setIsExportModalOpen(true)}
                disabled={filteredRecords.length === 0}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-all border border-slate-700 active:scale-98 cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-400" />
                Export Reports & Visuals
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* --- MAIN STAGE CONTAINER --- */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-8 mb-6">
        
        {/* Alerts and Feedback banners */}
        {uploadError && (
          <div id="upload-error-alert" className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start gap-3 shadow-xs animate-fade-in">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-sm text-rose-950">Ingestion Error</h4>
              <p className="text-xs mt-1 text-rose-800">{uploadError}</p>
            </div>
          </div>
        )}

        {uploadSuccess && (
          <div id="upload-success-alert" className="mb-6 p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl flex items-start gap-3 shadow-xs animate-fade-in">
            <Check className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-sm text-emerald-950">Data Updated</h4>
              <p className="text-xs mt-1 text-emerald-800">{uploadSuccess}</p>
            </div>
          </div>
        )}

        {/* --- GRID LAYOUT: CONTROLS & DASHBOARD --- */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* --- LEFT HAND: PERFORMANCE SLICERS --- */}
          <div className="lg:col-span-1 lg:sticky lg:top-6 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto lg:pr-2 lg:pb-4 space-y-6 scrollbar-thin">
            
            {/* DYNAMIC MULTI-DIMENSIONAL FILTERS */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-extrabold text-gray-900 tracking-wide uppercase flex items-center gap-2">
                  <Filter className="w-4 h-4 text-rose-500" />
                  Performance Slicers
                </h3>
                <button
                  id="reset-filters-btn"
                  onClick={resetFilters}
                  className="text-xs text-olive-600 hover:text-olive-800 hover:underline transition-colors font-bold flex items-center gap-1 cursor-pointer"
                >
                  Clear All
                </button>
              </div>

              <div className="space-y-5">
                {/* Week Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Weeks</span>
                  <div className="flex flex-wrap gap-1">
                    {uniqueWeeks.map(w => {
                      const isActive = selectedWeeks.includes(w);
                      return (
                        <button
                          key={w}
                          onClick={() => toggleFilter(selectedWeeks, setSelectedWeeks, w)}
                          className={`px-2 py-1 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                            isActive 
                              ? 'bg-rose-500 text-white border-rose-500 font-bold shadow-xs' 
                              : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-100'
                          }`}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Region Selector with Select / Deselect All */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Geographic Regions</span>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setSelectedRegions(uniqueRegions)}
                        className="text-[10px] text-olive-600 hover:text-olive-800 font-bold cursor-pointer hover:underline"
                      >
                        All
                      </button>
                      <span className="text-[10px] text-gray-300">|</span>
                      <button 
                        onClick={() => setSelectedRegions([])}
                        className="text-[10px] text-gray-400 hover:text-gray-600 font-bold cursor-pointer hover:underline"
                      >
                        None
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {uniqueRegions.map(reg => {
                      const isActive = selectedRegions.includes(reg);
                      return (
                        <button
                          key={reg}
                          onClick={() => toggleFilter(selectedRegions, setSelectedRegions, reg)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                            isActive 
                              ? 'bg-olive-600 text-white border-olive-600 font-bold shadow-xs' 
                              : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-100'
                          }`}
                        >
                          {reg}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Store Format Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Store Format</span>
                  <div className="flex flex-wrap gap-1">
                    {uniqueFormats.map(fmt => {
                      const isActive = selectedFormats.includes(fmt);
                      return (
                        <button
                          key={fmt}
                          onClick={() => toggleFilter(selectedFormats, setSelectedFormats, fmt)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                            isActive 
                              ? 'bg-amber-600 text-white border-amber-600 font-bold shadow-xs' 
                              : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-100'
                          }`}
                        >
                          {fmt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Product Category Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Product Categories</span>
                  <div className="flex flex-wrap gap-1">
                    {uniqueCategories.map(cat => {
                      const isActive = selectedCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          onClick={() => toggleFilter(selectedCategories, setSelectedCategories, cat)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                            isActive 
                              ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs' 
                              : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-100'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* City Selector with Select / Deselect All & Search */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Cities</span>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setSelectedCities(uniqueCities)}
                        className="text-[10px] text-olive-600 hover:text-olive-800 font-bold cursor-pointer hover:underline"
                      >
                        All
                      </button>
                      <span className="text-[10px] text-gray-300">|</span>
                      <button 
                        onClick={() => setSelectedCities([])}
                        className="text-[10px] text-gray-400 hover:text-gray-600 font-bold cursor-pointer hover:underline"
                      >
                        None
                      </button>
                    </div>
                  </div>
                  {uniqueCities.length > 4 && (
                    <input
                      type="text"
                      placeholder="Search cities..."
                      value={citySearch}
                      onChange={(e) => setCitySearch(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-hidden focus:border-olive-400 focus:bg-white"
                    />
                  )}
                  <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                    {filteredCityOptions.map(city => {
                      const isActive = selectedCities.includes(city);
                      return (
                        <label key={city} className="flex items-center gap-2 text-xs text-gray-600 hover:text-gray-900 cursor-pointer py-0.5">
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={() => toggleFilter(selectedCities, setSelectedCities, city)}
                            className="rounded-sm border-gray-300 text-olive-600 focus:ring-olive-500 cursor-pointer"
                          />
                          <span className={isActive ? 'font-bold text-gray-900' : ''}>{city}</span>
                        </label>
                      );
                    })}
                    {filteredCityOptions.length === 0 && (
                      <span className="text-[11px] text-gray-400 italic">No cities matching search</span>
                    )}
                  </div>
                </div>

                {/* Specific Store Filter Grouped by Location (Region) with bulk select per group */}
                <div className="space-y-2 border-t border-gray-100 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Stores Map (Grouped)</span>
                    <button 
                      onClick={() => setSelectedStoreIds([])}
                      className="text-[10px] text-gray-400 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Deselect All
                    </button>
                  </div>

                  {stores.length > 4 && (
                    <input
                      type="text"
                      placeholder="Search store name or ID..."
                      value={storeSearch}
                      onChange={(e) => setStoreSearch(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-hidden focus:border-olive-400 focus:bg-white mb-2"
                    />
                  )}

                  <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
                    {Object.keys(storesByRegion).map(region => {
                      const regionStores = storesByRegion[region];
                      const matchedStores = regionStores.filter(store => 
                        store.storeName.toLowerCase().includes(storeSearch.toLowerCase()) || 
                        store.storeId.toLowerCase().includes(storeSearch.toLowerCase())
                      );

                      if (matchedStores.length === 0) return null;

                      // Check how many of these region's stores are selected
                      const regionStoreIds = regionStores.map(s => s.storeId);
                      const selectedCount = regionStoreIds.filter(id => selectedStoreIds.includes(id)).length;
                      const allSelected = selectedCount === regionStores.length;

                      return (
                        <div key={region} className="space-y-1 bg-slate-50/50 p-2 rounded-xl border border-gray-100">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-1 mb-1">
                            <span className="text-[10px] font-extrabold text-olive-950 uppercase tracking-wider">{region} Region</span>
                            <div className="flex gap-2 text-[9px]">
                              <button 
                                onClick={() => handleToggleAllRegionStores(region, true)}
                                className="text-olive-600 hover:text-olive-800 font-bold hover:underline cursor-pointer"
                              >
                                All ({matchedStores.length})
                              </button>
                              <span className="text-gray-300">|</span>
                              <button 
                                onClick={() => handleToggleAllRegionStores(region, false)}
                                className="text-gray-400 hover:text-rose-600 font-bold hover:underline cursor-pointer"
                              >
                                None
                              </button>
                            </div>
                          </div>
                          
                          <div className="space-y-1">
                            {matchedStores.map(store => {
                              const isActive = selectedStoreIds.includes(store.storeId);
                              return (
                                <label key={store.storeId} className="flex items-center gap-2 text-xs text-gray-600 hover:text-gray-900 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    checked={isActive}
                                    onChange={() => toggleFilter(selectedStoreIds, setSelectedStoreIds, store.storeId)}
                                    className="rounded-sm border-gray-300 text-olive-600 focus:ring-olive-500 cursor-pointer"
                                  />
                                  <span className={`truncate text-[11px] ${isActive ? 'font-bold text-gray-900' : ''}`} title={`${store.storeName} (${store.storeId})`}>
                                    {store.storeName}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    {Object.keys(storesByRegion).length === 0 && (
                      <span className="text-[11px] text-gray-400 italic">No stores ingested. Click Ingestion or Load Demo.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* --- RIGHT HAND: DASHBOARD & KPI TILES --- */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* --- KPI SUMMARY METRIC CARDS --- */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              
              {/* NET SALES */}
              <div id="kpi-net-sales" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Net Sales</span>
                  <DollarSign className="w-4 h-4 text-olive-500" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900 tracking-tight">
                    ${metrics.netSales.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate">
                    Total Revenue
                  </p>
                </div>
              </div>

              {/* TARGET ACHIEVEMENT */}
              <div id="kpi-target-achievement" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Target Ach.</span>
                  <TrendingUp className={`w-4 h-4 ${metrics.targetAchievement >= 100 ? 'text-emerald-500' : 'text-amber-500'}`} />
                </div>
                <div>
                  <h4 className={`text-lg font-bold tracking-tight ${metrics.targetAchievement >= 100 ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {metrics.targetAchievement.toFixed(1)}%
                  </h4>
                  <div className="w-full bg-gray-100 rounded-full h-1 mt-1.5">
                    <div 
                      className={`h-1 rounded-full ${metrics.targetAchievement >= 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min(100, metrics.targetAchievement)}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* AVERAGE TRANSACTION VALUE */}
              <div id="kpi-atv" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">ATV</span>
                  <ShoppingBag className="w-4 h-4 text-emerald-500" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900 tracking-tight">
                    ${metrics.atv.toFixed(2)}
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate">
                    Average Basket
                  </p>
                </div>
              </div>

              {/* CONVERSION RATE */}
              <div id="kpi-conversion-rate" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Conversion</span>
                  <Users className="w-4 h-4 text-green-500" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900 tracking-tight">
                    {metrics.conversionRate.toFixed(1)}%
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate">
                    Visitor to Buyer
                  </p>
                </div>
              </div>

              {/* RETURN RATE */}
              <div id="kpi-return-rate" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Return Rate</span>
                  <TrendingDown className={`w-4 h-4 ${metrics.returnRate > 6 ? 'text-rose-500' : 'text-gray-400'}`} />
                </div>
                <div>
                  <h4 className={`text-lg font-bold tracking-tight ${metrics.returnRate > 6 ? 'text-rose-600' : 'text-gray-900'}`}>
                    {metrics.returnRate.toFixed(1)}%
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate">
                    Of Gross Sales
                  </p>
                </div>
              </div>

              {/* DISCOUNT RATE */}
              <div id="kpi-discount-rate" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Discount Rate</span>
                  <Percent className="w-4 h-4 text-amber-500" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900 tracking-tight">
                    {metrics.discountRate.toFixed(1)}%
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate">
                    Promo Impact
                  </p>
                </div>
              </div>

              {/* STOCKOUT INCIDENTS INDICATOR */}
              <div id="kpi-stockout-rate" className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Stockout Risk</span>
                  <AlertTriangle className={`w-4 h-4 ${metrics.stockoutRate > 10 ? 'text-rose-500 animate-pulse' : 'text-gray-400'}`} />
                </div>
                <div>
                  <h4 className={`text-lg font-bold tracking-tight ${metrics.stockoutRate > 10 ? 'text-rose-600' : 'text-gray-900'}`}>
                    {metrics.stockoutRate.toFixed(1)}%
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate">
                    Incidents Rate
                  </p>
                </div>
              </div>
            </div>

            {/* Metrics Glossary Definitions Panel */}
            <MetricsGlossary />

            {/* --- CORE INTERACTIVE INTERFACE TABS --- */}
            <div className="flex border-b border-gray-200 bg-white px-5 pt-3 rounded-2xl shadow-xs">
              <button
                id="tab-btn-visuals"
                onClick={() => setActiveTab('visuals')}
                className={`pb-3 text-sm font-semibold tracking-wide border-b-2 transition-all px-4 ${
                  activeTab === 'visuals' 
                    ? 'border-olive-600 text-olive-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                }`}
              >
                📊 KPIs & Visual Insights
              </button>
              
              <button
                id="tab-btn-leaderboard"
                onClick={() => setActiveTab('leaderboard')}
                className={`pb-3 text-sm font-semibold tracking-wide border-b-2 transition-all px-4 ${
                  activeTab === 'leaderboard' 
                    ? 'border-olive-600 text-olive-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                }`}
              >
                🏪 Leaderboards & Records
              </button>
              
              <button
                id="tab-btn-ai"
                onClick={() => setActiveTab('ai')}
                className={`pb-3 text-sm font-semibold tracking-wide border-b-2 transition-all px-4 flex items-center gap-1.5 relative ${
                  activeTab === 'ai' 
                    ? 'border-olive-600 text-olive-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                }`}
              >
                ✨ AI Executive Summary
                <span className="flex h-1.5 h-1.5 w-1.5 rounded-full bg-rose-500 absolute top-2 right-1 animate-pulse"></span>
              </button>
            </div>

            {/* --- FILTER EMPTY STATE GUARANTEES --- */}
            {filteredRecords.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-xs">
                <Filter className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-base font-bold text-gray-900 mb-1">No Data Matches Filter Combination</h3>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  Adjust your active geographic regions, formats, product categories, or weeks slicers to inspect matched store metrics.
                </p>
                <button
                  onClick={resetFilters}
                  className="mt-4 bg-olive-50 hover:bg-olive-100 text-olive-700 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Reset Active Filters
                </button>
              </div>
            ) : (
              <>
                {/* --- TAB 1 CONTENT: KEY VISUAL INSIGHTS & CHARTS --- */}
                {activeTab === 'visuals' && (
                  <div className="space-y-6">
                    
                    {/* CHARTS ROW 1: WEEKLY TRENDS & REGIONAL COMPARISON */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      
                      {/* Weekly sales vs target */}
                      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-bold text-gray-900 text-sm">Weekly Sales Performance Trend</h3>
                            <p className="text-[11px] text-gray-400">Net Sales compared to Weekly targets</p>
                          </div>
                          <span className="px-2 py-0.5 text-[9px] font-bold text-olive-700 bg-olive-50 border border-olive-100 rounded-full font-mono">
                            Recharts Area
                          </span>
                        </div>
                        <div className="h-64" id="chart-weekly-trend">
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={weeklyTrendData}>
                              <defs>
                                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#748c53" stopOpacity={0.2}/>
                                  <stop offset="95%" stopColor="#748c53" stopOpacity={0.01}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="week" stroke="#94a3b8" fontSize={11} tickLine={false} />
                              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v.toLocaleString()}`} />
                              <ChartTooltip formatter={(value: any) => [`$${value.toLocaleString()}`]} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Area type="monotone" name="Net Sales" dataKey="Sales" stroke="#748c53" strokeWidth={2.5} fillOpacity={1} fill="url(#salesGrad)" />
                              <Line type="monotone" name="Target Sales" dataKey="Target" stroke="#f43f5e" strokeWidth={1.5} strokeDasharray="5 5" activeDot={false} dot={false} />
                            </ComposedChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Regional Performance */}
                      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-bold text-gray-900 text-sm">Sales vs Targets by Geographical Region</h3>
                            <p className="text-[11px] text-gray-400">Total region breakdown comparison</p>
                          </div>
                          <span className="px-2 py-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full font-mono">
                            Five Regions
                          </span>
                        </div>
                        <div className="h-64" id="chart-regional-sales">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={regionalSalesData} layout="vertical" margin={{ left: 10 }}>
                              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                              <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `$${v.toLocaleString()}`} />
                              <YAxis type="category" dataKey="region" stroke="#94a3b8" fontSize={11} tickLine={false} />
                              <ChartTooltip formatter={(value: any) => [`$${value.toLocaleString()}`]} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar name="Net Sales" dataKey="Sales" fill="#5b703e" radius={[0, 4, 4, 0]} barSize={12} />
                              <Bar name="Target Sales" dataKey="Target" fill="#e2e8f0" radius={[0, 4, 4, 0]} barSize={12} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* CHARTS ROW 2: CATEGORY PERFORMANCE & STOCKOUT RISK */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      
                      {/* Product Category performance */}
                      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-bold text-gray-900 text-sm">Product Category Analysis ($K)</h3>
                            <p className="text-[11px] text-gray-400">Sales vs Target contribution by product category</p>
                          </div>
                          <span className="px-2 py-0.5 text-[9px] font-bold text-purple-700 bg-purple-50 border border-purple-100 rounded-full font-mono">
                            Category Bar
                          </span>
                        </div>
                        <div className="h-64" id="chart-category-perf">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={categoryPerformanceData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} tickLine={false} />
                              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}K`} />
                              <ChartTooltip formatter={(value: any) => [`$${(value * 1000).toLocaleString()}`]} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar name="Net Sales" dataKey="SalesK" fill="#4f9657" radius={[4, 4, 0, 0]} barSize={15} />
                              <Bar name="Target Sales" dataKey="TargetK" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={15} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Stockout Risk distribution by Format */}
                      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-bold text-gray-900 text-sm">Stockout Risk Rate by Store Format (%)</h3>
                            <p className="text-[11px] text-gray-400">Inventory incident rate across retail profiles</p>
                          </div>
                          <span className="px-2 py-0.5 text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-100 rounded-full font-mono">
                            Safety Stocks
                          </span>
                        </div>
                        <div className="h-64" id="chart-stockout-risk">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stockoutRiskData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                              <XAxis dataKey="format" stroke="#94a3b8" fontSize={11} tickLine={false} />
                              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} label={{ value: 'Risk Occurrence (%)', angle: -90, position: 'insideLeft', style: { fontSize: 10, fill: '#64748b' } }} />
                              <ChartTooltip formatter={(value: any) => [`${value}%`]} />
                              <Bar name="Risk Rate" dataKey="riskRate" fill="#f43f5e" radius={[4, 4, 0, 0]} barSize={25} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* DETERMINISTIC CORE BUSINESS SUMMARY CARD (RULE BASED) */}
                    <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
                      <div className="flex items-center gap-2 mb-4">
                        <Award className="w-5 h-5 text-olive-400" />
                        <h3 className="font-bold text-base">Key Operational Indicators (Rule-Based Diagnostics)</h3>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                        
                        <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/40">
                          <h4 className="font-semibold text-slate-400 mb-2 uppercase tracking-wider text-[11px]">Geographic Leaders</h4>
                          {regionalSalesData.length > 0 ? (
                            <div className="space-y-2">
                              {(() => {
                                const sorted = [...regionalSalesData].sort((a, b) => b.Sales - a.Sales);
                                const best = sorted[0];
                                const worst = sorted[sorted.length - 1];
                                return (
                                  <>
                                    <p className="flex items-center justify-between">
                                      <span className="text-emerald-400 font-medium">🏆 Top Regional Sales:</span>
                                      <span className="font-bold">{best?.region} (${best?.Sales.toLocaleString(undefined, { maximumFractionDigits: 0 })})</span>
                                    </p>
                                    <p className="flex items-center justify-between">
                                      <span className="text-amber-400 font-medium">⚠️ Lowest Regional Sales:</span>
                                      <span className="font-bold">{worst?.region} (${worst?.Sales.toLocaleString(undefined, { maximumFractionDigits: 0 })})</span>
                                    </p>
                                  </>
                                );
                              })()}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 italic">No region metrics available</p>
                          )}
                        </div>

                        <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/40">
                          <h4 className="font-semibold text-slate-400 mb-2 uppercase tracking-wider text-[11px]">Stores Needing Attention</h4>
                          {bottomStores.length > 0 ? (
                            <div className="space-y-1.5">
                              {bottomStores.slice(0, 3).map(s => (
                                <p key={s.storeId} className="flex justify-between text-xs">
                                  <span className="text-rose-400 truncate max-w-[120px]" title={s.storeName}>{s.storeName}</span>
                                  <span className="font-mono">{s.achievement.toFixed(1)}% achieved</span>
                                </p>
                              ))}
                              {bottomStores.length > 3 && (
                                <p className="text-[10px] text-slate-500 italic text-right">+ {bottomStores.length - 3} other store(s)</p>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                              🎉 Excellent! All active stores met 100% of target!
                            </p>
                          )}
                        </div>

                        <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/40">
                          <h4 className="font-semibold text-slate-400 mb-2 uppercase tracking-wider text-[11px]">Return Rate Diagnostic</h4>
                          {categoryPerformanceData.length > 0 ? (
                            <div className="space-y-2">
                              {(() => {
                                // Find categories by looking at filtered records
                                const returnsByCat: Record<string, { returns: number; sales: number }> = {};
                                filteredRecords.forEach(r => {
                                  if (!returnsByCat[r.category]) returnsByCat[r.category] = { returns: 0, sales: 0 };
                                  returnsByCat[r.category].returns += r.returnAmount;
                                  returnsByCat[r.category].sales += r.netSales;
                                });
                                const catList = Object.keys(returnsByCat).map(k => ({
                                  category: k,
                                  rate: returnsByCat[k].sales > 0 ? (returnsByCat[k].returns / returnsByCat[k].sales) * 100 : 0,
                                  cost: returnsByCat[k].returns
                                })).sort((a, b) => b.rate - a.rate);
                                
                                const highCat = catList[0];
                                return (
                                  <>
                                    <p className="text-xs">
                                      Highest returns in <strong className="text-rose-400 font-semibold">{highCat?.category}</strong> with a <strong className="text-rose-400 font-semibold">{highCat?.rate.toFixed(1)}%</strong> return rate.
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                      Estimated total return refunds cost: <span className="font-semibold text-white">${catList.reduce((acc, c) => acc + c.cost, 0).toLocaleString()}</span>
                                    </p>
                                  </>
                                );
                              })()}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 italic">No categories available</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-800 flex justify-between items-center">
                        <span className="text-xs text-slate-400 leading-relaxed max-w-lg">
                          Need a more sophisticated strategic summary? Query our Gemini AI engine to draft a full executive report from the active datasets.
                        </span>
                        <button
                          onClick={handleGenerateAISummary}
                          className="bg-olive-600 hover:bg-olive-500 text-white font-medium text-xs px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-98 flex items-center gap-1.5 cursor-pointer"
                        >
                          ✨ Generate AI Executive Report
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- TAB 2 CONTENT: FULL LEADERBOARDS & INTERACTIVE METRIC SHEETS --- */}
                {activeTab === 'leaderboard' && (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-6">
                    
                    {/* TOP vs BOTTOM STORES HERO GRID */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Top Performers */}
                      <div className="bg-emerald-50/40 rounded-xl p-4.5 border border-emerald-100">
                        <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2 mb-3.5">
                          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white text-xs font-bold">↑</span>
                          Top 5 Performing Stores (By Net Sales)
                        </h3>
                        <div className="space-y-2.5">
                          {topStores.map((store, i) => (
                            <div key={store.storeId} className="flex justify-between items-center bg-white p-3 rounded-lg border border-emerald-100/50 shadow-2xs">
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-gray-800 truncate">
                                  {i + 1}. {store.storeName}
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  {store.city} &bull; {store.region} Region
                                </p>
                              </div>
                              <div className="text-right ml-4">
                                <p className="text-xs font-bold text-gray-900">${store.sales.toLocaleString()}</p>
                                <p className="text-[10px] font-semibold text-emerald-600 font-mono">
                                  {store.achievement.toFixed(1)}% target
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Missing Target Performers */}
                      <div className="bg-rose-50/40 rounded-xl p-4.5 border border-rose-100">
                        <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2 mb-3.5">
                          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-rose-500 text-white text-xs font-bold">↓</span>
                          At-Risk Stores Missing Targets (Achievement &lt; 100%)
                        </h3>
                        {bottomStores.length === 0 ? (
                          <div className="text-center py-12 bg-white rounded-lg border border-rose-100/30">
                            <p className="text-xs text-emerald-600 font-semibold">🎉 Outstanding! All stores reached 100% of target values!</p>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {bottomStores.map((store, i) => (
                              <div key={store.storeId} className="flex justify-between items-center bg-white p-3 rounded-lg border border-rose-100/50 shadow-2xs">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-gray-800 truncate">
                                    {i + 1}. {store.storeName}
                                  </p>
                                  <p className="text-[10px] text-gray-400">
                                    {store.city} &bull; {store.region} Region
                                  </p>
                                </div>
                                <div className="text-right ml-4">
                                  <p className="text-xs font-bold text-rose-600">
                                    -${(store.target - store.sales).toLocaleString(undefined, { maximumFractionDigits: 0 })} gap
                                  </p>
                                  <p className="text-[10px] font-semibold text-rose-500 font-mono">
                                    {store.achievement.toFixed(1)}% target
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* FULL DETAILED RETAIL INTERFACE METRIC SHEET */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm">Full Segment Performance Records</h3>
                          <p className="text-[11px] text-gray-400">Showing active combined records matching filters ({filteredRecords.length} entries)</p>
                        </div>
                        <button
                          onClick={handleExportFilteredData}
                          className="text-xs font-semibold text-olive-600 hover:text-olive-800 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> Download Data (CSV)
                        </button>
                      </div>
                      
                      <div className="overflow-x-auto border border-gray-100 rounded-xl">
                        <table className="min-w-full divide-y divide-gray-100 text-left text-xs">
                          <thead className="bg-gray-50 text-gray-500 font-semibold">
                            <tr>
                              <th className="p-3">Store Name</th>
                              <th className="p-3">Region</th>
                              <th className="p-3">Format</th>
                              <th className="p-3">Week</th>
                              <th className="p-3">Category</th>
                              <th className="p-3 text-right">Net Sales</th>
                              <th className="p-3 text-right">Target Ach.</th>
                              <th className="p-3 text-right">Returns</th>
                              <th className="p-3 text-center">Stockout</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 text-gray-700">
                            {filteredRecords.slice(0, 50).map((record, index) => {
                              const achievement = record.salesTarget > 0 ? (record.netSales / record.salesTarget) * 100 : 100;
                              return (
                                <tr key={record.id} className="hover:bg-gray-50/50">
                                  <td className="p-3 font-semibold text-gray-900 truncate max-w-[130px]">{record.storeName}</td>
                                  <td className="p-3">{record.region}</td>
                                  <td className="p-3">{record.storeFormat}</td>
                                  <td className="p-3 font-mono">{record.week}</td>
                                  <td className="p-3">{record.category}</td>
                                  <td className="p-3 text-right font-semibold">${record.netSales.toLocaleString()}</td>
                                  <td className="p-3 text-right font-semibold">
                                    <span className={achievement >= 100 ? 'text-emerald-600' : 'text-amber-600'}>
                                      {achievement.toFixed(0)}%
                                    </span>
                                  </td>
                                  <td className="p-3 text-right text-rose-500 font-mono">${record.returnAmount.toLocaleString()}</td>
                                  <td className="p-3 text-center">
                                    {record.stockoutRisk > 0 ? (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-100 text-rose-800 uppercase tracking-wide">
                                        RISK
                                      </span>
                                    ) : (
                                      <span className="text-gray-300">&bull;</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredRecords.length > 50 && (
                              <tr>
                                <td colSpan={9} className="p-3 text-center text-gray-400 italic bg-gray-50/30">
                                  Truncating list. Displaying first 50 rows of {filteredRecords.length} matching rows. Download CSV to analyze complete database.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- TAB 3 CONTENT: GEMINI COGNITIVE EXECUTIVE INTELLIGENCE SUMMARY --- */}
                {activeTab === 'ai' && (
                  <div className="space-y-6">
                    
                    {/* TRIGGER GENERATE PANEL */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                      <div className="space-y-1 text-center md:text-left">
                        <h2 className="text-base font-extrabold text-gray-950 flex items-center justify-center md:justify-start gap-2">
                          <span className="text-olive-600 animate-pulse">✨</span>
                          Cognitive Business Performance Report
                        </h2>
                        <p className="text-xs text-gray-500 leading-relaxed max-w-xl">
                          Let the Gemini 3.5 Flash intelligence model formulate a highly structured, strategic executive summary, regional performance analyses, and logistics reallocations based on your current filtered datasets.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <button
                          id="generate-ai-btn"
                          onClick={handleGenerateAISummary}
                          disabled={isGeneratingAI}
                          className="bg-olive-600 hover:bg-olive-500 disabled:bg-olive-500/50 text-white font-semibold text-sm px-5 py-3 rounded-xl transition-all shadow-md shadow-olive-900/10 active:scale-98 flex items-center gap-2 cursor-pointer"
                        >
                          <RefreshCw className={`w-4 h-4 ${isGeneratingAI ? 'animate-spin' : ''}`} />
                          {isGeneratingAI ? 'Formulating Report...' : 'Re-Draft AI Summary'}
                        </button>
                      </div>
                    </div>

                    {/* INTERACTIVE REPORT WRAPPER */}
                    {isGeneratingAI ? (
                      <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center shadow-xs flex flex-col items-center justify-center space-y-4 animate-pulse">
                        <div className="flex space-x-1.5 mb-2">
                          <div className="w-2.5 h-2.5 bg-olive-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                          <div className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                        <h4 className="font-bold text-sm text-gray-900">Consulting Executive Intelligence Model...</h4>
                        <div className="space-y-1">
                          <p className="text-xs text-olive-600 font-mono animate-pulse">Synthesizing regional datasets & calculating return rate variances...</p>
                          <p className="text-[10px] text-gray-400">Generating action-oriented logistical recommendations</p>
                        </div>
                      </div>
                    ) : aiError ? (
                      <div className="bg-rose-50 border border-rose-200 p-6 rounded-2xl text-center space-y-3">
                        <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
                        <h4 className="font-bold text-rose-950 text-sm">Failed to Formulate AI Report</h4>
                        <p className="text-xs text-rose-800 max-w-md mx-auto leading-relaxed">{aiError}</p>
                        <button
                          onClick={handleGenerateAISummary}
                          className="bg-rose-100 hover:bg-rose-200 text-rose-950 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                        >
                          Retry Connection
                        </button>
                      </div>
                    ) : aiSummary ? (
                      <div className="space-y-4 animate-fade-in">
                        
                        {/* Report Options Bar */}
                        <div className="flex justify-end gap-2.5">
                          <button
                            id="copy-report-btn"
                            onClick={handleCopySummary}
                            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            {copied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Copied Report!
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-gray-500" />
                                Copy Report
                              </>
                            )}
                          </button>
                          
                          <button
                            id="download-report-btn"
                            onClick={handleDownloadSummaryMarkdown}
                            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-olive-500" />
                            Download Markdown
                          </button>
                        </div>

                        {/* RENDERED MARKDOWN INSIGHTS */}
                        <MarkdownViewer content={aiSummary} />
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-xs">
                        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-sm font-bold text-gray-900 mb-1">AI Analytical Report Ready</h3>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed mb-4">
                          Generate a comprehensive executive audit complete with regional performance diagnostics and custom logistical optimizations.
                        </p>
                        <button
                          id="trigger-ai-init-btn"
                          onClick={handleGenerateAISummary}
                          className="bg-olive-600 hover:bg-olive-500 text-white font-semibold text-xs px-5 py-3 rounded-xl transition-all shadow-md cursor-pointer"
                        >
                          ✨ Generate Executive Intelligence Summary
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Analytical Export and PDF Printer Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        filteredRecords={filteredRecords}
        metrics={metrics}
        selectedWeeks={selectedWeeks}
        selectedRegions={selectedRegions}
        selectedFormats={selectedFormats}
        selectedCategories={selectedCategories}
        selectedCities={selectedCities}
        aiSummary={aiSummary}
        regionalSalesData={regionalSalesData}
        categoryPerformanceData={categoryPerformanceData}
        topStores={topStores}
        bottomStores={bottomStores}
      />
    </div>
  );
}
