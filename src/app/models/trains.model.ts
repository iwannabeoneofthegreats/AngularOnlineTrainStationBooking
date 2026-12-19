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

export interface BookingRequest {
  scheduleId: number;
  seatId: number[];
  travelDate: string;
}

export interface BookingResponse {
  data: number;
}

export interface Seat {
  id: number;
  number: string;
  coachId: number;
}

export interface SeatsApiResponse {
  data: Seat[];
}

export interface Booking {
  id: number;
  travelDate: string;
  scheduleId: number;
  origin: string;
  destination: string;
  departureTime: string;
  price: number;
  seatId: number;
  seatNumber: string;
  coachNumber: number;
  coachClass: string;
  trainNumber: number;
  trainName: string;
  createdAt: string;
}

export interface BookingData {
  items: Booking[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  hasMore: boolean;
}

export interface BookingsResponse {
  data: BookingData;
}

export interface EditBookingRequest {
  travelDate: string
}

export interface EditBookingResponse {
  data: number
}

export interface DeleteBookingResponse {
  data: number
}