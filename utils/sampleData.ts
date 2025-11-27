import { BusRoute, Trip, StopTime } from '../types';

const generateTime = (baseHour: number, minute: number): StopTime => {
  const mins = baseHour * 60 + minute;
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  return {
    time: timeStr,
    minutesFromMidnight: mins,
    stopName: ''
  };
};

export const generateSampleData = (): BusRoute[] => {
  const routes: BusRoute[] = [];

  // 1. Route 100 Loop (Local Bus)
  // Runs every 30 mins from 6am to 10pm
  const route100Trips: Trip[] = [];
  for (let hour = 6; hour < 22; hour++) {
    for (let min of [0, 30]) {
      const startMins = hour * 60 + min;
      route100Trips.push({
        tripId: `100-${hour}-${min}`,
        stops: [
          { ...generateTime(hour, min), stopName: 'Downtown Terminal' },
          { ...generateTime(hour, min + 10), stopName: 'Mall Hub' },
          { ...generateTime(hour, min + 20), stopName: 'Hospital' },
          { ...generateTime(hour, min + 35), stopName: 'Downtown Terminal' }, // Loop
        ]
      });
    }
  }
  routes.push({
    id: '100 Loop',
    baseRouteId: '100',
    serviceDay: 'Weekday',
    trips: route100Trips,
    uniqueStops: ['Downtown Terminal', 'Mall Hub', 'Hospital'],
    sourceFile: 'Sample Data',
    type: 'Bus'
  });

  // 2. Route 200 Express (Bus)
  // Runs every 60 mins, offsets nicely with 100 at the Mall
  const route200Trips: Trip[] = [];
  for (let hour = 6; hour < 22; hour++) {
    route200Trips.push({
      tripId: `200-${hour}`,
      stops: [
        { ...generateTime(hour, 15), stopName: 'North Station' },
        { ...generateTime(hour, 45), stopName: 'Mall Hub' }, // Arrives at :45. Route 100 arrives at :40 (Wait 5m - PERFECT)
        { ...generateTime(hour + 1, 15), stopName: 'South Station' },
      ]
    });
  }
  routes.push({
    id: '200 Express',
    baseRouteId: '200',
    serviceDay: 'Weekday',
    trips: route200Trips,
    uniqueStops: ['North Station', 'Mall Hub', 'South Station'],
    sourceFile: 'Sample Data',
    type: 'Bus'
  });

  // 3. GO Train (Train)
  // Southbound only
  const trainTrips: Trip[] = [];
  for (let hour = 5; hour < 23; hour++) {
    trainTrips.push({
      tripId: `GO-${hour}`,
      stops: [
        { ...generateTime(hour, 50), stopName: 'Allandale Waterfront' },
        { ...generateTime(hour + 1, 10), stopName: 'Downtown Terminal' }, // Arrives :10. Route 100 leaves :00 (Wait 20m - BAD) or leaves :30 (Wait 20m - BAD)
        { ...generateTime(hour + 1, 55), stopName: 'Union Station' },
      ]
    });
  }
  routes.push({
    id: 'Lakeshore West',
    baseRouteId: 'LW',
    serviceDay: 'Weekday',
    trips: trainTrips,
    uniqueStops: ['Allandale Waterfront', 'Downtown Terminal', 'Union Station'],
    sourceFile: 'Sample Data',
    type: 'Train'
  });

  return routes;
};