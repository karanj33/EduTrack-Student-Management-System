import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/** Student enrollment overview by academic year (area chart). */
const EnrollmentChart = ({ data }) => (
  <ResponsiveContainer width="100%" height={280}>
    <AreaChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
      <XAxis dataKey="academicYear" tick={{ fontSize: 12 }} />
      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
      <Tooltip />
      <Area type="monotone" dataKey="students" stroke="#1735b3" fill="#b3ccff" strokeWidth={2} />
    </AreaChart>
  </ResponsiveContainer>
);

export default EnrollmentChart;
