export interface FormValidation {
  type:
    | 'required'
    | 'email'
    | 'minLength'
    | 'maxLength'
    | 'pattern'
    | 'min'
    | 'max'
    | 'custom';
  value?: any;
  message: string;
}

export interface FormFieldOption {
  label: string;
  value: any;
  disabled?: boolean;
}

export interface FormField {
  id: string;
  name: string;
  label: string;
  type:
    | 'text'
    | 'email'
    | 'number'
    | 'password'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'date'
    | 'file'
    | 'time'
    | 'datetime-local'
    | 'url'
    | 'tel'
    | 'color'
    | 'range';
  placeholder?: string;
  defaultValue?: any;
  visible: boolean;
  required: boolean;
  disabled?: boolean;
  readonly?: boolean;
  validations: FormValidation[];
  options?: FormFieldOption[]; // For select, radio, checkbox
  attributes?: Record<string, any>; // Additional HTML attributes
  cssClasses?: string[];
  ariaLabel?: string;
  helpText?: string;
  dependsOn?: {
    fieldId: string;
    condition:
      | 'equals'
      | 'notEquals'
      | 'contains'
      | 'greaterThan'
      | 'lessThan'
      | 'in'
      | 'notIn';
    value: any;
  };
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  visible: boolean;
  order: number;
  fields: FormField[];
  cssClasses?: string[];
  collapsible?: boolean;
  collapsed?: boolean;
}

export interface FormMetadata {
  _id?: string;
  formId: string;
  formTitle: string;
  formDescription?: string;
  version: string;
  sections: FormSection[];
  submitUrl?: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  theme?: 'light' | 'dark' | 'auto';
  layout?: 'vertical' | 'horizontal' | 'grid';
  createdAt?: Date;
  updatedAt?: Date;
}
