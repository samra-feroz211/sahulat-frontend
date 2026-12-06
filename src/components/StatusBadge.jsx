const colors = {
  Requested: 'bg-amber-100 text-amber-800', Accepted: 'bg-blue-100 text-blue-800', 'On the way': 'bg-indigo-100 text-indigo-800',
  'In Progress': 'bg-purple-100 text-purple-800', Completed: 'bg-green-100 text-green-800', Cancelled: 'bg-red-100 text-red-800',
  pending: 'bg-amber-100 text-amber-800', approved: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800',
  Paid: 'bg-green-100 text-green-800', Unpaid: 'bg-slate-100 text-slate-600'
};
export default function StatusBadge({ status }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>;
}
