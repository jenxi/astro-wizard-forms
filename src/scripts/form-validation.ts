import type { FormField, ValidationResult, FormData } from './form-types';

/**
 * Validates an email address
 */
export function validateEmail(email: string): ValidationResult {
  if (!email || email.trim() === '') {
    return { valid: false, message: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, message: 'Please enter a valid email address' };
  }

  return { valid: true };
}

/**
 * Validates a URL
 */
export function validateUrl(url: string, required: boolean = false): ValidationResult {
  if (!url || url.trim() === '') {
    if (required) {
      return { valid: false, message: 'URL is required' };
    }
    return { valid: true }; // Optional field, empty is valid
  }

  try {
    const urlObj = new URL(url);
    if (!urlObj.protocol.startsWith('http')) {
      return { valid: false, message: 'URL must start with http:// or https://' };
    }
    return { valid: true };
  } catch {
    return { valid: false, message: 'Please enter a valid URL (e.g., https://example.com)' };
  }
}

/**
 * Validates a phone number (international format)
 */
export function validatePhone(phone: string, required: boolean = false): ValidationResult {
  if (!phone || phone.trim() === '') {
    if (required) {
      return { valid: false, message: 'Phone number is required' };
    }
    return { valid: true }; // Optional field, empty is valid
  }

  // Remove spaces, dashes, parentheses for validation
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Check if it starts with + and has 7-15 digits
  const phoneRegex = /^\+?[0-9]{7,15}$/;
  if (!phoneRegex.test(cleaned)) {
    return { valid: false, message: 'Please enter a valid phone number (e.g., +65 1234 5678)' };
  }

  return { valid: true };
}

/**
 * Validates a number
 */
export function validateNumber(value: string, field: FormField): ValidationResult {
  if (!value || value.trim() === '') {
    if (field.required) {
      return { valid: false, message: 'This field is required' };
    }
    return { valid: true }; // Optional field, empty is valid
  }

  const num = parseFloat(value);
  if (isNaN(num)) {
    return { valid: false, message: 'Please enter a valid number' };
  }

  if (field.min !== undefined && num < field.min) {
    return { valid: false, message: `Number must be at least ${field.min}` };
  }

  if (field.max !== undefined && num > field.max) {
    return { valid: false, message: `Number must be at most ${field.max}` };
  }

  return { valid: true };
}

/**
 * Validates a text field
 */
export function validateText(value: string, required: boolean = false): ValidationResult {
  if (!value || value.trim() === '') {
    if (required) {
      return { valid: false, message: 'This field is required' };
    }
    return { valid: true };
  }

  return { valid: true };
}

/**
 * Validates a name field (checks both firstName and lastName)
 */
export function validateName(formData: FormData, fieldName: string, required: boolean = false): ValidationResult {
  const firstName = formData[`${fieldName}First`];
  const lastName = formData[`${fieldName}Last`];

  if (required) {
    if (!firstName || firstName.trim() === '') {
      return { valid: false, message: 'First name is required' };
    }
    if (!lastName || lastName.trim() === '') {
      return { valid: false, message: 'Last name is required' };
    }
  }

  return { valid: true };
}

/**
 * Validates a yes/no field
 */
export function validateYesNo(value: any, required: boolean = false): ValidationResult {
  if (required && (value === undefined || value === null || value === '')) {
    return { valid: false, message: 'Please select Yes or No' };
  }

  return { valid: true };
}

/**
 * Validates a single-select field
 */
export function validateSingleSelect(value: string, required: boolean = false): ValidationResult {
  if (required && (!value || value.trim() === '')) {
    return { valid: false, message: 'This field is required' };
  }

  return { valid: true };
}

/**
 * Validates a multi-select field
 */
export function validateMultiSelect(value: any, required: boolean = false): ValidationResult {
  if (required && (!Array.isArray(value) || value.length === 0)) {
    return { valid: false, message: 'Please select at least one option' };
  }

  return { valid: true };
}

/**
 * Main validation function that routes to the appropriate validator
 */
export function validateField(field: FormField, formData: FormData): ValidationResult {
  const value = formData[field.field];

  switch (field.type) {
    case 'email':
      return validateEmail(value);

    case 'url':
      return validateUrl(value, field.required);

    case 'phone':
      return validatePhone(value, field.required);

    case 'number':
      return validateNumber(value, field);

    case 'text':
    case 'multi-line-text':
      return validateText(value, field.required);

    case 'name':
      return validateName(formData, field.field, field.required);

    case 'yes-no':
      return validateYesNo(value, field.required);

    case 'single-select':
      return validateSingleSelect(value, field.required);

    case 'multi-select':
      return validateMultiSelect(value, field.required);

    default:
      return { valid: true };
  }
}
