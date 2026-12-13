import type { CreateBookInput } from '../src/validation/book.schemas.js';

export interface SeedBook extends CreateBookInput {
  /** File name inside seed/covers. */
  cover: string;
}

/** Demo catalogue. Fees are in cents and must lie within the range set in the environment. */
export const SEED_BOOKS: SeedBook[] = [
  // Novels
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    description:
      'Elizabeth Bennet and the proud Mr Darcy misjudge each other from their first meeting, and both have to change before they can be honest about their feelings.',
    category: 'Fiction',
    rentalFeeCents: 25_000,
    copies: [
      { format: 'Paperback', count: 4 },
      { format: 'E-Book', count: 5 },
    ],
    cover: 'pride-and-prejudice.jpg',
  },
  {
    title: 'Nineteen Eighty-Four',
    author: 'George Orwell',
    description:
      'Winston Smith rewrites history for a government that watches everyone, until he begins to keep a secret diary and dares to think for himself.',
    category: 'Fiction',
    rentalFeeCents: 27_000,
    copies: [
      { format: 'Hardcover', count: 1 },
      { format: 'Paperback', count: 3 },
      { format: 'E-Book', count: 5 },
    ],
    cover: 'nineteen-eighty-four.jpg',
  },
  {
    title: 'Things Fall Apart',
    author: 'Chinua Achebe',
    description:
      'Okonkwo, a respected man in an Igbo village, sees his world change when missionaries and colonial rule arrive in Nigeria.',
    category: 'Fiction',
    rentalFeeCents: 25_000,
    copies: [{ format: 'Paperback', count: 3 }],
    cover: 'things-fall-apart.jpg',
  },
  {
    title: 'The Alchemist',
    author: 'Paulo Coelho',
    description:
      'A young shepherd leaves Spain to look for treasure near the pyramids and learns to pay attention to what he truly wants.',
    category: 'Fiction',
    rentalFeeCents: 26_000,
    copies: [
      { format: 'Paperback', count: 4 },
      { format: 'E-Book', count: 4 },
    ],
    cover: 'the-alchemist.jpg',
  },
  {
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    description:
      'Scout Finch grows up in a small Alabama town while her father defends a Black man who is accused of a crime he did not commit.',
    category: 'Fiction',
    rentalFeeCents: 28_000,
    copies: [
      { format: 'Hardcover', count: 2 },
      { format: 'Paperback', count: 2 },
    ],
    cover: 'to-kill-a-mockingbird.jpg',
  },
  {
    title: 'Madol Doova',
    author: 'Martin Wickramasinghe',
    description:
      'Upali and his friend Jinna leave their village in southern Sri Lanka and build a new life on a small mangrove island.',
    category: 'Fiction',
    rentalFeeCents: 25_000,
    copies: [{ format: 'Paperback', count: 5 }],
    cover: 'madol-doova.jpg',
  },
  {
    title: 'The Seven Moons of Maali Almeida',
    author: 'Shehan Karunatilaka',
    description:
      'A war photographer wakes up dead in Colombo in 1990 and has seven moons to find out who killed him and to reveal his hidden photographs.',
    category: 'Fiction',
    rentalFeeCents: 32_000,
    copies: [
      { format: 'Hardcover', count: 1 },
      { format: 'Paperback', count: 2 },
      { format: 'E-Book', count: 3 },
    ],
    cover: 'the-seven-moons-of-maali-almeida.jpg',
  },

  // Biographies and memoirs
  {
    title: 'Long Walk to Freedom',
    author: 'Nelson Mandela',
    description:
      'Mandela tells the story of his childhood, his fight against apartheid, his 27 years in prison and his path to the presidency of South Africa.',
    category: 'Non-Fiction',
    rentalFeeCents: 33_000,
    copies: [
      { format: 'Hardcover', count: 2 },
      { format: 'Paperback', count: 2 },
    ],
    cover: 'long-walk-to-freedom.jpg',
  },
  {
    title: 'Steve Jobs',
    author: 'Walter Isaacson',
    description:
      'A biography of the Apple co-founder, based on many interviews with him and with the people who worked beside him.',
    category: 'Non-Fiction',
    rentalFeeCents: 34_000,
    copies: [
      { format: 'Hardcover', count: 2 },
      { format: 'E-Book', count: 3 },
    ],
    cover: 'steve-jobs.jpg',
  },
  {
    title: 'The Diary of a Young Girl',
    author: 'Anne Frank',
    description:
      'The diary that Anne Frank kept while her family hid from the Nazis in Amsterdam, written with humour, honesty and hope.',
    category: 'Non-Fiction',
    rentalFeeCents: 25_000,
    copies: [
      { format: 'Paperback', count: 3 },
      { format: 'E-Book', count: 5 },
    ],
    cover: 'the-diary-of-a-young-girl.jpg',
  },
  {
    title: 'Becoming',
    author: 'Michelle Obama',
    description:
      'A memoir that follows Michelle Obama from the South Side of Chicago to her years as First Lady of the United States.',
    category: 'Non-Fiction',
    rentalFeeCents: 32_000,
    copies: [
      { format: 'Hardcover', count: 2 },
      { format: 'Paperback', count: 1 },
      { format: 'E-Book', count: 3 },
    ],
    cover: 'becoming.jpg',
  },

  // Self-help
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    description:
      'A practical guide to building good habits and dropping bad ones through small changes that add up over time.',
    category: 'Non-Fiction',
    rentalFeeCents: 29_000,
    copies: [
      { format: 'Paperback', count: 5 },
      { format: 'E-Book', count: 5 },
    ],
    cover: 'atomic-habits.jpg',
  },
  {
    title: 'The 7 Habits of Highly Effective People',
    author: 'Stephen R. Covey',
    description:
      'Seven principles for managing yourself and working well with others, moving from dependence to independence and then to cooperation.',
    category: 'Non-Fiction',
    rentalFeeCents: 29_000,
    copies: [
      { format: 'Hardcover', count: 1 },
      { format: 'Paperback', count: 3 },
    ],
    cover: 'the-7-habits-of-highly-effective-people.jpg',
  },
  {
    title: "Man's Search for Meaning",
    author: 'Viktor E. Frankl',
    description:
      'A psychiatrist describes surviving the concentration camps and explains why a sense of purpose helps people endure suffering.',
    category: 'Non-Fiction',
    rentalFeeCents: 25_000,
    copies: [{ format: 'Paperback', count: 3 }],
    cover: 'mans-search-for-meaning.jpg',
  },

  // Textbooks
  {
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen et al.',
    description:
      'A complete university text on designing and analysing algorithms, covering sorting, graphs, dynamic programming and much more.',
    category: 'Academic',
    rentalFeeCents: 40_000,
    copies: [
      { format: 'Hardcover', count: 2 },
      { format: 'E-Book', count: 3 },
    ],
    cover: 'introduction-to-algorithms.jpg',
  },
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    description:
      'Advice and worked examples on writing software that other people can read, test and change with confidence.',
    category: 'Academic',
    rentalFeeCents: 36_000,
    copies: [
      { format: 'Paperback', count: 3 },
      { format: 'E-Book', count: 4 },
    ],
    cover: 'clean-code.jpg',
  },
  {
    title: 'Campbell Biology',
    author: 'Lisa A. Urry et al.',
    description:
      'A widely used introduction to biology, from cells and genetics to evolution and ecology, with detailed diagrams.',
    category: 'Academic',
    rentalFeeCents: 40_000,
    copies: [{ format: 'Hardcover', count: 2 }],
    cover: 'campbell-biology.jpg',
  },
  {
    title: 'Calculus: Early Transcendentals',
    author: 'James Stewart',
    description:
      'Limits, derivatives, integrals and series, explained step by step with many exercises for first-year students.',
    category: 'Academic',
    rentalFeeCents: 38_000,
    copies: [
      { format: 'Hardcover', count: 2 },
      { format: 'Paperback', count: 1 },
    ],
    cover: 'calculus-early-transcendentals.jpg',
  },
  {
    title: 'Principles of Economics',
    author: 'N. Gregory Mankiw',
    description:
      'An accessible first course in micro- and macroeconomics, built around ten ideas that explain how people and markets behave.',
    category: 'Academic',
    rentalFeeCents: 37_000,
    copies: [
      { format: 'Paperback', count: 2 },
      { format: 'E-Book', count: 2 },
    ],
    cover: 'principles-of-economics.jpg',
  },

  // Comics and graphic novels
  {
    title: 'Watchmen',
    author: 'Alan Moore and Dave Gibbons',
    description:
      'Retired costumed heroes investigate the murder of one of their own and uncover a plan that could change the world.',
    category: 'Comics',
    rentalFeeCents: 35_000,
    copies: [
      { format: 'Hardcover', count: 1 },
      { format: 'Paperback', count: 2 },
    ],
    cover: 'watchmen.jpg',
  },
  {
    title: 'Maus',
    author: 'Art Spiegelman',
    description:
      'A son draws the story of his father surviving the Holocaust, with mice and cats in place of people.',
    category: 'Comics',
    rentalFeeCents: 32_000,
    copies: [{ format: 'Paperback', count: 2 }],
    cover: 'maus.jpg',
  },
  {
    title: 'Persepolis',
    author: 'Marjane Satrapi',
    description:
      'A graphic memoir about growing up in Tehran during the Islamic Revolution and the war with Iraq.',
    category: 'Comics',
    rentalFeeCents: 30_000,
    copies: [
      { format: 'Paperback', count: 2 },
      { format: 'E-Book', count: 2 },
    ],
    cover: 'persepolis.jpg',
  },
  {
    title: 'Tintin in Tibet',
    author: 'Hergé',
    description:
      'Tintin refuses to believe that his friend Chang died in a plane crash and sets out to find him in the Himalayas.',
    category: 'Comics',
    rentalFeeCents: 28_000,
    copies: [{ format: 'Hardcover', count: 1 }],
    cover: 'tintin-in-tibet.jpg',
  },
  {
    title: 'One Piece, Vol. 1',
    author: 'Eiichiro Oda',
    description:
      'Monkey D. Luffy, a boy whose body stretches like rubber, sets sail to gather a crew and become king of the pirates.',
    category: 'Comics',
    rentalFeeCents: 25_000,
    copies: [
      { format: 'Paperback', count: 4 },
      { format: 'E-Book', count: 4 },
    ],
    cover: 'one-piece-vol-1.jpg',
  },
];
