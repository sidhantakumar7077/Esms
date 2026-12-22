import React from 'react';
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';
import { fontFamilyForWeight } from '../theme/typography';

// Resolve fontWeight -> the matching Montserrat family (Android needs a family per weight).
function withFont(style: TextProps['style']): TextStyle {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const { fontWeight, fontFamily, ...rest } = flat;
  return { ...rest, fontFamily: fontFamily ?? fontFamilyForWeight(fontWeight) };
}

export const Text = ({ style, ...props }: TextProps) => (
  <RNText style={withFont(style)} {...props} />
);

export const TextInput = ({ style, ...props }: TextInputProps) => (
  <RNTextInput style={withFont(style)} {...props} />
);
