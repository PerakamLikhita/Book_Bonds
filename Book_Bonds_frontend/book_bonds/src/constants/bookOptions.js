export const BOOK_CATEGORIES = [
  { value: 'textbook', label: 'Textbook' },
  { value: 'reference', label: 'Reference' },
  { value: 'fiction', label: 'Fiction' },
  { value: 'non-fiction', label: 'Non-fiction' },
  { value: 'exam-prep', label: 'Exam Prep' },
  { value: 'comics', label: 'Comics & Graphic' },
  { value: 'other', label: 'Other' },
];

export const BOOK_CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

export const LISTING_TYPES = [
  { value: 'sell', label: 'For Sale' },
  { value: 'exchange', label: 'Exchange' },
  { value: 'donate', label: 'Free / Donate' },
];

export const BOOK_STATUSES = [
  { value: 'available', label: 'Available' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'sold', label: 'Sold' },
  { value: 'exchanged', label: 'Exchanged' },
];

export const getCategoryLabel = (value) =>
  BOOK_CATEGORIES.find((item) => item.value === value)?.label || value;

export const getConditionLabel = (value) =>
  BOOK_CONDITIONS.find((item) => item.value === value)?.label || value;

export const getListingTypeLabel = (value) =>
  LISTING_TYPES.find((item) => item.value === value)?.label || value;

export const getStatusLabel = (value) =>
  BOOK_STATUSES.find((item) => item.value === value)?.label || value;

export const LISTING_BADGE_STYLES = {
  sell: 'bg-pine text-ivory',
  exchange: 'bg-terracotta text-ivory',
  donate: 'bg-[#5A7B68] text-ivory',
};

export const STATUS_BADGE_STYLES = {
  available: 'bg-pine-soft text-pine',
  reserved: 'bg-[#F8ECD6] text-[#8E5D1A]',
  sold: 'bg-linen text-stone',
  exchanged: 'bg-terracotta-soft text-terracotta-dark',
};

export const COVER_PALETTES = {
  textbook: 'from-[#1F4B3F] to-[#2C6656]',
  reference: 'from-[#3D5245] to-[#5B7566]',
  fiction: 'from-[#B5543B] to-[#D47A5E]',
  'non-fiction': 'from-[#6C584C] to-[#967E6E]',
  'exam-prep': 'from-[#8C5E2A] to-[#B98548]',
  comics: 'from-[#516A63] to-[#748F86]',
  other: 'from-[#4A443F] to-[#6E655E]',
};

export const formatPrice = (book) => {
  if (!book) return '';
  if (book.listingType === 'donate') return 'Free';
  if (book.listingType === 'exchange') return 'Swap';
  return `₹${Number(book.price || 0).toLocaleString('en-IN')}`;
};

export const REQUEST_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Declined' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const REQUEST_STATUS_STYLES = {
  pending: 'bg-[#F8ECD6] text-[#8E5D1A]',
  accepted: 'bg-pine-soft text-pine',
  completed: 'bg-pine text-ivory',
  rejected: 'bg-terracotta-soft text-terracotta-dark',
  cancelled: 'bg-linen text-stone',
};

export const REQUEST_TYPE_LABELS = {
  buy: 'Buy Request',
  exchange: 'Swap Proposal',
  claim: 'Claim Request',
};

export const getRequestStatusLabel = (value) =>
  REQUEST_STATUSES.find((item) => item.value === value)?.label || value;
