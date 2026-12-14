import { describe, expect, it } from 'vitest';
import { widgetLinks } from '../../src/embed/widget-links.ts';

const ORIGIN = 'https://thelever.app';

describe('widgetLinks', () => {
  it('should open the classic daily dilemma with the option chosen by its position, in the language of the widget and from the website that embeds it', () => {
    // Arrange
    const links = widgetLinks(ORIGIN, '?lang=es&source=eldiestro');

    // Act
    const link = new URL(links.option(2, 'es'));

    // Assert
    expect(link.origin + link.pathname).toBe('https://thelever.app/daily/classic');
    expect(Object.fromEntries(link.searchParams)).toEqual({
      option: '2',
      lang: 'es',
      utm_source: 'eldiestro',
      utm_medium: 'widget',
    });
  });

  it('should open the home of the app from the website that embeds it', () => {
    // Act
    const link = new URL(widgetLinks(ORIGIN, '?source=el-diestro-2').home('en'));

    // Assert
    expect(link.origin + link.pathname).toBe('https://thelever.app/app');
    expect(Object.fromEntries(link.searchParams)).toEqual({
      lang: 'en',
      utm_source: 'el-diestro-2',
      utm_medium: 'widget',
    });
  });

  it.each([
    [''],
    ['?source='],
    ['?source=el%20diestro'],
    ['?source=<script>'],
    [`?source=${'a'.repeat(65)}`],
  ])(
    'should say the widget is the source when the website does not give a valid one (%s)',
    (search) => {
      // Act
      const link = new URL(widgetLinks(ORIGIN, search).option(1, 'es'));

      // Assert
      expect(link.searchParams.get('utm_source')).toBe('widget');
    },
  );
});
