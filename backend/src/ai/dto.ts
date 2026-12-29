import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const PLANNER_MODES = ['travel', 'food', 'hangout', 'budget', 'general'] as const;

export class PlannerHistoryItemDto {
  @IsIn(['user', 'assistant']) role: 'user' | 'assistant';
  @IsString() @MinLength(1) @MaxLength(800) content: string;
}

export class PlanRequestDto {
  @IsString() @MinLength(3) @MaxLength(1000) message: string;
  @IsOptional() @IsIn(PLANNER_MODES) mode?: (typeof PLANNER_MODES)[number];
  @IsOptional() @IsString() @MaxLength(100) location?: string;
  @IsOptional() @IsString() @MaxLength(80) budget?: string;
  @IsOptional() @IsString() @MaxLength(80) timeframe?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => PlannerHistoryItemDto)
  history?: PlannerHistoryItemDto[];
}

export interface PlannerRecommendation {
  name: string;
  type: string;
  location: string;
  priceRange: string;
  whyVisit: string;
  bestTime: string;
  tips: string;
  verified: boolean;
  source: 'google-places' | 'ai-general';
  address?: string;
  rating?: number | null;
  ratingCount?: number | null;
  mapsUrl?: string;
}

export interface PlannerItineraryStep {
  dayOrSlot: string;
  title: string;
  details: string;
  estimatedCost: string;
}

export interface PlannerBudgetItem {
  category: string;
  estimate: string;
  notes: string;
}

export interface NormalizedPlanResponse {
  reply: string;
  summary: string;
  recommendations: PlannerRecommendation[];
  itinerary: PlannerItineraryStep[];
  budgetBreakdown: PlannerBudgetItem[];
  tips: string[];
  placesMeta: {
    liveSearchAvailable: boolean;
    provider: string | null;
    verifiedCount: number;
    note: string;
  };
}
