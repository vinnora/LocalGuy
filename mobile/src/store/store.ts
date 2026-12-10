/**
 * App state and actions.
 *
 * DEMO MODE: everything lives on the device (AsyncStorage) and OTP is simulated.
 * When Supabase is connected, each action below maps 1:1 to a server call
 * (see /supabase/schema.sql), and the server enforces the same rules:
 * one account per phone number, one vote per verified user, owners can't vote
 * for their own business, businesses go live only after admin approval.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { REVIEW_DAYS } from './categories';
import { makeSeed, SYSTEM_ID } from './seed';
import { uid } from '../lib/format';
import type { Business, Coords, CustomerPhoto, Enquiry, EnquiryKind, EnquiryStatus, EnquiryWhen, NewsComment, NewsPost, Post, Response, User, Votes } from './types';

export const DEMO_MODE = true;
export const DEMO_OTP = '123456';
const OTP_TTL = 5 * 60_000;
const MAX_OTP_ATTEMPTS = 5;
const KEY = 'localguy.state.v1';
const DAY = 86_400_000;

interface OtpSession {
  phone: string;
  expiresAt: number;
  attempts: number;
  verified: boolean;
}

export interface State {
  hydrated: boolean;
  meId: string | null;
  otp: OtpSession | null;
  users: User[];
  posts: Post[];
  responses: Response[];
  businesses: Business[];
  customerPhotos: CustomerPhoto[];
  enquiries: Enquiry[];
  news: NewsPost[];
  newsComments: NewsComment[];
}

const fresh = (): State => ({ hydrated: true, meId: null, otp: null, ...makeSeed() });

let state: State = { ...fresh(), hydrated: false };
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function set(fn: (s: State) => State) {
  state = fn(state);
  listeners.forEach((l) => l());
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const { hydrated: _h, otp: _o, ...persist } = state;
    AsyncStorage.setItem(KEY, JSON.stringify(persist)).catch(() => {});
  }, 300);
}

export async function hydrate() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const seed = fresh();
      const saved = { ...seed, ...JSON.parse(raw), hydrated: true, otp: null } as State;
      // Migration: businesses saved before sub-categories existed get theirs from the seed.
      saved.businesses = saved.businesses.map((b) => b.subcategory ? b : { ...b, subcategory: seed.businesses.find((x) => x.id === b.id)?.subcategory });
      // Ask is questions only now: drop old "share a tip" posts.
      saved.posts = saved.posts.filter((p) => p.kind === 'question');
      saved.responses = saved.responses.filter((r) => saved.posts.some((p) => p.id === r.postId));
      // News became user posts: replace the old read-only sample stories.
      if (saved.news.some((n) => !(n as Partial<NewsPost>).authorId)) {
        saved.news = seed.news;
        saved.newsComments = seed.newsComments;
      }
      state = saved;
    } else {
      state = fresh();
    }
  } catch {
    state = fresh();
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useApp(): State {
  return useSyncExternalStore(subscribe, () => state);
}

export const getState = () => state;

// ---------- selectors ----------

export const score = (x: { baseScore: number; votes: Votes }) =>
  x.baseScore + Object.values(x.votes).reduce<number>((a, v) => a + v, 0);

/** True / Not true counts for a news post. */
export function truth(n: NewsPost) {
  const v = Object.values(n.votes);
  return { yes: n.baseTrue + v.filter((x) => x === 1).length, no: n.baseFalse + v.filter((x) => x === -1).length };
}

export type Verdict = 'confirmed' | 'disputed' | 'unverified';

/** What locals say so far. Needs at least 5 votes before it says anything. */
export function verdict(n: NewsPost): Verdict {
  const { yes, no } = truth(n);
  const total = yes + no;
  if (total < 5) return 'unverified';
  if (yes / total >= 0.75) return 'confirmed';
  if (no / total >= 0.5) return 'disputed';
  return 'unverified';
}

