import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  BOOK_STATUSES,
  LISTING_TYPES,
} from '../models/Book.js';

export const ALLOWED_EMAIL_DOMAIN = '@rguktong.ac.in';
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@rguktong\.ac\.in$/i;
export const CONTACT_REGEX = /^\d{10}$/;

const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

export const validateRegisterInput = (body = {}) => {
  const { name, email, password, department, id, contact } = body;
  const errors = {};

  if (!isNonEmptyString(name) || name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.trim().length > 80) {
    errors.name = 'Name must be at most 80 characters.';
  }

  if (!isNonEmptyString(email) || !EMAIL_REGEX.test(email.trim())) {
    errors.email = `Email must be a valid ${ALLOWED_EMAIL_DOMAIN} address.`;
  }

  if (typeof password !== 'string' || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (!isNonEmptyString(department)) {
    errors.department = 'Department is required.';
  }

  if (!isNonEmptyString(id)) {
    errors.id = 'Member / Student ID is required.';
  }

  if (!isNonEmptyString(contact) || !CONTACT_REGEX.test(contact.trim())) {
    errors.contact = 'Contact number must be exactly 10 digits.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name: isNonEmptyString(name) ? name.trim() : '',
      email: isNonEmptyString(email) ? email.trim().toLowerCase() : '',
      password: typeof password === 'string' ? password : '',
      department: isNonEmptyString(department) ? department.trim() : '',
      id: isNonEmptyString(id) ? id.trim().toUpperCase() : '',
      contact: isNonEmptyString(contact) ? contact.trim() : '',
    },
  };
};

export const validateLoginInput = (body = {}) => {
  const { email, password } = body;
  const errors = {};

  if (!isNonEmptyString(email) || !EMAIL_REGEX.test(email.trim())) {
    errors.email = `Email must be a valid ${ALLOWED_EMAIL_DOMAIN} address.`;
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      email: isNonEmptyString(email) ? email.trim().toLowerCase() : '',
      password: typeof password === 'string' ? password : '',
    },
  };
};

export const validateProfileUpdateInput = (body = {}) => {
  const { name, department, contact, year, bio } = body;
  const errors = {};
  const updates = {};

  if (name !== undefined) {
    if (!isNonEmptyString(name) || name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    } else if (name.trim().length > 80) {
      errors.name = 'Name must be at most 80 characters.';
    } else {
      updates.name = name.trim();
    }
  }

  if (department !== undefined) {
    if (!isNonEmptyString(department)) {
      errors.department = 'Department is required.';
    } else if (department.trim().length > 80) {
      errors.department = 'Department must be at most 80 characters.';
    } else {
      updates.department = department.trim();
    }
  }

  if (contact !== undefined) {
    if (!isNonEmptyString(contact) || !CONTACT_REGEX.test(contact.trim())) {
      errors.contact = 'Contact number must be exactly 10 digits.';
    } else {
      updates.contact = contact.trim();
    }
  }

  if (year !== undefined) {
    if (typeof year !== 'string') {
      errors.year = 'Year must be text.';
    } else if (year.trim().length > 30) {
      errors.year = 'Year must be at most 30 characters.';
    } else {
      updates.year = year.trim();
    }
  }

  if (bio !== undefined) {
    if (typeof bio !== 'string') {
      errors.bio = 'Bio must be text.';
    } else if (bio.trim().length > 300) {
      errors.bio = 'Bio must be at most 300 characters.';
    } else {
      updates.bio = bio.trim();
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    updates,
  };
};

export const validateBookInput = (body = {}, { partial = false } = {}) => {
  const errors = {};
  const sanitized = {};

  const checkRequired = (field, value, label, maxLen = 120) => {
    if (value === undefined && partial) return;
    if (!isNonEmptyString(value)) {
      errors[field] = `${label} is required.`;
    } else if (value.trim().length > maxLen) {
      errors[field] = `${label} must be at most ${maxLen} characters.`;
    } else {
      sanitized[field] = value.trim();
    }
  };

  const checkOptional = (field, value, label, maxLen = 120) => {
    if (value === undefined) return;
    if (typeof value !== 'string') {
      errors[field] = `${label} must be text.`;
    } else if (value.trim().length > maxLen) {
      errors[field] = `${label} must be at most ${maxLen} characters.`;
    } else {
      sanitized[field] = value.trim();
    }
  };

  checkRequired('title', body.title, 'Book title', 120);
  checkRequired('author', body.author, 'Author name', 100);
  checkRequired('department', body.department, 'Department', 80);
  checkOptional('isbn', body.isbn, 'ISBN', 30);
  checkOptional('subject', body.subject, 'Subject', 80);
  checkOptional('semester', body.semester, 'Semester', 30);
  checkOptional('exchangePreference', body.exchangePreference, 'Exchange preference', 200);
  checkOptional('description', body.description, 'Description', 1000);

  if (body.category !== undefined) {
    if (!BOOK_CATEGORIES.includes(body.category)) {
      errors.category = 'Please choose a valid category.';
    } else {
      sanitized.category = body.category;
    }
  } else if (!partial) {
    sanitized.category = 'textbook';
  }

  if (body.condition !== undefined || !partial) {
    if (!BOOK_CONDITIONS.includes(body.condition)) {
      errors.condition = 'Please choose a valid condition.';
    } else {
      sanitized.condition = body.condition;
    }
  }

  if (body.listingType !== undefined || !partial) {
    if (!LISTING_TYPES.includes(body.listingType)) {
      errors.listingType = 'Please choose sell, exchange, or donate.';
    } else {
      sanitized.listingType = body.listingType;
    }
  }

  const effectiveType = sanitized.listingType || body.listingType;
  if (effectiveType === 'sell') {
    if (body.price !== undefined || !partial) {
      const numericPrice = Number(body.price);
      if (body.price === '' || body.price === null || Number.isNaN(numericPrice) || numericPrice <= 0) {
        errors.price = 'Please enter a valid price greater than 0.';
      } else {
        sanitized.price = Math.round(numericPrice * 100) / 100;
      }
    }
  } else if (effectiveType === 'exchange' || effectiveType === 'donate') {
    sanitized.price = 0;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
};

export const validateBookStatus = (status) => BOOK_STATUSES.includes(status);
