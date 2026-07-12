import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Lazy-loaded Gemini AI client to prevent crash if key is missing on startup
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in the Secrets/Settings panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Executive Insights API using Gemini 3.5 Flash
app.post("/api/insights", async (req, res) => {
  try {
    const { 
      kpiData, 
      regionsData, 
      categoryData, 
      storePerformance, 
      stockoutData,
      filters 
    } = req.body;

    const ai = getGeminiClient();

    const systemPrompt = `You are an elite Retail Sales Analytics Consultant. 
Your objective is to turn store performance data into highly actionable executive summaries, KPIs, and visual insights.
Provide a clear, strategic, and concise business report.
Format your output in clean Markdown. Focus on driving decision-making for executive management.`;

    const userPrompt = `Generate a comprehensive business summary and insights report based on the following filtered retail analytics dataset.

Active Filters:
${JSON.stringify(filters, null, 2)}

Overall KPI Performance:
- Net Sales: $${kpiData.netSales.toLocaleString()}
- Sales Target Achievement: ${kpiData.targetAchievement.toFixed(1)}%
- Average Transaction Value (ATV): $${kpiData.atv.toFixed(2)}
- Customer Conversion Rate: ${kpiData.conversionRate.toFixed(1)}%
- Return Rate: ${kpiData.returnRate.toFixed(1)}% (Return Amount divided by Net Sales)
- Discount Rate: ${kpiData.discountRate.toFixed(1)}% (Discount Amount divided by Net Sales)
- Stockout Incidents Rate: ${kpiData.stockoutRate.toFixed(1)}%

Performance by Region:
${JSON.stringify(regionsData, null, 2)}

Product Category Performance:
${JSON.stringify(categoryData, null, 2)}

Store Leaderboard (Top & Bottom performers):
${JSON.stringify(storePerformance, null, 2)}

Stockout Risk & Inventory Incidents:
${JSON.stringify(stockoutData, null, 2)}

Please structure your response with the following sections (use clear Markdown headers, bold metrics, and bullet points):
1. 📈 Executive Performance Overview (Synthesize overall net sales, targets, return rate, and discount rate. Compare to target threshold of 100%)
2. 🗺️ Region Analysis: Best & Worst Regions (Explicitly name the best performing region and the worst performing region by sales/targets)
3. 🏪 Stores Missing Target (Identify specific stores from the leaderboard data that have target achievement under 100% and need intervention)
4. 📦 High Return Categories & Discount Assessment (Highlight which product categories suffer from the highest returns or excessive discounting, and offer strategic advice)
5. 🛡️ Stockout Risk & Action-Oriented Business Recommendations (Identify items or locations with high stockout risks, and provide 3 highly concrete, actionable recommendations for logistics, pricing, or regional reallocation to maximize overall profit and performance)

Keep the writing style elegant, punchy, and highly analytical. Do not use generic filler words.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to generate business insights. Ensure your Gemini API Key is configured in Settings." 
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
