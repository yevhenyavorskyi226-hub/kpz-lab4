import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoadState } from './load-state';

describe('LoadState', () => {
  let fixture: ComponentFixture<LoadState>;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LoadState] }).compileComponents();
    fixture = TestBed.createComponent(LoadState);
  });

  it('показує завантаження, поки даних немає', async () => {
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('empty', true);
    await fixture.whenStable();
    expect(text()).toContain('Завантаження');
  });

  it('показує порожній стан після завантаження', async () => {
    fixture.componentRef.setInput('empty', true);
    fixture.componentRef.setInput('emptyText', 'Заявок немає.');
    await fixture.whenStable();
    expect(text()).toContain('Заявок немає.');
  });

  it('показує помилку з кнопкою повтору, яка генерує подію retry', async () => {
    let retried = false;
    fixture.componentInstance.retry.subscribe(() => (retried = true));
    fixture.componentRef.setInput('error', 'Сервер недоступний.');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Сервер недоступний.');
    fixture.nativeElement.querySelector('button').click();
    expect(retried).toBe(true);
  });
});