export const businessVotes = (b: Business) => b.baseVotes + b.voters.length;

export const userById = (s: State, id: string): User | undefined => s.users.find((u) => u.id === id);

export const me = (s: State): User | undefined => (s.meId ? userById(s, s.meId) : undefined);

// ---------- auth (one account per mobile number) ----------

export type Result<T = undefined> = { ok: true; value?: T } | { ok: false; error: string };

export const auth = {
  /** Step 1: send OTP. Tells the UI whether this number already has an account. */
  requestOtp(phone: string): Result<{ existing: boolean }> {
    const existing = state.users.some((u) => u.phone === phone);
    set((s) => ({ ...s, otp: { phone, expiresAt: Date.now() + OTP_TTL, attempts: 0, verified: false } }));
    return { ok: true, value: { existing } };
  },

  /** Step 2: verify OTP. Existing number → signs straight in. New number → continue to profile setup. */
  verifyOtp(code: string): Result<{ signedIn: boolean }> {
    const otp = state.otp;
    if (!otp) return { ok: false, error: 'Please request a new code.' };
    if (Date.now() > otp.expiresAt) return { ok: false, error: 'This code has expired. Tap "Resend".' };
    if (otp.attempts >= MAX_OTP_ATTEMPTS) return { ok: false, error: 'Too many attempts. Request a new code.' };
    if (code !== DEMO_OTP) {
      set((s) => ({ ...s, otp: s.otp && { ...s.otp, attempts: s.otp.attempts + 1 } }));
      return { ok: false, error: 'That code is not right. Please try again.' };
    }
    const existing = state.users.find((u) => u.phone === otp.phone);
    if (existing) {
      set((s) => ({ ...s, meId: existing.id, otp: null }));
      return { ok: true, value: { signedIn: true } };
    }
    set((s) => ({ ...s, otp: s.otp && { ...s.otp, verified: true } }));
    return { ok: true, value: { signedIn: false } };
  },

  /** Step 3: create the account. Re-checks uniqueness (the server does this with a UNIQUE constraint). */
  createAccount(p: { name: string; area: string; coords: Coords; interests: User['interests']; avatar?: string; termsVersion: string }): Result {
    const otp = state.otp;
    if (!otp?.verified) return { ok: false, error: 'Please verify your mobile number first.' };
    if (state.users.some((u) => u.phone === otp.phone)) {
      return { ok: false, error: 'An account already exists for this number. Please sign in instead.' };
    }
    const now = Date.now();
    const user: User = {
      id: uid(),
      phone: otp.phone,
      name: p.name,
      bio: '',
      avatar: p.avatar,
      area: p.area,
      coords: p.coords,
      interests: p.interests,
      phoneVerifiedAt: now,
      joinedAt: now,
      isAdmin: DEMO_MODE, // demo only: lets you try the approval queue. Real admins are set server-side.
      notifications: { responses: true },
      termsAccepted: { version: p.termsVersion, at: now },
    };
    set((s) => ({ ...s, users: [...s.users, user], meId: user.id, otp: null }));
    return { ok: true };
  },

  signOut() {
    set((s) => ({ ...s, meId: null, otp: null }));
  },

  deleteAccount() {
    const id = state.meId;
    if (!id) return;
    set((s) => ({
      ...s,
      meId: null,
      users: s.users.filter((u) => u.id !== id),
      posts: s.posts.filter((p) => p.authorId !== id),
      responses: s.responses.filter((r) => r.authorId !== id),
      businesses: s.businesses.filter((b) => b.ownerId !== id),
      customerPhotos: s.customerPhotos.filter((p) => p.uploaderId !== id),
      enquiries: s.enquiries.filter((e) => e.fromId !== id),
      news: s.news.filter((n) => n.authorId !== id),
      newsComments: s.newsComments.filter((c) => c.authorId !== id),
    }));
  },

  /** Demo helper: wipe local data back to the sample neighbourhood. */
  resetDemo() {
    state = fresh();
    set((s) => s);
  },
};

