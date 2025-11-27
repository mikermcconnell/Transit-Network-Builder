import * as pdfjsLib from 'pdfjs-dist';
import { BusRoute, Trip, StopTime } from '../types';
import { normalizeTimeStr, normalizeStopName } from './scheduleHelpers';

// Configure worker - essential for React/Vite environments
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.394/build/pdf.worker.min.mjs`;

interface TextItem {
  str: string;
  x: number;
  y: number;
  height: number;
}

export const parsePdfSchedule = async (file: File): Promise<BusRoute[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const routes: BusRoute[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    
    // Convert to simplified items with coordinates
    const items: TextItem[] = textContent.items.map((item: any) => ({
      str: item.str,
      x: Math.round(item.transform[4]), // x coordinate
      y: Math.round(item.transform[5]), // y coordinate (pdf origin is bottom-left usually)
      height: item.height
    }));

    // Logic: Identify headers (stops) by looking for text near the top or structurally consistent
    // This is a simplified parser assuming a grid layout typical of transit PDFs
    // 1. Group by Y to find rows
    const rows: Record<number, TextItem[]> = {};
    items.forEach(item => {
      // Fuzzy Y grouping (within 5px)
      const yKey = Object.keys(rows).find(k => Math.abs(parseInt(k) - item.y) < 5);
      if (yKey) {
        rows[parseInt(yKey)].push(item);
      } else {
        rows[item.y] = [item];
      }
    });

    // Sort rows by Y descending (Top to Bottom)
    const sortedY = Object.keys(rows).map(Number).sort((a, b) => b - a);

    // Naive heuristic: The row with the most items is likely the header row containing stops
    // Or scan specifically for known stop names.
    // For this generic implementation, we'll try to find a row that looks like stops.
    
    let headerRowIndex = -1;
    let stopColumns: { x: number, name: string }[] = [];

    // Skip first few rows (title)
    for (let r = 0; r < Math.min(sortedY.length, 15); r++) {
      const rowItems = rows[sortedY[r]];
      // If row has > 3 items and items are strings (not numbers), might be header
      if (rowItems.length > 3 && rowItems.every(it => isNaN(parseInt(it.str)))) {
        headerRowIndex = r;
        stopColumns = rowItems
          .map(it => ({ x: it.x, name: normalizeStopName(it.str) }))
          .filter(it => it.name.length > 0)
          .sort((a, b) => a.x - b.x);
        break;
      }
    }

    if (stopColumns.length === 0) continue; // Skip page if no structure found

    const trips: Trip[] = [];
    
    // Process subsequent rows as trips
    for (let r = headerRowIndex + 1; r < sortedY.length; r++) {
      const rowItems = rows[sortedY[r]];
      
      // Heuristic: A valid trip row usually has mostly numbers (times)
      // Check if it starts with a Trip ID (often a 4 digit number in GO schedules)
      // For simplicity here, we assume if it hits > 50% of columns, it's a trip
      
      const tripStops: StopTime[] = [];
      let tripId = `Trip-${i}-${r}`; // Fallback ID

      // Try to find a trip ID in the leftmost position
      const firstItem = rowItems.reduce((min, curr) => curr.x < min.x ? curr : min, rowItems[0]);
      if (firstItem && firstItem.x < stopColumns[0].x - 20) {
        tripId = firstItem.str;
      }

      rowItems.forEach(item => {
        // Find matching column
        const col = stopColumns.find(c => Math.abs(c.x - item.x) < 20); // Tolerance 20px
        if (col) {
          const normalizedTime = normalizeTimeStr(item.str);
          if (normalizedTime !== null) {
            tripStops.push({
              stopName: col.name,
              time: item.str,
              minutesFromMidnight: normalizedTime
            });
          }
        }
      });

      if (tripStops.length > 2) {
        trips.push({
          tripId,
          stops: tripStops
        });
      }
    }

    if (trips.length > 0) {
      routes.push({
        id: `PDF-Route-${i}`,
        baseRouteId: `PDF-${i}`,
        serviceDay: 'Weekday', // Default
        trips,
        uniqueStops: Array.from(new Set(trips.flatMap(t => t.stops.map(s => s.stopName)))),
        sourceFile: file.name,
        type: 'Bus'
      });
    }
  }

  return routes;
};