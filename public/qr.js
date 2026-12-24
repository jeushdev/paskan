// The tree's QR. Always version 3 (29 by 29), so every tree has the same number of branches.
export const N = 29;
export function qrMatrix(text) {
  // Capitals pack tighter in a QR, which leaves room for the strongest error correction that fits.
  for (const ec of ['H', 'Q', 'M', 'L']) {
    try {
      const q = window.qrcode(3, ec);
      q.addData(text.toUpperCase(), 'Alphanumeric');
      q.make();
      return q;
    } catch (e) {
      /* too long, try less correction */
    }
  }
  throw new Error('Link is too long');
}
