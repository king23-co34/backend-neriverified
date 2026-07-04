/**
 * Seed script — populates sample properties & blog posts (matching the
 * frontend's placeholder/demo content) so the API returns real data
 * immediately during frontend integration.
 *
 * Usage:
 *   npm run seed            # insert sample data
 *   npm run seed:destroy    # remove all properties & blog posts
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Property = require('../models/Property');
const BlogPost = require('../models/BlogPost');
const User = require('../models/User');
const bootstrapAdmin = require('./bootstrapAdmin');

const sampleProperties = [
  {
    name: 'Presidential Suite — CBD',
    area: 'Central Business District',
    address: 'Presidential Boulevard, CBD, Abuja',
    type: '2-Bedroom, Fully Furnished',
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 4,
    description:
      'A fully furnished, verified apartment set inside a private gated compound on Presidential Boulevard, Abuja — walking distance to the CBD. Marble finishes, a fitted kitchen and a calm living space built for business and leisure stays alike.',
    pricePerNight: 65000,
    pricePerMonth: 950000,
    amenities: ['Gated & CCTV', '24hr power', 'Fitted kitchen', 'Free WiFi', 'Private parking'],
    images: ['https://images.unsplash.com/photo-1750639258774-9a714379a093?fm=jpg&q=80&w=1400&auto=format&fit=crop'],
    isFeatured: true,
    status: 'published'
  },
  {
    name: 'Maitama Garden Apartment',
    area: 'Maitama',
    type: '1-Bedroom, Fully Furnished',
    bedrooms: 1,
    bathrooms: 1,
    maxGuests: 2,
    description: 'A quiet, fully furnished apartment in a residential Maitama estate, ideal for calm extended stays.',
    pricePerNight: 48000,
    pricePerMonth: 720000,
    amenities: ['Quiet residential estate', '24hr power', 'Free WiFi', 'Parking'],
    status: 'published'
  },
  {
    name: 'Wuse II Executive Flat',
    area: 'Wuse II',
    type: '1-Bedroom, Fully Furnished',
    bedrooms: 1,
    bathrooms: 1,
    maxGuests: 2,
    description: 'Executive flat close to Wuse II shopping malls and restaurants, fully furnished and gated.',
    pricePerNight: 42000,
    pricePerMonth: 650000,
    amenities: ['Close to shopping malls', 'Gated compound', 'Free WiFi'],
    status: 'published'
  },
  {
    name: 'Asokoro Diplomatic Apartment',
    area: 'Asokoro',
    type: '3-Bedroom, Fully Furnished',
    bedrooms: 3,
    bathrooms: 3,
    maxGuests: 6,
    description: 'A spacious diplomatic-zone apartment with backup power and an optional housekeeping service.',
    pricePerNight: 95000,
    pricePerMonth: 1350000,
    amenities: ['Diplomatic zone', 'Backup generator', 'Housekeeping option'],
    status: 'published'
  },
  {
    name: 'Garki Comfort Studio',
    area: 'Garki',
    type: 'Studio, Fully Furnished',
    bedrooms: 0,
    bathrooms: 1,
    maxGuests: 2,
    description: 'A budget-friendly studio apartment in Garki with steady power and free WiFi.',
    pricePerNight: 32000,
    pricePerMonth: 480000,
    amenities: ['Budget-friendly', '24hr power', 'Free WiFi'],
    status: 'published'
  }
];

const samplePosts = [
  {
    title: 'How to Choose a Verified Short Let Apartment in Abuja',
    excerpt: 'The exact checklist to avoid unsafe or misrepresented listings when booking short-term apartments in Abuja.',
    content:
      'When booking a short let in Abuja, always confirm gate security, ask for recent interior photos, verify steady power supply, and check reviews from previous guests. Neristay physically inspects every apartment before listing it.',
    category: 'Guides',
    isPublished: true
  },
  {
    title: 'Best Areas for Short Let Apartments Near Abuja CBD',
    excerpt: 'A breakdown of Abuja neighbourhoods for business, relocation and medical-visit stays.',
    content:
      'Central Business District offers proximity to offices and government buildings. Maitama and Asokoro are quieter, upscale diplomatic areas. Wuse and Garki offer good value close to shopping and transport links.',
    category: 'Location',
    isPublished: true
  },
  {
    title: "Short Let vs Hotel in Abuja: What's Actually Cheaper?",
    excerpt: 'Comparing nightly rates, space and amenities so you can pick the right stay for your trip.',
    content:
      'For stays longer than 3-4 nights, short lets typically offer more space and a full kitchen at a comparable or lower nightly rate than an equivalent hotel room, especially with weekly and monthly discounts.',
    category: 'Costs',
    isPublished: true
  }
];

async function seed() {
  await connectDB();
  await bootstrapAdmin();

  const destroy = process.argv.includes('--destroy');

  if (destroy) {
    await Property.deleteMany({});
    await BlogPost.deleteMany({});
    console.log('All properties and blog posts removed.');
    await mongoose.connection.close();
    process.exit(0);
  }

  const admin = await User.findOne({ role: 'admin' });

  await Property.deleteMany({});
  await Property.insertMany(sampleProperties.map((p) => ({ ...p, createdBy: admin ? admin._id : undefined })));
  console.log(`Inserted ${sampleProperties.length} sample properties.`);

  await BlogPost.deleteMany({});
  await BlogPost.insertMany(
    samplePosts.map((p) => ({ ...p, author: admin ? admin._id : undefined, publishedAt: new Date() }))
  );
  console.log(`Inserted ${samplePosts.length} sample blog posts.`);

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
