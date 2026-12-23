import { FormEvent, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ErpStore } from '../store/useErpStore';
import { FeeItem, UserAccount } from '../types/erp';

interface FeesPanelProps {
  students: UserAccount[];
  fees: FeeItem[];
  store: ErpStore;
  onDone: (message: string) => void;
}

const inputClass = 'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md';
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function FeesPanel({ students, fees, store, onDone }: FeesPanelProps) {
  const [target, setTarget] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [payments, setPayments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  // "Program · Semester" groups, so a whole class can be billed at once.
  const classes = useMemo(
    () => [...new Set(students.map((s) => `${s.program} · Semester ${s.semester}`))].sort(),
    [students]
  );

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const billed = target.startsWith('class:')
      ? students.filter((s) => `${s.program} · Semester ${s.semester}` === target.slice(6))
      : students.filter((s) => s.id === target);
    if (busy || billed.length === 0) return;
    const value = Number(amount);
    if (billed.length > 1 && !window.confirm(`Add a ${rupees(value)} fee for ${billed.length} students?`)) return;
    setBusy(true);
    const ok = await store.addFees(
      billed.map((s) => s.id),
      { semester: billed[0].semester ?? 1, category: category.trim(), amount: value, dueDate }
    );
    setBusy(false);
    if (!ok) return;
    setCategory('');
    setAmount('');
    onDone(`Fee added for ${billed.length} ${billed.length === 1 ? 'student' : 'students'}.`);
  };

  const handlePayment = async (fee: FeeItem) => {
    const due = fee.amount - fee.paidAmount;
    const received = Number(payments[fee.id] ?? due);
    if (busy || !(received > 0) || received > due) return;
    const name = studentById.get(fee.studentId)?.name ?? 'this student';
    if (!window.confirm(`Record ${rupees(received)} received from ${name}?`)) return;
    setBusy(true);
    const ok = await store.recordPayment(fee.id, fee.paidAmount + received);
    setBusy(false);
    if (!ok) return;
    setPayments(({ [fee.id]: _done, ...rest }) => rest);
    onDone(`Recorded ${rupees(received)} from ${name}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-slate-900">Fees &amp; Receipts</h2>
        <p className="text-sm text-slate-600 mt-1">
          Record payments received at the office. A receipt number is issued once a fee is fully paid.
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label htmlFor="fee-target" className="block text-xs font-medium text-slate-700 mb-1">Student or class</label>
          <select id="fee-target" required value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass}>
            <option value="">Choose…</option>
            <optgroup label="Whole class">
              {classes.map((c) => <option key={c} value={`class:${c}`}>{c}</option>)}
            </optgroup>
            <optgroup label="One student">
              {students.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </optgroup>
          </select>
        </div>
        <div>
          <label htmlFor="fee-category" className="block text-xs font-medium text-slate-700 mb-1">Fee name</label>
          <input id="fee-category" required maxLength={200} value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="fee-amount" className="block text-xs font-medium text-slate-700 mb-1">Amount (₹)</label>
          <input id="fee-amount" type="number" min={1} required value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="fee-due" className="block text-xs font-medium text-slate-700 mb-1">Due date</label>
          <input id="fee-due" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
        </div>
        <button type="submit" disabled={busy} className="py-2 px-4 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer disabled:opacity-60">
          Add Fee
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Fee</th>
              <th className="py-3 px-4">Due</th>
              <th className="py-3 px-4 text-right">Paid / Total</th>
              <th className="py-3 px-4 text-right">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {fees.length === 0 && (
              <tr><td colSpan={5} className="py-6 px-4 text-center text-slate-500">No fees added yet.</td></tr>
            )}
            {fees.map((fee) => {
              const student = studentById.get(fee.studentId);
              return (
                <tr key={fee.id}>
                  <td className="py-3 px-4">
                    {student?.name ?? 'Former student'}
                    <span className="block font-mono text-xs text-slate-500">{student?.code}</span>
                  </td>
                  <td className="py-3 px-4">{fee.category}</td>
                  <td className="py-3 px-4 font-mono text-xs">{fee.dueDate}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    {rupees(fee.paidAmount)} / {rupees(fee.amount)}
                  </td>
                  <td className="py-3 px-4">
                    {fee.status === 'paid' ? (
                      <div className="text-right text-xs text-[#166534]">
                        {fee.receiptId} · {fee.paidOn}
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-2">
                        <input
                          type="number"
                          min={1}
                          max={fee.amount - fee.paidAmount}
                          aria-label={`Amount received for ${fee.category}`}
                          value={payments[fee.id] ?? String(fee.amount - fee.paidAmount)}
                          onChange={(e) => setPayments((p) => ({ ...p, [fee.id]: e.target.value }))}
                          className="w-24 px-2 py-1.5 text-xs border border-slate-300 rounded-md"
                        />
                        <button type="button" disabled={busy} onClick={() => void handlePayment(fee)} className="px-3 py-1.5 text-xs font-medium text-white bg-[#166534] hover:bg-[#14532D] rounded-md cursor-pointer disabled:opacity-60 whitespace-nowrap">
                          Record payment
                        </button>
                        {fee.paidAmount === 0 && (
                          <button
                            type="button"
                            aria-label={`Delete ${fee.category}`}
                            onClick={async () => {
                              if (!window.confirm(`Delete the unpaid fee "${fee.category}"?`)) return;
                              if (await store.deleteFee(fee.id)) onDone('Fee deleted.');
                            }}
                            className="p-1.5 text-slate-400 hover:text-[#8B1E24] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
