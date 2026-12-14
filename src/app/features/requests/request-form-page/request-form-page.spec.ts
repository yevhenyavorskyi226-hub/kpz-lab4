import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ReferenceApiService } from '../../../core/reference/reference-api-service';
import { addDays, todayIso } from '../../../shared/dates';
import { RequestApiService } from '../request-api-service';
import { RequestFormPage } from './request-form-page';

describe('RequestFormPage (Reactive Form)', () => {
  let fixture: ComponentFixture<RequestFormPage>;
  let page: RequestFormPage;
  // protected-члени компонента в тесті читаємо через індексний доступ
  let form: RequestFormPage['form'];
  const api = { create: vi.fn(), update: vi.fn() };
  const reference = {
    activeTechnicians: () => of([{ id: 4, fullName: 'Василь Ткачук', specialization: 'Техніка' }]),
    searchClients: () => of([{ id: 5, fullName: 'Марта Коваль', phone: '+380501112233' }]),
    clientAddresses: () => of([{ id: 7, city: 'Львів', street: 'вул. Наукова', building: '7', apartment: null }]),
  };

  const fillValid = () =>
    form.setValue({
      clientId: 5,
      addressId: 7,
      technicianId: 4,
      description: 'Пральна машина не зливає воду',
      scheduledDate: addDays(todayIso(), 2),
      slotStart: '10:00',
      slotEnd: '12:00',
      priority: 'High',
    });

  beforeEach(async () => {
    api.create.mockReset();
    await TestBed.configureTestingModule({
      imports: [RequestFormPage],
      providers: [
        provideRouter([]),
        { provide: RequestApiService, useValue: api },
        { provide: ReferenceApiService, useValue: reference },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RequestFormPage);
    page = fixture.componentInstance;
    form = page['form'];
    await fixture.whenStable();
  });

  it('порожня форма некоректна: обов’язкові поля, і запит не надсилається', () => {
    page.save();
    expect(form.controls.clientId.hasError('required')).toBe(true);
    expect(form.controls.addressId.hasError('required')).toBe(true);
    expect(form.controls.description.hasError('required')).toBe(true);
    expect(api.create).not.toHaveBeenCalled();
  });

  it('перевіряє довжину опису без пробілів, дату в минулому й порядок часового вікна', () => {
    fillValid();
    expect(form.valid).toBe(true);

    form.controls.description.setValue('   ab   ');
    expect(form.controls.description.hasError('minTrimmedLength')).toBe(true);

    form.controls.scheduledDate.setValue(addDays(todayIso(), -1));
    expect(form.controls.scheduledDate.hasError('notInPast')).toBe(true);

    form.controls.slotEnd.setValue('09:00');
    expect(form.hasError('slotOrder')).toBe(true);
  });

  it('коректні дані надсилає через POST і переходить на сторінку нової заявки', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    api.create.mockReturnValue(of({ id: 21006 }));
    fillValid();

    page.save();

    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ clientId: 5, addressId: 7, technicianId: 4, priority: 'High' }));
    expect(navigate).toHaveBeenCalledWith(['/requests', 21006]);
    expect(page.hasUnsavedChanges()).toBe(false);
  });

  it('помилки валідації сервера (400) показує біля відповідних полів', () => {
    api.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: {
          title: 'One or more validation errors occurred.',
          errors: { Description: ['Опис проблеми є обов\'язковим.'], '$.slotEnd': ['Некоректний час.'] },
        },
      })),
    );
    fillValid();

    page.save();

    expect(form.controls.description.getError('server')).toBe('Опис проблеми є обов\'язковим.');
    expect(form.controls.slotEnd.getError('server')).toBe('Некоректний час.');
  });

  it('409 «майстер зайнятий» (перевіряє лише сервер) позначає поле майстра й показує повідомлення', () => {
    api.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: { title: 'Майстер зайнятий', detail: 'Майстер Id=4 уже має заявку на 15:00–17:00.' },
      })),
    );
    fillValid();

    page.save();
    fixture.detectChanges();

    expect(form.controls.technicianId.getError('server')).toContain('уже має заявку');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Майстер зайнятий');
  });
});
