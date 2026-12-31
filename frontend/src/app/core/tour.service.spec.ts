import { TestBed } from '@angular/core/testing';

import { TOUR_STEPS, TourService } from './tour.service';

describe('TourService', () => {
  let tour: TourService;

  beforeEach(() => {
    localStorage.removeItem('appforge.tour.done');
    tour = TestBed.inject(TourService);
  });

  it('starts only for first-time users', () => {
    tour.startIfFirstTime();
    expect(tour.active()).toBeTrue();
    tour.finish();
    tour.startIfFirstTime();
    expect(tour.active()).toBeFalse();
  });

  it('walks forward and back, then finishes and remembers', () => {
    tour.start();
    tour.back();
    expect(tour.index()).toBe(0);
    for (let i = 1; i < TOUR_STEPS.length; i++) {
      tour.next();
      expect(tour.index()).toBe(i);
    }
    tour.next();
    expect(tour.active()).toBeFalse();
    expect(tour.done).toBeTrue();
  });

  it('can be replayed after completion', () => {
    tour.finish();
    tour.start();
    expect(tour.index()).toBe(0);
  });
});