// ---------- profile ----------

export function updateMe(patch: Partial<Omit<User, 'id' | 'phone' | 'phoneVerifiedAt' | 'joinedAt'>>) {
  set((s) => ({ ...s, users: s.users.map((u) => (u.id === s.meId ? { ...u, ...patch } : u)) }));
}

// ---------- community: posts, responses, votes ----------

function toggle(votes: Votes, voter: string, dir: 1 | -1): Votes {
  const next = { ...votes };
  if (next[voter] === dir) delete next[voter];
  else next[voter] = dir;
  return next;
}

export const community = {
  createPost(p: Pick<Post, 'kind' | 'text' | 'category' | 'area' | 'coords'>): string | undefined {
    if (!state.meId) return;
    const post: Post = { ...p, id: uid(), authorId: state.meId, createdAt: Date.now(), baseScore: 0, votes: {} };
    set((s) => ({ ...s, posts: [post, ...s.posts] }));
    return post.id;
  },

  deletePost(id: string) {
    set((s) => ({
      ...s,
      posts: s.posts.filter((p) => !(p.id === id && p.authorId === s.meId)),
      responses: s.responses.filter((r) => r.postId !== id),
    }));
  },

  respond(postId: string, text: string) {
    if (!state.meId) return;
    const r: Response = { id: uid(), postId, authorId: state.meId, text, createdAt: Date.now(), baseScore: 0, votes: {} };
    set((s) => ({ ...s, responses: [...s.responses, r] }));
  },

  deleteResponse(id: string) {
    set((s) => ({ ...s, responses: s.responses.filter((r) => !(r.id === id && r.authorId === s.meId)) }));
  },

  votePost(id: string, dir: 1 | -1) {
    const voter = state.meId;
    if (!voter) return;
    set((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, votes: toggle(p.votes, voter, dir) } : p)) }));
  },

  voteResponse(id: string, dir: 1 | -1) {
    const voter = state.meId;
    if (!voter) return;
    set((s) => ({ ...s, responses: s.responses.map((r) => (r.id === id ? { ...r, votes: toggle(r.votes, voter, dir) } : r)) }));
  },
};

// ---------- news: anyone can post; locals vote True / Not true and comment ----------

export const NEWS_MIN = 15;
export const NEWS_MAX = 280;

export const localNews = {
  post(p: Pick<NewsPost, 'text' | 'topic' | 'area' | 'coords'>): Result<string> {
    if (!state.meId) return { ok: false, error: 'Please sign in.' };
    const text = p.text.trim();
    if (text.length < NEWS_MIN) return { ok: false, error: 'Add a little more detail: what, where and when.' };
    const n: NewsPost = { ...p, text: text.slice(0, NEWS_MAX), id: uid(), authorId: state.meId, createdAt: Date.now(), baseTrue: 0, baseFalse: 0, votes: {} };
    set((s) => ({ ...s, news: [n, ...s.news] }));
    return { ok: true, value: n.id };
  },

  /** Authors can delete their own post (its comments go with it). */
  remove(id: string) {
    const n = state.news.find((x) => x.id === id);
    if (!n || n.authorId !== state.meId) return;
    set((s) => ({ ...s, news: s.news.filter((x) => x.id !== id), newsComments: s.newsComments.filter((c) => c.newsId !== id) }));
  },

  /** 1 = True, -1 = Not true. Tap again to take the vote back. */
  vote(id: string, dir: 1 | -1) {
    const voter = state.meId;
    if (!voter) return;
    set((s) => ({ ...s, news: s.news.map((n) => (n.id === id ? { ...n, votes: toggle(n.votes, voter, dir) } : n)) }));
  },

  comment(newsId: string, text: string) {
    if (!state.meId || text.trim().length < 2) return;
    const c: NewsComment = { id: uid(), newsId, authorId: state.meId, text: text.trim(), createdAt: Date.now(), baseScore: 0, votes: {} };
    set((s) => ({ ...s, newsComments: [...s.newsComments, c] }));
  },

  deleteComment(id: string) {
    set((s) => ({ ...s, newsComments: s.newsComments.filter((c) => !(c.id === id && c.authorId === s.meId)) }));
  },

  voteComment(id: string, dir: 1 | -1) {
    const voter = state.meId;
    if (!voter) return;
    set((s) => ({ ...s, newsComments: s.newsComments.map((c) => (c.id === id ? { ...c, votes: toggle(c.votes, voter, dir) } : c)) }));
  },
};

