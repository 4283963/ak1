export {};

export interface WaterMeter {
  id: number;
  meterNo: string;
  buildingId: number;
  buildingName: string;
  unitNo: number;
  floorNo: number;
  roomNo: string;
  householdName: string;
  currentReading: number;
  lastReading: number;
  lastReportTime: string;
  isLeaking: boolean;
  updatedAt: string;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface WaterStatusData {
  meters: WaterMeter[];
  byBuilding: Record<string, WaterMeter[]>;
  statistics: {
    total: number;
    leaking: number;
    online: number;
    offline: number;
  };
}
