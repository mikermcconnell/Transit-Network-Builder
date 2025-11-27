import * as XLSX from 'xlsx';
import { BusRoute, Trip, StopTime, MatrixData, StopTransferMetric, TransferQuality, TimeRange, Connection } from '../types';

// --- Text Normalization ---

const toTitleCase = (str: string) => {
  return str.replace(
    /\w\S*/g,
    (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase()
  );
};

export const normalizeStopName = (name: string): string => {
  if (!name) return '';
  let n = name.toLowerCase().trim();
  
  // Specific exclusions
  if (n === 'r') return '';
  if (n.includes('time band') || n.includes('zone')) return '';

  n = n.replace(/\./g, '');
  n = n.replace(/\s+/g, ' ');
  
  // Specific Overrides
  if (n.includes('allandale go')) return 'Allandale Waterfront';
  
  // Remove common suffixes
  const junk = [' station', ' terminal', ' platform', ' hub', ' go'];
  junk.forEach(j => {
    if (n.endsWith(j)) n = n.slice(0, -j.length);
  });
  
  return toTitleCase(n);
};

export const normalizeTimeStr = (raw: string | number): number | null => {
  if (raw === undefined || raw === null || raw === '') return null;

  // Handle Excel Serial Number (fraction of day)
  if (typeof raw === 'number') {
    // 0.5 = 12:00 PM = 720 mins
    const totalMinutes = Math.round(raw * 24 * 60);
    return totalMinutes;
  }

  const str = raw.toString().toLowerCase().trim();
  if (str === '-') return null;

  // Detect AM/PM
  let isPm = str.includes('p');
  let isAm = str.includes('a');
  
  // Remove non-time chars
  const clean = str.replace(/[a-z\s]/g, '');
  if (!clean) return null;
  
  const parts = clean.split(':');
  
  let h = parseInt(parts[0]);
  let m = parts[1] ? parseInt(parts[1]) : 0;

  if (isNaN(h)) return null;

  // 12-hour logic
  if (isPm && h !== 12) h += 12;
  if (isAm && h === 12) h = 0;
  
  // Handle > 24 hours (e.g., 25:00 = 1am next day) logic happens naturally here if h is 25
  
  return h * 60 + m;
};

// --- Excel Parsing ---

const getDirectionGroups = (row0: any[], sheetName: string, totalCols: number) => {
    const groups: { name: string, start: number, end: number }[] = [];
    let currentName = null;
    let start = 0;

    // If row0 is empty or doesn't exist, treat whole sheet as one group
    if (!row0 || row0.length === 0) {
        return [{ name: sheetName, start: 0, end: totalCols - 1 }];
    }

    // Identify groups based on non-null cells in Row 0 (merged headers)
    for (let i = 0; i < totalCols; i++) {
        const cell = row0[i];
        if (cell) {
            // Found a new header, close previous group if exists
            if (currentName) {
                groups.push({ name: currentName, start, end: i - 1 });
            }
            currentName = cell.toString().trim();
            start = i;
        }
    }
    // Close final group
    if (currentName) {
        groups.push({ name: currentName, start, end: totalCols - 1 });
    }

    // Fallback if no headers found in row 0
    if (groups.length === 0) {
        return [{ name: sheetName, start: 0, end: totalCols - 1 }];
    }

    return groups;
};

export const parseExcelSchedule = async (file: File): Promise<BusRoute[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer);
  const routes: BusRoute[] = [];

  workbook.SheetNames.forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    // header: 1 returns array of arrays [ [A1, B1], [A2, B2] ... ]
    const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

    // Heuristic: If less than 5 rows, probably not a valid schedule sheet based on spec
    // Row 1: Direction Header, Row 2: Headers, Row 3: Stops, Row 4: IDs, Row 5: Data
    if (data.length < 5) return; 

    const totalCols = data.reduce((max, row) => Math.max(max, row.length), 0);
    
    // 1. Detect Directionality from Row 1 (Index 0)
    const row0 = data[0];
    const groups = getDirectionGroups(row0, sheetName, totalCols);

    // 2. Locate Stops in Row 3 (Index 2)
    const stopRowIdx = 2; 
    const stopRow = data[stopRowIdx];
    
    if (!stopRow) return;

    // Detect Service Day from Sheet Name
    let serviceDay: 'Weekday' | 'Saturday' | 'Sunday' = 'Weekday';
    const sLower = sheetName.toLowerCase();
    if (sLower.includes('sat')) serviceDay = 'Saturday';
    if (sLower.includes('sun')) serviceDay = 'Sunday';

    // Process each direction group as a potential Route
    groups.forEach(group => {
        const stopCols: { idx: number, name: string }[] = [];

        for (let c = group.start; c <= group.end; c++) {
            const cell = stopRow[c];
            if (cell) {
                const rawName = cell.toString();
                // Explicitly check for 'R' before normalization or inside normalization
                if (rawName.trim() === 'R') continue;

                const name = normalizeStopName(rawName);
                const lower = rawName.toLowerCase();
                
                // Exclude obvious metadata columns
                if (
                    name.length > 0 &&
                    !lower.includes('block') &&
                    !lower.includes('trip') &&
                    !lower.includes('notes') &&
                    !lower.includes('run') &&
                    !lower.includes('stop id') &&
                    !lower.includes('stop name') &&
                    isNaN(parseInt(rawName)) // Ignore columns that are just numbers (like 777 in row 3 if shifted)
                ) {
                    stopCols.push({ idx: c, name });
                }
            }
        }

        if (stopCols.length < 2) return; // Not enough stops to form a route

        // 3. Extract Trips starting from Row 5 (Index 4)
        const trips: Trip[] = [];
        const startRowIdx = 4;

        for (let r = startRowIdx; r < data.length; r++) {
            const row = data[r];
            if (!row) continue;

            const tripStops: StopTime[] = [];
            let validTimeCount = 0;

            stopCols.forEach(col => {
                const val = row[col.idx];
                const mins = normalizeTimeStr(val);
                if (mins !== null) {
                    validTimeCount++;
                    tripStops.push({
                        stopName: col.name,
                        time: typeof val === 'number' 
                          ? `${Math.floor(val*24)}:${Math.floor((val*24*60)%60).toString().padStart(2,'0')}` 
                          : val.toString(), 
                        minutesFromMidnight: mins
                    });
                }
            });

            if (validTimeCount > 1) {
                trips.push({
                    tripId: `${group.name}-${r}`,
                    stops: tripStops
                });
            }
        }

        if (trips.length > 0) {
            routes.push({
                id: group.name, // e.g., "400 North"
                baseRouteId: sheetName, // Grouping ID
                serviceDay,
                trips,
                uniqueStops: Array.from(new Set(trips.flatMap(t => t.stops.map(s => s.stopName)))),
                sourceFile: file.name,
                type: sheetName.toLowerCase().includes('train') ? 'Train' : 'Bus'
            });
        }
    });
  });

  return routes;
};

