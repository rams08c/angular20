import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import {
  DynamicFormComponent,
  FormChangeEvent,
} from '../../dynamic-form/dynamic-form.component';
import { FormMetadata } from '../../form-models/form-fields-models';
import { HttpClient } from '@angular/common/http';
import { BASE_URL } from '../../app.constant';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    RouterLink,
    DynamicFormComponent,
  ],
  templateUrl: './register.html',
  styleUrls: ['./register.css'],
})
export class Register implements OnInit {
  private router = inject(Router);
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);

  // Signals for component state
  readonly formId = signal<string>('user-registration');
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly formValid = signal<boolean>(false);
  readonly formData = signal<any>({});

  // Form metadata
  formMetadata: FormMetadata | null = null;

  ngOnInit(): void {
    // The dynamic form component will automatically load the form metadata
    // when the formId is set
  }

  onFormLoad(metadata: FormMetadata): void {
    this.formMetadata = metadata;
    this.error.set(null);
    console.log('Form metadata loaded:', metadata);
  }

  onFormChange(event: FormChangeEvent): void {
    this.formValid.set(event.valid);
    this.formData.set(event.value);

    // Clear any previous errors when user starts typing
    if (event.isDirty && this.error()) {
      this.error.set(null);
    }
  }

  onFormError(error: string): void {
    this.error.set(error);
    this.showErrorMessage(error);
  }

  async onFormSubmit(formData: any): Promise<void> {
    if (this.submitting() || !this.formValid()) {
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    try {
      // Prepare the data for submission
      const registrationData = this.prepareRegistrationData(formData);

      // Call the registration API
      const response = await this.registerUser(registrationData);

      // Show success message
      this.showSuccessMessage(
        'Registration successful! Please login to continue.'
      );

      // Navigate to login page after a short delay
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 1500);
    } catch (error) {
      const errorMessage = this.extractErrorMessage(error);
      this.error.set(errorMessage);
      this.showErrorMessage(errorMessage);
    } finally {
      this.submitting.set(false);
    }
  }

  private prepareRegistrationData(formData: any): any {
    // Transform the dynamic form data into the format expected by your API
    return {
      // Personal Information
      username: this.generateUsername(formData.firstName, formData.lastName),
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,

      // Address Information
      address: {
        street: formData.streetAddress,
        apartment: formData.apartment,
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        country: formData.country,
      },

      // Additional fields
      createdAt: new Date().toISOString(),
      isActive: true,
    };
  }

  private generateUsername(firstName: string, lastName: string): string {
    // Generate a username from first and last name
    const base = `${firstName?.toLowerCase()}${lastName?.toLowerCase()}`;
    const randomSuffix = Math.floor(Math.random() * 1000);
    return `${base}${randomSuffix}`;
  }

  private async registerUser(data: any): Promise<any> {
    return this.http.post(`${BASE_URL}/users/register`, data).toPromise();
  }

  private extractErrorMessage(error: any): string {
    if (error?.error?.message) {
      return error.error.message;
    }
    if (error?.message) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'Registration failed. Please try again.';
  }

  private showSuccessMessage(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      panelClass: ['success-snack-bar'],
    });
  }

  private showErrorMessage(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 8000,
      panelClass: ['error-snack-bar'],
    });
  }

  // Utility method to check if form is ready for submission
  get canSubmit(): boolean {
    return this.formValid() && !this.submitting() && !this.loading();
  }
}
