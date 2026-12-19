import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/** Monthly attendance overview for all supported attendance states. */
const MonthlyAttendanceChart = ({ data }) => (
  <ResponsiveContainer width="100%" height={280}>
    <BarChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
      <Tooltip />
      <Legend />
      <Bar dataKey="present" name="Present" fill="#1735b3" radius={[4, 4, 0, 0]} />
      <Bar dataKey="absent" name="Absent" fill="#f87171" radius={[4, 4, 0, 0]} />
      <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
      <Bar dataKey="leave" name="Leave" fill="#38bdf8" radius={[4, 4, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);

export default MonthlyAttendanceChart;
