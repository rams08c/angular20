import { TestBed } from '@angular/core/testing';

import { RequestProcessor } from './request-processor';

describe('RequestProcessor', () => {
  let service: RequestProcessor;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RequestProcessor);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
