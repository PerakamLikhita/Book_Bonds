import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Book from '../models/Book.js';
import Request from '../models/Request.js';
import Review from '../models/Review.js';
import Conversation, { buildParticipantKey } from '../models/Conversation.js';
import Message from '../models/Message.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DEMO_PASSWORD = 'Password@123';

const SEED_USERS = [
  {
    name: 'Ananya Rao',
    email: 'o210101@rguktong.ac.in',
    department: 'CSE',
    id: 'O210101',
    contact: '9848011101',
    year: 'E3 Sem 1',
    bio: 'Algorithms nerd who loves trading textbooks and speculative fiction after every semester.',
  },
  {
    name: 'Karthik Reddy',
    email: 'o210204@rguktong.ac.in',
    department: 'ECE',
    id: 'O210204',
    contact: '9848011102',
    year: 'E2 Sem 2',
    bio: 'Embedded systems enthusiast. Looking for clean GATE prep books and classic novels.',
  },
  {
    name: 'Meghana Devi',
    email: 'o200318@rguktong.ac.in',
    department: 'CSE',
    id: 'O200318',
    contact: '9848011103',
    year: 'E4 Sem 1',
    bio: 'Passing along my favourite E2/E3 textbooks and system design notes before placements.',
  },
  {
    name: 'Sai Teja',
    email: 'o220412@rguktong.ac.in',
    department: 'Mechanical',
    id: 'O220412',
    contact: '9848011104',
    year: 'E1 Sem 2',
    bio: 'Big fan of non-fiction biographies, history, and engineering drawing references.',
  },
  {
    name: 'Divya Sri',
    email: 'o210509@rguktong.ac.in',
    department: 'Civil',
    id: 'O210509',
    contact: '9848011105',
    year: 'E3 Sem 2',
    bio: 'Organising a mini hostel book-swap circle — always happy to donate finished novels.',
  },
];

