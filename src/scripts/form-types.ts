// Field types supported by the form
export type FieldType =
  | 'single-select'     // Radio buttons (A, B, C shortcuts)
  | 'multi-select'      // Checkboxes (A, B, C shortcuts, multiple selections)
  | 'yes-no'           // Yes/No question (Y/N shortcuts)
  | 'text'             // Single line text input
  | 'multi-line-text'  // Textarea
  | 'name'             // First name + Last name fields
  | 'email'            // Email input with validation
  | 'phone'            // Phone input with validation
  | 'url'              // URL input with validation
  | 'number';          // Number input with validation

// Single field configuration
export interface FormField {
  field: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[];           // For single-select, multi-select
  placeholder?: string;         // For text inputs
  min?: number;                 // For number inputs
  max?: number;                 // For number inputs
}

// Profile option for initial selection
export interface ProfileOption {
  value: string;
  label: string;
  description: string;
}

// Profile selection configuration
export interface ProfileSelection {
  label: string;
  field: string;
  required: boolean;
  options: ProfileOption[];
}

// Style configuration
export interface FormStyles {
  background: string;
  optionBackground: string;
  optionBackgroundSelected: string;
  optionBackgroundHover: string;
  textColor: string;
  textColorHover: string;
  borderColor: string;
  fontFamily: string;
}

// Form metadata
export interface FormMetadata {
  title: string;
  submitButtonText: string;
}

// Complete form configuration
export interface FormConfig {
  metadata: FormMetadata;
  styles: FormStyles;
  profileSelection: ProfileSelection;
  branches: Record<string, FormField[]>;
}

// Validation result
export interface ValidationResult {
  valid: boolean;
  message?: string;
}

// Form data type
export type FormData = Record<string, any>;
