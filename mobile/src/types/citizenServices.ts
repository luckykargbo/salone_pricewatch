export type PriceReportStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'NEEDS_ADDITIONAL_INFO'
  | 'APPROVED'
  | 'REJECTED'
  | 'DUPLICATE'
  | 'WITHDRAWN';

export interface CitizenPriceReport {
  id: string;
  referenceCode: string;
  commodityId: string;
  commodityName: string;
  districtId: string;
  marketName: string;
  observedPrice: number;
  currencyCode: string;
  unit: string;
  observationDate: string;
  description: string | null;
  status: PriceReportStatus;
  reviewFeedback: string | null;
  createdAt: string;
}

export interface PriceReportInput {
  commodityId: string;
  commodityName: string;
  categoryName?: string;
  districtId: string;
  marketName: string;
  observedPrice: number;
  currencyCode?: string;
  unit: string;
  observationDate: string;
  description?: string;
  saveAsDraft?: boolean;
}

export type ComplaintStatus =
  | 'SUBMITTED'
  | 'RECEIVED'
  | 'UNDER_REVIEW'
  | 'AWAITING_ADDITIONAL_INFO'
  | 'REFERRED_TO_AUTHORITY'
  | 'RESOLVED'
  | 'REJECTED'
  | 'CLOSED';

export interface ComplaintCategory {
  id: string;
  name: string;
  description: string;
}

export const DEFAULT_COMPLAINT_CATEGORIES: readonly ComplaintCategory[] = [
  {
    id: 'excessive-price-increase',
    name: 'Excessive or Unexpected Commodity Price Increase',
    description: 'Report a sudden or unusually large price increase for review.',
  },
  {
    id: 'suspected-unfair-pricing',
    name: 'Suspected Unfair Pricing',
    description: 'Request review of suspected unfair or inconsistent retail pricing.',
  },
  {
    id: 'suspected-price-manipulation',
    name: 'Suspected Price Manipulation',
    description: 'Report suspected hoarding or coordinated price manipulation for investigation.',
  },
  {
    id: 'suspected-market-abuse',
    name: 'Suspected Market Abuse',
    description: 'Report suspected exploitative market conduct affecting consumers.',
  },
  {
    id: 'incorrect-displayed-price',
    name: 'Incorrect Displayed Commodity Price',
    description: 'Report a discrepancy between posted prices and prices charged.',
  },
  {
    id: 'fuel-price-complaint',
    name: 'Fuel Price Complaint',
    description: 'Report concerns regarding petrol, diesel, or kerosene pricing.',
  },
  {
    id: 'transport-fare-complaint',
    name: 'Transport Fare Complaint',
    description: 'Report suspected overcharging or irregular public transport fares.',
  },
  {
    id: 'cement-construction-complaint',
    name: 'Cement and Construction Material Complaint',
    description: 'Report pricing concerns for cement, iron rods, or roofing sheets.',
  },
  {
    id: 'food-agriculture-complaint',
    name: 'Food and Agricultural Commodity Complaint',
    description: 'Report pricing concerns for rice, palm oil, garri, cassava, or staple foods.',
  },
  {
    id: 'unfair-trading-practice',
    name: 'Unfair Trading Practices',
    description: 'Report suspected short-weight measures or misleading unit sales.',
  },
  {
    id: 'cost-of-living-concern',
    name: 'Other Cost-of-Living Concerns',
    description: 'Share other essential household cost-of-living concerns.',
  },
  {
    id: 'general-platform-complaint',
    name: 'General Complaint About Salone PriceWatch',
    description: 'Report a data issue, technical problem, or general feedback.',
  },
] as const;

export interface ComplaintInput {
  categoryId: string;
  subject: string;
  description: string;
  commodityId?: string | null;
  districtId: string;
  locationName?: string;
  incidentDate: string;
  expectedPrice?: number | null;
  actualPrice?: number | null;
  contactEmail?: string;
  contactPhone?: string;
  isAnonymous: boolean;
}

export interface ComplaintStatusEvent {
  status: ComplaintStatus;
  publicNote: string | null;
  createdAt: string;
}

export interface ComplaintReceipt {
  id: string;
  referenceCode: string;
  trackingToken: string;
  categoryId: string;
  categoryName: string;
  subject: string;
  status: ComplaintStatus;
  submittedAt: string;
  trackingInstructions: string;
}

export interface TrackedComplaint {
  id: string;
  referenceCode: string;
  categoryName: string;
  subject: string;
  description: string;
  districtId: string;
  locationName: string | null;
  incidentDate: string;
  isAnonymous: boolean;
  status: ComplaintStatus;
  publicResponse: string | null;
  statusHistory: ComplaintStatusEvent[];
  createdAt: string;
}
