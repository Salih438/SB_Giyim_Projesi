import { describe, it, expect } from 'vitest';
import { generateCSV } from '@/lib/export/csv-exporter';

describe('CSV Exporter Module', () => {
  it('generates valid RFC 4180 CSV string with UTF-8 BOM encoding', () => {
    const data = [
      { id: '1', name: 'Klasik Gömlek, Mavi', price: 850 },
      { id: '2', name: 'Keten "Slim Fit" Pantolon', price: 1200 },
    ];

    const csv = generateCSV(
      [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Ürün Adı' },
        { key: 'price', label: 'Fiyat (TL)' },
      ],
      data,
    );

    // Check UTF-8 BOM prefix
    expect(csv.startsWith('\uFEFF')).toBe(true);

    // Check headers
    expect(csv).toContain('ID;Ürün Adı;Fiyat (TL)');

    // Check comma escaping
    expect(csv).toContain('"Klasik Gömlek, Mavi"');

    // Check quote escaping
    expect(csv).toContain('"Keten ""Slim Fit"" Pantolon"');
  });
});
