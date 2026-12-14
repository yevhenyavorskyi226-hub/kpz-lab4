import { RequestLabelPipe } from './request-label-pipe';

describe('RequestLabelPipe', () => {
  const pipe = new RequestLabelPipe();

  it('перекладає статуси й пріоритети заявки', () => {
    expect(pipe.transform('InProgress')).toBe('У роботі');
    expect(pipe.transform('Cancelled')).toBe('Скасована');
    expect(pipe.transform('Urgent')).toBe('Терміновий');
  });

  it('порожнє значення показує як тире, невідоме — без змін', () => {
    expect(pipe.transform(null)).toBe('—');
    expect(pipe.transform(undefined)).toBe('—');
    expect(pipe.transform('Archived')).toBe('Archived');
  });
});
