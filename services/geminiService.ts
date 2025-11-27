import { GoogleGenAI } from "@google/genai";
import { Connection, TransferQuality } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzeSpecificConnection = async (
  stopName: string,
  fromRoute: string,
  toRoute: string,
  connections: Connection[]
): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing. Cannot generate analysis.";

  const badConnections = connections.filter(c => c.quality === TransferQuality.BAD);
  const goodConnections = connections.filter(c => c.quality === TransferQuality.PERFECT || c.quality === TransferQuality.GOOD);
  
  const prompt = `
    Analyze this transit connection data for stop: "${stopName}".
    Transfer from Route "${fromRoute}" to Route "${toRoute}".
    
    Data Summary:
    - Total connections analyzed: ${connections.length}
    - "Bad" transfers (wait < 3m or > 25m): ${badConnections.length}
    - "Good/Perfect" transfers: ${goodConnections.length}
    - Average Wait Time: ${Math.round(connections.reduce((acc, c) => acc + c.waitTime, 0) / connections.length)} min

    Provide 3 concise bullet points on how to improve this connection. 
    Focus on shifting schedules by small amounts (e.g. "Shift Route A 5 mins later").
    Keep tone professional and technical.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error communicating with AI service.";
  }
};

export const analyzeNetwork = async (
  badCount: number,
  perfectCount: number,
  worstOffenders: { stop: string, from: string, to: string, wait: number }[]
): Promise<string> => {
    if (!process.env.API_KEY) return "API Key missing.";

    const prompt = `
      Perform a Transit Network Audit based on this matrix data:
      
      System Health:
      - Perfect/Good Transfers: ${perfectCount}
      - Broken/Bad Transfers: ${badCount}
      
      Top 3 Worst Connections (Highest Wait Times):
      ${worstOffenders.map(w => `- ${w.stop}: ${w.from} -> ${w.to} (Avg Wait: ${w.wait}m)`).join('\n')}

      Write a short executive summary (max 150 words) identifying the biggest bottleneck in the network and suggesting a strategy (e.g., "Pulse scheduling", "Offset adjustments").
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text || "No analysis.";
    } catch (error) {
        return "Error analyzing network.";
    }
}