
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { roleGuard } from './role-guard';
import { TokenService } from '../auth/token.service';

describe('roleGuard', () => {
  let tokenService: any;
  let router: any;

  beforeEach(() => {
    tokenService = {
      role: null,
      getRole: () => tokenService.role
    };

    router = {
      urlTree: null,
      calls: [] as any[][],
      createUrlTree: (commands: any[]) => {
        router.calls.push(commands);
        return router.urlTree;
      }
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: TokenService, useValue: tokenService },
        { provide: Router, useValue: router }
      ]
    });
  });

  it('RG_TC01 should be created', () => {
    expect(roleGuard).toBeTruthy();
  });

  it('RG_TC02 should allow Administrator to access admin route', () => {
    tokenService.role = 'Administrator';

    const route = {
      data: { role: 'Administrator' }
    } as any;

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );

    expect(result).toBe(true);
    expect(router.calls).toHaveLength(0);
  });

  it('RG_TC03 should allow Student to access student route', () => {
    tokenService.role = 'Student';

    const route = {
      data: { role: 'Student' }
    } as any;

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );

    expect(result).toBe(true);
    expect(router.calls).toHaveLength(0);
  });

  it('RG_TC04 should redirect Student to student dashboard when accessing admin route', () => {
    tokenService.role = 'Student';

    const route = {
      data: { role: 'Administrator' }
    } as any;

    const mockUrlTree = {} as any;
    router.urlTree = mockUrlTree;

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );

    expect(router.calls).toContainEqual(['/student/dashboard']);
    expect(result).toBe(mockUrlTree);
  });

  it('RG_TC05 should redirect Administrator to admin dashboard when accessing student route', () => {
    tokenService.role = 'Administrator';

    const route = {
      data: { role: 'Student' }
    } as any;

    const mockUrlTree = {} as any;
    router.urlTree = mockUrlTree;

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );

    expect(router.calls).toContainEqual(['/admin/dashboard']);
    expect(result).toBe(mockUrlTree);
  });

  it('RG_TC06 should redirect to login when role is missing', () => {
    tokenService.role = null;

    const route = {
      data: { role: 'Administrator' }
    } as any;

    const mockUrlTree = {} as any;
    router.urlTree = mockUrlTree;

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );

    expect(router.calls).toContainEqual(['/login']);
    expect(result).toBe(mockUrlTree);
  });

  it('RG_TC07 should redirect to login for unknown role', () => {
    tokenService.role = 'Unknown';

    const route = {
      data: { role: 'Administrator' }
    } as any;

    const mockUrlTree = {} as any;
    router.urlTree = mockUrlTree;

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );

    expect(router.calls).toContainEqual(['/login']);
    expect(result).toBe(mockUrlTree);
  });
});
