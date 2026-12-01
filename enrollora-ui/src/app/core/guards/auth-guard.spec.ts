
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';

import { authGuard } from './auth-guard';
import { TokenService } from '../auth/token.service';

describe('authGuard', () => {

  let tokenService: {
    hasToken: ReturnType<typeof vi.fn>;
  };

  let router: {
    createUrlTree: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {

    tokenService = {
      hasToken: vi.fn()
    };

    router = {
      createUrlTree: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: TokenService, useValue: tokenService },
        { provide: Router, useValue: router }
      ]
    });

  });

  it('AG_TC01 should be created', () => {
    expect(authGuard).toBeTruthy();
  });

  it('AG_TC02 should allow access when token exists', () => {

    tokenService.hasToken.mockReturnValue(true);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any)
    );

    expect(tokenService.hasToken).toHaveBeenCalled();
    expect(result).toBe(true);

  });

  it('AG_TC03 should redirect to login when token is missing', () => {

    tokenService.hasToken.mockReturnValue(false);

    const mockUrlTree = { url: '/login' };

    router.createUrlTree.mockReturnValue(mockUrlTree);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any)
    );

    expect(router.createUrlTree)
      .toHaveBeenCalledWith(['/login']);

    expect(result).toBe(mockUrlTree as any);

  });

});
