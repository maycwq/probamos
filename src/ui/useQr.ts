import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/** A room's link as a QR in the identity's ink on cream, ready to inline. Empty until drawn. */
export function useQr(url: string | undefined): string {
  const [qr, setQr] = useState('');
  useEffect(() => {
    if (!url) return setQr('');
    let live = true;
    QRCode.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'M', color: { dark: '#351E30', light: '#FFF5E7' } })
      .then((svg) => live && setQr(svg))
      .catch(() => live && setQr(''));
    return () => {
      live = false;
    };
  }, [url]);
  return qr;
}
