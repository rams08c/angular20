import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HearderMenu } from './hearder-menu';

describe('HearderMenu', () => {
  let component: HearderMenu;
  let fixture: ComponentFixture<HearderMenu>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HearderMenu]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HearderMenu);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