// --- Matrix Calculation ---

export const determineQuality = (wait: number, isTrainInvolved: boolean): TransferQuality => {
  // Train logic: looser tolerance
  if (isTrainInvolved) {
    if (wait >= 8 && wait <= 15) return TransferQuality.PERFECT;
    if ((wait >= 5 && wait < 8) || (wait > 15 && wait <= 25)) return TransferQuality.GOOD;
    if (wait < 3 || wait > 45) return TransferQuality.BAD;
    return TransferQuality.NORMAL;
  }

  // Bus logic
  if (wait >= 5 && wait <= 8) return TransferQuality.PERFECT;
  if ((wait >= 3 && wait < 5) || (wait > 8 && wait <= 15)) return TransferQuality.GOOD;
  if (wait < 2 || wait > 25) return TransferQuality.BAD;
  return TransferQuality.NORMAL;
};

export const calculateMatrix = (
  routes: BusRoute[], 
  timeRange: TimeRange,
  selectedDay: string,
  routeOffsets: Record<string, number> = {} // New parameter for simulation
): MatrixData => {
  const activeRoutes = routes.filter(r => r.serviceDay === selectedDay);
  
  // 1. Identify all unique stops across active routes
  const allStops = new Set<string>();
  const routeMap = new Map<string, BusRoute>();
  
  activeRoutes.forEach(r => {
    routeMap.set(r.id, r);
    r.uniqueStops.forEach(s => allStops.add(s));
  });

  const stopList = Array.from(allStops).sort();
  const routeIds = activeRoutes.map(r => r.id).sort();

  // Initialize Cells Structure
  const cells: MatrixData['cells'] = {};

  // 2. Iterate Stops
  stopList.forEach(stop => {
    cells[stop] = {};
    
    // Find routes serving this stop
    const servingRoutes = activeRoutes.filter(r => r.uniqueStops.includes(stop));
    if (servingRoutes.length < 2) return; // Need at least 2 routes for a transfer

    servingRoutes.forEach(fromRoute => {
      cells[stop][fromRoute.id] = {};
      
      servingRoutes.forEach(toRoute => {
        if (fromRoute.id === toRoute.id) return;

        // 3. Compare Trips
        const validConnections: Connection[] = [];
        let totalWait = 0;

        const fromOffset = routeOffsets[fromRoute.id] || 0;
        const toOffset = routeOffsets[toRoute.id] || 0;

        // Get trips that stop at this stop
        // Apply time range filter on the *adjusted* times? 
        // For simplicity/performance, we filter by original times, but maybe we should rely on the caller passing a wide range
        // if they want to simulate shifts. 
        const fromTrips = fromRoute.trips.filter(t => {
            const s = t.stops.find(s => s.stopName === stop);
            // We include trips that might shift INTO the window too, so we're generous here or just trust the inputs
            return s && s.minutesFromMidnight >= (timeRange.start * 60) - 60 && s.minutesFromMidnight <= (timeRange.end * 60) + 60;
        });

        const toTrips = toRoute.trips; // We need all 'to' trips to find the next available

        fromTrips.forEach(fTrip => {
          const originalArrival = fTrip.stops.find(s => s.stopName === stop)!;
          const arrivalMins = originalArrival.minutesFromMidnight + fromOffset;
          
          // Find the *first* departure after arrival + buffer
          // Buffer: 0 mins min, 60 mins max
          const bestMatch = toTrips.reduce((best, tTrip) => {
            const originalDeparture = tTrip.stops.find(s => s.stopName === stop);
            if (!originalDeparture) return best;

            const departureMins = originalDeparture.minutesFromMidnight + toOffset;
            const wait = departureMins - arrivalMins;

            if (wait >= 0 && wait <= 60) {
              if (!best || wait < best.wait) {
                return { tTrip, originalDeparture, wait, departureMins };
              }
            }
            return best;
          }, null as { tTrip: Trip, originalDeparture: StopTime, wait: number, departureMins: number } | null);

          if (bestMatch) {
            const isTrain = fromRoute.type === 'Train' || toRoute.type === 'Train';
            const quality = determineQuality(bestMatch.wait, isTrain);
            
            validConnections.push({
              fromTripId: fTrip.tripId,
              toTripId: bestMatch.tTrip.tripId,
              arrivalTime: arrivalMins, // Store simulated time
              departureTime: bestMatch.departureMins, // Store simulated time
              waitTime: bestMatch.wait,
              quality
            });
            totalWait += bestMatch.wait;
          }
        });

        if (validConnections.length > 0) {
          const avgWait = totalWait / validConnections.length;
          const isTrain = fromRoute.type === 'Train' || toRoute.type === 'Train';
          
          cells[stop][fromRoute.id][toRoute.id] = {
            stopName: stop,
            fromRouteId: fromRoute.id,
            toRouteId: toRoute.id,
            avgWaitTime: Math.round(avgWait),
            quality: determineQuality(Math.round(avgWait), isTrain),
            connectionCount: validConnections.length,
            connections: validConnections
          };
        }
      });
    });
  });

  return {
    stops: stopList,
    routes: routeIds,
    cells
  };
};