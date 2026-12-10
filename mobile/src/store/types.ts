export type CategoryId = 'food' | 'stays' | 'shops' | 'transport' | 'medical' | 'services' | 'events' | 'tips';

export interface Coords {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  /** E.164, e.g. +919876543210. Unique: one account per number. */
  phone: string;
  name: string;
  bio: string;
  avatar?: string;
  area: string;
  coords: Coords;
  interests: CategoryId[];
  phoneVerifiedAt: number;
  joinedAt: number;
  isAdmin?: boolean;
  /** Version of the Terms & Privacy (incl. the Note from Vinnora) the user agreed to. */
  termsAccepted?: { version: string; at: number };
  notifications: { responses: boolean };
}

/** userId -> +1 (up) or -1 (down). Only OTP-verified users can vote. */
export type Votes = Record<string, 1 | -1>;

export interface Post {
  id: string;
  authorId: string;
  /** Ask is for questions only. */
  kind: 'question';
  text: string;
  category: CategoryId;
  area: string;
  coords: Coords;
  createdAt: number;
  /** Pre-existing score from votes cast before this device (seed data). */
  baseScore: number;
  votes: Votes;
}

export interface Response {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: number;
  baseScore: number;
  votes: Votes;
}

export type BusinessStatus = 'pending' | 'approved' | 'rejected';

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  category: CategoryId;
  description: string;
  phone: string;
  address: string;
  area: string;
  coords: Coords;
  hours: string;
  /** Detailed category, e.g. 'chaat' under 'food'. See SUBCATEGORIES. */
  subcategory?: string;
  gstin?: string;
  photos: string[];
  /** Public places (e.g. railway stations) are listed by Local Guy, not a business owner. */
  isPublicPlace?: boolean;
  status: BusinessStatus;
  submittedAt: number;
  reviewDueAt: number;
  reviewedAt?: number;
  rejectReason?: string;
  /** Verified upvotes from before this device (seed data). */
  baseVotes: number;
  /** userIds of verified users who upvoted. One vote per person. */
  voters: string[];
}

/** A photo added to a business page by a verified customer (not the owner). */
export interface CustomerPhoto {
  id: string;
  businessId: string;
  uploaderId: string;
  uri: string;
  createdAt: number;
}

export type EnquiryKind = 'callback' | 'question';
export type EnquiryWhen = 'now' | 'morning' | 'afternoon' | 'evening';
export type EnquiryStatus = 'new' | 'contacted' | 'closed';

/** Customer → business enquiry or callback request. */
export interface Enquiry {
  id: string;
  businessId: string;
  fromId: string;
  kind: EnquiryKind;
  message: string;
  preferredTime: EnquiryWhen;
  /** Customer explicitly agreed to share their number with the business. */
  sharePhone: boolean;
  status: EnquiryStatus;
  createdAt: number;
  updatedAt: number;
}

export type NewsTopic = 'civic' | 'traffic' | 'weather' | 'utilities' | 'events' | 'health';

/**
 * A news post by any verified user. It may or may not be true: locals vote
 * True / Not true and add comments. One vote per verified user.
 */
export interface NewsPost {
  id: string;
  authorId: string;
  text: string;
  topic: NewsTopic;
  area: string;
  coords: Coords;
  createdAt: number;
  /** Votes cast before this device (seed data). */
  baseTrue: number;
  baseFalse: number;
  /** userId -> 1 (True) or -1 (Not true). */
  votes: Votes;
}

/** A comment on a news post. Comments are voted; the most helpful shows first. */
export interface NewsComment {
  id: string;
  newsId: string;
  authorId: string;
  text: string;
  createdAt: number;
  baseScore: number;
  votes: Votes;
}
