// Central typography system. Font family is Montserrat (matches the design mockups).
// On Android each weight is a separate font file, so weights map to family names.
export const fonts = {
  regular: 'Montserrat-Regular',
  medium: 'Montserrat-Medium',
  semiBold: 'Montserrat-SemiBold',
  bold: 'Montserrat-Bold',
  extraBold: 'Montserrat-ExtraBold',
} as const;

export const fontFamilyForWeight = (weight?: string | number): string => {
  switch (String(weight ?? '400')) {
    case '500':
      return fonts.medium;
    case '600':
      return fonts.semiBold;
    case '700':
    case 'bold':
      return fonts.bold;
    case '800':
    case '900':
      return fonts.extraBold;
    default:
      return fonts.regular;
  }
};

// Type scale (use these for new screens).
export const fontSize = {
  caption: 11,
  small: 12,
  body: 13,
  bodyLg: 14,
  subtitle: 14,
  title: 15,
  heading: 17,
  display: 22,
} as const;
