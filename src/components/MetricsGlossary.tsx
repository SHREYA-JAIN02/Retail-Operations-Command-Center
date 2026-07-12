import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Info, HelpCircle } from 'lucide-react';

interface MetricDefinition {
  name: string;
  shortName: string;
  definition: string;
  formula: string;
  impact: string;
  colorClass: string;
}

export default function MetricsGlossary() {
  const [isOpen, setIsOpen] = useState(false);

  const definitions: MetricDefinition[] = [
    {
      name: 'Net Sales',
      shortName: 'Total Revenue',
      definition: 'The net value of sales generated across active physical stores after deducting customer product returns, refund claims, and promo discounts.',
      formula: '∑ Net Sales',
      impact: 'Acts as the primary volume indicator of overall commercial operations health.',
      colorClass: 'border-indigo-500 bg-indigo-50/50 text-indigo-950',
    },
    {
      name: 'Target Achievement',
      shortName: 'Target Ach.',
      definition: 'The performance ratio comparing actual Net Sales against the predetermined store and region sales targets set for the specific week.',
      formula: '(∑ Net Sales / ∑ Sales Target) * 100',
      impact: 'Tracks operational efficiency. Values above 100% indicate outperformance, while values under 100% flag at-risk segments.',
      colorClass: 'border-emerald-500 bg-emerald-50/50 text-emerald-950',
    },
    {
      name: 'Average Transaction Value (ATV)',
      shortName: 'Average Basket',
      definition: 'The average monetary value spent by a purchasing customer during a single transaction event (also called average basket size).',
      formula: '∑ Net Sales / ∑ Transactions',
      impact: 'Identifies upselling efficacy and ticket size density. High ATV shows successful promotional pairing and cross-selling.',
      colorClass: 'border-green-600 bg-green-50/50 text-green-950',
    },
    {
      name: 'Conversion Rate',
      shortName: 'Visitor to Buyer',
      definition: 'The proportion of physical store visitors who successfully completed a checkout transaction.',
      formula: '(∑ Transactions / ∑ Visitors) * 100',
      impact: 'Measures foot-traffic monetization and sales floor efficiency. High conversion suggests optimized staffing and merchandising.',
      colorClass: 'border-green-500 bg-green-50/50 text-green-950',
    },
    {
      name: 'Return Rate',
      shortName: 'Of Gross Sales',
      definition: 'The proportion of total retail revenue lost due to product returns, claims, and customer refunds.',
      formula: '(∑ Return Amount / ∑ Net Sales) * 100',
      impact: 'Alerts operations to quality issues, catalog mismatches, or sizing problems. High returns erode net profits.',
      colorClass: 'border-rose-500 bg-rose-50/50 text-rose-950',
    },
    {
      name: 'Discount Rate',
      shortName: 'Promo Impact',
      definition: 'The percentage of net sales represented by promotional markdowns, seasonal discount events, and coupons.',
      formula: '(∑ Discount Amount / ∑ Net Sales) * 100',
      impact: 'Monitors margin erosion from aggressive marketing. High discount rates should correlate with rapid sales volume expansion.',
      colorClass: 'border-amber-500 bg-amber-50/50 text-amber-950',
    },
    {
      name: 'Stockout Risk Rate',
      shortName: 'Incidents Rate',
      definition: 'The frequency rate of weekly category inventories falling below safety thresholds, flagging a high stockout hazard.',
      formula: '(Count of Risk Records / Total Records) * 100',
      impact: 'Identifies supply chain gaps and stock depletion. High risk rates indicate lost sales potential due to empty shelves.',
      colorClass: 'border-red-500 bg-red-50/50 text-red-950',
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden transition-all duration-300">
      <button
        id="toggle-glossary-btn"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-5 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100/80 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-4.5 h-4.5 text-indigo-600" />
          <div>
            <h3 className="text-sm font-bold text-gray-900 tracking-wide">
              Retail Metrics Glossary & Formulas
            </h3>
            <p className="text-xs text-gray-400 font-normal">
              Learn how Net Sales, ATV, Conversion, and Stockout Risk rates are formulated.
            </p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        )}
      </button>

      {isOpen && (
        <div className="p-5 border-t border-gray-100 bg-white space-y-4 animate-fade-in">
          <div className="p-3 bg-indigo-50/40 border border-indigo-100 rounded-xl flex gap-2.5 text-xs text-indigo-900">
            <Info className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              These definitions and calculations are dynamically synchronized with your active data filters. Any spreadsheet ingested through the <strong>Data Ingestion</strong> panel is automatically parsed using these standard corporate finance equations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {definitions.map((def) => (
              <div
                key={def.name}
                className={`p-4 rounded-xl border border-l-4 flex flex-col justify-between space-y-3 shadow-2xs ${def.colorClass}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs uppercase tracking-wider opacity-80">{def.name}</span>
                    <HelpCircle className="w-3.5 h-3.5 opacity-40" />
                  </div>
                  <p className="text-[11px] leading-relaxed opacity-90 mb-2">
                    {def.definition}
                  </p>
                  <p className="text-[11px] leading-relaxed italic opacity-85">
                    <strong>Business Impact:</strong> {def.impact}
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-200/50 text-[10px] font-mono flex items-center justify-between">
                  <span>Formula:</span>
                  <span className="font-bold bg-white px-2 py-0.5 rounded-md shadow-3xs border border-gray-150">
                    {def.formula}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