const SEED_BOOKS = [
  {
    ownerEmail: 'o210101@rguktong.ac.in',
    title: 'Introduction to Algorithms (CLRS)',
    author: 'Thomas H. Cormen',
    isbn: '978-0262046305',
    subject: 'Design & Analysis of Algorithms',
    department: 'CSE',
    semester: 'E2 Sem 2',
    category: 'textbook',
    condition: 'like-new',
    listingType: 'sell',
    price: 450,
    description: 'Clean hardcover 3rd edition with almost no markings. Used for one semester only.',
  },
  {
    ownerEmail: 'o200318@rguktong.ac.in',
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz',
    isbn: '978-1119800361',
    subject: 'Operating Systems',
    department: 'CSE',
    semester: 'E3 Sem 1',
    category: 'textbook',
    condition: 'good',
    listingType: 'exchange',
    price: 0,
    exchangePreference: 'Computer Networks (Kurose & Ross) or Atomic Habits',
    description: 'Light pencil highlights in chapters 3–5. Binding is completely intact.',
  },
  {
    ownerEmail: 'o210204@rguktong.ac.in',
    title: 'Microelectronic Circuits',
    author: 'Adel S. Sedra & Kenneth C. Smith',
    isbn: '978-0190853464',
    subject: 'Analog Electronics',
    department: 'ECE',
    semester: 'E2 Sem 1',
    category: 'textbook',
    condition: 'good',
    listingType: 'sell',
    price: 380,
    description: 'Great condition for ECE core prep. Includes a few tidy sticky-note formula tabs.',
  },
  {
    ownerEmail: 'o210204@rguktong.ac.in',
    title: 'GATE ECE Previous Years Solved Papers',
    author: 'Made Easy Editorial',
    isbn: '978-9351475021',
    subject: 'Competitive Exams',
    department: 'ECE',
    semester: 'E4',
    category: 'exam-prep',
    condition: 'like-new',
    listingType: 'exchange',
    price: 0,
    exchangePreference: 'Signals & Systems reference or fiction paperback',
    description: '2025 edition, completely unmarked solutions booklet. Ideal for final-year prep.',
  },
  {
    ownerEmail: 'o210101@rguktong.ac.in',
    title: 'The Alchemist',
    author: 'Paulo Coelho',
    isbn: '978-0062315007',
    subject: 'Leisure Reading',
    department: 'General',
    semester: '',
    category: 'fiction',
    condition: 'like-new',
    listingType: 'donate',
    price: 0,
    description: 'One of my favourite quick reads — happy to pass it on to someone who has not read it yet.',
  },
  {
    ownerEmail: 'o200318@rguktong.ac.in',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '978-0132350884',
    subject: 'Software Engineering',
    department: 'CSE',
    semester: 'E3 Sem 2',
    category: 'reference',
    condition: 'new',
    listingType: 'sell',
    price: 320,
    description: 'Received an extra copy as a gift. Never read, crisp pages.',
  },
  {
    ownerEmail: 'o220412@rguktong.ac.in',
    title: 'Engineering Mechanics: Statics',
    author: 'R. C. Hibbeler',
    isbn: '978-0133918922',
    subject: 'Engineering Mechanics',
    department: 'Mechanical',
    semester: 'E1 Sem 2',
    category: 'textbook',
    condition: 'good',
    listingType: 'sell',
    price: 300,
    description: 'Very helpful numerical examples. Minor cover wear from backpack travel.',
  },
  {
    ownerEmail: 'o220412@rguktong.ac.in',
    title: 'Wings of Fire',
    author: 'A. P. J. Abdul Kalam',
    isbn: '978-8173711466',
    subject: 'Biography',
    department: 'General',
    semester: '',
    category: 'non-fiction',
    condition: 'like-new',
    listingType: 'exchange',
    price: 0,
    exchangePreference: 'Sapiens or The Psychology of Money',
    description: 'Inspiring autobiography in spotless paperback condition.',
  },
  {
    ownerEmail: 'o210509@rguktong.ac.in',
    title: 'Strength of Materials',
    author: 'R. K. Bansal',
    isbn: '978-8131808146',
    subject: 'Structural Mechanics',
    department: 'Civil',
    semester: 'E2 Sem 1',
    category: 'textbook',
    condition: 'fair',
    listingType: 'donate',
    price: 0,
    description: 'Used heavily for two exams with neat worked-out notes in the margins. Free for juniors!',
  },
  {
    ownerEmail: 'o210509@rguktong.ac.in',
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '978-1847941831',
    subject: 'Self-Improvement',
    department: 'General',
    semester: '',
    category: 'non-fiction',
    condition: 'like-new',
    listingType: 'sell',
    price: 220,
    description: 'Read once carefully, no creases on the spine. Pickup near library courtyard.',
  },
  {
    ownerEmail: 'o200318@rguktong.ac.in',
    title: 'Database System Concepts',
    author: 'Henry F. Korth',
    isbn: '978-0078022159',
    subject: 'DBMS',
    department: 'CSE',
    semester: 'E2 Sem 2',
    category: 'textbook',
    condition: 'good',
    listingType: 'sell',
    price: 360,
    description: 'Covers SQL, normalization, and transactions clearly. Great for mid-sems & interviews.',
  },
  {
    ownerEmail: 'o210509@rguktong.ac.in',
    title: 'The Midnight Library',
    author: 'Matt Haig',
    isbn: '978-1786892737',
    subject: 'Contemporary Fiction',
    department: 'General',
    semester: '',
    category: 'fiction',
    condition: 'new',
    listingType: 'exchange',
    price: 0,
    exchangePreference: 'Any thriller or mystery novel',
    description: 'Bought last month and finished in a weekend. Open to swapping for another great read.',
  },
];

