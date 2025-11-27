export interface StopTime {
  stopName: string;
  time: string; // "HH:MM"
  minutesFromMidnight: number;
}

export interface Trip {
  tripId: string;
  stops: StopTime[];
}

export interface BusRoute {
  id: string; // e.g. "100-NB"
  baseRouteId: string; // e.g. "100"
  serviceDay: 'Weekday' | 'Saturday' | 'Sunday';
  trips: Trip[];
  uniqueStops: string[];
  sourceFile: string;
  type?: 'Bus' | 'Train';
}

export enum TransferQuality {
  PERFECT = 'PERFECT', // 5-8 min (or 8-15 for train)
  GOOD = 'GOOD', // 3-5m or 8-10m
  BAD = 'BAD', // >20m or <3m
  NORMAL = 'NORMAL' // Everything else
}

export interface Connection {
  fromTripId: string;
  toTripId: string;
  arrivalTime: number;
  departureTime: number;
  waitTime: number;
  quality: TransferQuality;
}

export interface StopTransferMetric {
  stopName: string;
  fromRouteId: string;
  toRouteId: string;
  avgWaitTime: number;
  quality: TransferQuality;
  connectionCount: number;
  connections: Connection[]; // List of specific feasible transfers
}

export interface MatrixData {
  stops: string[];
  routes: string[];
  cells: Record<string, Record<string, Record<string, StopTransferMetric>>>; 
  // Structure: cells[stopName][fromRouteId][toRouteId] = Metric
}

export interface TimeRange {
  start: number; // 0 = Midnight
  end: number; // 28 = 4AM next day
}