
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Login } from './login';
import { AuthService } from '../../../core/auth/auth.service';

describe('Login Component', () => {

  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authService: {
    login: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  beforeEach(async () => {

    authService = {
      login: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        { provide: AuthService, useValue: authService },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('LOGIN_TC01 should create component', () => {
    expect(component).toBeTruthy();
  });

  it('LOGIN_TC02 should have empty initial form values', () => {

    expect(component.loginRequest.email).toBe('');
    expect(component.loginRequest.password).toBe('');

  });

  it('LOGIN_TC03 should disable login button when form is empty', async () => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  const button: HTMLButtonElement =
    fixture.nativeElement.querySelector('button[type="submit"]');

  expect(button.disabled).toBe(true);
});

  it('LOGIN_TC04 should disable login button when password is missing', async () => {

    const emailInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="email"]');

    emailInput.value = 'student@gmail.com';
    emailInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    expect(button.disabled).toBe(true);

  });

  it('LOGIN_TC05 should call AuthService when login is submitted', () => {

    const loginResponse = {
      token: 'test-token',
      role: 'Student',
      name: 'Test Student',
      email: 'student@gmail.com',
      expiresAt: '2026-12-01'
    };

    authService.login.mockReturnValue(of(loginResponse));

    component.loginRequest = {
      email: 'student@gmail.com',
      password: 'Password123'
    };

    component.onLogin();

    expect(authService.login).toHaveBeenCalledWith({
      email: 'student@gmail.com',
      password: 'Password123'
    });

  });

  it('LOGIN_TC06 should navigate Administrator to admin dashboard', () => {

    authService.login.mockReturnValue(of({
      token: 'admin-token',
      role: 'Administrator',
      name: 'Admin',
      email: 'admin@gmail.com',
      expiresAt: '2026-12-01'
    }));

    component.loginRequest = {
      email: 'admin@gmail.com',
      password: 'Admin123'
    };

    component.onLogin();

    expect(router.navigate)
      .toHaveBeenCalledWith(['/admin/dashboard']);

  });

  it('LOGIN_TC07 should navigate Student to student dashboard', () => {

    authService.login.mockReturnValue(of({
      token: 'student-token',
      role: 'Student',
      name: 'Student',
      email: 'student@gmail.com',
      expiresAt: '2026-12-01'
    }));

    component.loginRequest = {
      email: 'student@gmail.com',
      password: 'Password123'
    };

    component.onLogin();

    expect(router.navigate)
      .toHaveBeenCalledWith(['/student/dashboard']);

  });

  it('LOGIN_TC08 should display API error message', () => {

    authService.login.mockReturnValue(
      throwError(() => ({
        error: {
          detail: 'Invalid email or password'
        }
      }))
    );

    component.onLogin();

    expect(component.errorMessage)
      .toBe('Invalid email or password');

    expect(component.isLoading).toBe(false);

  });

  it('LOGIN_TC09 should display default error message', () => {

    authService.login.mockReturnValue(
      throwError(() => ({}))
    );

    component.onLogin();

    expect(component.errorMessage)
      .toBe('Something went wrong. Please try again.');

  });

  it('LOGIN_TC10 should manage loading state correctly', () => {

    const responseSubject = new Subject<any>();

    authService.login.mockReturnValue(responseSubject.asObservable());

    component.onLogin();

    expect(component.isLoading).toBe(true);

    responseSubject.next({
      token: 'test-token',
      role: 'Student',
      name: 'Student',
      email: 'student@gmail.com',
      expiresAt: '2026-12-01'
    });

    expect(component.isLoading).toBe(false);

    responseSubject.complete();

  });

});