async function runSeed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing in Book_Bonds_backend/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);
  const usersByEmail = new Map();
  let createdUsers = 0;

  for (const data of SEED_USERS) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create({
        ...data,
        password: hashedPassword,
      });
      createdUsers += 1;
    }
    usersByEmail.set(data.email, user);
  }

  const booksByTitle = new Map();
  let createdBooks = 0;

  for (const item of SEED_BOOKS) {
    const owner = usersByEmail.get(item.ownerEmail);
    let book = await Book.findOne({ owner: owner._id, title: item.title });
    if (!book) {
      const { ownerEmail: _ignored, ...bookData } = item;
      book = await Book.create({
        ...bookData,
        owner: owner._id,
        status: 'available',
      });
      createdBooks += 1;
    }
    booksByTitle.set(item.title, book);
  }

  const ananya = usersByEmail.get('o210101@rguktong.ac.in');
  const karthik = usersByEmail.get('o210204@rguktong.ac.in');
  const meghana = usersByEmail.get('o200318@rguktong.ac.in');
  const sai = usersByEmail.get('o220412@rguktong.ac.in');
  const divya = usersByEmail.get('o210509@rguktong.ac.in');

  // Seed wishlist items safely
  const wishlistMap = [
    [ananya, ['Atomic Habits', 'The Midnight Library']],
    [karthik, ['Clean Code', 'Introduction to Algorithms (CLRS)']],
    [sai, ['The Alchemist', 'Clean Code']],
  ];
  for (const [user, titles] of wishlistMap) {
    const targetIds = titles.map((t) => booksByTitle.get(t)?._id).filter(Boolean);
    const existingSet = new Set((user.wishlist || []).map((id) => String(id)));
    let changed = false;
    for (const id of targetIds) {
      if (!existingSet.has(String(id))) {
        user.wishlist.push(id);
        changed = true;
      }
    }
    if (changed) await user.save();
  }

  // Seed 1 pending exchange request: Karthik -> Meghana's OS book offering GATE ECE book
  const osBook = booksByTitle.get('Operating System Concepts');
  const gateBook = booksByTitle.get('GATE ECE Previous Years Solved Papers');
  if (osBook && gateBook) {
    const existingPending = await Request.findOne({
      book: osBook._id,
      requester: karthik._id,
    });
    if (!existingPending) {
      await Request.create({
        book: osBook._id,
        owner: meghana._id,
        requester: karthik._id,
        requestType: 'exchange',
        offeredBook: gateBook._id,
        message: 'Hi Meghana! Happy to trade my unmarked GATE ECE book for Operating System Concepts.',
        status: 'pending',
      });
    }
  }

  // Seed 1 completed exchange request + reviews so ratings display nicely
  const wingsBook = booksByTitle.get('Wings of Fire');
  if (wingsBook) {
    let completedReq = await Request.findOne({
      book: wingsBook._id,
      requester: divya._id,
    });
    if (!completedReq) {
      completedReq = await Request.create({
        book: wingsBook._id,
        owner: sai._id,
        requester: divya._id,
        requestType: 'exchange',
        message: 'Would love to swap this after Friday lab!',
        responseNote: 'Great meetup near the canteen — enjoy the read!',
        status: 'completed',
      });
    }

    const seedReviews = [
      {
        request: completedReq._id,
        reviewer: divya._id,
        reviewee: sai._id,
        rating: 5,
        comment: 'Book was in spotless condition and Sai was super punctual!',
      },
      {
        request: completedReq._id,
        reviewer: sai._id,
        reviewee: divya._id,
        rating: 5,
        comment: 'Smooth and friendly swap — would gladly exchange books again.',
      },
    ];
    for (const rev of seedReviews) {
      const exists = await Review.findOne({ request: rev.request, reviewer: rev.reviewer });
      if (!exists) {
        await Review.create(rev);
      }
    }

    // Recalculate ratings for Sai & Divya
    for (const target of [sai, divya]) {
      const stats = await Review.aggregate([
        { $match: { reviewee: target._id } },
        { $group: { _id: '$reviewee', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      target.ratingAvg = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
      target.ratingCount = stats[0] ? stats[0].count : 0;
      await target.save();
    }
  }

  // Seed 1 sample chat conversation between Ananya & Meghana about Clean Code
  const cleanCode = booksByTitle.get('Clean Code');
  if (cleanCode) {
    const key = buildParticipantKey(ananya._id, meghana._id, cleanCode._id);
    let conv = await Conversation.findOne({ participantKey: key });
    if (!conv) {
      const sorted = [String(ananya._id), String(meghana._id)].sort();
      conv = await Conversation.create({
        participants: sorted,
        participantKey: key,
        book: cleanCode._id,
        lastMessageText: 'Yes! I can bring it to the central library around 5 PM.',
        lastMessageAt: new Date(),
        lastSender: meghana._id,
        unreadCounts: new Map([
          [String(ananya._id), 1],
          [String(meghana._id), 0],
        ]),
      });

      const msgs = [
        { sender: ananya._id, text: 'Hi Meghana! Is Clean Code still available?', readBy: [ananya._id, meghana._id] },
        { sender: meghana._id, text: 'Yes! I can bring it to the central library around 5 PM.', readBy: [meghana._id] },
      ];
      for (const m of msgs) {
        await Message.create({
          conversation: conv._id,
          sender: m.sender,
          text: m.text,
          readBy: m.readBy,
        });
      }
    }
  }

  console.log(`Seed complete: +${createdUsers} users, +${createdBooks} books (idempotent).`);
  console.log('\nDemo accounts (all use password: ' + DEMO_PASSWORD + '):');
  for (const u of SEED_USERS) {
    console.log(`  - ${u.name} (${u.department}): ${u.email}`);
  }

  await mongoose.disconnect();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
