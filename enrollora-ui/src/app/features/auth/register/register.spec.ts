
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Register } from './register';
import { AuthService } from '../../../core/auth/auth.service';

describe('Register Component', () => {

  let component: Register;
  let fixture: ComponentFixture<Register>;
  let authService: {
    register: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  beforeEach(async () => {

    authService = {
      register: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        { provide: AuthService, useValue: authService },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('REG_TC01 should create component', () => {

    expect(component).toBeTruthy();

  });

  it('REG_TC02 should have correct initial values', () => {

    expect(component.registerRequest.name).toBe('');
    expect(component.registerRequest.email).toBe('');
    expect(component.registerRequest.password).toBe('');
    expect(component.registerRequest.department).toBe('');
    expect(component.registerRequest.age).toBe(0);
    expect(component.registerRequest.cgpa).toBe(0);

  });

  it('REG_TC03 should disable button when form is empty', async () => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  const button: HTMLButtonElement =
    fixture.nativeElement.querySelector('button[type="submit"]');

  expect(button.disabled).toBe(true);
});

  it('REG_TC04 should validate invalid email', async () => {

    const emailInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="email"]');

    emailInput.value = 'invalid-email';
    emailInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('form');

    expect(form.classList.contains('ng-invalid')).toBe(true);

  });

  it('REG_TC05 should validate password with less than 8 characters', async () => {

    const passwordInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="password"]');

    passwordInput.value = '12345';
    passwordInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('form');

    expect(form.classList.contains('ng-invalid')).toBe(true);

  });

  it('REG_TC06 should reject age below 17', async () => {

    const ageInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="age"]');

    ageInput.value = '16';
    ageInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('form');

    expect(form.classList.contains('ng-invalid')).toBe(true);

  });

  it('REG_TC07 should reject CGPA above 10', async () => {

    const cgpaInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="cgpa"]');

    cgpaInput.value = '11';
    cgpaInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('form');

    expect(form.classList.contains('ng-invalid')).toBe(true);

  });

  it('REG_TC08 should call AuthService with registration details', () => {

    authService.register.mockReturnValue(
      of({ message: 'Registration successful' })
    );

    component.registerRequest = {
      name: 'Test Student',
      email: 'student@gmail.com',
      password: 'Password123',
      department: 'Cyber Security',
      age: 21,
      cgpa: 8.5
    };

    component.onRegister();

    expect(authService.register).toHaveBeenCalledWith({
      name: 'Test Student',
      email: 'student@gmail.com',
      password: 'Password123',
      department: 'Cyber Security',
      age: 21,
      cgpa: 8.5
    });

  });

  it('REG_TC09 should display success message after registration', () => {

    authService.register.mockReturnValue(
      of({ message: 'Registration successful' })
    );

    component.onRegister();

    expect(component.successMessage).toBe(
      'Registration successful! Your account is pending administrator approval. You can log in once your account is approved.'
    );

    expect(component.isLoading).toBe(false);

  });

  it('REG_TC10 should display API error message', () => {

    authService.register.mockReturnValue(
      throwError(() => ({
        error: {
          detail: 'Email already exists'
        }
      }))
    );

    component.onRegister();

    expect(component.errorMessage).toBe('Email already exists');
    expect(component.isLoading).toBe(false);

  });

  it('REG_TC11 should display default error message', () => {

    authService.register.mockReturnValue(
      throwError(() => ({}))
    );

    component.onRegister();

    expect(component.errorMessage).toBe(
      'Registration failed. Please try again.'
    );

  });

  it('REG_TC12 should manage loading state correctly', () => {

    const responseSubject = new Subject<any>();

    authService.register.mockReturnValue(
      responseSubject.asObservable()
    );

    component.onRegister();

    expect(component.isLoading).toBe(true);

    responseSubject.next({
      message: 'Registration successful'
    });

    expect(component.isLoading).toBe(false);

    responseSubject.complete();

  });

  it('REG_TC13 should navigate to login after 4 seconds', () => {

    authService.register.mockReturnValue(
      of({ message: 'Registration successful' })
    );

    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');

    try {
      component.onRegister();

      expect(timeoutSpy).toHaveBeenCalledWith(
        expect.any(Function),
        4000
      );

      const callback = timeoutSpy.mock.calls[0][0];

      if (typeof callback === 'function') {
        callback();
      }

      expect(router.navigate).toHaveBeenCalledWith(['/login']);

    } finally {
      timeoutSpy.mockRestore();
    }

  });

});
