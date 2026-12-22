import { apiPost, ApiResponse } from './client';
import type { Fee, Tone } from '../data/mockData';

type ApiFee = {
  fees_group_name: string;
  fees_code: string;
  due_date: string | null;
  amount: string;
  paid_amount: number;
  due_amount: number;
  discount_amount: number;
  fine_amount: number;
  payment_mode: string;
  status: string; // "Paid" | "Unpaid"
};

type FeesResponse = ApiResponse & {
  data: {
    student_due_fee: ApiFee[];
    tranport_fee: ApiFee[]; // (sic) spelled this way by the API
    grand_total: {
      total_balance_amount: number;
      total_deposite_amount: number;
      total_amount: number;
      total_fine_amount: number;
      total_discount_amount: number;
    };
  };
};

export type FeesData = {
  fees: Fee[];
  /** Total still to be paid, as reported by the server. */
  outstanding: number;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(iso: string | null): string | undefined {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : undefined;
}

const TONES: Tone[] = ['blue', 'teal', 'orange', 'purple', 'cyan', 'pink'];

function toFee(f: ApiFee, i: number, transport: boolean): Fee {
  const unpaid = f.due_amount > 0 || f.status?.toLowerCase() === 'unpaid';
  return {
    id: `${transport ? 't' : 'f'}${i}`,
    title: f.fees_group_name.trim(),
    period: f.fees_code.trim(),
    amount: unpaid ? f.due_amount : Number(f.amount),
    fine: Number(f.fine_amount) || 0,
    concession: Number(f.discount_amount) || 0,
    status: unpaid ? 'unpaid' : 'paid',
    dueDate: formatDate(f.due_date),
    paymentMode: f.payment_mode || undefined,
    icon: transport ? 'bus-outline' : /monthly|tuition/i.test(f.fees_code) ? 'book-outline' : 'document-text-outline',
    tone: transport ? 'teal' : TONES[i % TONES.length],
  };
}

export async function fetchFees(userId: string): Promise<FeesData> {
  const res = await apiPost<FeesResponse>('feesList', { user_id: userId });
  const d = res.data;
  const all = [
    ...(d.student_due_fee ?? []).map((f, i) => toFee(f, i, false)),
    ...(d.tranport_fee ?? []).map((f, i) => toFee(f, i, true)),
  ];
  // Unpaid first so dues are on top of "All"; stable within each group.
  const fees = [...all.filter(f => f.status === 'unpaid'), ...all.filter(f => f.status === 'paid')];
  return { fees, outstanding: d.grand_total?.total_balance_amount ?? 0 };
}

export type Invoice = {
  code: string;
  paid: number;
  fine: number;
  discount: number;
  downloadUrl?: string;
};

type InvoiceResponse = ApiResponse & {
  data: {
    invocie_code: string; // (sic) spelled this way by the API
    paid_amount: string;
    fine_amount: string;
    discount_amount: string;
    download_invoice: string;
  }[];
};

export async function fetchInvoices(userId: string): Promise<Invoice[]> {
  const res = await apiPost<InvoiceResponse>('getInvoiceList', { user_id: userId });
  return (res.data ?? []).map(i => ({
    code: String(i.invocie_code),
    paid: Number(i.paid_amount) || 0,
    fine: Number(i.fine_amount) || 0,
    discount: Number(i.discount_amount) || 0,
    downloadUrl: i.download_invoice?.trim() || undefined,
  }));
}
