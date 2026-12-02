export interface AbaPayment {
  bsb: string;
  accountNumber: string;
  accountName: string;
  amountCents: number;
  reference?: string;
}

function padRight(str: string, len: number): string {
  return (str || '').slice(0, len).padEnd(len, ' ');
}

function padLeftZero(str: string | number, len: number): string {
  return String(str || '').replace(/\D/g, '').slice(-len).padStart(len, '0');
}

function formatBsb(bsb: string): string {
  const digits = (bsb || '').replace(/\D/g, '').padStart(6, '0').slice(0, 6);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}`;
}

/**
 * Generates a standard Australian Cemtext ABA / IBF batch file (120-char fixed lines)
 * compatible with NAB Internet Banking Multi-Payment import.
 */
export function generateNabAbaFile(params: {
  remitterName?: string;
  userBsb?: string;
  userAccount?: string;
  payments: AbaPayment[];
}): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const dateStr = `${dd}${mm}${yy}`;

  const remitter = padRight((params.remitterName || 'SWINGSTAKES').toUpperCase(), 26);
  const lines: string[] = [];

  // Type 0: Descriptive Record (120 chars)
  const header =
    '0' +
    ' '.repeat(17) +
    '01' +
    'NAB' +
    ' '.repeat(7) +
    remitter +
    '000000' +
    padRight('SWINGSTAKES PAYOUTS', 12) +
    dateStr +
    ' '.repeat(40);
  lines.push(header.slice(0, 120).padEnd(120, ' '));

  let totalCreditCents = 0;

  // Type 1: Detail Records (120 chars each)
  for (const p of params.payments) {
    const bsb = formatBsb(p.bsb);
    const acct = padLeftZero(p.accountNumber, 9).replace(/^0+/, (m) => ' '.repeat(m.length)).padStart(9, ' ');
    const amt = padLeftZero(Math.round(p.amountCents), 10);
    totalCreditCents += Math.round(p.amountCents);
    const title = padRight((p.accountName || 'SWEEPER').toUpperCase(), 32);
    const ref = padRight((p.reference || 'SWINGSTAKES WIN').toUpperCase(), 18);
    const traceBsb = formatBsb(params.userBsb || '083004');
    const traceAcct = padLeftZero(params.userAccount || '000000000', 9);

    const detail =
      '1' +
      bsb +
      acct +
      ' ' +
      '53' + // Transaction code 53 = Pay/Credit
      amt +
      title +
      ref +
      traceBsb +
      traceAcct +
      padRight('SWINGSTAKES', 16) +
      '00000000';

    lines.push(detail.slice(0, 120).padEnd(120, ' '));
  }

  // Type 7: File Total Record (120 chars)
  const totalAmt = padLeftZero(totalCreditCents, 10);
  const countStr = padLeftZero(params.payments.length, 6);
  const footer =
    '7' +
    '999-999' +
    ' '.repeat(12) +
    totalAmt + // Net total
    totalAmt + // Credit total
    '0000000000' + // Debit total
    ' '.repeat(24) +
    countStr +
    ' '.repeat(40);

  lines.push(footer.slice(0, 120).padEnd(120, ' '));
  return lines.join('\r\n');
}
