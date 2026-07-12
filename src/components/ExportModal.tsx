import React from 'react';
import { 
  X, 
  FileSpreadsheet, 
  FileText, 
  Image as ImageIcon, 
  Download, 
  Printer, 
  HelpCircle,
  TrendingUp,
  Award,
  BookOpen
} from 'lucide-react';
import { CombinedRecord, KPIStats } from '../types';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  filteredRecords: CombinedRecord[];
  metrics: KPIStats;
  selectedWeeks: string[];
  selectedRegions: string[];
  selectedFormats: string[];
  selectedCategories: string[];
  selectedCities: string[];
  aiSummary: string;
  regionalSalesData: Array<{ region: string; Sales: number; Target: number; Achievement: number }>;
  categoryPerformanceData: Array<{ category: string; Sales: number; Target: number; Achievement: number }>;
  topStores: any[];
  bottomStores: any[];
}

export default function ExportModal({
  isOpen,
  onClose,
  filteredRecords,
  metrics,
  selectedWeeks,
  selectedRegions,
  selectedFormats,
  selectedCategories,
  selectedCities,
  aiSummary,
  regionalSalesData,
  categoryPerformanceData,
  topStores,
  bottomStores
}: ExportModalProps) {
  if (!isOpen) return null;

  // --- CSV DATA EXPORT ---
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) return;

    const headers = [
      'Record ID', 'Store ID', 'Store Name', 'Region', 'City', 'Format', 
      'Week', 'Category', 'Net Sales ($)', 'Sales Target ($)', 'Achievement (%)', 
      'Transactions', 'Visitors', 'Conversion (%)', 'Returns ($)', 'Discounts ($)', 'Stockout Risk'
    ];
    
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
    link.setAttribute('download', `retail_sales_filtered_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- VECTOR CHART (SVG) EXPORT ---
  const handleDownloadChartSvg = (containerId: string, chartName: string) => {
    const container = document.getElementById(containerId);
    if (!container) {
      alert(`Chart container ${containerId} not found in DOM.`);
      return;
    }
    const svgElement = container.querySelector('svg');
    if (!svgElement) {
      alert('Could not find render SVG chart within container. Try viewing the charts first.');
      return;
    }

    // Clone SVG to modify safely
    const clonedSvg = svgElement.cloneNode(true) as SVGElement;
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    
    // Inject custom styling variables or styles so SVGs render with background/font colors
    const styleElement = document.createElement('style');
    styleElement.textContent = `
      svg { background-color: #ffffff; font-family: 'Inter', system-ui, sans-serif; }
      text { fill: #64748b; font-size: 11px; }
      .recharts-cartesian-grid-horizontal line, .recharts-cartesian-grid-vertical line { stroke: #f1f5f9; }
    `;
    clonedSvg.insertBefore(styleElement, clonedSvg.firstChild);

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clonedSvg);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    
    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `${chartName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_chart_${Date.now()}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  // --- HIGH FIDELITY PRINTABLE REPORT VIEW (PDF) ---
  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups to open the PDF print-ready summary report.');
      return;
    }

    // Build the lists
    const regionsListHtml = regionalSalesData.map(r => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #1e293b;">${r.region}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 500;">$${r.Sales.toLocaleString()}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">$${r.Target.toLocaleString()}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: ${r.Achievement >= 100 ? '#10b981' : '#f59e0b'};">${r.Achievement}%</td>
      </tr>
    `).join('');

    const categoriesListHtml = categoryPerformanceData.map(c => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #1e293b;">${c.category}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 500;">$${c.Sales.toLocaleString()}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">$${c.Target.toLocaleString()}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: ${c.Achievement >= 100 ? '#10b981' : '#f59e0b'};">${c.Achievement}%</td>
      </tr>
    `).join('');

    const topStoresHtml = topStores.map((s, i) => `
      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px; border-radius: 8px; margin-bottom: 8px;">
        <div style="font-weight: bold; font-size: 13px; color: #14532d;">${i+1}. ${s.storeName} (${s.storeId})</div>
        <div style="font-size: 11px; color: #15803d; margin-top: 2px;">City: ${s.city} | Region: ${s.region}</div>
        <div style="font-size: 12px; margin-top: 6px; display: flex; justify-content: space-between;">
          <span>Net Sales: <strong>$${s.sales.toLocaleString()}</strong></span>
          <span style="color: #166534; font-weight: bold;">Target Achieved: ${s.achievement.toFixed(1)}%</span>
        </div>
      </div>
    `).join('');

    const bottomStoresHtml = bottomStores.length === 0 
      ? '<p style="color: #10b981; font-style: italic; font-size: 13px;">No stores underperforming! All active stores met 100% of targets.</p>'
      : bottomStores.map((s, i) => `
        <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 12px; border-radius: 8px; margin-bottom: 8px;">
          <div style="font-weight: bold; font-size: 13px; color: #7f1d1d;">${i+1}. ${s.storeName} (${s.storeId})</div>
          <div style="font-size: 11px; color: #b91c1c; margin-top: 2px;">City: ${s.city} | Region: ${s.region}</div>
          <div style="font-size: 12px; margin-top: 6px; display: flex; justify-content: space-between;">
            <span>Net Sales: <strong>$${s.sales.toLocaleString()}</strong></span>
            <span style="color: #c2410c; font-weight: bold;">Gap: -$${Math.round(s.target - s.sales).toLocaleString()} (${s.achievement.toFixed(1)}% met)</span>
          </div>
        </div>
      `).join('');

    // Process markdown to safe HTML paragraphs (simple translator)
    const formattedAiSummary = aiSummary 
      ? aiSummary
          .replace(/### (.*)/g, '<h3 style="color:#0f172a; border-bottom:1px solid #f1f5f9; padding-bottom:6px; margin-top:20px; font-size:15px;">$1</h3>')
          .replace(/## (.*)/g, '<h2 style="color:#1e293b; margin-top:24px; font-size:18px;">$1</h2>')
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.*?)\*/g, '<em>$1</em>')
          .replace(/- (.*)/g, '<li style="margin-bottom:6px; line-height:1.6;">$1</li>')
          .split('\n\n')
          .map(p => p.startsWith('<h') || p.startsWith('<li') ? p : `<p style="line-height: 1.6; color: #334155; margin-bottom: 12px;">${p}</p>`)
          .join('')
      : '<p style="color: #64748b; font-style: italic;">No AI executive intelligence summary generated for the active filters yet. Click "Generate AI Executive Report" on the dashboard to draft a cognitive summary next time.</p>';

    // Ingested status description
    const filterInfo = `
      <strong>Weeks Selected:</strong> ${selectedWeeks.length > 0 ? selectedWeeks.join(', ') : 'All Weeks'}<br/>
      <strong>Regions Selected:</strong> ${selectedRegions.length > 0 ? selectedRegions.join(', ') : 'All Regions'}<br/>
      <strong>Formats Selected:</strong> ${selectedFormats.length > 0 ? selectedFormats.join(', ') : 'All Formats'}<br/>
      <strong>Categories Selected:</strong> ${selectedCategories.length > 0 ? selectedCategories.join(', ') : 'All Categories'}<br/>
      <strong>Cities Selected:</strong> ${selectedCities.length > 0 ? selectedCities.join(', ') : 'All Cities'}
    `;

    // Complete Report HTML Blueprint
    const reportHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Retail Performance Executive Summary Report - ${new Date().toLocaleDateString()}</title>
        <meta charset="utf-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            background-color: #ffffff;
            margin: 0;
            padding: 40px;
            font-size: 14px;
            line-height: 1.5;
          }
          .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 20px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
          }
          .header h1 {
            margin: 0;
            font-size: 26px;
            font-weight: 800;
            color: #0f172a;
            letter-spacing: -0.025em;
          }
          .header p {
            margin: 5px 0 0 0;
            color: #64748b;
            font-size: 14px;
          }
          .timestamp {
            font-family: monospace;
            color: #64748b;
            font-size: 12px;
          }
          .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-bottom: 30px;
          }
          .section-card {
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            background-color: #ffffff;
            page-break-inside: avoid;
          }
          .section-title {
            font-size: 16px;
            font-weight: 700;
            margin-top: 0;
            margin-bottom: 15px;
            color: #0f172a;
            border-left: 4px solid #5b703e;
            padding-left: 10px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .kpi-container {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 30px;
            page-break-inside: avoid;
          }
          .kpi-tile {
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 14px;
            background-color: #f8fafc;
            text-align: center;
          }
          .kpi-val {
            font-size: 22px;
            font-weight: 800;
            color: #0f172a;
            margin-top: 6px;
          }
          .kpi-lbl {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #64748b;
            letter-spacing: 0.05em;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
          }
          th {
            background-color: #f1f5f9;
            color: #475569;
            font-weight: 600;
            text-align: left;
            padding: 10px;
            border-bottom: 2px solid #cbd5e1;
          }
          .ai-report {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 24px;
            margin-bottom: 30px;
            font-size: 14px;
          }
          .print-btn-bar {
            background-color: #0f172a;
            color: white;
            padding: 12px 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-radius: 8px;
            margin-bottom: 30px;
          }
          .btn-print {
            background-color: #5b703e;
            color: white;
            border: none;
            padding: 8px 16px;
            font-weight: bold;
            border-radius: 6px;
            cursor: pointer;
            font-size: 13px;
          }
          @media print {
            .print-btn-bar {
              display: none;
            }
            body {
              padding: 0;
            }
            .ai-report {
              background-color: transparent;
              border: none;
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="print-btn-bar">
          <span>📄 <strong>Print Hub:</strong> You are viewing a high-fidelity formatted report container. Click the print button to trigger your system PDF generator.</span>
          <button class="btn-print" onclick="window.print()">Print / Save as PDF</button>
        </div>

        <div class="header">
          <div>
            <h1>RETAIL SALES INTELLIGENCE REPORT</h1>
            <p>Enterprise Operations Performance Audit Summary</p>
          </div>
          <div class="timestamp">
            Generated: ${new Date().toLocaleString()}<br/>
            Analyst: Shreya Jain
          </div>
        </div>

        <div class="section-card" style="margin-bottom: 30px;">
          <h3 class="section-title">Report Scope & Active Segment Filters</h3>
          <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px;">
            <div style="line-height: 1.6; font-size: 13px; color: #475569;">
              ${filterInfo}
            </div>
            <div style="border-left: 1px solid #e2e8f0; padding-left: 20px; font-size: 12px; color: #64748b; display: flex; flex-direction: column; justify-content: center;">
              <strong>Data Volume Analysed:</strong><br/>
              Matched Records: ${filteredRecords.length} Rows<br/>
              Active Ingested Stores: ${topStores.length + bottomStores.length} Stores Map
            </div>
          </div>
        </div>

        <h3 style="margin-top: 40px; margin-bottom: 12px; color: #0f172a; font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing:0.05em;">Key Operational Metrics & KPIs</h3>
        <div class="kpi-container">
          <div class="kpi-tile">
            <div class="kpi-lbl">Net Sales Revenue</div>
            <div class="kpi-val">$${metrics.netSales.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-lbl">Target Achievement</div>
            <div class="kpi-val" style="color: ${metrics.targetAchievement >= 100 ? '#059669' : '#d97706'};">${metrics.targetAchievement.toFixed(1)}%</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-lbl">Average Ticket (ATV)</div>
            <div class="kpi-val">$${metrics.atv.toFixed(2)}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-lbl">Conversion Rate</div>
            <div class="kpi-val">${metrics.conversionRate.toFixed(1)}%</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-lbl">Returns rate</div>
            <div class="kpi-val" style="color: ${metrics.returnRate > 6 ? '#dc2626' : '#0f172a'};">${metrics.returnRate.toFixed(1)}%</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-lbl">Discount impact</div>
            <div class="kpi-val">${metrics.discountRate.toFixed(1)}%</div>
          </div>
          <div class="kpi-tile" style="grid-column: span 2;">
            <div class="kpi-lbl">Stockout incidents rate</div>
            <div class="kpi-val" style="color: ${metrics.stockoutRate > 10 ? '#dc2626' : '#0f172a'};">${metrics.stockoutRate.toFixed(1)}%</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="section-card">
            <h3 class="section-title">Regional Performance Table</h3>
            <table>
              <thead>
                <tr>
                  <th>Region</th>
                  <th style="text-align: right;">Sales</th>
                  <th style="text-align: right;">Target</th>
                  <th style="text-align: right;">Ach. %</th>
                </tr>
              </thead>
              <tbody>
                ${regionsListHtml}
              </tbody>
            </table>
          </div>

          <div class="section-card">
            <h3 class="section-title">Category Sales Contribution</h3>
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th style="text-align: right;">Sales</th>
                  <th style="text-align: right;">Target</th>
                  <th style="text-align: right;">Ach. %</th>
                </tr>
              </thead>
              <tbody>
                ${categoriesListHtml}
              </tbody>
            </table>
          </div>
        </div>

        <div style="page-break-before: always; height: 10px;"></div>

        <div class="ai-report">
          <h3 class="section-title" style="border-left-color: #748c53;">✨ Gemini AI Strategic Executive Summary</h3>
          <div style="font-size: 13.5px; color: #1e293b;">
            ${formattedAiSummary}
          </div>
        </div>

        <div class="grid-2">
          <div class="section-card" style="border-color: #a7f3d0;">
            <h3 class="section-title" style="border-left-color: #10b981; color: #065f46;">🏪 Top Performing Locations</h3>
            ${topStoresHtml}
          </div>

          <div class="section-card" style="border-color: #fecaca;">
            <h3 class="section-title" style="border-left-color: #ef4444; color: #991b1b;">⚠️ At-Risk Locations</h3>
            ${bottomStoresHtml}
          </div>
        </div>

        <div style="text-align: center; color: #94a3b8; font-size: 11px; margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 20px;">
          Confidential - Internal Retail Operations Dashboard Report - Generated via Retail Sales Intelligence App
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(reportHtml);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" id="export-center-modal">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-gray-200 shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        
        {/* HEADER */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Download className="w-4.5 h-4.5 text-olive-400" />
              Intelligence Export & Report Hub
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Select your desired analytical export format based on your filtered active dataset.
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-6 space-y-6 overflow-y-auto">
          
          {/* OPTIONS GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* CSV OPTION */}
            <div 
              onClick={handleExportCSV}
              className="p-5 border border-gray-200 rounded-2xl hover:border-indigo-500 hover:bg-indigo-50/10 cursor-pointer transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Download Raw Data (CSV)</h4>
                  <p className="text-xs text-gray-400 leading-relaxed mt-0.5">
                    Export all parsed, filtered retail spreadsheet records in standard Excel-compatible comma-separated format.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                <Download className="w-3.5 h-3.5" />
                Export {filteredRecords.length} Records
              </div>
            </div>

            {/* PRINT / PDF OPTION */}
            <div 
              onClick={handleExportPDF}
              className="p-5 border border-gray-200 rounded-2xl hover:border-olive-500 hover:bg-olive-50/10 cursor-pointer transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-olive-50 text-olive-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Formulate PDF Executive Report</h4>
                  <p className="text-xs text-gray-400 leading-relaxed mt-0.5">
                    Generate a styled, corporate-ready operational report containing KPIs, charts, tables, leaderboards, and AI insights.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-olive-600">
                <Printer className="w-3.5 h-3.5" />
                Open Print-Ready PDF Container
              </div>
            </div>

          </div>

          {/* CHART EXPORT DRAWER */}
          <div className="border border-gray-150 rounded-2xl p-4.5 bg-slate-50/50 space-y-3">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-olive-600" />
              Download Chart Visuals (.svg Vector format)
            </h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Export high-resolution responsive vector graphic representations of Recharts modules. These can be imported cleanly into slides, PDFs, or dashboards without losing sharpness.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1.5">
              <button
                id="export-weekly-trend-svg"
                onClick={() => handleDownloadChartSvg('chart-weekly-trend', 'weekly_sales_trend')}
                className="flex items-center justify-between p-2.5 bg-white border border-gray-200 hover:border-olive-400 rounded-xl text-xs font-medium text-gray-700 transition-all cursor-pointer text-left"
              >
                <span>📈 Weekly Sales Trend</span>
                <Download className="w-3.5 h-3.5 text-gray-400" />
              </button>

              <button
                id="export-regional-sales-svg"
                onClick={() => handleDownloadChartSvg('chart-regional-sales', 'regional_sales_breakdown')}
                className="flex items-center justify-between p-2.5 bg-white border border-gray-200 hover:border-olive-400 rounded-xl text-xs font-medium text-gray-700 transition-all cursor-pointer text-left"
              >
                <span>🗺️ Regional Performance</span>
                <Download className="w-3.5 h-3.5 text-gray-400" />
              </button>

              <button
                id="export-category-perf-svg"
                onClick={() => handleDownloadChartSvg('chart-category-perf', 'category_sales_contribution')}
                className="flex items-center justify-between p-2.5 bg-white border border-gray-200 hover:border-olive-400 rounded-xl text-xs font-medium text-gray-700 transition-all cursor-pointer text-left"
              >
                <span>🛍️ Product Categories</span>
                <Download className="w-3.5 h-3.5 text-gray-400" />
              </button>

              <button
                id="export-stockout-risk-svg"
                onClick={() => handleDownloadChartSvg('chart-stockout-risk', 'stockout_incidents_rate')}
                className="flex items-center justify-between p-2.5 bg-white border border-gray-200 hover:border-olive-400 rounded-xl text-xs font-medium text-gray-700 transition-all cursor-pointer text-left"
              >
                <span>⚠️ Stockout Incident Risks</span>
                <Download className="w-3.5 h-3.5 text-gray-400" />
              </button>
            </div>
          </div>

          {/* HELP INFO */}
          <div className="text-[11px] text-gray-400 flex gap-1.5 items-start">
            <HelpCircle className="w-3.5 h-3.5 flex-shrink-0 text-olive-400 mt-0.5" />
            <p className="leading-normal">
              <strong>Tip:</strong> Generating the AI summary before printing your PDF executive report is highly recommended! The printed PDF will automatically render the Gemini text inside its layout for a complete executive intelligence brief.
            </p>
          </div>

        </div>

        {/* FOOTER */}
        <div className="bg-gray-50 border-t border-gray-100 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4.5 py-2 bg-slate-900 hover:bg-slate-850 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Close Panel
          </button>
        </div>

      </div>
    </div>
  );
}
