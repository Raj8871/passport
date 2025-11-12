export type PassportSize = {
  name: string;
  widthCm: number;
  heightCm: number;
  widthIn: number;
  heightIn: number;
};

export const PASSPORT_SIZES: PassportSize[] = [
  { name: 'India', widthCm: 3.5, heightCm: 4.5, widthIn: 1.38, heightIn: 1.77 },
  { name: 'USA', widthCm: 5.1, heightCm: 5.1, widthIn: 2, heightIn: 2 },
  { name: 'UK', widthCm: 3.5, heightCm: 4.5, widthIn: 1.38, heightIn: 1.77 },
  { name: 'Europe (Schengen)', widthCm: 3.5, heightCm: 4.5, widthIn: 1.38, heightIn: 1.77 },
  { name: 'Canada', widthCm: 5.0, heightCm: 7.0, widthIn: 1.97, heightIn: 2.76 },
  { name: 'Australia', widthCm: 3.5, heightCm: 4.5, widthIn: 1.38, heightIn: 1.77 },
  { name: 'China', widthCm: 3.3, heightCm: 4.8, widthIn: 1.3, heightIn: 1.89 },
];
