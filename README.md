# Local Guy: *Voice of the locals*

A social local-discovery app for Chennai: Yelp/JustDial-style business discovery, local news, and Ask-the-locals Q&A ranked by votes.

```
mobile/     Expo (React Native) app: Android & iOS
supabase/   Database schema (not applied yet)
```

## Run the app

```bash
cd mobile
npm install
npx expo start
```

Install **Expo Go** on your phone (Play Store / App Store) and scan the QR code. Your phone and computer must be on the same Wi-Fi.

**Demo mode:** data lives on the phone, and no SMS is sent. Use OTP **123456**.

## v0.1 features (confirmed)

| Tab | What it does |
|---|---|
| **News** (left) | Any verified user posts local news (e.g. a power cut tomorrow). Others vote **True / Not true** and comment; comments are voted too. Latest · Nearest · Most trusted, topic filters. A note from Vinnora warns that posts may or may not be true. |
| **Explore** (centre, opens first; live compass icon) | Greeting and area, search, **Ask the locals** box, categories + sub-categories, Loved near you, list your business, businesses ranked by verified votes or distance |
| **Profile** (right) | Profile, business status and enquiries, your questions, settings, admin approvals, log out, delete account |

**Ask the locals** (questions only) opens from the box on Explore: type a question, pick a topic and area, tap **Ask**; below are questions from locals (Near you · Top voted · Mine).

- **Sign-up:** mobile number → OTP → name, photo, area, interests. One account per number: an existing number signs in instead of creating a second account.
- **Ask the locals:** questions with answers sorted by votes (highest first). Upvote, downvote and share only.
- **Businesses:** name, category + sub-category, pinned GPS location, address, phone, hours, optional GSTIN and photos → admin approval (due within 3 days) → live on Explore. One verified vote per person, and owners can't vote for their own business.
- **Detailed categories:** e.g. Food → Chaat & street food, Biryani, Tiffin & South Indian… Explore filters by them, and search understands keywords ("panipuri" → Chaat).
- **Customer photos:** verified visitors add up to 5 photos per business (camera or gallery). The uploader or an admin can delete a photo.
- **Enquire / callback:** customers request a callback or ask a question, with a preferred time and explicit consent to share their number. Owners get an inbox (New · Contacted · Closed) with a one-tap call back. One open enquiry per customer per business.

## Not in v0.1
- Real OTP SMS and a backend: needs a Supabase project and an SMS provider (MSG91/Twilio; DLT registration in India).
- In-app map view: needs a development build (`expo-maps` isn't in Expo Go). Directions open Google Maps for now.
- Push notifications.
