import React from 'react';
import { render } from '@testing-library/react-native';
import BarcodeDisplay from '../BarcodeDisplay';

describe('BarcodeDisplay', () => {
  it('renders valid EAN-13 barcode', () => {
    const { getByText } = render(
      <BarcodeDisplay barcode="9240017394568" />
    );
    
    expect(getByText('9240017394568')).toBeTruthy();
  });

  it('shows error for invalid barcode', () => {
    const { getByText } = render(
      <BarcodeDisplay barcode="123" />
    );
    
    expect(getByText('Invalid barcode format')).toBeTruthy();
  });

  it('hides text when showText is false', () => {
    const { queryByText } = render(
      <BarcodeDisplay barcode="9240017394568" showText={false} />
    );
    
    expect(queryByText('9240017394568')).toBeNull();
  });
});
