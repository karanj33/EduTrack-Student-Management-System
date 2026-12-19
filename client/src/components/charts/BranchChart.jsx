import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const COLORS = ['#1735b3', '#2b5cff', '#4d7dff', '#80a8ff', '#b3ccff', '#122a73'];

/** Branch-wise student distribution (bar chart). */
const BranchChart = ({ data }) => (
  <ResponsiveContainer width="100%" height={280}>
    <BarChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
      <XAxis dataKey="branchCode" tick={{ fontSize: 12 }} />
      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
      <Tooltip />
      <Bar dataKey="students" radius={[6, 6, 0, 0]}>
        {data.map((entry, index) => (
          <Cell key={entry.branchCode} fill={COLORS[index % COLORS.length]} />
        ))}
      </Bar>
    </BarChart>
  </ResponsiveContainer>
);

export default BranchChart;
