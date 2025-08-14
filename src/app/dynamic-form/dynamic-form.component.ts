import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  effect,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDividerModule } from '@angular/material/divider';
import { MatSliderModule } from '@angular/material/slider';
import {
  FormMetadata,
  FormField,
  FormSection,
} from '../form-models/form-fields-models';
import { DynamicFormBuilderService } from '../utlis/dynamic-form-builder.service';
import { FormMetadataService } from '../utlis/field-metadata.service';

export interface FormChangeEvent {
  value: any;
  valid: boolean;
  errors: Record<string, string[]>;
  touchedFields: string[];
  isDirty: boolean;
}

@Component({
  selector: 'app-dynamic-form',
  templateUrl: './dynamic-form.component.html',
  styleUrls: ['./dynamic-form.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatRadioModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatExpansionModule,
    MatDividerModule,
    MatSliderModule,
  ],
})
export class DynamicFormComponent implements OnInit, OnDestroy {
  // Injected services
  private readonly formBuilder = inject(DynamicFormBuilderService);
  private readonly metadataService = inject(FormMetadataService);

  // Inputs with signals
  @Input() set formId(value: string) {
    this.formIdSignal.set(value);
  }
  get formId(): string {
    return this.formIdSignal();
  }

  @Input() set initialData(value: any) {
    this.initialDataSignal.set(value || {});
  }
  get initialData(): any {
    return this.initialDataSignal();
  }

  @Input() set disabled(value: boolean) {
    this.disabledSignal.set(value);
  }
  get disabled(): boolean {
    return this.disabledSignal();
  }

  // Outputs
  @Output() formSubmit = new EventEmitter<any>();
  @Output() formChange = new EventEmitter<FormChangeEvent>();
  @Output() formLoad = new EventEmitter<FormMetadata>();
  @Output() formError = new EventEmitter<string>();

  // Signals
  private readonly formIdSignal = signal<string>('');
  private readonly initialDataSignal = signal<any>({});
  private readonly disabledSignal = signal<boolean>(false);
  private readonly formMetadataSignal = signal<FormMetadata | null>(null);
  private readonly loadingSignal = signal<boolean>(true);
  private readonly errorSignal = signal<string | null>(null);

  // Computed signals
  readonly formMetadata = computed(() => this.formMetadataSignal());
  readonly loading = computed(() => this.loadingSignal());
  readonly error = computed(() => this.errorSignal());
  readonly isFormDisabled = computed(() => this.disabledSignal());

  // Form instance
  dynamicForm!: FormGroup;

  private readonly destroy$ = new Subject<void>();

  constructor() {
    // Effect to reload form when formId changes
    effect(() => {
      const formId = this.formIdSignal();
      if (formId) {
        this.loadFormMetadata();
      }
    });

    // Effect to update form when disabled state changes
    effect(() => {
      const disabled = this.disabledSignal();
      if (this.dynamicForm) {
        if (disabled) {
          this.dynamicForm.disable();
        } else {
          this.dynamicForm.enable();
        }
      }
    });
  }

  ngOnInit(): void {
    // Initial load if formId is already set
    if (this.formIdSignal()) {
      this.loadFormMetadata();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  public loadFormMetadata(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    this.metadataService
      .getFormMetadata(this.formIdSignal())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (metadata) => {
          this.formMetadataSignal.set(metadata);
          this.buildDynamicForm();
          this.setupFormValueChanges();
          this.loadingSignal.set(false);
          this.formLoad.emit(metadata);
        },
        error: (error) => {
          const errorMessage = 'Failed to load form metadata';
          this.errorSignal.set(errorMessage);
          this.loadingSignal.set(false);
          this.formError.emit(errorMessage);
          console.error('Error loading form metadata:', error);
        },
      });
  }

  private buildDynamicForm(): void {
    const metadata = this.formMetadataSignal();
    if (!metadata) return;

    this.dynamicForm = this.formBuilder.buildForm(metadata);

    // Set initial data if provided
    const initialData = this.initialDataSignal();
    if (Object.keys(initialData).length > 0) {
      this.dynamicForm.patchValue(initialData);
    }

    // Apply disabled state
    if (this.disabledSignal()) {
      this.dynamicForm.disable();
    }
  }

