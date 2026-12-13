const escapeField = (v: string) => v.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
export function payload(kind: string, [a = '', b = '', c = '']: string[]) {
  const x = escapeField(a),
    y = escapeField(b);
  switch (kind) {
    case 'WiFi':
      return a ? 'WIFI:T:' + (b ? 'WPA' : 'nopass') + ';S:' + x + ';P:' + y + ';H:false;;' : '';
    case 'vCard':
      return a
        ? ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + x, 'TEL:' + y, 'EMAIL:' + escapeField(c), 'END:VCARD'].join(
            '\r\n',
          )
        : '';
    case 'SMS':
      return a ? 'SMSTO:' + a + ':' + b : '';
    case 'Email':
      return a
        ? 'mailto:' +
            encodeURIComponent(a).replace('%40', '@') +
            '?subject=' +
            encodeURIComponent(b) +
            '&body=' +
            encodeURIComponent(c)
        : '';
    case 'Geo':
      return a.trim() && b.trim() && Math.abs(+a) <= 90 && Math.abs(+b) <= 180
        ? 'geo:' + Number(a) + ',' + Number(b)
        : '';
    default:
      return '';
  }
}
