import { CopPipe } from './cop.pipe';

describe('CopPipe', () => {
  const pipe = new CopPipe();

  it('formatea pesos colombianos sin decimales', () => {
    const formatted = pipe.transform(25000);
    expect(formatted).toContain('25.000');
    expect(formatted).not.toContain(',00');
    expect(formatted).toContain('$');
  });

  it('devuelve cadena vacía para valores ausentes o no finitos', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(Number.NaN)).toBe('');
  });
});
