import { mutation } from "./_generated/server";
import { v } from "convex/values";

export const clearAllData = mutation({
  args: {},
  handler: async (ctx) => {
    const tables = ["trips", "bookings", "payments", "waitlist", "users"] as const;
    for (const table of tables) {
      const docs = await ctx.db.query(table).collect();
      for (const doc of docs) {
        await ctx.db.delete(doc._id);
      }
    }
    return { message: "All data cleared" };
  },
});

export const seedDemoData = mutation({
  args: {},
  handler: async (ctx) => {
    const existingTrips = await ctx.db.query("trips").collect();
    if (existingTrips.length > 0) {
      return { message: "Demo data already exists", tripIds: existingTrips.map(t => t._id) };
    }

    const now = Date.now();
    const DAY = 24 * 60 * 60 * 1000;

    const demoUser = await ctx.db.insert("users", {
      name: "TripRival",
      email: "hello@triprival.in",
      phone: "9876543210",
      role: "organizer",
      clerkId: "demo_organizer",
    });

    const tripIds: string[] = [];

    // ─── BACHELOR TRIPS ─────────────────────────────────────────

    tripIds.push((await ctx.db.insert("trips", {
      title: "Kasol-Kheerganga Weekend Escape",
      destination: "Kasol, Himachal Pradesh",
      region: "himachal",
      category: "bachelor",
      description: "The OG bachelor trip. Riverside camps, Israeli café hopping, a trek to Kheerganga hot springs at 3,000m, and nights under a sky full of stars. Pack light, trek hard, chill harder.",
      startDate: now + 15 * DAY,
      endDate: now + 18 * DAY,
      totalSeats: 30,
      availableSeats: 22,
      pricePerSeat: 549900,
      depositAmount: 199900,
      imageUrl: "https://images.unsplash.com/photo-1486911278844-a81c5267e227?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Kasol", description: "Overnight AC Tempo Traveller from ISBT Kashmere Gate. Pickups at Majnu Ka Tilla. Breakfast halt at Karnal." },
        { day: 2, title: "Kasol Exploration", description: "Morning arrival. Riverside camp check-in. Explore the village, Israeli cafés, and Chalal trek along the Parvati river." },
        { day: 3, title: "Kheerganga Trek", description: "8km trek through pine forests to natural hot springs at 3,000m. Camp overnight under the clearest skies you've seen." },
        { day: 4, title: "Return to Delhi", description: "Morning at hot springs. Descent to Kasol. Lunch and departure. Overnight drive back." },
      ],
      inclusions: ["AC Tempo Traveller (Delhi-Kasol-Delhi)", "3 nights riverside camping", "All meals (breakfast, lunch, dinner)", "Kheerganga trek guide", "Bonfire + music night", "First aid kit"],
      exclusions: ["Any personal expenses", "Adventure activities beyond itinerary", "Travel insurance", "5% GST"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Bir-Billing Paragliding & Camping",
      destination: "Bir, Himachal Pradesh",
      region: "himachal",
      category: "bachelor",
      description: "India's paragliving capital. Soar 8,000ft above the Billing valley, camp in tea gardens, café-hop in Bir's Tibetan colony. Adrenaline + chill in one trip.",
      startDate: now + 22 * DAY,
      endDate: now + 25 * DAY,
      totalSeats: 20,
      availableSeats: 14,
      pricePerSeat: 799900,
      depositAmount: 249900,
      imageUrl: "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Bir", description: "Overnight Volvo from Delhi. Arrive Bir by afternoon. Check into tea garden campsite. Evening bonfire." },
        { day: 2, title: "Paragliding Day", description: "Drive to Billing (2,400m). Tandem paragliding with 30-min flight. Afternoon café hopping in Bir's Tibetan colony." },
        { day: 3, title: "Explore & Chill", description: "Optional: mountain biking (₹800), meditation at Deer Park Institute, or trek to Rajgundha village. Evening sunset from campsite." },
        { day: 4, title: "Return to Delhi", description: "Lazy breakfast. Depart for Delhi by Volvo." },
      ],
      inclusions: ["Delhi-Bir-Delhi Volvo", "3 nights campsite stay", "All meals (breakfast, lunch, dinner)", "Tandem paragliding (30-min flight)", "Camp bonfire", "Trek guide"],
      exclusions: ["Photos/video of paragliding (₹500 extra)", "Mountain biking (₹800 optional)", "Personal expenses", "5% GST"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Rishikesh Rafting & Camp Weekend",
      destination: "Rishikesh, Uttarakhand",
      region: "uttarakhand",
      category: "bachelor",
      description: "24km white-water rafting on the Ganges, riverside camping, bungee jumping, café culture, and the most lit weekend of your life. The trip that turned Rishikesh from pilgrimage town into adventure capital.",
      startDate: now + 10 * DAY,
      endDate: now + 12 * DAY,
      totalSeats: 40,
      availableSeats: 28,
      pricePerSeat: 449900,
      depositAmount: 149900,
      imageUrl: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Rishikesh", description: "Morning drive (5-6 hrs). Arrive by 2pm. Camp check-in, beach volleyball, evening bonfire by the river." },
        { day: 2, title: "Rafting Day", description: "24km rafting stretch (Shivpuri to Rishikesh). Grade III+ rapids. Cliff jumping at Bollywood point. Return to camp for bonfire night." },
        { day: 3, title: "Adventure + Departure", description: "Morning: optional bungee (₹3,500) or café hopping at Lakshman Jhula. Afternoon departure to Delhi." },
      ],
      inclusions: ["Delhi-Rishikesh-Delhi Tempo Traveller", "2 nights beach camp", "All meals", "24km rafting + guide", "Cliff jumping", "Bonfire + music", "Body surfing"],
      exclusions: ["Bungee jumping (₹3,500 optional)", "Flying fox (₹1,500 optional)", "Personal expenses", "5% GST"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Chopta-Tungnath Himalayan Trek",
      destination: "Chopta, Uttarakhand",
      region: "uttarakhand",
      category: "bachelor",
      description: "Mini Switzerland of India — and it's not just a tagline. Meadows stretching to the horizon, the world's highest Shiva temple at Tungnath, and stars so bright you'll forget screens exist. The trip your college group will never stop talking about.",
      startDate: now + 18 * DAY,
      endDate: now + 21 * DAY,
      totalSeats: 25,
      availableSeats: 17,
      pricePerSeat: 649900,
      depositAmount: 199900,
      imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Chopta", description: "Overnight AC Tempo Traveller. Pickups at ISBT & Majnu Ka Tilla. Breakfast halt at Haridwar." },
        { day: 2, title: "Chopta Meadows", description: "Arrive by afternoon. Grasslands at 2,680m. Evening bonfire under a billion stars. Acclimatization walk." },
        { day: 3, title: "Tungnath & Chandrashila", description: "Trek to Tungnath Temple (3,680m, highest Shiva temple in the world). Optional: Chandrashila summit (4,000m) for 360° Himalayan views. Return to camp." },
        { day: 4, title: "Return to Delhi", description: "Morning at Deoriatal lake (optional). Depart for Delhi." },
      ],
      inclusions: ["AC Tempo Traveller (Delhi-Chopta-Delhi)", "3 nights camping/guesthouse", "All meals", "Tungnath trek guide", "Bonfire night", "First aid + sleeping bags"],
      exclusions: ["Personal trekking gear (jackets, shoes)", "Deoriatal trek (₹500 optional)", "Travel insurance", "5% GST"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Jibhi-Tirthan Hidden Valley Escape",
      destination: "Jibhi, Himachal Pradesh",
      region: "himachal",
      category: "bachelor",
      description: "For the squad that's done the mainstream trips. Jibhi is a hidden gem — waterfalls, cedar forests, trout fishing, and zero tourist crowd. The 'I discovered this before it was cool' trip.",
      startDate: now + 20 * DAY,
      endDate: now + 23 * DAY,
      totalSeats: 15,
      availableSeats: 9,
      pricePerSeat: 699900,
      depositAmount: 199900,
      imageUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Jibhi", description: "Overnight drive via Aut tunnel. Arrive by afternoon. Check into riverside homestay." },
        { day: 2, title: "Jibhi Waterfall & Chaini Fort", description: "Short trek to Jibhi waterfall. Visit ancient Chaini Fort (1,500yr old). Trout fishing in the Tirthan river." },
        { day: 3, title: "Sereolsar Lake Trek", description: "5km trek through cedar forests to Sereolsar Lake at 3,100m. Packed lunch by the lake." },
        { day: 4, title: "Return", description: "Morning chill by the river. Depart for Delhi." },
      ],
      inclusions: ["Delhi-Jibhi-Delhi Tempo Traveller", "3 nights homestay", "All meals", "Trek guide", "Bonfire by river"],
      exclusions: ["Trout fishing permit (₹500)", "Personal expenses", "5% GST"],
    })));

    // ─── CORPORATE TRIPS ─────────────────────────────────────────

    tripIds.push((await ctx.db.insert("trips", {
      title: "Mussoorie Corporate Retreat",
      destination: "Mussoorie, Uttarakhand",
      region: "uttarakhand",
      category: "corporate",
      description: "Get your team out of the office and into the hills. Strategy sessions with mountain views, team-building on the Kempty Falls trail, and evenings at Gun Hill. Productivity goes up when the air is fresh.",
      startDate: now + 40 * DAY,
      endDate: now + 43 * DAY,
      totalSeats: 30,
      availableSeats: 25,
      pricePerSeat: 1299900,
      depositAmount: 399900,
      imageUrl: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Mussoorie", description: "Morning Tempo Traveller pickup from office. 6hr drive. Afternoon: check-in, evening Mall Road walk." },
        { day: 2, title: "Strategy + Team Building", description: "Morning: 3-hour strategy session (conference room with mountain views). Afternoon: Kempty Falls + team activities. Evening: bonfire + team dinner." },
        { day: 3, title: "Gun Hill + Departure", description: "Morning: Cable car to Gun Hill (second highest point). Team photo with Doon Valley backdrop. Afternoon: depart for Delhi." },
      ],
      inclusions: ["Delhi-Mussoorie-Delhi AC Tempo Traveller", "2 nights resort (double occupancy)", "All meals + evening snacks", "Conference room with projector", "Team building activities", "Kempty Falls visit", "Gun Hill cable car"],
      exclusions: ["Bar/beverages", "Personal expenses", "18% GST (corporate)"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Rishikesh Team Offsite",
      destination: "Rishikesh, Uttarakhand",
      region: "uttarakhand",
      category: "corporate",
      description: "The most popular corporate offsite in India. Rafting builds trust better than any workshop. Beach camps, Ganga Aarti, and evening team dinners by the river. Your team will talk about this trip for months.",
      startDate: now + 50 * DAY,
      endDate: now + 53 * DAY,
      totalSeats: 25,
      availableSeats: 18,
      pricePerSeat: 999900,
      depositAmount: 299900,
      imageUrl: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Rishikesh", description: "Morning Tempo Traveller from office. Arrive by 2pm. Beach camp check-in. Evening Ganga Aarti at Triveni Ghat." },
        { day: 2, title: "Rafting + Team Building", description: "16km rafting stretch with team challenges at each rapid. Beach volleyball. Evening bonfire + team games." },
        { day: 3, title: "Yoga + Departure", description: "Morning yoga session by the river. Optional: kayaking (₹1,500). Afternoon: depart for Delhi." },
      ],
      inclusions: ["Delhi-Rishikesh-Delhi Tempo Traveller", "2 nights beach camp", "All meals + evening snacks", "16km rafting", "Yoga session", "Beach volleyball + team games", "Ganga Aarti visit"],
      exclusions: ["Kayaking (₹1,500 optional)", "Bungee jumping (₹3,500 optional)", "Bar/beverages", "18% GST (corporate)"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Dharamshala-McLeodganj Workation",
      destination: "Dharamshala, Himachal Pradesh",
      region: "himachal",
      category: "corporate",
      description: "Work from the mountains — literally. Mornings for deep work with Dhauladhar views, afternoons for Triund treks and café sessions. Team bonding, the mountain way.",
      startDate: now + 55 * DAY,
      endDate: now + 59 * DAY,
      totalSeats: 20,
      availableSeats: 15,
      pricePerSeat: 1999900,
      depositAmount: 599900,
      imageUrl: "https://images.unsplash.com/photo-1580619305218-8423a7ef79b4?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Arrival & Setup", description: "Morning flight to Dharamshala (or overnight Volvo). Check into resort. Afternoon: team welcome dinner with mountain views." },
        { day: 2, title: "Work + Explore", description: "Morning: focused work block (4hrs) with high-speed WiFi. Afternoon: McLeodganj market, Dalai Lama temple, sunset point." },
        { day: 3, title: "Triund Trek Day", description: "Full-day Triund trek (9km, moderate). Packed lunch at 2,800m. Team photo at the top. Return by evening." },
        { day: 4, title: "Final Work Block + Departure", description: "Morning: 3-hour wrap session. Afternoon: depart (flight or Volvo)." },
      ],
      inclusions: ["Dharamshala airport transfers / Volvo options", "4 nights resort (single/double)", "Breakfast + dinner daily", "High-speed WiFi + conference room", "Triund trek with guide", "Dalai Lama temple visit", "Team dinner on Day 1"],
      exclusions: ["Flights/Volvo (separate pricing available)", "Lunch (3 days)", "Bar/beverages", "18% GST (corporate)"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Chakrata Off-Grid Team Retreat",
      destination: "Chakrata, Uttarakhand",
      region: "uttarakhand",
      category: "corporate",
      description: "No network. No distractions. Just your team and the Himalayas. Waterfall rappelling, cedar forest hikes, and silent nights under a billion stars. For teams that want to go beyond the usual.",
      startDate: now + 45 * DAY,
      endDate: now + 48 * DAY,
      totalSeats: 20,
      availableSeats: 16,
      pricePerSeat: 1599900,
      depositAmount: 499900,
      imageUrl: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Dehradun → Chakrata", description: "Drive from Dehradun (3.5hrs through tiger reserve). Arrive at eco-lodge. Evening bonfire + team dinner." },
        { day: 2, title: "Adventure Day", description: "Morning: Tiger Falls trek (2km). Afternoon: rappelling at Kimona Falls. Evening: stargazing session (no light pollution)." },
        { day: 3, title: "Deobhand + Departure", description: "Morning: Deobhand cedar forest walk. Noon: check-out. Drive back to Dehradun." },
      ],
      inclusions: ["Dehradun-Chakrata-Dehradun transport", "2 nights eco-lodge", "All meals", "Tiger Falls trek", "Rappelling session", "Stargazing (telescope provided)", "Team facilitator"],
      exclusions: ["Dehradun travel (flight/train)", "Bar/beverages", "18% GST (corporate)"],
    })));

    // ─── MIXED (Bachelor + Corporate friendly) ───────────────────

    tripIds.push((await ctx.db.insert("trips", {
      title: "Manali — The Classic Squad Trip",
      destination: "Manali, Himachal Pradesh",
      region: "himachal",
      category: "mixed",
      description: "Snow-capped mountains, Solang Valley adventures, Old Manali cafés, and that one trip photo that becomes your profile pic for the next year. The definitive group trip.",
      startDate: now + 30 * DAY,
      endDate: now + 35 * DAY,
      totalSeats: 35,
      availableSeats: 20,
      pricePerSeat: 1499900,
      depositAmount: 499900,
      imageUrl: "https://images.unsplash.com/photo-1510797215324-95aa89f43c33?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Manali", description: "Overnight AC Volvo from ISBT. Scenic route through Chandigarh, Bilaspur." },
        { day: 2, title: "Arrival & Explore", description: "Morning arrival. Check-in. Explore Mall Road, Hadimba Temple. Evening bonfire." },
        { day: 3, title: "Solang Valley", description: "Paragliding, ATV rides, zorbing, rope-way (seasonal). Snow activities in winter." },
        { day: 4, title: "Old Manali Day", description: "Café hopping, river-side chilling, Naggar Castle visit. Night: live music at a café." },
        { day: 5, title: "Departure", description: "Morning breakfast. Volvo back to Delhi." },
      ],
      inclusions: ["Delhi-Manali-Delhi AC Volvo", "4 nights hotel stay (triple sharing)", "Breakfast + dinner daily", "Solang Valley activities (paragliding extra)", "Bonfire nights", "Local sightseeing"],
      exclusions: ["Paragliding (₹1,500-2,000 optional)", "Lunch on travel days", "Personal expenses", "5% GST"],
    })));

    tripIds.push((await ctx.db.insert("trips", {
      title: "Mukteshwar Mountain Escape",
      destination: "Mukteshwar, Uttarakhand",
      region: "uttarakhand",
      category: "mixed",
      description: "Perched at 7,500ft, Mukteshwar offers Himalayan sunrises, apple orchards, and silence that heals. Perfect for small groups who want luxury without the Mussoorie crowds. The 'I didn't know this existed' trip.",
      startDate: now + 25 * DAY,
      endDate: now + 28 * DAY,
      totalSeats: 16,
      availableSeats: 10,
      pricePerSeat: 899900,
      depositAmount: 299900,
      imageUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Mukteshwar", description: "Morning drive (7hrs) via Haldwani. Arrive by evening. Check into mountain-view cottage." },
        { day: 2, title: "Explore Mukteshwar", description: "Morning: sunrise from Mukteshwar temple. Afternoon: Chauli Ki Jali viewpoint, apple orchard walk. Evening bonfire." },
        { day: 3, title: "Bhalu Gaad Waterfall", description: "Trek to Bhalu Gaad waterfall (4km). Packed lunch by the falls. Return for sunset views." },
        { day: 4, title: "Departure", description: "Morning yoga session. Breakfast. Drive back to Delhi." },
      ],
      inclusions: ["Delhi-Mukteshwar-Delhi Tempo Traveller", "3 nights cottage stay", "All meals", "Trek guide", "Bonfire nights", "Yoga session"],
      exclusions: ["Personal expenses", "Adventure activities beyond itinerary", "5% GST"],
    })));

    // ─── SOLD OUT (Waitlist only) ─────────────────────────────────

    tripIds.push((await ctx.db.insert("trips", {
      title: "Spiti Valley Expedition",
      destination: "Spiti, Himachal Pradesh",
      region: "himachal",
      category: "bachelor",
      description: "The road trip of a lifetime. Monasteries perched on cliffs, the moon lake of Chandratal, the highest post office in the world, and landscapes that don't look real. 8 days that redefine 'adventure'.",
      startDate: now + 60 * DAY,
      endDate: now + 68 * DAY,
      totalSeats: 12,
      availableSeats: 0,
      pricePerSeat: 2499900,
      depositAmount: 799900,
      imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80&auto=format&fit=crop",
      status: "open",
      createdBy: demoUser,
      itinerary: [
        { day: 1, title: "Delhi → Manali", description: "Overnight AC Volvo from Delhi. Arrive Manali." },
        { day: 2, title: "Manali → Kaza", description: "Drive through Rohtang Pass & Kunzum Pass. Enter Spiti valley." },
        { day: 3, title: "Kaza & Key Monastery", description: "Visit Key Monastery (1,000yr old). Explore Kaza town." },
        { day: 4, title: "Hikkim, Langza, Komic", description: "World's highest post office (Hikkim), fossil village (Langza), highest village (Komic)." },
        { day: 5, title: "Chandratal Lake", description: "Drive to Chandratal (Moon Lake). Camp by the lake at 4,300m." },
        { day: 6, title: "Chandratal → Manali", description: "Morning at the lake. Drive back to Manali via Kunzum Pass." },
        { day: 7, title: "Manali Rest Day", description: "Explore Old Manali, café hopping." },
        { day: 8, title: "Return to Delhi", description: "Overnight Volvo back to Delhi." },
      ],
      inclusions: ["Delhi-Manali-Delhi AC Volvo", "Manali-Kaza-Manali Tempo Traveller", "7 nights accommodation (camps + hotels)", "Breakfast + dinner daily", "Inner line permits", "Experienced trip leader", "First aid + oxygen cylinder"],
      exclusions: ["Lunch (not included on travel days)", "Any adventure activities beyond itinerary", "Camera fees at monasteries", "5% GST"],
    })));

    return { message: "TripRival demo data seeded!", tripIds };
  },
});