// ---------- businesses ----------

export type BusinessDraft = Pick<Business, 'name' | 'category' | 'subcategory' | 'description' | 'phone' | 'address' | 'area' | 'coords' | 'hours' | 'gstin' | 'photos'>;

export const businesses = {
  submit(d: BusinessDraft, editingId?: string): Result<string> {
    const ownerId = state.meId;
    if (!ownerId) return { ok: false, error: 'Please sign in.' };
    const clash = state.businesses.find(
      (b) => b.id !== editingId && b.status !== 'rejected' && b.name.trim().toLowerCase() === d.name.trim().toLowerCase() && b.area === d.area,
    );
    if (clash) return { ok: false, error: `"${clash.name}" in ${clash.area} is already listed.` };
    const now = Date.now();
    if (editingId) {
      // Any edit to name, location or details goes back for review.
      set((s) => ({
        ...s,
        businesses: s.businesses.map((b) =>
          b.id === editingId && b.ownerId === ownerId
            ? { ...b, ...d, status: 'pending', submittedAt: now, reviewDueAt: now + REVIEW_DAYS * DAY, reviewedAt: undefined, rejectReason: undefined }
            : b,
        ),
      }));
      return { ok: true, value: editingId };
    }
    const b: Business = { ...d, id: uid(), ownerId, status: 'pending', submittedAt: now, reviewDueAt: now + REVIEW_DAYS * DAY, baseVotes: 0, voters: [] };
    set((s) => ({ ...s, businesses: [b, ...s.businesses] }));
    return { ok: true, value: b.id };
  },

  /** One verified vote per person. Owners can't vote for their own business. */
  toggleVote(id: string): Result {
    const voter = state.meId;
    const b = state.businesses.find((x) => x.id === id);
    if (!voter || !b) return { ok: false, error: 'Not available.' };
    if (b.ownerId === voter) return { ok: false, error: "You can't vote for your own business." };
    if (b.status !== 'approved') return { ok: false, error: 'Voting opens once the business is approved.' };
    set((s) => ({
      ...s,
      businesses: s.businesses.map((x) =>
        x.id === id ? { ...x, voters: x.voters.includes(voter) ? x.voters.filter((v) => v !== voter) : [...x.voters, voter] } : x,
      ),
    }));
    return { ok: true };
  },

  approve(id: string) {
    set((s) => ({ ...s, businesses: s.businesses.map((b) => (b.id === id ? { ...b, status: 'approved', reviewedAt: Date.now(), rejectReason: undefined } : b)) }));
    // Demo only: when your own business goes live, a sample neighbour sends an enquiry so you can try the inbox.
    const b = state.businesses.find((x) => x.id === id);
    if (DEMO_MODE && b && b.ownerId === state.meId && !state.enquiries.some((e) => e.businessId === id)) {
      setTimeout(() => {
        const now = Date.now();
        const e: Enquiry = { id: uid(), businessId: id, fromId: 'u3', kind: 'callback', message: 'Hi! Saw you on Local Guy. Are you open this Sunday? Please call me back.', preferredTime: 'evening', sharePhone: true, status: 'new', createdAt: now, updatedAt: now };
        set((s) => ({ ...s, enquiries: [e, ...s.enquiries] }));
      }, 5000);
    }
  },

  reject(id: string, reason: string) {
    set((s) => ({ ...s, businesses: s.businesses.map((b) => (b.id === id ? { ...b, status: 'rejected', reviewedAt: Date.now(), rejectReason: reason } : b)) }));
  },

  remove(id: string) {
    set((s) => ({ ...s, businesses: s.businesses.filter((b) => !(b.id === id && b.ownerId === s.meId)) }));
  },
};

