import { REVIEW_DAYS } from './categories';
import type { Business, CustomerPhoto, Enquiry, NewsComment, NewsPost, Post, Response, User } from './types';

const M = 60_000;
const H = 60 * M;
const D = 24 * H;

const NOTIFY = { responses: true };

export const SYSTEM_ID = 'localguy';

export function makeSeed() {
  const now = Date.now();

  const person = (id: string, name: string, phone: string, area: string, lat: number, lng: number, bio: string, interests: User['interests'], days: number): User => ({
    id, name, phone, area, coords: { lat, lng }, bio, interests,
    phoneVerifiedAt: now - days * D, joinedAt: now - days * D, notifications: NOTIFY,
  });

  const users: User[] = [
    { ...person(SYSTEM_ID, 'Local Guy', '+910000000000', 'Chennai', 13.0827, 80.2707, 'Official account. Public places are listed by us.', [], 400) },
    person('u1', 'Karthik Raman', '+919840011122', 'Ambattur', 13.1149, 80.1532, 'Ambattur born and raised. I know every chaat cart near the station.', ['food', 'transport', 'tips'], 210),
    person('u2', 'Priya Sundaram', '+919840022233', 'Anna Nagar', 13.0862, 80.2089, 'Run a small homestay in Anna Nagar. Happy to help visitors find their way.', ['stays', 'food', 'events'], 180),
    person('u3', 'Arjun Mehta', '+919840033344', 'T. Nagar', 13.0405, 80.2337, 'Moved to Chennai last year. Still learning, still asking!', ['shops', 'food', 'tips'], 95),
    person('u4', 'Fathima Begum', '+919840044455', 'Velachery', 12.9784, 80.2195, 'Pharmacist. Ask me anything about late-night medical shops.', ['medical', 'services'], 160),
    person('u5', 'Suresh Kumar', '+919840055566', 'Tambaram', 12.9257, 80.1172, 'Daily commuter on the Beach–Tambaram line.', ['transport', 'food'], 140),
    person('u6', 'Lakshmi Narayanan', '+919840066677', 'Mylapore', 13.0339, 80.2697, 'Temple trails, filter coffee and Margazhi kutcheris.', ['events', 'food', 'tips'], 120),
    person('u7', 'Vignesh Babu', '+919840077788', 'Porur', 13.0358, 80.1589, 'Phone and laptop repairs. I fix screens, not hearts.', ['services', 'shops'], 70),
  ];

  const biz = (b: Omit<Business, 'photos' | 'voters' | 'submittedAt' | 'reviewDueAt' | 'status'> & Partial<Business>, daysAgo: number): Business => ({
    photos: [], voters: [], status: 'approved',
    submittedAt: now - daysAgo * D, reviewDueAt: now - daysAgo * D + REVIEW_DAYS * D, reviewedAt: now - (daysAgo - 1) * D,
    ...b,
  });

  const businesses: Business[] = [
    biz({ id: 'b1', ownerId: 'u1', name: 'Murugan Chaat Corner', category: 'food', subcategory: 'chaat', description: 'Panipuri, masala puri and bhel since 1998. Fresh puris every evening, and the spicy water is made in-house.', phone: '+919840011122', address: 'Opp. Ambattur railway station, MTH Road', area: 'Ambattur', coords: { lat: 13.1146, lng: 80.1553 }, hours: '4:00 pm – 10:00 pm, all days', baseVotes: 1284 }, 150),
    biz({ id: 'b2', ownerId: 'u4', name: 'Sri Lakshmi Medicals (24 hrs)', category: 'medical', subcategory: 'pharmacy24', description: 'Open 24 hours. Prescription medicines, baby care and basic first aid. Home delivery within 3 km.', phone: '+919840044455', address: '100 Feet Road, near Velachery bus depot', area: 'Velachery', coords: { lat: 12.9802, lng: 80.2181 }, hours: 'Open 24 hours', gstin: '33ABCDE1234F1Z5', baseVotes: 962 }, 140),
    biz({ id: 'b3', ownerId: 'u2', name: 'Thendral Homestay', category: 'stays', subcategory: 'homestay', description: 'Two clean AC rooms in a quiet family home, 10 minutes from Anna Nagar Tower Park. Homely breakfast included. Families preferred.', phone: '+919840022233', address: '2nd Avenue, Anna Nagar', area: 'Anna Nagar', coords: { lat: 13.0871, lng: 80.2122 }, hours: 'Check-in 12 pm · Check-out 11 am', baseVotes: 418 }, 120),
    biz({ id: 'b4', ownerId: 'u7', name: 'Quick Fix Mobile Care', category: 'services', subcategory: 'repair', description: 'Screen and battery replacement in 30 minutes for most models. Genuine parts, with a 3-month warranty on repairs.', phone: '+919840077788', address: 'Arcot Road, near Porur junction', area: 'Porur', coords: { lat: 13.0366, lng: 80.1571 }, hours: '10:00 am – 9:00 pm, closed Tuesday', baseVotes: 377 }, 60),
    biz({ id: 'b5', ownerId: 'u6', name: 'Mylai Filter Coffee House', category: 'food', subcategory: 'cafe', description: 'Degree coffee, ghee podi idli and crisp vadai. Standing tables only, so it moves fast.', phone: '+919840066677', address: 'East Mada Street, Mylapore', area: 'Mylapore', coords: { lat: 13.0336, lng: 80.2702 }, hours: '6:00 am – 11:30 am, 4:00 pm – 9:00 pm', baseVotes: 2140 }, 110),
    biz({ id: 'b6', ownerId: 'u5', name: 'Station View Lodge', category: 'stays', subcategory: 'lodge', description: 'Budget rooms a two-minute walk from Tambaram station. Clean linen, hot water and 24-hour reception.', phone: '+919840055566', address: 'GST Road, Tambaram West', area: 'Tambaram', coords: { lat: 12.9262, lng: 80.1185 }, hours: 'Reception open 24 hours', baseVotes: 233 }, 90),
    biz({ id: 'b7', ownerId: 'u3', name: 'Pondy Bazaar Saree Point', category: 'shops', subcategory: 'clothing', description: 'Cotton and silk sarees with fixed prices and no haggling. Blouse stitching done in 3 days.', phone: '+919840033344', address: 'Pondy Bazaar, T. Nagar', area: 'T. Nagar', coords: { lat: 13.0412, lng: 80.2349 }, hours: '10:00 am – 9:30 pm', baseVotes: 156 }, 40),
    biz({ id: 'b8', ownerId: SYSTEM_ID, isPublicPlace: true, name: 'Ambattur Railway Station', category: 'transport', subcategory: 'railway', description: 'Suburban station on the Chennai Central – Arakkonam line. The ticket counter and the parking are on the MTH Road side.', phone: '', address: 'MTH Road, Ambattur', area: 'Ambattur', coords: { lat: 13.1143, lng: 80.1548 }, hours: 'Trains roughly 4:30 am – 11:30 pm', baseVotes: 540 }, 200),
    biz({ id: 'b9', ownerId: SYSTEM_ID, isPublicPlace: true, name: 'Chennai Egmore Railway Station', category: 'transport', subcategory: 'railway', description: 'Major terminus for southbound trains. The prepaid auto stand is outside Gate 2, on the Gandhi Irwin Road side.', phone: '', address: 'Gandhi Irwin Road, Egmore', area: 'Egmore', coords: { lat: 13.0779, lng: 80.2609 }, hours: 'Open 24 hours', baseVotes: 1820 }, 200),
    biz({ id: 'b10', ownerId: SYSTEM_ID, isPublicPlace: true, name: 'Tambaram Railway Station', category: 'transport', subcategory: 'railway', description: 'Busy suburban and mainline junction. The west exit is closest to the bus terminus.', phone: '', address: 'GST Road, Tambaram', area: 'Tambaram', coords: { lat: 12.9249, lng: 80.1172 }, hours: 'Open 24 hours', baseVotes: 690 }, 200),
    // Awaiting admin review (demo of the approval queue)
    biz({ id: 'b11', ownerId: 'u3', name: 'Arjun Tailoring Works', category: 'services', subcategory: 'tailor', description: 'Shirt and pant alterations, done the same day if you come before noon.', phone: '+919840033344', address: 'Usman Road, T. Nagar', area: 'T. Nagar', coords: { lat: 13.0398, lng: 80.2361 }, hours: '9:30 am – 8:30 pm', baseVotes: 0, status: 'pending', reviewedAt: undefined, submittedAt: now - 1 * D, reviewDueAt: now + 2 * D }, 1),
  ];

  const post = (p: Omit<Post, 'votes'>): Post => ({ ...p, votes: {} });
  const posts: Post[] = [
    post({ id: 'p1', authorId: 'u3', kind: 'question', text: 'Which is the best panipuri shop around Ambattur railway station? Visiting a friend this weekend and want the real local favourite 🙏', category: 'food', area: 'Ambattur', coords: { lat: 13.1143, lng: 80.1548 }, createdAt: now - 3 * H, baseScore: 58 }),
    post({ id: 'p2', authorId: 'u5', kind: 'question', text: 'Any medical shop open after midnight near Tambaram station? My father needs his BP tablets tonight.', category: 'medical', area: 'Tambaram', coords: { lat: 12.9249, lng: 80.1172 }, createdAt: now - 7 * H, baseScore: 34 }),
    post({ id: 'p4', authorId: 'u3', kind: 'question', text: 'Budget stay near Anna Nagar for a family of 4, two nights next week? Clean and safe matters more than fancy.', category: 'stays', area: 'Anna Nagar', coords: { lat: 13.085, lng: 80.2101 }, createdAt: now - 1.4 * D, baseScore: 27 }),
    post({ id: 'p6', authorId: 'u1', kind: 'question', text: 'Where can I get a cracked phone screen fixed the same day in Porur or Valasaravakkam?', category: 'services', area: 'Porur', coords: { lat: 13.0382, lng: 80.1565 }, createdAt: now - 2.6 * D, baseScore: 15 }),
    post({ id: 'p8', authorId: 'u6', kind: 'question', text: 'New to Tambaram. Shifting here next month for work. Which area has affordable rooms with a bus stop, the railway station and the main bazaar nearby?', category: 'stays', area: 'Tambaram', coords: { lat: 12.9249, lng: 80.1172 }, createdAt: now - 5 * H, baseScore: 21 }),
  ];

  const res = (r: Omit<Response, 'votes'>): Response => ({ ...r, votes: {} });
  const responses: Response[] = [
    res({ id: 'r1', postId: 'p1', authorId: 'u1', text: "Murugan Chaat Corner, right opposite the station exit on MTH Road. Go after 6 pm, when the puris are fresh. Ask for 'extra pudina' 👌", createdAt: now - 2.6 * H, baseScore: 47 }),
    res({ id: 'r2', postId: 'p1', authorId: 'u5', text: 'The cart near the OT bus stand is also good and a little less crowded, but Murugan is the classic.', createdAt: now - 2.2 * H, baseScore: 18 }),
    res({ id: 'r3', postId: 'p1', authorId: 'u7', text: 'Avoid the stalls inside the station. The water is not fresh.', createdAt: now - 1.5 * H, baseScore: 6 }),
    res({ id: 'r4', postId: 'p2', authorId: 'u4', text: "No 24-hour shop right at the station, sorry. The closest one I trust is on GST Road towards Chromepet, about 2 km away. Call first to check stock.", createdAt: now - 6.5 * H, baseScore: 22 }),
    res({ id: 'r5', postId: 'p2', authorId: 'u5', text: 'The hospital pharmacy near the Tambaram sanatorium gate is open all night too.', createdAt: now - 6 * H, baseScore: 9 }),
    res({ id: 'r7', postId: 'p4', authorId: 'u2', text: 'Thendral Homestay on 2nd Avenue (I run it 😊). Two AC rooms, breakfast included, very safe street. Call me anytime.', createdAt: now - 1.3 * D, baseScore: 19 }),
    res({ id: 'r8', postId: 'p4', authorId: 'u6', text: 'Second Thendral. My cousins stayed there in December and it was spotless.', createdAt: now - 1.1 * D, baseScore: 12 }),
    res({ id: 'r9', postId: 'p6', authorId: 'u7', text: 'Quick Fix Mobile Care on Arcot Road. 30 minutes for most models. (Full disclosure: it\'s my shop.)', createdAt: now - 2.5 * D, baseScore: 11 }),
    res({ id: 'r11', postId: 'p8', authorId: 'u5', text: 'Try Tambaram West, around Shanmugam Road. The station, the bus terminus and the market are all within a 10-minute walk. Rooms are about ₹6,000–9,000 a month.', createdAt: now - 4.5 * H, baseScore: 16 }),
    res({ id: 'r12', postId: 'p8', authorId: 'u1', text: 'Chromepet is a little cheaper and just one stop away on the same train line. The GST Road market has everything.', createdAt: now - 3 * H, baseScore: 7 }),
  ];

  const customerPhotos: CustomerPhoto[] = [];
  const enquiries: Enquiry[] = [];

  // News posted by locals. It may or may not be true: others vote True / Not true and comment.
  const nw = (n: Omit<NewsPost, 'votes'>): NewsPost => ({ ...n, votes: {} });
  const news: NewsPost[] = [
    nw({ id: 'n1', authorId: 'u1', topic: 'utilities', area: 'Ambattur', coords: { lat: 13.0982, lng: 80.1622 }, createdAt: now - 2 * H, baseTrue: 42, baseFalse: 3, text: 'Power cut in Ambattur Industrial Estate area tomorrow, 9 am to 2 pm, for line maintenance. Charge your phones and inverters tonight.' }),
    nw({ id: 'n2', authorId: 'u3', topic: 'traffic', area: 'Anna Nagar', coords: { lat: 13.085, lng: 80.2101 }, createdAt: now - 5 * H, baseTrue: 27, baseFalse: 2, text: 'Road work near the Anna Nagar roundtana this week. Traffic towards Koyambedu is being diverted through 2nd Avenue in the evenings.' }),
    nw({ id: 'n3', authorId: 'u6', topic: 'weather', area: 'Velachery', coords: { lat: 12.9791, lng: 80.2209 }, createdAt: now - 9 * H, baseTrue: 8, baseFalse: 6, text: 'Heavy rain expected tonight. The Velachery underpass may flood, so avoid it after 9 pm.' }),
    nw({ id: 'n4', authorId: 'u2', topic: 'events', area: 'Mylapore', coords: { lat: 13.0339, lng: 80.2697 }, createdAt: now - 1 * D, baseTrue: 19, baseFalse: 0, text: 'Free music evening on the steps of the Mylapore temple tank this Sunday from 6 pm. Classical and folk, by local artists.' }),
    nw({ id: 'n5', authorId: 'u4', topic: 'civic', area: 'Velachery', coords: { lat: 12.9791, lng: 80.2209 }, createdAt: now - 1.5 * D, baseTrue: 15, baseFalse: 1, text: 'New bus shelter is open on Velachery 100 Feet Road near the MRTS junction. The old stop opposite the mall is not used any more.' }),
    nw({ id: 'n6', authorId: 'u7', topic: 'health', area: 'Tambaram', coords: { lat: 12.9249, lng: 80.1172 }, createdAt: now - 2.5 * D, baseTrue: 3, baseFalse: 21, text: 'Heard that all medical shops in Tambaram will be closed this Friday because of a strike.' }),
  ];

  const nc = (c: Omit<NewsComment, 'votes'>): NewsComment => ({ ...c, votes: {} });
  const newsComments: NewsComment[] = [
    nc({ id: 'c1', newsId: 'n1', authorId: 'u5', text: 'True. I got the SMS from the electricity board for our connection too.', createdAt: now - 1.5 * H, baseScore: 18 }),
    nc({ id: 'c2', newsId: 'n1', authorId: 'u7', text: 'It is also listed on the electricity board website under scheduled shutdowns.', createdAt: now - 1 * H, baseScore: 11 }),
    nc({ id: 'c3', newsId: 'n2', authorId: 'u2', text: 'Yes, it took me 15 extra minutes at 7 pm yesterday.', createdAt: now - 4 * H, baseScore: 9 }),
    nc({ id: 'c4', newsId: 'n3', authorId: 'u4', text: 'The weather department only says moderate rain. Carry an umbrella, but no need to panic.', createdAt: now - 8 * H, baseScore: 14 }),
    nc({ id: 'c5', newsId: 'n6', authorId: 'u5', text: 'Not true. Only one association talked about it, and the shops near the bus terminus told me they will be open.', createdAt: now - 2.3 * D, baseScore: 25 }),
  ];

  return { users, businesses, posts, responses, customerPhotos, enquiries, news, newsComments };
}
