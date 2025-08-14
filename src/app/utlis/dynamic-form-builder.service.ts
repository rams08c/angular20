// services/dynamic-form-builder.service.ts - Updated for Angular 19/20

import { Injectable, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormControl,
  Validators,
  AbstractControl,
  ValidatorFn,
} from '@angular/forms';
import {
  FormMetadata,
  FormField,
  FormValidation,
  FormSection,
} from '../form-models/form-fields-models';
import { Signal, computed, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class DynamicFormBuilderService {
  private readonly fb = inject(FormBuilder);

  buildForm(metadata: FormMetadata): FormGroup {
    const formControls: Record<string, FormControl> = {};

    metadata.sections.forEach((section) => {
      if (section.visible) {
        section.fields.forEach((field) => {
          if (field.visible) {
            formControls[field.name] = this.createFormControl(field);
          }
        });
      }
    });

    return this.fb.group(formControls);
  }

  private createFormControl(field: FormField): FormControl {
    const validators = this.buildValidators(field.validations);

    return new FormControl(
      {
        value: field.defaultValue ?? this.getDefaultValueByType(field.type),
        disabled: field.disabled || false,
      },
      { validators, updateOn: 'change' }
    );
  }

  private buildValidators(validations: FormValidation[]): ValidatorFn[] {
    const validators: ValidatorFn[] = [];

    validations.forEach((validation) => {
      switch (validation.type) {
        case 'required':
          validators.push(Validators.required);
          break;
        case 'email':
          validators.push(Validators.email);
          break;
        case 'minLength':
          validators.push(Validators.minLength(validation.value));
          break;
        case 'maxLength':
          validators.push(Validators.maxLength(validation.value));
          break;
        case 'pattern':
          validators.push(Validators.pattern(validation.value));
          break;
        case 'min':
          validators.push(Validators.min(validation.value));
          break;
        case 'max':
          validators.push(Validators.max(validation.value));
          break;
        case 'custom':
          validators.push(this.createCustomValidator(validation));
          break;
      }
    });

    return validators;
  }

  private createCustomValidator(validation: FormValidation): ValidatorFn {
    return (control: AbstractControl) => {
      if (!validation.value?.function) {
        return null;
      }

      try {
        // Create a safe evaluation context
        const evalFunction = new Function(
          'value',
          'control',
          validation.value.function
        );
        const isValid = evalFunction(control.value, control);
        return isValid ? null : { custom: { message: validation.message } };
      } catch (error) {
        console.error('Custom validation error:', error);
        return { custom: { message: 'Validation error occurred' } };
      }
    };
  }

  private getDefaultValueByType(type: string): any {
    switch (type) {
      case 'checkbox':
        return false;
      case 'number':
      case 'range':
        return null;
      case 'date':
      case 'time':
      case 'datetime-local':
        return '';
      case 'color':
        return '#000000';
      case 'file':
        return null;
      default:
        return '';
    }
  }

  // Updated for Angular 19/20 with better reactivity
  updateFormVisibility(form: FormGroup, metadata: FormMetadata): void {
    metadata.sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.dependsOn) {
          const dependentControl = form.get(field.dependsOn.fieldId);
          if (!dependentControl) return;

          const shouldBeVisible = this.evaluateCondition(
            dependentControl.value,
            field.dependsOn.condition,
            field.dependsOn.value
          );

          const currentControl = form.get(field.name);

          if (shouldBeVisible && !currentControl) {
            // Add the control if it should be visible but doesn't exist
            form.addControl(field.name, this.createFormControl(field));
          } else if (!shouldBeVisible && currentControl) {
            // Remove the control if it shouldn't be visible
            form.removeControl(field.name);
          }

          // Update field visibility in metadata for template
          field.visible = shouldBeVisible;
        }
      });
    });
  }

  private evaluateCondition(
    fieldValue: any,
    condition: string,
    expectedValue: any
  ): boolean {
    switch (condition) {
      case 'equals':
        return fieldValue === expectedValue;
      case 'notEquals':
        return fieldValue !== expectedValue;
      case 'contains':
        return fieldValue && fieldValue.toString().includes(expectedValue);
      case 'greaterThan':
        return Number(fieldValue) > Number(expectedValue);
      case 'lessThan':
        return Number(fieldValue) < Number(expectedValue);
      case 'in':
        return (
          Array.isArray(expectedValue) && expectedValue.includes(fieldValue)
        );
      case 'notIn':
        return (
          Array.isArray(expectedValue) && !expectedValue.includes(fieldValue)
        );
      default:
        return true;
    }
  }

  getFieldErrors(
    form: FormGroup,
    fieldName: string,
    validations: FormValidation[]
  ): string[] {
    const control = form.get(fieldName);
    const errors: string[] = [];

    if (control?.errors && (control.touched || control.dirty)) {
      validations.forEach((validation) => {
        if (control.errors![validation.type]) {
          errors.push(validation.message);
        }
      });

      // Generic error handling for built-in validators
      Object.keys(control.errors).forEach((errorKey) => {
        if (!validations.some((v) => v.type === errorKey)) {
          const genericMessage = this.getGenericErrorMessage(
            errorKey,
            control.errors![errorKey]
          );
          if (genericMessage) {
            errors.push(genericMessage);
          }
        }
      });
    }

    return errors;
  }

  private getGenericErrorMessage(
    errorKey: string,
    errorValue: any
  ): string | null {
    switch (errorKey) {
      case 'required':
        return 'This field is required';
      case 'email':
        return 'Please enter a valid email address';
      case 'minlength':
        return `Minimum length is ${errorValue.requiredLength} characters`;
      case 'maxlength':
        return `Maximum length is ${errorValue.requiredLength} characters`;
      case 'min':
        return `Minimum value is ${errorValue.min}`;
      case 'max':
        return `Maximum value is ${errorValue.max}`;
      case 'pattern':
        return 'Please enter a valid format';
      default:
        return null;
    }
  }

  // New Angular 19/20 Signal-based methods
  createFormSignal(metadata: FormMetadata): Signal<FormGroup> {
    const metadataSignal = signal(metadata);
    return computed(() => this.buildForm(metadataSignal()));
  }

  // Utility method for form validation state
  getFormValidationState(form: FormGroup): {
    isValid: boolean;
    isPending: boolean;
    errors: Record<string, string[]>;
    touchedFields: string[];
  } {
    const errors: Record<string, string[]> = {};
    const touchedFields: string[] = [];

    Object.keys(form.controls).forEach((key) => {
      const control = form.get(key);
      if (control) {
        if (control.touched) {
          touchedFields.push(key);
        }
        if (control.errors && control.touched) {
          errors[key] = Object.keys(control.errors);
        }
      }
    });

    return {
      isValid: form.valid,
      isPending: form.pending,
      errors,
      touchedFields,
    };
  }

  // Enhanced field type validation
  validateFieldType(field: FormField, value: any): boolean {
    switch (field.type) {
      case 'email':
        return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      case 'url':
        try {
          return !value || Boolean(new URL(value));
        } catch {
          return false;
        }
      case 'tel':
        return !value || /^[\+]?[0-9\s\-\(\)]{10,}$/.test(value);
      case 'number':
      case 'range':
        return !value || !isNaN(Number(value));
      case 'date':
      case 'time':
      case 'datetime-local':
        return !value || !isNaN(Date.parse(value));
      default:
        return true;
    }
  }
}