  private setupFormValueChanges(): void {
    if (!this.dynamicForm) return;

    this.dynamicForm.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        const metadata = this.formMetadataSignal();
        if (metadata) {
          // Update form visibility based on dependencies
          this.formBuilder.updateFormVisibility(this.dynamicForm, metadata);

          // Emit form changes
          this.emitFormChange();
        }
      });

    // Also emit on status changes (for validation)
    this.dynamicForm.statusChanges
      .pipe(debounceTime(100), takeUntil(this.destroy$))
      .subscribe(() => {
        this.emitFormChange();
      });
  }

  private emitFormChange(): void {
    const validationState = this.formBuilder.getFormValidationState(
      this.dynamicForm
    );

    const changeEvent: FormChangeEvent = {
      value: this.dynamicForm.getRawValue(),
      valid: validationState.isValid,
      errors: this.getFormErrors(),
      touchedFields: validationState.touchedFields,
      isDirty: this.dynamicForm.dirty,
    };

    this.formChange.emit(changeEvent);
  }

  onSubmit(): void {
    if (!this.dynamicForm) return;

    if (this.dynamicForm.valid) {
      const formData = this.dynamicForm.getRawValue();
      this.formSubmit.emit(formData);
    } else {
      // Mark all fields as touched to show validation errors
      this.markFormGroupTouched(this.dynamicForm);
      this.emitFormChange();
    }
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach((key) => {
      const control = formGroup.get(key);
      if (control) {
        control.markAsTouched();
        control.markAsDirty();
      }
    });
  }

  getFieldErrors(fieldName: string, validations: any[]): string[] {
    if (!this.dynamicForm) return [];
    return this.formBuilder.getFieldErrors(
      this.dynamicForm,
      fieldName,
      validations
    );
  }

  private getFormErrors(): Record<string, string[]> {
    if (!this.dynamicForm) return {};

    const errors: Record<string, string[]> = {};
    const metadata = this.formMetadataSignal();

    if (metadata) {
      metadata.sections.forEach((section) => {
        section.fields.forEach((field) => {
          const fieldErrors = this.getFieldErrors(
            field.name,
            field.validations
          );
          if (fieldErrors.length > 0) {
            errors[field.name] = fieldErrors;
          }
        });
      });
    }

    return errors;
  }

  isFieldVisible(field: FormField): boolean {
    if (!field.dependsOn) {
      return field.visible;
    }

    const dependentControl = this.dynamicForm?.get(field.dependsOn.fieldId);
    if (!dependentControl) {
      return field.visible;
    }

    const dependentValue = dependentControl.value;
    return this.evaluateVisibilityCondition(
      dependentValue,
      field.dependsOn.condition,
      field.dependsOn.value
    );
  }

  private evaluateVisibilityCondition(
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

  getSortedSections(): FormSection[] {
    const metadata = this.formMetadataSignal();
    if (!metadata) return [];

    return metadata.sections
      .filter((section) => section.visible)
      .sort((a, b) => a.order - b.order);
  }

  toggleSection(section: FormSection): void {
    if (section.collapsible) {
      section.collapsed = !section.collapsed;
    }
  }

  resetForm(): void {
    if (!this.dynamicForm) return;

    this.dynamicForm.reset();
    const initialData = this.initialDataSignal();
    if (Object.keys(initialData).length > 0) {
      this.dynamicForm.patchValue(initialData);
    }
    this.emitFormChange();
  }

  // New utility methods for Angular 19/20
  getFieldControl(fieldName: string) {
    return this.dynamicForm?.get(fieldName);
  }

  isFieldTouched(fieldName: string): boolean {
    return this.getFieldControl(fieldName)?.touched ?? false;
  }

  isFieldDirty(fieldName: string): boolean {
    return this.getFieldControl(fieldName)?.dirty ?? false;
  }

  isFieldValid(fieldName: string): boolean {
    return this.getFieldControl(fieldName)?.valid ?? false;
  }

  getFieldValue(fieldName: string): any {
    return this.getFieldControl(fieldName)?.value;
  }

  // File handling for file inputs
  onFileChange(event: Event, fieldName: string): void {
    const target = event.target as HTMLInputElement;
    const files = target.files;

    if (files && files.length > 0) {
      const control = this.getFieldControl(fieldName);
      if (control) {
        // For single file
        control.setValue(files.length === 1 ? files[0] : Array.from(files));
      }
    }
  }

  // Enhanced accessibility
  getAriaDescribedBy(field: FormField): string {
    const describedBy: string[] = [];
    if (field.helpText) {
      describedBy.push(`${field.id}-help`);
    }
    if (this.getFieldErrors(field.name, field.validations).length > 0) {
      describedBy.push(`${field.id}-error`);
    }
    return describedBy.join(' ');
  }
}