// ---------- customer photos ----------

export const MAX_PHOTOS_PER_CUSTOMER = 5;

export const customerPhotos = {
  /** Verified customers add photos to approved businesses. Owners use their own listing photos instead. */
  add(businessId: string, uris: string[]): Result {
    const me = state.meId;
    const b = state.businesses.find((x) => x.id === businessId);
    if (!me || !b) return { ok: false, error: 'Not available.' };
    if (b.ownerId === me) return { ok: false, error: 'Add your own photos by editing your business details.' };
    if (b.status !== 'approved') return { ok: false, error: 'Photos can be added once the business is approved.' };
    const mine = state.customerPhotos.filter((p) => p.businessId === businessId && p.uploaderId === me).length;
    const room = MAX_PHOTOS_PER_CUSTOMER - mine;
    if (room <= 0) return { ok: false, error: `You can add up to ${MAX_PHOTOS_PER_CUSTOMER} photos per business.` };
    const now = Date.now();
    const added: CustomerPhoto[] = uris.slice(0, room).map((uri, i) => ({ id: uid(), businessId, uploaderId: me, uri, createdAt: now + i }));
    set((s) => ({ ...s, customerPhotos: [...added, ...s.customerPhotos] }));
    return { ok: true };
  },

  /** Uploader or admin can remove a photo. */
  remove(photoId: string) {
    const me = state.meId ? userById(state, state.meId) : undefined;
    if (!me) return;
    set((s) => ({ ...s, customerPhotos: s.customerPhotos.filter((p) => !(p.id === photoId && (p.uploaderId === me.id || me.isAdmin))) }));
  },
};

// ---------- enquiries & callbacks ----------

export const enquiries = {
  send(e: { businessId: string; kind: EnquiryKind; message: string; preferredTime: EnquiryWhen; sharePhone: boolean }): Result {
    const me = state.meId;
    const b = state.businesses.find((x) => x.id === e.businessId);
    if (!me || !b) return { ok: false, error: 'Not available.' };
    if (b.ownerId === me) return { ok: false, error: "You can't enquire with your own business." };
    if (b.status !== 'approved' || b.isPublicPlace) return { ok: false, error: 'This listing does not take enquiries.' };
    if (e.kind === 'callback' && !e.sharePhone) return { ok: false, error: 'To get a callback, allow the business to see your number.' };
    if (state.enquiries.some((x) => x.businessId === e.businessId && x.fromId === me && x.status !== 'closed')) {
      return { ok: false, error: 'You already have an open enquiry with this business.' };
    }
    const now = Date.now();
    const enquiry: Enquiry = { ...e, id: uid(), fromId: me, status: 'new', createdAt: now, updatedAt: now };
    set((s) => ({ ...s, enquiries: [enquiry, ...s.enquiries] }));
    return { ok: true };
  },

  /** Owner updates status. The customer can also close (withdraw) their own enquiry. */
  setStatus(id: string, status: EnquiryStatus) {
    const me = state.meId;
    set((s) => ({
      ...s,
      enquiries: s.enquiries.map((e) => {
        if (e.id !== id) return e;
        const owner = s.businesses.find((b) => b.id === e.businessId)?.ownerId === me;
        const customerClosing = e.fromId === me && status === 'closed';
        return owner || customerClosing ? { ...e, status, updatedAt: Date.now() } : e;
      }),
    }));
  },
};
