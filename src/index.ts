// Main exports
export { initWizardForm } from './scripts/wizard-form-client';
export type { WizardFormOptions } from './scripts/wizard-form-client';

// Type exports
export type {
  FieldType,
  FormField,
  ProfileOption,
  ProfileSelection,
  FormStyles,
  FormMetadata,
  FormConfig,
  ValidationResult,
  FormData
} from './scripts/form-types';

// Validation exports
export {
  validateEmail,
  validateUrl,
  validatePhone,
  validateNumber,
  validateText,
  validateName,
  validateYesNo,
  validateSingleSelect,
  validateMultiSelect,
  validateField
} from './scripts/form-validation';
