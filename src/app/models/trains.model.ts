export interface Train {
  id: number;
  number: number;
  name: string;
  thumbnail: string;
  coachesCount: number;
  totalSeats: number;
}

export interface TrainDetails extends Train {
  schedules: Schedule[];
  coaches: Coach[];
}

export interface Schedule {
  id: number;
  origin: string;
  destination: string;
  departureTime: string;
  trainId: number;
  trainName: string;
  trainNumber: number;
}

export interface ScheduleResponse {
  schedules: Schedule[];
}

export interface Coach {
  id: number;
  number: number;
  class: string;
  price: number;
  trainId: number;
  seatCount: number;
}

export interface TrainResponse {
  items: Train[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  hasMore: boolean;
}

export interface TrainApiResponse {
  data: TrainResponse;
}

export interface TrainDetailsApiResponse {
  data: TrainDetails;
}