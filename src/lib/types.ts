export type ID = string;

export type ActivityCategory =
  | 'nature'
  | 'adventure'
  | 'beach'
  | 'culture'
  | 'history'
  | 'art'
  | 'landmark'
  | 'nightlife'
  | 'shopping'
  | 'wellness'
  | 'sports'
  | 'food_tour';

export type Cuisine =
  | 'local'
  | 'street_food'
  | 'fine_dining'
  | 'cafe'
  | 'seafood'
  | 'italian'
  | 'japanese'
  | 'mexican'
  | 'indian'
  | 'asian'
  | 'bbq'
  | 'vegetarian'
  | 'dessert'
  | 'bar';

export type Pace = 'slow' | 'balanced' | 'packed';

export interface TasteProfile {
  activities: Partial<Record<ActivityCategory, number>>; // 0..1
  cuisines: Partial<Record<Cuisine, number>>; // 0..1
  budget: 1 | 2 | 3 | 4;
  pace: Pace;
  updated_at: string;
}

export interface Profile {
  id: ID;
  username: string;
  display_name: string;
  taste: TasteProfile | null;
  created_at: string;
}

export interface Friendship {
  id: ID;
  requester_id: ID;
  addressee_id: ID;
  status: 'pending' | 'accepted';
  created_at: string;
}

export interface Visit {
  id: ID;
  user_id: ID;
  country_code: string;
  city: string | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface Experience {
  id: ID;
  user_id: ID;
  country_code: string;
  city: string | null;
  kind: 'activity' | 'food';
  name: string;
  category: string; // ActivityCategory for activities, Cuisine for food
  rating: number; // 1..10
  price_level: number | null; // 1..4, food only
  notes: string | null;
  date: string | null;
  created_at: string;
}

export interface Photo {
  id: ID;
  user_id: ID;
  country_code: string;
  city: string | null; // the city it was taken in, if the user picked one
  storage_path: string;
  caption: string | null;
  taken_at: string | null;
  width: number | null;
  height: number | null;
  created_at: string;
}

export interface Journey {
  id: ID;
  user_id: ID;
  mode: 'flight' | 'train';
  number: string | null;
  carrier: string | null;
  date: string;
  dep_time: string | null;
  arr_time: string | null;
  from_code: string | null;
  from_name: string;
  from_country: string;
  from_lat: number;
  from_lon: number;
  to_code: string | null;
  to_name: string;
  to_country: string;
  to_lat: number;
  to_lon: number;
  distance_km: number;
  duration_min: number | null;
  seat: string | null;
  notes: string | null;
  created_at: string;
}

export interface Plan {
  id: ID;
  user_id: ID;
  country_code: string;
  city: string | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface PlanItem {
  id: ID;
  user_id: ID;
  plan_id: ID;
  kind: 'activity' | 'food' | 'place';
  name: string;
  category: string | null;
  notes: string | null;
  done: boolean;
  source: 'me' | 'ai' | 'friend';
  created_at: string;
}

export interface Tables {
  visits: Visit;
  experiences: Experience;
  photos: Photo;
  journeys: Journey;
  plans: Plan;
  plan_items: PlanItem;
}
export type TableName = keyof Tables;

/** Fields the client sends on insert; the server fills id, user_id and created_at. */
export type NewRow<T extends TableName> = Omit<Tables[T], 'id' | 'user_id' | 'created_at'>;

/** A recommendation returned by the AI function (or the offline fallback). */
export interface Recommendation {
  name: string;
  kind: 'activity' | 'food' | 'place';
  category: string;
  price_level: number | null;
  area: string | null;
  why: string;
}
